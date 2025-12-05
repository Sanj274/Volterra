//==================================================================================//
// VEHICLE ESP32 (RX) CODE - EV Charging Station with Battery Detection
//==================================================================================//
#include <Arduino.h>
#include <WiFi.h>
#include <WebServer.h>
#include <HTTPClient.h>
#include <SPI.h>
#include <mcp2515.h>

// CAN Setup
MCP2515 mcp2515(5);

// CAN IDs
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

#define LED_PIN 2
#define BATTERY_DETECT_PIN 34  // GPIO34 - Battery presence detection (ADC1_CH6)

const char* ssid = "vivo V27";
const char* password = "sanjana#27";

// ThingSpeak settings
const char* thingSpeakServer = "http://api.thingspeak.com/update";
const char* thingSpeakAPIKey = "Z4DQ2M82A8C64FEQ";
unsigned long lastThingSpeakUpdate = 0;
const unsigned long thingSpeakInterval = 15000;

WebServer webServer(80);

// Battery variables for 3.7V Li-ion
float batteryVoltage = 3.50;
float batteryCurrent = 2.2;
int currentSoC = 30;
int targetSoC = 0;
float batteryTemperature = 26.0;

// Safety monitoring
bool batteryConnected = true;  // Tracks GPIO 34 battery connection
unsigned long lastSafetyCheck = 0;
const unsigned long safetyCheckInterval = 500; // Check every 500ms

// Cost calculation (Indian Rupees)
float costPerKWh = 8.0;  // ₹8 per kWh
float totalEnergyCost = 0.0;
float energyConsumed = 0.0; // in kWh
int startSoC = 0;

// Timing variables
unsigned long chargingStartTime = 0;
unsigned long chargingEndTime = 0;
unsigned long totalChargingTime = 0;

// Communication control
bool communicationEnabled = false;
bool previousCommState = false;
bool dataSentToThingSpeak = false;

// Charging states
enum ChargingState {
  DISCONNECTED,
  CONNECTED,
  CHARGING,
  PAUSED,
  COMPLETE,
  READY_TO_START,
  SAFETY_STOPPED
};

ChargingState chargingState = READY_TO_START;
ChargingState stateBeforePause = READY_TO_START;
unsigned long lastSoCUpdate = 0;
const unsigned long soCUpdateInterval = 2000;
unsigned long lastHeartbeat = 0;
const unsigned long heartbeatInterval = 5000;

// Function declarations
void setupWebServer();
void handleRoot();
void handleControlAPI();
void handleStatusAPI();
void sendToThingSpeak();
void sendCANMessage(uint32_t id, uint8_t* data, uint8_t len);
void processCANMessages();
void checkBatterySafety();
void calculateCost();
float readBatteryVoltage();
bool isBatteryConnected();

void setup() {
  Serial.begin(9600);
  pinMode(LED_PIN, OUTPUT);
  pinMode(BATTERY_DETECT_PIN, INPUT); // GPIO34 is input-only, no pullup needed
  digitalWrite(LED_PIN, LOW);
  
  Serial.println("=== VEHICLE ESP32 STARTED (CAN) ===");
  Serial.println("Battery Type: 3.7V Li-ion");
  Serial.println("Safety Features: Battery Disconnect Detection");
  Serial.println("GPIO 34: Battery detection pin (ADC1_CH6)");
  Serial.println("Connection: Battery+ → GPIO34 via voltage divider (10kΩ + 10kΩ)");
  Serial.println("           Battery- → GND");
  
  // Initialize CAN
  SPI.begin();
  mcp2515.reset();
  delay(100);
  
  MCP2515::ERROR result = mcp2515.setBitrate(CAN_500KBPS, MCP_8MHZ);
  if (result != MCP2515::ERROR_OK) {
    mcp2515.setBitrate(CAN_500KBPS, MCP_16MHZ);
  }
  
  mcp2515.setNormalMode();
  Serial.println("✓ CAN initialized");
  
  // Connect to WiFi
  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  
  Serial.println();
  Serial.println("WiFi connected!");
  Serial.print("IP address: ");
  Serial.println(WiFi.localIP());
  
  setupWebServer();
  
  Serial.println("Web server started at: http://" + WiFi.localIP().toString());
  Serial.println("Current SoC: " + String(currentSoC) + "%");
  Serial.println("Battery Voltage: " + String(batteryVoltage, 2) + "V");
  Serial.println("Target SoC: NOT SET");
  Serial.println("Communication: DISABLED");
  Serial.println("Battery Detection Pin (GPIO 34): Monitoring...");
  
  // Initial battery check
  batteryConnected = isBatteryConnected();
  if (batteryConnected) {
    Serial.println("✅ Battery detected on GPIO 34");
  } else {
    Serial.println("⚠ No battery detected on GPIO 34");
  }
  
  Serial.println("System ready - Set target SoC and click START...");
  Serial.println("=====================================");
}

