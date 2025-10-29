"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/components/ui/use-toast"
import { EvCarIcon } from "@/components/ev-car-icon"
import { CarVisual } from "@/components/car-visual"

interface CalculationResult {
  totalCost: number
  costPerKwh: number
  totalKwh: number
  chargingTime: number
  newMeterReading: number
}

export function Calculator() {
  const [meterReading, setMeterReading] = useState("")
  const [electricityRate, setElectricityRate] = useState("0.15")
  const [batteryCapacity, setBatteryCapacity] = useState("60")
  const [chargePercentage, setChargePercentage] = useState("80")
  const [result, setResult] = useState<CalculationResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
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
  }, [])

  const handleCalculate = async () => {
    setIsLoading(true)
    try {
      const meter = Number.parseFloat(meterReading)
      const rate = Number.parseFloat(electricityRate)
      const capacity = Number.parseFloat(batteryCapacity)
      const percentage = Number.parseFloat(chargePercentage)

      if (!meterReading || !electricityRate || !batteryCapacity || !chargePercentage) {
        toast({
          title: "Missing Fields",
          description: "Please fill in all fields",
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      if (Number.isNaN(meter) || Number.isNaN(rate) || Number.isNaN(capacity) || Number.isNaN(percentage)) {
        toast({
          title: "Invalid Input",
          description: "Please enter valid numbers",
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      if (meter < 0 || rate <= 0 || capacity <= 0 || percentage <= 0 || percentage > 100) {
        toast({
          title: "Invalid Values",
          description: "Please enter valid positive numbers. Charge percentage must be between 1-100%",
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      // Simulate API call
      await new Promise((resolve) => setTimeout(resolve, 300))

      // Formula: Energy Used (kWh) = Battery Capacity (kWh) × (Charge Percentage / 100)
      const totalKwh = (capacity * percentage) / 100
      
      // Formula: Total Cost (₹) = Energy Used (kWh) × Electricity Rate (₹/kWh)
      const totalCost = totalKwh * rate
      
      // Formula: New Meter Reading = Current Meter Reading (kWh) + Energy Used (kWh)
      const newMeterReading = meter + totalKwh

      let chargerPower = 7
      try {
        const settings = localStorage.getItem("userSettings")
        if (settings) {
          const parsed = JSON.parse(settings)
          chargerPower = Number.parseFloat(parsed.chargerPower) || 7
        }
      } catch (error) {
        console.error("Error parsing charger power:", error)
      }

      // Formula: Charging Time (hours) = Energy Used (kWh) / Charging Power (kW)
      const chargingTime = totalKwh / chargerPower

      setResult({
        totalCost,
        costPerKwh: rate,
        totalKwh,
        chargingTime,
        newMeterReading,
      })
    } catch (error) {
      console.error("Calculation error:", error)
      toast({
        title: "Calculation Error",
        description: "An error occurred during calculation. Please try again.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleSaveSession = () => {
    if (!result) {
      toast({
        title: "No Calculation",
        description: "Please calculate the cost first before saving",
        variant: "destructive",
      })
      return
    }

    if (!meterReading) {
      toast({
        title: "Missing Meter Reading",
        description: "Please enter a meter reading",
        variant: "destructive",
      })
      return
    }

    try {
      const history = JSON.parse(localStorage.getItem("chargingHistory") || "[]")
      
      // Convert meter reading to number for calculations
      const startMeter = Number.parseFloat(meterReading) || 0
      const endMeter = startMeter + (result?.totalKwh || 0)
      
      const newSession = {
        startMeterReading: startMeter,
        endMeterReading: endMeter,
        energyUsed: result?.totalKwh || 0,
        cost: result?.totalCost || 0,
        duration: (result?.chargingTime || 0) * 3600, // Convert hours to seconds
        timestamp: new Date().toISOString(),
      }
      
      history.push(newSession)
      localStorage.setItem("chargingHistory", JSON.stringify(history))
      
      // Check for milestones
      const totalSessions = history.length
      const totalEnergy = history.reduce((sum: number, s: any) => sum + (s.energyUsed || 0), 0)
      const totalCost = history.reduce((sum: number, s: any) => sum + (s.cost || 0), 0)
      
      let milestoneMessage = ""
      if (totalSessions === 1) {
        milestoneMessage = "🎉 First charging session! Welcome to the EV family!"
      } else if (totalSessions === 10) {
        milestoneMessage = "🏆 Milestone: 10 charging sessions completed!"
      } else if (totalSessions === 50) {
        milestoneMessage = "🌟 Amazing! 50 charging sessions!"
      } else if (totalSessions === 100) {
        milestoneMessage = "💎 Century! 100 charging sessions achieved!"
      } else if (Math.floor(totalEnergy / 100) > Math.floor((totalEnergy - (result?.totalKwh || 0)) / 100)) {
        milestoneMessage = `⚡ Energy Milestone: ${Math.floor(totalEnergy / 100) * 100} kWh total charged!`
      } else if (Math.floor(totalCost / 100) > Math.floor((totalCost - (result?.totalCost || 0)) / 100)) {
        milestoneMessage = `💰 Spending Milestone: ₹${Math.floor(totalCost / 100) * 100} total spent!`
      }
      
      toast({
        title: milestoneMessage || "Success",
        description: milestoneMessage ? "Session saved to history!" : "Session saved to history!",
      })
      
      setMeterReading("")
      setResult(null)
    } catch (error) {
      console.error("Error saving session:", error)
      toast({
        title: "Error",
        description: "Failed to save session. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid gap-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-5 mb-4">
            <div className="relative">
              <EvCarIcon className="w-20 h-20 md:w-24 md:h-24" variant="outline" />
              <div className="absolute -bottom-1 -right-1 w-6 h-6 bg-secondary/20 backdrop-blur-sm rounded-full flex items-center justify-center border border-secondary/30">
                <span className="text-xs">⚡</span>
              </div>
            </div>
            <div className="flex-1">
              <h1 className="heading-gradient heading-glow text-4xl md:text-5xl mb-2">Charging Calculator</h1>
              <p className="text-muted-foreground text-base md:text-lg">Calculate your EV charging costs instantly</p>
            </div>
          </div>
        </div>

        {/* Input Card */}
        <Card className="p-8 md:p-10 glass-effect-strong hover-lift glow-accent">
          <div className="grid gap-6">
            {/* Meter Reading */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                <span>📊</span>
                Current Meter Reading (kWh)
              </label>
              <Input
                type="number"
                placeholder="e.g., 1234.56"
                value={meterReading}
                onChange={(e) => setMeterReading(e.target.value)}
                min="0"
                step="0.01"
                className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
                disabled={isLoading}
              />
            </div>

            {/* Grid for Rate and Capacity */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                  <span>💰</span>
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
                  disabled={isLoading}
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
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Charge Percentage Slider */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <span>⚡</span>
                  Charge to {chargePercentage}%
                </label>
                <span className="text-lg font-bold text-primary">{chargePercentage}%</span>
              </div>
              <input
                type="range"
                min="10"
                max="100"
                step="5"
                value={chargePercentage}
                onChange={(e) => setChargePercentage(e.target.value)}
                className="w-full h-3 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                disabled={isLoading}
              />
              <div className="text-xs text-muted-foreground mt-2">
                Adjust the slider to set your desired charge level
              </div>
            </div>

            {/* Calculate Button */}
            <Button
              onClick={handleCalculate}
              disabled={isLoading}
              className="w-full h-12 gradient-cyan-purple hover:opacity-90 text-white font-semibold transition-smooth text-base disabled:opacity-50 glow-cyan hover-glow"
              size="lg"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  Calculating...
                </div>
              ) : (
                "⚡ Calculate Cost"
              )}
            </Button>
          </div>
        </Card>

        {/* Car Visual Between Input and Results */}
        {result && (
          <div className="relative overflow-hidden rounded-2xl glass-effect border border-secondary/20 p-6">
            <div className="absolute inset-0 bg-gradient-to-br from-secondary/10 via-accent/10 to-primary/10" />
            <div className="relative z-10 grid md:grid-cols-2 gap-8 items-center">
              <CarVisual variant="side-view" className="w-full h-32 md:h-40" />
              <div className="text-center md:text-left">
                <div className="text-2xl md:text-3xl font-bold gradient-text mb-2">Calculation Complete!</div>
                <div className="text-sm text-muted-foreground">Your charging cost breakdown is ready</div>
              </div>
            </div>
          </div>
        )}

        {/* Results Card */}
        {result && (
          <Card className="p-8 md:p-10 glass-effect-strong border-secondary/30 animate-in fade-in slide-in-from-bottom-4 duration-300 glow-secondary">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-2xl md:text-3xl font-bold flex items-center gap-3 heading-gradient">
                <span className="text-3xl">📊</span>
                Charging Summary
              </h3>
              <EvCarIcon className="w-16 h-16 md:w-20 md:h-20 opacity-60" variant="charging" />
            </div>

            {/* Results Grid */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
              <div className="stat-card border-primary/30 hover:glow-primary relative overflow-hidden">
                <div className="energy-flow absolute inset-0 opacity-50" />
                <div className="relative z-10">
                  <div className="text-xs md:text-sm text-muted-foreground mb-2 font-medium">Total Cost</div>
                  <div className="text-2xl md:text-3xl font-bold gradient-text-pink tracking-tight">₹{result.totalCost.toFixed(2)}</div>
                </div>
              </div>

              <div className="stat-card border-secondary/30 hover:glow-secondary relative overflow-hidden">
                <div className="energy-flow absolute inset-0 opacity-50" />
                <div className="relative z-10">
                  <div className="text-xs md:text-sm text-muted-foreground mb-2 font-medium">Energy Used</div>
                  <div className="text-2xl md:text-3xl font-bold gradient-text-cyan tracking-tight">{result.totalKwh.toFixed(2)}</div>
                  <div className="text-xs text-muted-foreground mt-1 font-semibold">kWh</div>
                </div>
              </div>

              <div className="stat-card border-accent/30 hover:glow-accent relative overflow-hidden">
                <div className="energy-flow absolute inset-0 opacity-50" />
                <div className="relative z-10">
                  <div className="text-xs md:text-sm text-muted-foreground mb-2 font-medium">Cost per kWh</div>
                  <div className="text-2xl md:text-3xl font-bold text-accent tracking-tight">₹{result.costPerKwh.toFixed(3)}</div>
                </div>
              </div>

              <div className="stat-card border-primary/30 hover:glow-primary relative overflow-hidden">
                <div className="energy-flow absolute inset-0 opacity-50" />
                <div className="relative z-10">
                  <div className="text-xs md:text-sm text-muted-foreground mb-2 font-medium">Charging Time</div>
                  <div className="text-2xl md:text-3xl font-bold gradient-text-pink tracking-tight">{result.chargingTime.toFixed(1)}</div>
                  <div className="text-xs text-muted-foreground mt-1 font-semibold">hours</div>
                </div>
              </div>

              <div className="stat-card border-secondary/30 hover:glow-secondary relative overflow-hidden">
                <div className="energy-flow absolute inset-0 opacity-50" />
                <div className="relative z-10">
                  <div className="text-xs md:text-sm text-muted-foreground mb-2 font-medium">New Meter</div>
                  <div className="text-2xl md:text-3xl font-bold gradient-text-cyan tracking-tight">{result.newMeterReading.toFixed(2)}</div>
                  <div className="text-xs text-muted-foreground mt-1 font-semibold">kWh</div>
                </div>
              </div>
            </div>

            {/* Formulas Used */}
            <div className="mt-6 p-4 bg-muted/30 rounded-lg border border-border/50">
              <h4 className="text-sm font-semibold mb-3 flex items-center gap-2">
                <span>📐</span>
                Formulas Used
              </h4>
              <div className="space-y-2 text-xs text-muted-foreground font-mono">
                <div className="flex items-center gap-2">
                  <span className="text-primary">•</span>
                  <span>Energy Used = Battery Capacity × (Charge % / 100)</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-primary">•</span>
                  <span>Total Cost = Energy Used × Electricity Rate</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-primary">•</span>
                  <span>Charging Time = Energy Used / Charging Power</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-primary">•</span>
                  <span>New Meter = Current Meter + Energy Used</span>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <Button
              className="w-full h-11 mt-6 gradient-purple-pink hover:opacity-90 text-white font-semibold transition-smooth glow-pink hover-glow"
              onClick={handleSaveSession}
            >
              💾 Save Session to History
            </Button>
          </Card>
        )}
      </div>
    </div>
  )
}
