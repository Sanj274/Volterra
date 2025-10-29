"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Battery, Zap, Thermometer, Activity, Clock, Download, RefreshCw } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"
import {
  fetchLatestEVData,
  fetchThingSpeakEVData,
  importThingSpeakSession,
  getChargingStateText,
  calculateEnergyFromSoC,
  calculateCostFromEnergy,
  type ThingSpeakEVData
} from "@/lib/thingspeak"

export function ThingSpeakLive() {
  const [channelId, setChannelId] = useState("")
  const [readApiKey, setReadApiKey] = useState("")
  const [batteryCapacity, setBatteryCapacity] = useState("60")
  const [electricityRate, setElectricityRate] = useState("0.15")
  const [liveData, setLiveData] = useState<ThingSpeakEVData | null>(null)
  const [loading, setLoading] = useState(false)
  const [autoRefresh, setAutoRefresh] = useState(false)
  const [configured, setConfigured] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    // Load saved settings
    try {
      const settings = localStorage.getItem("userSettings")
      if (settings) {
        const parsed = JSON.parse(settings)
        setBatteryCapacity(parsed.defaultBatteryCapacity || "60")
        setElectricityRate(parsed.defaultElectricityRate || "0.15")
      }

      const tsConfig = localStorage.getItem("thingSpeakConfig")
      if (tsConfig) {
        const parsed = JSON.parse(tsConfig)
        setChannelId(parsed.channelId || "")
        setReadApiKey(parsed.readApiKey || "")
        if (parsed.channelId && parsed.readApiKey) {
          setConfigured(true)
        }
      }
    } catch (error) {
      console.error("Error loading settings:", error)
    }
  }, [])

  useEffect(() => {
    if (autoRefresh && configured && channelId && readApiKey) {
      const interval = setInterval(() => {
        fetchData()
      }, 15000) // Refresh every 15 seconds

      return () => clearInterval(interval)
    }
  }, [autoRefresh, configured, channelId, readApiKey])

  const fetchData = async () => {
    if (!channelId || !readApiKey) {
      toast({
        title: "Configuration Required",
        description: "Please enter Channel ID and Read API Key",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      const data = await fetchLatestEVData(channelId, readApiKey)
      
      if (data) {
        setLiveData(data)
        setConfigured(true)
        toast({
          title: "Data Fetched",
          description: `SoC: ${data.currentSoC}%, State: ${getChargingStateText(data.chargingState)}`,
        })
      } else {
        toast({
          title: "No Data",
          description: "No data available from ThingSpeak channel",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error fetching data:", error)
      toast({
        title: "Error",
        description: "Failed to fetch data from ThingSpeak",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleImportSession = async () => {
    if (!channelId || !readApiKey) {
      toast({
        title: "Configuration Required",
        description: "Please enter Channel ID and Read API Key first",
        variant: "destructive",
      })
      return
    }

    const capacity = Number.parseFloat(batteryCapacity)
    const rate = Number.parseFloat(electricityRate)

    if (Number.isNaN(capacity) || Number.isNaN(rate)) {
      toast({
        title: "Invalid Input",
        description: "Please enter valid battery capacity and electricity rate",
        variant: "destructive",
      })
      return
    }

    setLoading(true)
    try {
      const result = await importThingSpeakSession(channelId, readApiKey, capacity, rate)
      
      if (result.success) {
        toast({
          title: "✅ Session Imported!",
          description: result.message,
        })
      } else {
        toast({
          title: "Import Failed",
          description: result.message,
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Error importing session:", error)
      toast({
        title: "Error",
        description: "Failed to import session",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours}h ${minutes}m ${secs}s`
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="grid gap-6">
        {/* Header */}
        <div className="mb-2">
          <h1 className="text-4xl md:text-5xl font-bold gradient-text mb-2">🔌 ESP32 Live Data</h1>
          <p className="text-muted-foreground text-lg">Real-time data from your EV charging hardware</p>
        </div>

        {/* Configuration Card */}
        <Card className="p-6 border-border/50 shadow-lg">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>⚙️</span>
            ThingSpeak Configuration
          </h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-2">Channel ID</label>
              <Input
                type="text"
                placeholder="Enter ThingSpeak Channel ID"
                value={channelId}
                onChange={(e) => setChannelId(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Read API Key</label>
              <Input
                type="password"
                placeholder="Enter Read API Key"
                value={readApiKey}
                onChange={(e) => setReadApiKey(e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Battery Capacity (kWh)</label>
              <Input
                type="number"
                placeholder="e.g., 60"
                value={batteryCapacity}
                onChange={(e) => setBatteryCapacity(e.target.value)}
                step="0.1"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">Electricity Rate ($/kWh)</label>
              <Input
                type="number"
                placeholder="e.g., 0.15"
                value={electricityRate}
                onChange={(e) => setElectricityRate(e.target.value)}
                step="0.01"
              />
            </div>
          </div>

          <div className="flex gap-3 flex-wrap">
            <Button onClick={fetchData} disabled={loading} className="bg-primary">
              <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              {loading ? 'Fetching...' : 'Fetch Data'}
            </Button>
            
            <Button 
              onClick={() => setAutoRefresh(!autoRefresh)} 
              variant={autoRefresh ? "default" : "outline"}
              className={autoRefresh ? "bg-green-600" : ""}
            >
              {autoRefresh ? "🟢 Auto-Refresh ON" : "⚪ Auto-Refresh OFF"}
            </Button>

            <Button onClick={handleImportSession} disabled={loading} variant="outline" className="bg-transparent">
              <Download className="w-4 h-4 mr-2" />
              Import Last Session
            </Button>
          </div>

          {configured && (
            <div className="mt-4 p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-sm text-green-700 dark:text-green-400">
              ✅ Connected to ThingSpeak - Auto-refresh every 15 seconds when enabled
            </div>
          )}
        </Card>

        {/* Live Data Display */}
        {liveData && (
          <>
            {/* Status Card */}
            <Card className={`p-6 border-2 ${
              liveData.chargingState === 3 ? 'bg-green-500/10 border-green-500/20' : 
              liveData.chargingState === 5 ? 'bg-blue-500/10 border-blue-500/20' : 
              'bg-primary/10 border-primary/20'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <Activity className="w-8 h-8 text-primary" />
                  <div>
                    <h3 className="text-2xl font-bold">{getChargingStateText(liveData.chargingState)}</h3>
                    <p className="text-sm opacity-80">System Status: {liveData.systemStatus ? 'Active' : 'Standby'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-4xl font-bold">{liveData.currentSoC}%</div>
                  <p className="text-sm opacity-80">State of Charge</p>
                </div>
              </div>
            </Card>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-5 bg-gradient-to-br from-yellow-500/10 to-yellow-600/5 border-yellow-500/20 hover:shadow-lg transition-smooth">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-yellow-500/20 flex items-center justify-center">
                    <Zap className="w-5 h-5 text-yellow-600 dark:text-yellow-400" />
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Voltage</div>
                </div>
                <div className="text-3xl font-bold text-yellow-600 dark:text-yellow-400">
                  {liveData.batteryVoltage.toFixed(2)}
                </div>
                <div className="text-xs text-muted-foreground mt-1">Volts</div>
              </Card>

              <Card className="p-5 bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20 hover:shadow-lg transition-smooth">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                    <Activity className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Current</div>
                </div>
                <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                  {liveData.batteryCurrent.toFixed(2)}
                </div>
                <div className="text-xs text-muted-foreground mt-1">Amps</div>
              </Card>

              <Card className="p-5 bg-gradient-to-br from-red-500/10 to-red-600/5 border-red-500/20 hover:shadow-lg transition-smooth">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-red-500/20 flex items-center justify-center">
                    <Thermometer className="w-5 h-5 text-red-600 dark:text-red-400" />
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Temperature</div>
                </div>
                <div className="text-3xl font-bold text-red-600 dark:text-red-400">
                  {liveData.batteryTemperature.toFixed(1)}
                </div>
                <div className="text-xs text-muted-foreground mt-1">°C</div>
              </Card>

              <Card className="p-5 bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20 hover:shadow-lg transition-smooth">
                <div className="flex items-center gap-3 mb-2">
                  <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                    <Clock className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                  </div>
                  <div className="text-sm text-muted-foreground font-medium">Charging Time</div>
                </div>
                <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                  {formatTime(liveData.chargingTime)}
                </div>
              </Card>
            </div>

            {/* Detailed Info Card */}
            <Card className="p-6 border-border/50 shadow-lg">
              <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                <Battery className="w-5 h-5" />
                Battery Details
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="text-sm text-muted-foreground mb-1">Current SoC</div>
                  <div className="text-2xl font-bold">{liveData.currentSoC}%</div>
                </div>
                
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="text-sm text-muted-foreground mb-1">Target SoC</div>
                  <div className="text-2xl font-bold">{liveData.targetSoC}%</div>
                </div>
                
                <div className="p-4 bg-muted/50 rounded-lg">
                  <div className="text-sm text-muted-foreground mb-1">Charge Cycles</div>
                  <div className="text-2xl font-bold">{liveData.chargeCycles}</div>
                </div>
              </div>

              {/* Cost Calculation */}
              {liveData.targetSoC > 0 && (
                <div className="mt-6 p-4 bg-primary/10 border border-primary/20 rounded-lg">
                  <h3 className="font-semibold mb-3">💰 Estimated Cost Calculation</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Energy to Target</div>
                      <div className="font-bold">
                        {calculateEnergyFromSoC(
                          liveData.currentSoC,
                          liveData.targetSoC,
                          Number.parseFloat(batteryCapacity)
                        ).toFixed(2)} kWh
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Estimated Cost</div>
                      <div className="font-bold text-primary">
                        ${calculateCostFromEnergy(
                          calculateEnergyFromSoC(
                            liveData.currentSoC,
                            liveData.targetSoC,
                            Number.parseFloat(batteryCapacity)
                          ),
                          Number.parseFloat(electricityRate)
                        ).toFixed(2)}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Progress</div>
                      <div className="font-bold">
                        {liveData.targetSoC > 0 
                          ? ((liveData.currentSoC / liveData.targetSoC) * 100).toFixed(0) 
                          : 0}%
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Time Elapsed</div>
                      <div className="font-bold">{formatTime(liveData.chargingTime)}</div>
                    </div>
                  </div>
                </div>
              )}

              {/* Progress Bar */}
              {liveData.targetSoC > 0 && (
                <div className="mt-4">
                  <div className="flex justify-between mb-2 text-sm">
                    <span>{liveData.currentSoC}% Current</span>
                    <span>{liveData.targetSoC}% Target</span>
                  </div>
                  <div className="w-full h-4 bg-muted rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
                      style={{ width: `${(liveData.currentSoC / liveData.targetSoC) * 100}%` }}
                    />
                  </div>
                </div>
              )}

              <div className="mt-4 text-xs text-muted-foreground">
                Last updated: {new Date(liveData.timestamp).toLocaleString()} • Feed #{liveData.feedId}
              </div>
            </Card>
          </>
        )}

        {!liveData && !loading && (
          <Card className="p-12 text-center border-border/50">
            <div className="text-6xl mb-4">📡</div>
            <h3 className="text-xl font-bold mb-2">No Data Yet</h3>
            <p className="text-muted-foreground mb-4">
              Enter your ThingSpeak Channel ID and API Key above, then click "Fetch Data" to see live charging data from your ESP32
            </p>
            <div className="mt-6 p-4 bg-muted/50 rounded-lg text-left text-sm">
              <p className="font-semibold mb-2">📋 Expected Data Fields:</p>
              <ul className="space-y-1 text-muted-foreground">
                <li>• Field 1: Battery Voltage (V)</li>
                <li>• Field 2: Battery Current (A)</li>
                <li>• Field 3: Current State of Charge (%)</li>
                <li>• Field 4: Target State of Charge (%)</li>
                <li>• Field 5: Battery Temperature (°C)</li>
                <li>• Field 6: Charge Cycles</li>
                <li>• Field 7: System Status</li>
                <li>• Field 8: Charging State</li>
                <li>• Field 9: Charging Time (seconds)</li>
              </ul>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}