void loop() {
  webServer.handleClient();
  processCANMessages();
  
  // Periodic safety checks
  if (millis() - lastSafetyCheck > safetyCheckInterval) {
    checkBatterySafety();
    lastSafetyCheck = millis();
  }
  
  // Check for communication state changes
  if (communicationEnabled != previousCommState) {
    if (communicationEnabled) {
      if (targetSoC <= currentSoC || targetSoC > 100 || targetSoC == 0) {
        Serial.println("ERROR: Invalid target SoC!");
        communicationEnabled = false;
        return;
      }
      
      Serial.println("System STARTED - Communication ENABLED");
      Serial.println("Target SoC: " + String(targetSoC) + "%");
      
      // Reset cost calculation
      startSoC = currentSoC;
      totalEnergyCost = 0.0;
      energyConsumed = 0.0;
      
      // Send COMM_ENABLED via CAN
      uint8_t data[1] = {1};
      sendCANMessage(VEHICLE_CONTROL_ID, data, 1);
      
      chargingState = DISCONNECTED;
      dataSentToThingSpeak = false;
      Serial.println("Ready to connect to charger...");
    } else {
      Serial.println("System STOPPED - Communication DISABLED");
      
      // Send COMM_DISABLED via CAN
      uint8_t data[1] = {0};
      sendCANMessage(VEHICLE_CONTROL_ID, data, 1);
      
      digitalWrite(LED_PIN, LOW);
      
      if (chargingState == CHARGING && chargingStartTime > 0) {
        totalChargingTime = (millis() - chargingStartTime) / 1000;
        Serial.println("Charging stopped. Time: " + String(totalChargingTime) + "s");
        Serial.println("Total Cost: ₹" + String(totalEnergyCost, 2));
      }
      
      chargingState = READY_TO_START;
    }
    previousCommState = communicationEnabled;
  }
  
  // Send heartbeat
  if (communicationEnabled && millis() - lastHeartbeat > heartbeatInterval) {
    uint8_t data[1] = {0xAA};
    sendCANMessage(HEARTBEAT_ID, data, 1);
    lastHeartbeat = millis();
  }
  
  // Update SoC during charging
  if (chargingState == CHARGING && millis() - lastSoCUpdate >= soCUpdateInterval) {
    if (currentSoC < targetSoC) {
      int increment = random(1, 6);
      currentSoC = min(currentSoC + increment, targetSoC);
      
      // Read actual voltage from ADC
      batteryVoltage = readBatteryVoltage();
      
      // Update other parameters
      batteryCurrent = 2.5 - (currentSoC / 100.0) * 0.5;
      batteryTemperature += random(-2, 5) / 10.0;
      batteryTemperature = constrain(batteryTemperature, 25.0, 28.0);
      
      // Calculate cost
      calculateCost();
      
      unsigned long elapsedTime = (millis() - chargingStartTime) / 1000;
      
      Serial.println("Charging... SoC: " + String(currentSoC) + "% | Voltage: " + 
                     String(batteryVoltage, 2) + "V | Cost: ₹" + String(totalEnergyCost, 2) +
                     " | Time: " + String(elapsedTime) + "s");
      
      // Send SoC update via CAN
      uint8_t data[2];
      data[0] = currentSoC;
      data[1] = 0x01; // Update flag
      sendCANMessage(VEHICLE_SOC_ID, data, 2);
      
      // Check if target reached
      if (currentSoC >= targetSoC) {
        chargingState = COMPLETE;
        chargingEndTime = millis();
        totalChargingTime = (chargingEndTime - chargingStartTime) / 1000;
        
        Serial.println("✅ Target reached! Final SoC: " + String(targetSoC) + "%");
        Serial.println("⚡ Final Voltage: " + String(batteryVoltage, 2) + "V");
        Serial.println("💰 Total Cost: ₹" + String(totalEnergyCost, 2));
        Serial.println("⏱ Total time: " + String(totalChargingTime) + "s");
        
        // Send TARGET_REACHED via CAN
        uint8_t targetData[2];
        targetData[0] = targetSoC;
        targetData[1] = 0xFF; // Complete flag
        sendCANMessage(VEHICLE_SOC_ID, targetData, 2);
        
        digitalWrite(LED_PIN, LOW);
        
        if (!dataSentToThingSpeak) {
          sendToThingSpeak();
          dataSentToThingSpeak = true;
          Serial.println("📊 Final data sent to ThingSpeak");
        }
      }
    }
    lastSoCUpdate = millis();
  }
  
  // WiFi check
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi disconnected. Reconnecting...");
    WiFi.begin(ssid, password);
    while (WiFi.status() != WL_CONNECTED) {
      delay(500);
      Serial.print(".");
    }
    Serial.println("\nWiFi reconnected!");
  }
  
  delay(10);
}

