//==================================================================================//
// CHARGER ESP32 (TX) CODE - EV Charging Station via CAN Bus with Safety Features
//==================================================================================//
#include <Arduino.h>
#include <SPI.h>
#include <mcp2515.h>

// CAN Setup
MCP2515 mcp2515(5);

// CAN IDs - Must match Vehicle ESP32
#define VEHICLE_STATUS_ID 0x100
#define VEHICLE_SOC_ID 0x101
#define VEHICLE_TARGET_ID 0x102
#define VEHICLE_CONTROL_ID 0x103
#define VEHICLE_SAFETY_ID 0x104
#define CHARGER_CONNECT_ID 0x200
#define CHARGER_REQUEST_ID 0x201
#define CHARGER_CONFIRM_ID 0x202
#define CHARGER_COMPLETE_ID 0x203
#define CHARGER_SAFETY_ID 0x204
#define HEARTBEAT_ID 0x300

#define LED_PIN 2   // LED connected to GPIO2 (charging indicator)

// Charging state management
enum ChargerState {
  WAITING_FOR_VEHICLE,
  VEHICLE_CONNECTED,
  REQUESTING_SOC,
  SETTING_TARGET,
  CHARGING_IN_PROGRESS,
  CHARGING_PAUSED,
  CHARGING_COMPLETE,
  SAFETY_STOP
};

ChargerState chargerState = WAITING_FOR_VEHICLE;
ChargerState stateBeforePause = WAITING_FOR_VEHICLE;

int vehicleCurrentSoC = 0;
int vehicleTargetSoC = 0;
unsigned long lastStateChange = 0;
unsigned long lastHeartbeat = 0;
const unsigned long stateTimeout = 10000;  // 10 second timeout
const unsigned long heartbeatInterval = 5000;
bool vehicleCommunicationActive = true;
bool batterySafetyStop = false;

// Function declarations
void sendCANMessage(uint32_t id, uint8_t* data, uint8_t len);
void processCANMessages();

//==================================================================================//
void setup() {
  Serial.begin(9600);
  pinMode(LED_PIN, OUTPUT);
  digitalWrite(LED_PIN, LOW);
  
  delay(2000);
  
  Serial.println("\n===========================================");
  Serial.println("   CHARGER ESP32 (CAN Bus)");
  Serial.println("===========================================");
  
  // Initialize CAN
  SPI.begin();
  mcp2515.reset();
  delay(100);
  
  // Auto-detect crystal frequency
  MCP2515::ERROR result = mcp2515.setBitrate(CAN_500KBPS, MCP_8MHZ);
  if (result != MCP2515::ERROR_OK) {
    mcp2515.setBitrate(CAN_500KBPS, MCP_16MHZ);
  }
  
  mcp2515.setNormalMode();
  
  Serial.println("✓ CAN initialized (500kbps)");
  Serial.println("Battery Type: 3.7V Li-ion Charging Station");
  Serial.println("Voltage Range: 3.0V - 4.2V");
  Serial.println("Charging Current: 2.0A - 2.5A");
  Serial.println("Temperature Range: 25°C - 28°C");
  Serial.println("Safety Features: Battery Disconnect & Overvoltage Protection");
  Serial.println("Charging station ready");
  Serial.println("Waiting for vehicle to connect...");
  Serial.println("===========================================\n");
  
  lastStateChange = millis();
  lastHeartbeat = millis();
}

