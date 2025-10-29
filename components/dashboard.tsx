"use client"

import { useEffect, useState, useRef } from "react"
import { fetchThingSpeakData, getThingSpeakConfig, isThingSpeakConfigured } from "@/lib/thingspeak"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/components/ui/use-toast"
import { EvCarIcon } from "@/components/ev-car-icon"
import { CarVisual } from "@/components/car-visual"

interface LiveSession {
  isActive: boolean
  startMeterReading: number
  currentMeterReading: number
  startTime: Date
  electricityRate: number
  batteryCapacity: number
}

export function Dashboard() {
  const [session, setSession] = useState<LiveSession | null>(null)
  const [electricityRate, setElectricityRate] = useState("0.15")
  const [batteryCapacity, setBatteryCapacity] = useState("60")
  const [elapsedTime, setElapsedTime] = useState(0)
  const [thingSpeakEnabled, setThingSpeakEnabled] = useState(false)
  const [thingSpeakLoading, setThingSpeakLoading] = useState(false)
  const [thingSpeakError, setThingSpeakError] = useState<string | null>(null)
  const fetchIntervalRef = useRef<NodeJS.Timeout | null>(null)
  const { toast } = useToast()

  useEffect(() => {
    const settings = localStorage.getItem("userSettings")
    if (settings) {
      try {
        const parsed = JSON.parse(settings)
        setElectricityRate(parsed.defaultElectricityRate || "0.15")
        setBatteryCapacity(parsed.defaultBatteryCapacity || "60")
      } catch (error) {
        console.error("Error parsing settings:", error)
      }
    }

    setThingSpeakEnabled(isThingSpeakConfigured())
  }, [])

  useEffect(() => {
    if (!session?.isActive) return

    const interval = setInterval(() => {
      setElapsedTime((prev) => prev + 1)
    }, 1000)

    return () => clearInterval(interval)
  }, [session?.isActive])

  useEffect(() => {
    if (!session?.isActive || !thingSpeakEnabled) {
      if (fetchIntervalRef.current) {
        clearInterval(fetchIntervalRef.current)
        fetchIntervalRef.current = null
      }
      return
    }

    const fetchData = async () => {
      setThingSpeakLoading(true)
      const config = getThingSpeakConfig()
      if (config) {
        const data = await fetchThingSpeakData(config)
        if (data) {
          setSession((prev) => (prev ? { ...prev, currentMeterReading: data.meterReading } : prev))
          setThingSpeakError(null)
        } else {
          setThingSpeakError("Failed to fetch meter data from ThingSpeak")
        }
      }
      setThingSpeakLoading(false)
    }

    // Fetch immediately
    fetchData()

    // Then fetch every 15 seconds
    fetchIntervalRef.current = setInterval(fetchData, 15000)

    return () => {
      if (fetchIntervalRef.current) {
        clearInterval(fetchIntervalRef.current)
        fetchIntervalRef.current = null
      }
    }
  }, [session?.isActive, thingSpeakEnabled])

  const startSession = () => {
    const rate = Number.parseFloat(electricityRate)
    const capacity = Number.parseFloat(batteryCapacity)

    if (!electricityRate || !batteryCapacity) {
      toast({
        title: "Missing Fields",
        description: "Please fill in all required fields",
        variant: "destructive",
      })
      return
    }

    if (Number.isNaN(rate) || Number.isNaN(capacity)) {
      toast({
        title: "Invalid Input",
        description: "Please enter valid numbers",
        variant: "destructive",
      })
      return
    }

    if (rate <= 0 || capacity <= 0) {
      toast({
        title: "Invalid Values",
        description: "Please enter valid positive numbers",
        variant: "destructive",
      })
      return
    }

    // Get current meter reading from settings or use 0
    let currentMeter = 0
    try {
      const settings = localStorage.getItem("userSettings")
      if (settings) {
        const parsed = JSON.parse(settings)
        // You might want to store last meter reading
        currentMeter = 0 // Start at 0 or prompt user
      }
    } catch (error) {
      console.error("Error getting meter reading:", error)
    }

    setSession({
      isActive: true,
      startMeterReading: currentMeter,
      currentMeterReading: currentMeter,
      startTime: new Date(),
      electricityRate: rate,
      batteryCapacity: capacity,
    })
    setElapsedTime(0)
    setThingSpeakError(null)
    toast({
      title: "Session Started",
      description: "Your charging session has begun. Enter meter readings to track usage.",
    })
  }

  const pauseSession = () => {
    if (session) {
      setSession({ ...session, isActive: false })
      toast({
        title: "Session Paused",
        description: "Your charging session is paused",
      })
    }
  }

  const resumeSession = () => {
    if (session) {
      setSession({ ...session, isActive: true })
      toast({
        title: "Session Resumed",
        description: "Your charging session has resumed",
      })
    }
  }

  const endSession = () => {
    if (session) {
      const energyUsed = session.currentMeterReading - session.startMeterReading

      if (energyUsed < 0) {
        toast({
          title: "Invalid Meter Readings",
          description: "End meter must be greater than start meter",
          variant: "destructive",
        })
        return
      }

      if (energyUsed === 0) {
        toast({
          title: "No Energy Used",
          description: "Please enter a current meter reading greater than the start reading (0 kWh)",
          variant: "destructive",
        })
        return
      }

      const cost = energyUsed * session.electricityRate

      try {
        const history = JSON.parse(localStorage.getItem("chargingHistory") || "[]")
        const newSession = {
          startMeterReading: session.startMeterReading,
          endMeterReading: session.currentMeterReading,
          energyUsed,
          cost,
          duration: elapsedTime,
          timestamp: new Date().toISOString(),
        }
        history.push(newSession)

        localStorage.setItem("chargingHistory", JSON.stringify(history))
        
        // Check for achievements
        const totalSessions = history.length
        const hours = Math.floor(elapsedTime / 3600)
        
        let achievementMessage = ""
        if (energyUsed >= 50) {
          achievementMessage = "🔋 Full Charge! You charged over 50 kWh in this session!"
        } else if (hours >= 6) {
          achievementMessage = "⏰ Marathon Session! Over 6 hours of charging!"
        } else if (cost < 5 && energyUsed > 20) {
          achievementMessage = "💚 Efficient Charging! Great cost per kWh ratio!"
        }
        
        toast({
          title: achievementMessage || "Session Ended",
          description: achievementMessage ? "Session saved to history!" : "Your charging session has been saved to history",
        })
        
        setSession(null)
        setElapsedTime(0)
        setThingSpeakError(null)
      } catch (error) {
        console.error("Error saving session:", error)
        toast({
          title: "Error",
          description: "Failed to save session. Please try again.",
          variant: "destructive",
        })
      }
    }
  }

  const updateMeterReading = (value: string) => {
    if (session) {
      const reading = Number.parseFloat(value)
      if (!Number.isNaN(reading) && reading >= 0) {
        setSession({ ...session, currentMeterReading: reading })
      }
    }
  }

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`
  }

  const energyUsed = session ? session.currentMeterReading - session.startMeterReading : 0
  const currentCost = energyUsed * (session?.electricityRate || 0)

  return (
    <div className="max-w-5xl mx-auto">
      <div className="grid gap-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-5 mb-4">
            <div className="relative">
              <EvCarIcon className="w-20 h-20 md:w-24 md:h-24" variant={session?.isActive ? "charging" : "default"} />
              {session?.isActive && (
                <div className="absolute -top-1 -right-1 w-4 h-4 bg-primary rounded-full charging-pulse" />
              )}
            </div>
            <div className="flex-1">
              <h1 className="heading-gradient heading-glow text-4xl md:text-5xl mb-2">Live Dashboard</h1>
              <p className="text-muted-foreground text-base md:text-lg flex items-center gap-2 flex-wrap">
                <span>Monitor your charging session in real-time</span>
                {thingSpeakEnabled && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-secondary/20 text-secondary text-xs font-semibold rounded-full neon-border-cyan">
                    <span className="w-1.5 h-1.5 bg-secondary rounded-full animate-pulse" />
                    ThingSpeak Connected
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>

        {/* Car Visual Decoration */}
        {!session && (
          <div className="relative overflow-hidden rounded-2xl glass-effect border border-secondary/20 p-8">
            <div className="absolute inset-0 bg-gradient-to-br from-secondary/10 via-accent/10 to-primary/10" />
            <CarVisual variant="charging-station" className="w-full h-48 md:h-64 opacity-60" />
          </div>
        )}

        {/* Setup Card */}
        {!session && (
          <Card className="p-8 md:p-10 glass-effect-strong hover-lift glow-primary">
            <h2 className="text-2xl md:text-3xl font-bold mb-8 flex items-center gap-2 gradient-text-pink">
              <span className="text-3xl">⚡</span>
              Start New Charging Session
            </h2>

            <div className="grid gap-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                    <span>📈</span>
                    Electricity Rate (₹/kWh)
                  </label>
                  <Input
                    type="number"
                    placeholder="e.g., 0.15"
                    value={electricityRate}
                    onChange={(e) => setElectricityRate(e.target.value)}
                    step="0.01"
                    min="0.01"
                    className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                    <span>🔋</span>
                    Battery Capacity (kWh)
                  </label>
                  <Input
                    type="number"
                    placeholder="e.g., 60"
                    value={batteryCapacity}
                    onChange={(e) => setBatteryCapacity(e.target.value)}
                    step="1"
                    min="1"
                    className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
                  />
                </div>
              </div>

              <Button
                onClick={startSession}
                className="w-full h-12 gradient-purple-pink hover:opacity-90 text-white font-semibold transition-smooth text-base glow-pink hover-glow"
                size="lg"
              >
                ▶️ Start Charging Session
              </Button>
            </div>
          </Card>
        )}

        {/* Active Charging Car Visual */}
        {session && session.isActive && (
          <div className="relative overflow-hidden rounded-2xl glass-effect border border-primary/30 p-8 glow-primary">
            <div className="absolute inset-0 bg-gradient-to-br from-primary/10 via-accent/10 to-secondary/10 animate-pulse" />
            <div className="relative z-10 flex items-center justify-center gap-8">
              <CarVisual variant="top-view" className="w-32 h-48 md:w-40 md:h-56" />
              <div className="flex flex-col gap-2">
                <div className="text-lg md:text-xl font-bold gradient-text">Charging in Progress</div>
                <div className="text-sm text-muted-foreground">Energy flowing to your vehicle</div>
              </div>
            </div>
          </div>
        )}

        {/* Active Session Card */}
        {session && (
          <Card className="p-8 md:p-10 glass-effect-strong border-primary/30 animate-in fade-in slide-in-from-bottom-4 duration-300 glow-primary">
            <div className="flex items-center justify-between mb-8">
              <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-2 gradient-text">
                <span className="animate-pulse text-3xl">⚡</span>
                Live Charging Session
              </h2>
              <div className="px-4 py-2 neon-border rounded-lg charging-pulse">
                <span className="text-sm font-semibold text-primary">Active</span>
              </div>
            </div>

            <div className="grid gap-6">
              {/* ThingSpeak Error Alert */}
              {thingSpeakError && (
                <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg flex items-start gap-3">
                  <span className="text-xl flex-shrink-0">⚠️</span>
                  <div>
                    <p className="text-sm font-medium text-yellow-800 dark:text-yellow-300">{thingSpeakError}</p>
                    <p className="text-xs text-yellow-700 dark:text-yellow-400 mt-1">
                      You can manually enter meter readings below
                    </p>
                  </div>
                </div>
              )}

              {/* Meter Input */}
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                  <span>📊</span>
                  Current Meter Reading (kWh)
                  {thingSpeakLoading && <span className="text-xs text-muted-foreground">(updating...)</span>}
                </label>
                <Input
                  type="number"
                  placeholder="Enter current meter reading"
                  value={session.currentMeterReading || ""}
                  onChange={(e) => updateMeterReading(e.target.value)}
                  step="0.01"
                  min="0"
                  className="h-12 text-lg bg-input border-border/50 focus:border-primary transition-smooth font-semibold"
                />
              </div>

              {/* Live Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="stat-card border-primary/30 hover:glow-primary relative overflow-hidden">
                  <div className="energy-flow absolute inset-0 opacity-50" />
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 text-xs md:text-sm text-muted-foreground mb-2 font-medium">
                      <span className="text-base">⏱️</span>
                      Elapsed Time
                    </div>
                    <div className="text-2xl md:text-3xl font-bold gradient-text-pink font-mono tracking-tight">{formatTime(elapsedTime)}</div>
                  </div>
                </div>

                <div className="stat-card border-secondary/30 hover:glow-secondary relative overflow-hidden">
                  <div className="energy-flow absolute inset-0 opacity-50" />
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 text-xs md:text-sm text-muted-foreground mb-2 font-medium">
                      <span className="text-base">⚡</span>
                      Energy Used
                    </div>
                    <div className="text-2xl md:text-3xl font-bold gradient-text-cyan tracking-tight">{energyUsed.toFixed(2)}</div>
                    <div className="text-xs text-muted-foreground mt-1 font-semibold">kWh</div>
                  </div>
                </div>

                <div className="stat-card border-accent/30 hover:glow-accent relative overflow-hidden">
                  <div className="energy-flow absolute inset-0 opacity-50" />
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 text-xs md:text-sm text-muted-foreground mb-2 font-medium">
                      <span className="text-base">💰</span>
                      Current Cost
                    </div>
                    <div className="text-2xl md:text-3xl font-bold text-accent tracking-tight">₹{currentCost.toFixed(2)}</div>
                  </div>
                </div>

                <div className="stat-card border-primary/30 hover:glow-primary relative overflow-hidden">
                  <div className="energy-flow absolute inset-0 opacity-50" />
                  <div className="relative z-10">
                    <div className="flex items-center gap-2 text-xs md:text-sm text-muted-foreground mb-2 font-medium">
                      <span className="text-base">📈</span>
                      Rate
                    </div>
                    <div className="text-2xl md:text-3xl font-bold gradient-text-pink tracking-tight">
                      ₹{session.electricityRate.toFixed(3)}
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 font-semibold">/kWh</div>
                  </div>
                </div>
              </div>

              {/* Control Buttons */}
              <div className="flex flex-col sm:flex-row gap-3 pt-4">
                {session.isActive ? (
                  <Button
                    onClick={pauseSession}
                    className="flex-1 h-11 bg-yellow-500 hover:bg-yellow-600 text-white font-semibold transition-smooth"
                    size="lg"
                  >
                    ⏸️ Pause Session
                  </Button>
                ) : (
                  <Button
                    onClick={resumeSession}
                    className="flex-1 h-11 bg-green-500 hover:bg-green-600 text-white font-semibold transition-smooth"
                    size="lg"
                  >
                    ▶️ Resume Session
                  </Button>
                )}

                <Button
                  onClick={endSession}
                  className="flex-1 h-11 bg-destructive hover:bg-destructive/90 text-destructive-foreground font-semibold transition-smooth"
                  size="lg"
                >
                  ⏹️ End Session
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>
    </div>
  )
}