bool isBatteryConnected() {
  // Read ADC value from GPIO34
  int adcValue = analogRead(BATTERY_DETECT_PIN);
  
  // If battery is connected via voltage divider (10k+10k):
  // Battery voltage (3.0-4.2V) → Divider output (1.5-2.1V)
  // ADC threshold: ~1800 counts (1.45V) to detect presence
  // If ADC reads below threshold, battery is disconnected
  
  const int DISCONNECT_THRESHOLD = 600; // ~0.5V - battery disconnected
  
  return (adcValue > DISCONNECT_THRESHOLD);
}

float readBatteryVoltage() {
  // Read ADC value from voltage divider
  int adcValue = analogRead(BATTERY_DETECT_PIN);
  
  // ESP32 ADC: 0-4095 for 0-3.3V
  // Voltage divider (10k:10k) scales 0-4.2V battery to 0-2.1V at ADC
  // Formula: batteryVoltage = (adcValue / 4095.0) * 3.3 * 2.0
  float voltage = (adcValue / 4095.0) * 3.3 * 2.0;
  
  // For simulation when not connected to actual battery, use calculated value
  if (voltage < 0.5) {
    // ADC reading too low, use simulated value
    voltage = 3.0 + (currentSoC / 100.0) * 1.2;
  }
  
  return voltage;
}

void checkBatterySafety() {
  bool currentBatteryState = isBatteryConnected();
  
  // Battery disconnect detection via GPIO 34
  if (batteryConnected && !currentBatteryState) {
    // Battery was connected, now disconnected
    batteryConnected = false;
    Serial.println("🔴 BATTERY REMOVED! (GPIO 34 disconnected)");
    
    // Send safety alert via CAN
    uint8_t data[1] = {0x01}; // Disconnect code
    sendCANMessage(VEHICLE_SAFETY_ID, data, 1);
    
    // Emergency stop
    if (communicationEnabled) {
      communicationEnabled = false;
      digitalWrite(LED_PIN, LOW);
      chargingState = SAFETY_STOPPED;
      Serial.println("Communication DISABLED due to battery removal");
    }
  }
  else if (!batteryConnected && currentBatteryState) {
    // Battery reconnected
    batteryConnected = true;
    Serial.println("✅ Battery reconnected (GPIO 34 connection restored)");
    
    // Send safety clear via CAN
    uint8_t data[1] = {0x00}; // Safety cleared
    sendCANMessage(VEHICLE_SAFETY_ID, data, 1);
    
    if (chargingState == SAFETY_STOPPED) {
      chargingState = READY_TO_START;
      Serial.println("System ready to restart");
    }
  }
}