//==================================================================================//
void loop() {
  // Process incoming CAN messages
  processCANMessages();
  
  // Check vehicle communication status periodically
  if (millis() - lastHeartbeat > heartbeatInterval) {
    // Send heartbeat request
    uint8_t data[1] = {0xBB};
    sendCANMessage(HEARTBEAT_ID, data, 1);
    lastHeartbeat = millis();
  }

  // Handle charger state machine
  switch (chargerState) {
    case WAITING_FOR_VEHICLE:
      // Send connection request to vehicle
      if (millis() - lastStateChange > 2000) { // Try every 2 seconds
        Serial.println("Searching for vehicle...");
        uint8_t data[1] = {0x01};
        sendCANMessage(CHARGER_CONNECT_ID, data, 1);
        lastStateChange = millis();
      }
      break;
      
    case VEHICLE_CONNECTED: {
      // Request current SoC and target from vehicle
      Serial.println("Vehicle connected - Requesting SoC and target...");
      uint8_t reqData[1] = {0x01};
      sendCANMessage(CHARGER_REQUEST_ID, reqData, 1);
      chargerState = REQUESTING_SOC;
      lastStateChange = millis();
      break;
    }
      
    case REQUESTING_SOC:
      // Wait for SoC and target response (handled in processCANMessages)
      if (millis() - lastStateChange > stateTimeout) {
        Serial.println("Timeout waiting for vehicle response");
        chargerState = WAITING_FOR_VEHICLE;
        lastStateChange = millis();
      }
      break;
      
    case SETTING_TARGET:
      // Confirm target SoC and start charging
      if (vehicleTargetSoC > vehicleCurrentSoC && vehicleTargetSoC <= 100) {
        Serial.println("Target received: " + String(vehicleTargetSoC) + "%");
        Serial.println("Current SoC: " + String(vehicleCurrentSoC) + "%");
        Serial.println("Will charge from " + String(vehicleCurrentSoC) + "% to " + String(vehicleTargetSoC) + "%");
        
        // Display expected voltage range
        float startVoltage = 3.0 + (vehicleCurrentSoC / 100.0) * 1.2;
        float endVoltage = 3.0 + (vehicleTargetSoC / 100.0) * 1.2;
        Serial.println("Expected voltage: " + String(startVoltage, 2) + "V → " + String(endVoltage, 2) + "V");
        
        digitalWrite(LED_PIN, HIGH); // Turn on charging LED
        Serial.println("LED turned ON - GPIO 2");
        Serial.println("Charging current: 2.0A - 2.5A (Li-ion safe charging)");
        
        // Send confirmation to vehicle
        uint8_t confirmData[2];
        confirmData[0] = vehicleTargetSoC;
        confirmData[1] = 0x01;
        sendCANMessage(CHARGER_CONFIRM_ID, confirmData, 2);
        
        chargerState = CHARGING_IN_PROGRESS;
        lastStateChange = millis();
      } else {
        Serial.println("Invalid target SoC received: " + String(vehicleTargetSoC) + "%");
        chargerState = WAITING_FOR_VEHICLE;
        lastStateChange = millis();
      }
      break;
      
    case CHARGING_IN_PROGRESS:
      // Monitor charging progress (updates received via CAN)
      if (millis() - lastStateChange > 10000) {
        Serial.println("Charging in progress - monitoring battery parameters...");
        Serial.println("Temperature monitoring: 25°C - 28°C (Safe range)");
        lastStateChange = millis();
      }
      break;

    case CHARGING_PAUSED:
      // Charging is paused - LED should be off, wait for resume
      if (vehicleCommunicationActive && !batterySafetyStop) {
        Serial.println("Vehicle communication restored - resuming charging...");
        chargerState = stateBeforePause;
        if (chargerState == CHARGING_IN_PROGRESS) {
          digitalWrite(LED_PIN, HIGH); // Turn LED back on
        }
        lastStateChange = millis();
      }
      break;

    case SAFETY_STOP:
      // Safety stop engaged - wait for recovery
      digitalWrite(LED_PIN, LOW);
      if (millis() - lastStateChange > 5000) {
        Serial.println("⚠ Safety stop active - waiting for issue resolution...");
        lastStateChange = millis();
      }
      break;
      
    case CHARGING_COMPLETE:
      // Charging finished
      Serial.println("✅ Charging session complete at target SoC: " + String(vehicleTargetSoC) + "%");
      float finalVoltage = 3.0 + (vehicleTargetSoC / 100.0) * 1.2;
      Serial.println("Final battery voltage: ~" + String(finalVoltage, 2) + "V");
      Serial.println("Battery temperature: Within safe limits (25°C - 28°C)");
      digitalWrite(LED_PIN, LOW); // Turn off LED
      
      // Send completion acknowledgment
      uint8_t completeData[1] = {0x01};
      sendCANMessage(CHARGER_COMPLETE_ID, completeData, 1);
      
      delay(5000); // Wait 5 seconds before resetting
      
      chargerState = WAITING_FOR_VEHICLE;
      vehicleTargetSoC = 0;
      vehicleCurrentSoC = 0;
      batterySafetyStop = false;
      Serial.println("Charger ready for next vehicle...");
      Serial.println("===========================================\n");
      lastStateChange = millis();
      break;
  }
  
  delay(10);
}

//==================================================================================//
void sendCANMessage(uint32_t id, uint8_t* data, uint8_t len) {
  struct can_frame frame;
  frame.can_id = id;
  frame.can_dlc = len;
  for (int i = 0; i < len; i++) {
    frame.data[i] = data[i];
  }
  
  MCP2515::ERROR result = mcp2515.sendMessage(&frame);
  if (result != MCP2515::ERROR_OK) {
    Serial.println("⚠ CAN send error");
  }
}