void calculateCost() {
  // Battery capacity estimate: 3.7V Li-ion (assuming 2000mAh = 7.4Wh)
  float batteryCapacityWh = 7.4; // Watt-hours
  
  // Energy consumed based on SoC increase
  float socIncrease = currentSoC - startSoC;
  energyConsumed = (socIncrease / 100.0) * batteryCapacityWh / 1000.0; // Convert to kWh
  
  // Calculate cost
  totalEnergyCost = energyConsumed * costPerKWh;
}

void sendCANMessage(uint32_t id, uint8_t* data, uint8_t len) {
  struct can_frame frame;
  frame.can_id = id;
  frame.can_dlc = len;
  for (int i = 0; i < len; i++) {
    frame.data[i] = data[i];
  }
  mcp2515.sendMessage(&frame);
}

void processCANMessages() {
  struct can_frame rxMsg;
  
  if (mcp2515.readMessage(&rxMsg) == MCP2515::ERROR_OK) {
    
    if (rxMsg.can_id == CHARGER_CONNECT_ID) {
      if (chargingState == DISCONNECTED) {
        chargingState = CONNECTED;
        Serial.println("Vehicle connected to charger");
        
        // Send CONNECTED response
        uint8_t data[1] = {0x01};
        sendCANMessage(VEHICLE_STATUS_ID, data, 1);
      }
    }
    else if (rxMsg.can_id == CHARGER_REQUEST_ID) {
      if (chargingState == CONNECTED) {
        Serial.println("Charger requesting SoC and target");
        
        // Send current SoC
        uint8_t socData[2];
        socData[0] = currentSoC;
        socData[1] = 0x00; // Current SoC flag
        sendCANMessage(VEHICLE_SOC_ID, socData, 2);
        Serial.println("Sent current SoC: " + String(currentSoC) + "%");
        
        delay(50);
        
        // Send target SoC
        uint8_t targetData[2];
        targetData[0] = targetSoC;
        targetData[1] = 0x02; // Target flag
        sendCANMessage(VEHICLE_TARGET_ID, targetData, 2);
        Serial.println("Sent target SoC: " + String(targetSoC) + "%");
      }
    }
    else if (rxMsg.can_id == CHARGER_CONFIRM_ID) {
      if (rxMsg.data[0] == targetSoC) {
        chargingState = CHARGING;
        chargingStartTime = millis();
        totalChargingTime = 0;
        startSoC = currentSoC;
        totalEnergyCost = 0.0;
        energyConsumed = 0.0;
        digitalWrite(LED_PIN, HIGH);
        
        Serial.println("Charging started to target: " + String(targetSoC) + "%");
        Serial.println("LED turned ON - GPIO 2");
        Serial.println("Cost tracking started...");
        
        // Send CHARGING_STARTED
        uint8_t data[1] = {0x03};
        sendCANMessage(VEHICLE_STATUS_ID, data, 1);
        
        lastSoCUpdate = millis();
      }
    }
    else if (rxMsg.can_id == CHARGER_COMPLETE_ID) {
      Serial.println("Charger acknowledged charging complete");
    }
  }
}

void sendToThingSpeak() {
  if (WiFi.status() == WL_CONNECTED) {
    HTTPClient http;
    
    String url = String(thingSpeakServer) + "?api_key=" + thingSpeakAPIKey;
    url += "&field1=" + String(batteryVoltage, 2);
    url += "&field2=" + String(batteryCurrent, 2);
    url += "&field3=" + String(currentSoC);
    url += "&field4=" + String(targetSoC);
    url += "&field5=" + String(batteryTemperature, 1);
    url += "&field6=" + String(communicationEnabled ? 1 : 0);
    
    int stateValue = 0;
    switch(chargingState) {
      case READY_TO_START: stateValue = 0; break;
      case DISCONNECTED: stateValue = 1; break;
      case CONNECTED: stateValue = 2; break;
      case CHARGING: stateValue = 3; break;
      case PAUSED: stateValue = 4; break;
      case COMPLETE: stateValue = 5; break;
      case SAFETY_STOPPED: stateValue = 6; break;
    }
    url += "&field7=" + String(stateValue);
    
    if (chargingState == COMPLETE && totalChargingTime > 0) {
      url += "&field8=" + String(totalChargingTime);
    }
    
    http.begin(url);
    int httpCode = http.GET();
    http.end();
  }
}

void setupWebServer() {
  webServer.on("/", HTTP_GET, handleRoot);
  webServer.on("/api/control", HTTP_POST, handleControlAPI);
  webServer.on("/api/status", HTTP_GET, handleStatusAPI);
  webServer.enableCORS(true);
  webServer.begin();
}

void handleRoot() {
  String html = F(R"rawliteral(
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>EV Charger - CAN Bus</title>
    <style>
        :root {
            --primary: #00ff88;
            --secondary: #00a8ff;
            --danger: #ff3b5c;
            --warning: #ffaa00;
            --dark-bg: #0a0f1c;
            --card-bg: rgba(16, 23, 41, 0.9);
            --text-primary: #ffffff;
            --text-secondary: #a0a8c0;
        }
        * { margin: 0; padding: 0; box-sizing: border-box; }
        body {
            font-family: 'Inter', sans-serif;
            background: var(--dark-bg);
            color: var(--text-primary);
            min-height: 100vh;
            padding: 40px 20px;
        }
        .container { max-width: 1400px; margin: 0 auto; }
        .header {
            text-align: center;
            margin-bottom: 40px;
        }
        .header h1 {
            font-size: 3rem;
            background: linear-gradient(135deg, var(--primary), var(--secondary));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            margin-bottom: 10px;
        }
        .badge {
            display: inline-block;
            padding: 8px 20px;
            background: rgba(0, 255, 136, 0.1);
            border: 1px solid var(--primary);
            border-radius: 20px;
            font-size: 0.9rem;
            margin: 5px;
        }
        .badge.danger {
            background: rgba(255, 59, 92, 0.1);
            border-color: var(--danger);
            color: var(--danger);
        }
        .status-bar {
            background: var(--card-bg);
            border: 1px solid rgba(0, 255, 136, 0.3);
            border-radius: 20px;
            padding: 30px;
            margin-bottom: 30px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 20px;
        }
        .control-buttons {
            display: flex;
            gap: 15px;
        }
        .btn {
            padding: 14px 28px;
            border: 2px solid;
            border-radius: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s;
            background: transparent;
            color: var(--text-primary);
        }
        .btn-start {
            border-color: var(--primary);
            color: var(--primary);
        }
        .btn-start:hover { background: rgba(0, 255, 136, 0.1); }
        .btn-stop {
            border-color: var(--danger);
            color: var(--danger);
        }
        .btn-stop:hover { background: rgba(255, 59, 92, 0.1); }
        .btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
        }
        .grid {
            display: grid;
            grid-template-columns: 2fr 1fr 1fr;
            gap: 30px;
        }
        .card {
            background: var(--card-bg);
            border: 1px solid rgba(0, 255, 136, 0.3);
            border-radius: 20px;
            padding: 35px;
        }
        .card-title {
            font-size: 1.5rem;
            margin-bottom: 25px;
            text-align: center;
        }
        .target-section {
            background: rgba(0, 255, 136, 0.05);
            border: 1px solid rgba(0, 255, 136, 0.3);
            border-radius: 15px;
            padding: 25px;
            margin-bottom: 30px;
        }
        .input-group {
            display: flex;
            gap: 15px;
            margin: 15px 0;
        }
        .input-group input {
            flex: 1;
            padding: 12px 18px;
            border: 2px solid rgba(0, 255, 136, 0.3);
            border-radius: 10px;
            background: rgba(16, 23, 41, 0.8);
            color: var(--text-primary);
            font-size: 1.1rem;
        }
        .input-group button {
            padding: 12px 28px;
            background: linear-gradient(135deg, var(--primary), var(--secondary));
            color: var(--dark-bg);
            border: none;
            border-radius: 10px;
            font-weight: 700;
            cursor: pointer;
        }
        .battery-display {
            text-align: center;
            margin: 30px 0;
        }
        .battery-container {
            width: 280px;
            height: 140px;
            margin: 0 auto 30px;
            position: relative;
        }
        .battery-shell {
            width: 240px;
            height: 120px;
            border: 3px solid rgba(0, 255, 136, 0.5);
            border-radius: 18px;
            background: rgba(16, 23, 41, 0.8);
            overflow: hidden;
            position: relative;
        }
        .battery-shell::after {
            content: '';
            position: absolute;
            right: -15px;
            top: 42px;
            width: 10px;
            height: 36px;
            background: rgba(0, 255, 136, 0.5);
            border-radius: 0 5px 5px 0;
        }
        .battery-fill {
            height: 100%;
            background: linear-gradient(135deg, var(--primary), var(--secondary));
            transition: width 0.8s;
        }
        .battery-percentage {
            font-size: 3.5rem;
            font-weight: 800;
            background: linear-gradient(135deg, var(--primary), var(--secondary));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }
        .metric-item {
            padding: 18px;
            margin-bottom: 15px;
            border-radius: 12px;
            background: rgba(255, 255, 255, 0.03);
            border: 1px solid rgba(0, 255, 136, 0.2);
        }
        .metric-label {
            color: var(--text-secondary);
            font-size: 0.85rem;
            margin-bottom: 5px;
        }
        .metric-value {
            font-size: 1.6rem;
            font-weight: 700;
        }
        .cost-card {
            background: linear-gradient(135deg, rgba(0, 255, 136, 0.1), rgba(0, 168, 255, 0.1));
            border: 2px solid var(--primary);
        }
        .cost-amount {
            font-size: 3rem;
            font-weight: 800;
            color: var(--primary);
            text-align: center;
            margin: 20px 0;
        }
        .safety-status {
            display: flex;
            gap: 10px;
            flex-wrap: wrap;
            margin-top: 15px;
        }
        @media (max-width: 1200px) {
            .grid { grid-template-columns: 1fr 1fr; }
        }
        @media (max-width: 768px) {
            .grid { grid-template-columns: 1fr; }
            .status-bar { flex-direction: column; text-align: center; }
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>⚡ EV Charger Station</h1>
            <p style="color: var(--text-secondary);">CAN Bus Communication with Battery Detection</p>
            <div class="badge">🔋 3.7V Li-ion</div>
            <div class="badge">🔌 CAN 500kbps</div>
            <div class="badge">🛡 GPIO 34 Detection</div>
        </div>
        
        <div class="status-bar">
            <div>
                <h2>Status: <span id="statusText" style="color: var(--primary);">Ready</span></h2>
                <div class="safety-status">
                    <div id="batteryStatus" class="badge">🔌 Battery: Checking...</div>
                </div>
            </div>
            <div class="control-buttons">
                <button id="startBtn" class="btn btn-start" onclick="startSystem()">⚡ Start</button>
                <button id="stopBtn" class="btn btn-stop" onclick="stopSystem()" disabled>⏹ Stop</button>
            </div>
        </div>

        <div class="grid">
            <div class="card">
                <h2 class="card-title">Battery Status</h2>
                
                <div class="target-section">
                    <h3 style="margin-bottom: 15px;">⚡ Set Target SoC</h3>
                    <div class="input-group">
                        <input type="number" id="targetInput" min="1" max="100" placeholder="Target %">
                        <button onclick="setTarget()">Set Target</button>
                    </div>
                    <div style="text-align: center; margin-top: 15px;">
                        <span style="color: var(--text-secondary);">CURRENT TARGET: </span>
                        <strong id="displayTarget" style="color: var(--primary); font-size: 1.3rem;">NOT SET</strong>
                    </div>
                </div>

                <div class="battery-display">
                    <div class="battery-container">
                        <div class="battery-shell">
                            <div id="batteryFill" class="battery-fill" style="width: 30%"></div>
                        </div>
                    </div>
                    <div id="batteryPct" class="battery-percentage">30%</div>
                </div>
            </div>
            
            <div class="card">
                <h2 class="card-title">Metrics</h2>
                <div class="metric-item">
                    <div class="metric-label">⚡ Voltage</div>
                    <div class="metric-value"><span id="voltage">3.50</span> V</div>
                </div>
                <div class="metric-item">
                    <div class="metric-label">🔋 Current</div>
                    <div class="metric-value"><span id="current">2.20</span> A</div>
                </div>
                <div class="metric-item">
                    <div class="metric-label">🌡 Temperature</div>
                    <div class="metric-value"><span id="temp">26.0</span>°C</div>
                </div>
                <div class="metric-item">
                    <div class="metric-label">⏱ Time</div>
                    <div class="metric-value"><span id="time">0</span>s</div>
                </div>
            </div>

            <div class="card cost-card">
                <h2 class="card-title">💰 Charging Cost</h2>
                <div style="text-align: center; margin: 20px 0;">
                    <div style="color: var(--text-secondary); font-size: 0.9rem;">Total Cost (INR)</div>
                    <div class="cost-amount">₹<span id="costAmount">0.00</span></div>
                </div>
                <div class="metric-item" style="background: rgba(0, 0, 0, 0.2);">
                    <div class="metric-label">⚡ Energy Consumed</div>
                    <div class="metric-value"><span id="energyConsumed">0.00</span> kWh</div>
                </div>
                <div class="metric-item" style="background: rgba(0, 0, 0, 0.2);">
                    <div class="metric-label">💵 Rate</div>
                    <div class="metric-value">₹8.00 /kWh</div>
                </div>
                <div class="metric-item" style="background: rgba(0, 0, 0, 0.2);">
                    <div class="metric-label">📊 SoC Gain</div>
                    <div class="metric-value"><span id="socGain">0</span>%</div>
                </div>
            </div>
        </div>
    </div>

    <script>
        let currentTarget = 0;

        async function setTarget() {
            const value = parseInt(document.getElementById('targetInput').value);
            if (isNaN(value) || value < 1 || value > 100) {
                alert('Enter valid target (1-100%)');
                return;
            }
            
            const res = await fetch('/api/control', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'set_target', value: value })
            });
            const data = await res.json();
            if (data.success) {
                currentTarget = value;
                document.getElementById('displayTarget').textContent = value + '%';
                alert('✅ Target set to ' + value + '%');
            }
        }

        async function fetchData() {
            const res = await fetch('/api/status');
            const data = await res.json();
            if (data.success) {
                document.getElementById('voltage').textContent = data.data.voltage.toFixed(2);
                document.getElementById('current').textContent = data.data.current.toFixed(2);
                document.getElementById('batteryPct').textContent = data.data.percentage + '%';
                document.getElementById('batteryFill').style.width = data.data.percentage + '%';
                document.getElementById('temp').textContent = data.data.temperature.toFixed(1);
                document.getElementById('time').textContent = data.chargingTime;
                document.getElementById('costAmount').textContent = data.cost.toFixed(2);
                document.getElementById('energyConsumed').textContent = data.energy.toFixed(4);
                document.getElementById('socGain').textContent = data.socGain;
                
                // Update battery status indicator
                const batteryStatusEl = document.getElementById('batteryStatus');
                if (data.batteryConnected) {
                    batteryStatusEl.textContent = '🔌 Battery: Connected';
                    batteryStatusEl.className = 'badge';
                } else {
                    batteryStatusEl.textContent = '🔌 Battery: REMOVED';
                    batteryStatusEl.className = 'badge danger';
                }
                
                if (data.targetSoC > 0) {
                    document.getElementById('displayTarget').textContent = data.targetSoC + '%';
                    document.getElementById('targetInput').value = data.targetSoC;
                    currentTarget = data.targetSoC;
                }
                
                const startBtn = document.getElementById('startBtn');
                const stopBtn = document.getElementById('stopBtn');
                
                if (data.communicationEnabled) {
                    startBtn.disabled = true;
                    stopBtn.disabled = false;
                    document.getElementById('statusText').textContent = data.chargingState;
                } else {
                    startBtn.disabled = false;
                    stopBtn.disabled = true;
                    document.getElementById('statusText').textContent = 'Ready';
                }
            }
        }

        async function startSystem() {
            if (currentTarget <= 0) {
                alert('⚠ Set target first!');
                return;
            }
            await fetch('/api/control', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'start_system' })
            });
            fetchData();
        }

        async function stopSystem() {
            await fetch('/api/control', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ action: 'stop_system' })
            });
            fetchData();
        }

        fetchData();
        setInterval(fetchData, 2000);
    </script>