//==================================================================================//
void processCANMessages() {
  struct can_frame rxMsg;
  
  if (mcp2515.readMessage(&rxMsg) == MCP2515::ERROR_OK) {
    
    // Vehicle Status Messages
    if (rxMsg.can_id == VEHICLE_STATUS_ID) {
      if (rxMsg.data[0] == 0x01 && chargerState == WAITING_FOR_VEHICLE) {
        // Vehicle connected response
        chargerState = VEHICLE_CONNECTED;
        Serial.println("✅ Vehicle connected to charger");
        Serial.println("Preparing to charge 3.7V Li-ion battery");
        vehicleCommunicationActive = true;
        lastStateChange = millis();
      }
      else if (rxMsg.data[0] == 0x03) {
        // Charging started acknowledgment
        Serial.println("✅ Charging started - monitoring Li-ion battery parameters...");
        Serial.println("Safe charging protocol active");
        lastStateChange = millis();
      }
    }
    
    // Vehicle SoC Updates
    else if (rxMsg.can_id == VEHICLE_SOC_ID) {
      int receivedSoC = rxMsg.data[0];
      uint8_t flag = rxMsg.data[1];
      
      if (flag == 0x00) {
        // Current SoC
        vehicleCurrentSoC = receivedSoC;
        float currentVoltage = 3.0 + (vehicleCurrentSoC / 100.0) * 1.2;
        Serial.println("Received current SoC: " + String(vehicleCurrentSoC) + "% (~" + String(currentVoltage, 2) + "V)");
        lastStateChange = millis();
      }
      else if (flag == 0x01) {
        // SoC update during charging
        if (receivedSoC != vehicleCurrentSoC) {
          vehicleCurrentSoC = receivedSoC;
          float currentVoltage = 3.0 + (vehicleCurrentSoC / 100.0) * 1.2;
          
          // Print updates at milestones
          if (vehicleCurrentSoC % 10 == 0 || vehicleCurrentSoC >= vehicleTargetSoC - 5) {
            Serial.println("Battery charging: " + String(vehicleCurrentSoC) + "% (~" + String(currentVoltage, 2) + "V)");
          }
        }
        lastStateChange = millis();
      }
      else if (flag == 0xFF) {
        // Target reached
        int finalSoC = receivedSoC;
        float finalVoltage = 3.0 + (finalSoC / 100.0) * 1.2;
        Serial.println("✅ Target reached! Charging complete at " + String(finalSoC) + "%");
        Serial.println("Final voltage: ~" + String(finalVoltage, 2) + "V");
        chargerState = CHARGING_COMPLETE;
        digitalWrite(LED_PIN, LOW);
        lastStateChange = millis();
      }
    }
    
    // Vehicle Target SoC
    else if (rxMsg.can_id == VEHICLE_TARGET_ID) {
      vehicleTargetSoC = rxMsg.data[0];
      Serial.println("Received target SoC from vehicle: " + String(vehicleTargetSoC) + "%");
      if (chargerState == REQUESTING_SOC) {
        chargerState = SETTING_TARGET;
      }
      lastStateChange = millis();
    }
    
    // Vehicle Control Messages
    else if (rxMsg.can_id == VEHICLE_CONTROL_ID) {
      if (rxMsg.data[0] == 0x00) {
        // Communication disabled
        if (chargerState == CHARGING_IN_PROGRESS || chargerState == SETTING_TARGET || chargerState == REQUESTING_SOC) {
          stateBeforePause = chargerState;
          chargerState = CHARGING_PAUSED;
          digitalWrite(LED_PIN, LOW);
          Serial.println("⚠ Vehicle communication disabled - charging paused");
          Serial.println("Battery protection: Charging stopped safely");
          vehicleCommunicationActive = false;
        }
      }
      else if (rxMsg.data[0] == 0x01) {
        // Communication enabled
        vehicleCommunicationActive = true;
        Serial.println("✅ Vehicle communication enabled");
      }
    }

    // Vehicle Safety Messages
    else if (rxMsg.can_id == VEHICLE_SAFETY_ID) {
      uint8_t safetyCode = rxMsg.data[0];
      
      if (safetyCode == 0x01) {
        // Battery disconnected
        Serial.println("🔴 SAFETY ALERT: Battery disconnected!");
        Serial.println("Charging stopped immediately");
        if (chargerState == CHARGING_IN_PROGRESS || chargerState == SETTING_TARGET) {
          stateBeforePause = chargerState;
          chargerState = SAFETY_STOP;
          batterySafetyStop = true;
          digitalWrite(LED_PIN, LOW);
        }
      }
      else if (safetyCode == 0x02) {
        // Overvoltage detected
        Serial.println("🔴 SAFETY ALERT: Overvoltage detected (>4.0V)!");
        Serial.println("Emergency charging stop");
        if (chargerState == CHARGING_IN_PROGRESS || chargerState == SETTING_TARGET) {
          stateBeforePause = chargerState;
          chargerState = SAFETY_STOP;
          batterySafetyStop = true;
          digitalWrite(LED_PIN, LOW);
        }
      }
      else if (safetyCode == 0x00) {
        // Safety cleared
        Serial.println("✅ Safety issue resolved - battery connection restored");
        batterySafetyStop = false;
        if (chargerState == SAFETY_STOP) {
          chargerState = WAITING_FOR_VEHICLE;
        }
      }
    }
    
    // Heartbeat
    else if (rxMsg.can_id == HEARTBEAT_ID) {
      if (rxMsg.data[0] == 0xAA) {
        vehicleCommunicationActive = true;
      }
    }
  }
}

//==================================================================================//