</body>
</html>
)rawliteral");
  
  webServer.send(200, "text/html", html);
}

void handleControlAPI() {
  if (!webServer.hasArg("plain")) {
    webServer.send(400, "application/json", "{\"success\":false}");
    return;
  }
  
  String body = webServer.arg("plain");
  int actionStart = body.indexOf("\"action\":\"") + 10;
  int actionEnd = body.indexOf("\"", actionStart);
  String action = body.substring(actionStart, actionEnd);
  
  if (action == "start_system") {
    communicationEnabled = true;
  }
  else if (action == "stop_system") {
    communicationEnabled = false;
  }
  else if (action == "set_target") {
    int valueStart = body.indexOf("\"value\":") + 8;
    int valueEnd = body.indexOf("}", valueStart);
    String valueStr = body.substring(valueStart, valueEnd);
    valueStr.trim();
    int newTarget = valueStr.toInt();
    if (newTarget > 0 && newTarget <= 100) {
      targetSoC = newTarget;
      Serial.println("✅ Target SoC set to: " + String(targetSoC) + "%");
    }
  }
  
  String stateStr = "READY";
  switch(chargingState) {
    case DISCONNECTED: stateStr = "DISCONNECTED"; break;
    case CONNECTED: stateStr = "CONNECTED"; break;
    case CHARGING: stateStr = "CHARGING"; break;
    case COMPLETE: stateStr = "COMPLETE"; break;
    case SAFETY_STOPPED: stateStr = "SAFETY STOPPED"; break;
    default: stateStr = "READY"; break;
  }
  
  String response = "{\"success\":true,\"communicationEnabled\":" + 
                   String(communicationEnabled ? "true" : "false") + 
                   ",\"chargingState\":\"" + stateStr + "\"}";
  webServer.send(200, "application/json", response);
}

void handleStatusAPI() {
  String stateStr = "READY";
  switch(chargingState) {
    case DISCONNECTED: stateStr = "DISCONNECTED"; break;
    case CONNECTED: stateStr = "CONNECTED"; break;
    case CHARGING: stateStr = "CHARGING"; break;
    case COMPLETE: stateStr = "COMPLETE"; break;
    case SAFETY_STOPPED: stateStr = "SAFETY STOPPED"; break;
    default: stateStr = "READY"; break;
  }
  
  unsigned long currentTime = 0;
  if (chargingState == CHARGING && chargingStartTime > 0) {
    currentTime = (millis() - chargingStartTime) / 1000;
  } else if (chargingState == COMPLETE && totalChargingTime > 0) {
    currentTime = totalChargingTime;
  }

  int socGain = currentSoC - startSoC;
  if (socGain < 0) socGain = 0;
  
  String response = "{";
  response += "\"success\":true,";
  response += "\"data\":{";
  response += "\"voltage\":" + String(batteryVoltage, 2) + ",";
  response += "\"current\":" + String(batteryCurrent, 2) + ",";
  response += "\"percentage\":" + String(currentSoC) + ",";
  response += "\"temperature\":" + String(batteryTemperature, 1);
  response += "},";
  response += "\"communicationEnabled\":" + String(communicationEnabled ? "true" : "false") + ",";
  response += "\"chargingState\":\"" + stateStr + "\",";
  response += "\"targetSoC\":" + String(targetSoC) + ",";
  response += "\"chargingTime\":" + String(currentTime) + ",";
  response += "\"cost\":" + String(totalEnergyCost, 2) + ",";
  response += "\"energy\":" + String(energyConsumed, 4) + ",";
  response += "\"socGain\":" + String(socGain) + ",";
  response += "\"batteryConnected\":" + String(batteryConnected ? "true" : "false");
  response += "}";
  
  webServer.send(200, "application/json", response);
}