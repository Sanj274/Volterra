"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Battery, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2, Info } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"

interface BatteryHealthData {
  currentCapacity: number
  originalCapacity: number
  healthPercentage: number
  totalCycles: number
  degradationRate: number
  estimatedLifeRemaining: number
  status: "excellent" | "good" | "fair" | "poor"
}

export function BatteryHealth() {
  const [healthData, setHealthData] = useState<BatteryHealthData>({
    currentCapacity: 0,
    originalCapacity: 0,
    healthPercentage: 100,
    totalCycles: 0,
    degradationRate: 0,
    estimatedLifeRemaining: 0,
    status: "excellent",
  })
  const [originalCapacity, setOriginalCapacity] = useState("")
  const [currentCapacity, setCurrentCapacity] = useState("")
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()

  useEffect(() => {
    loadBatteryHealth()
  }, [])

  const loadBatteryHealth = () => {
    setLoading(true)
    try {
      const stored = localStorage.getItem("batteryHealthData")
      if (stored) {
        const data = JSON.parse(stored)
        setHealthData(data)
        setOriginalCapacity(data.originalCapacity.toString())
        setCurrentCapacity(data.currentCapacity.toString())
      } else {
        // Try to get from user settings
        const settings = localStorage.getItem("userSettings")
        if (settings) {
          const parsed = JSON.parse(settings)
          setOriginalCapacity(parsed.defaultBatteryCapacity || "60")
          setCurrentCapacity(parsed.defaultBatteryCapacity || "60")
        }
      }
      
      calculateCycles()
    } catch (error) {
      console.error("Error loading battery health:", error)
    } finally {
      setLoading(false)
    }
  }

  const calculateCycles = () => {
    try {
      const history = JSON.parse(localStorage.getItem("chargingHistory") || "[]")
      const settings = JSON.parse(localStorage.getItem("userSettings") || "{}")
      const batteryCapacity = Number.parseFloat(settings.defaultBatteryCapacity || "60")
      
      // Calculate total energy used and convert to charge cycles
      const totalEnergy = history.reduce((sum: number, session: any) => sum + (session.energyUsed || 0), 0)
      const cycles = totalEnergy / batteryCapacity
      
      return Math.floor(cycles)
    } catch (error) {
      console.error("Error calculating cycles:", error)
      return 0
    }
  }

  const handleUpdateHealth = () => {
    const original = Number.parseFloat(originalCapacity)
    const current = Number.parseFloat(currentCapacity)
    
    if (Number.isNaN(original) || Number.isNaN(current)) {
      toast({
        title: "Invalid Input",
        description: "Please enter valid capacity numbers",
        variant: "destructive",
      })
      return
    }
    
    if (original <= 0 || current <= 0) {
      toast({
        title: "Invalid Values",
        description: "Capacity values must be positive",
        variant: "destructive",
      })
      return
    }
    
    if (current > original) {
      toast({
        title: "Invalid Values",
        description: "Current capacity cannot exceed original capacity",
        variant: "destructive",
      })
      return
    }
    
    const healthPercentage = (current / original) * 100
    const totalCycles = calculateCycles()
    const degradationRate = ((original - current) / original) * 100
    
    // Estimate remaining life (assuming 1000 cycles total, linear degradation)
    const estimatedLifeRemaining = Math.max(0, ((1000 - totalCycles) / 1000) * 100)
    
    let status: "excellent" | "good" | "fair" | "poor" = "excellent"
    if (healthPercentage < 70) status = "poor"
    else if (healthPercentage < 80) status = "fair"
    else if (healthPercentage < 90) status = "good"
    
    const newHealthData: BatteryHealthData = {
      currentCapacity: current,
      originalCapacity: original,
      healthPercentage,
      totalCycles,
      degradationRate,
      estimatedLifeRemaining,
      status,
    }
    
    setHealthData(newHealthData)
    localStorage.setItem("batteryHealthData", JSON.stringify(newHealthData))
    
    toast({
      title: "Updated",
      description: "Battery health data has been updated",
    })
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "excellent":
        return "text-green-600 dark:text-green-400 bg-green-500/10 border-green-500/20"
      case "good":
        return "text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20"
      case "fair":
        return "text-yellow-600 dark:text-yellow-400 bg-yellow-500/10 border-yellow-500/20"
      case "poor":
        return "text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20"
      default:
        return "text-gray-600 dark:text-gray-400 bg-gray-500/10 border-gray-500/20"
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "excellent":
        return <CheckCircle2 className="w-6 h-6 text-green-600 dark:text-green-400" />
      case "good":
        return <TrendingUp className="w-6 h-6 text-blue-600 dark:text-blue-400" />
      case "fair":
        return <Info className="w-6 h-6 text-yellow-600 dark:text-yellow-400" />
      case "poor":
        return <AlertTriangle className="w-6 h-6 text-red-600 dark:text-red-400" />
      default:
        return <Battery className="w-6 h-6" />
    }
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto">
        <div className="text-center py-12">
          <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading battery health data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-5xl mx-auto">
      <div className="grid gap-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-5 mb-4">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl glass-effect flex items-center justify-center glow-primary">
              <Battery className="w-8 h-8 md:w-10 md:h-10 text-primary" />
            </div>
            <div className="flex-1">
              <h1 className="heading-gradient heading-glow text-4xl md:text-5xl mb-2">Battery Health</h1>
              <p className="text-muted-foreground text-base md:text-lg">Monitor your EV battery's condition and longevity</p>
            </div>
          </div>
        </div>

        {/* Input Card */}
        <Card className="p-6 border-border/50 shadow-lg">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>📊</span>
            Update Battery Capacity
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Original Battery Capacity (kWh)
              </label>
              <Input
                type="number"
                step="0.1"
                min="0"
                value={originalCapacity}
                onChange={(e) => setOriginalCapacity(e.target.value)}
                placeholder="e.g., 60"
              />
              <p className="text-xs text-muted-foreground mt-1">Battery capacity when new</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Current Battery Capacity (kWh)
              </label>
              <Input
                type="number"
                step="0.1"
                min="0"
                value={currentCapacity}
                onChange={(e) => setCurrentCapacity(e.target.value)}
                placeholder="e.g., 58"
              />
              <p className="text-xs text-muted-foreground mt-1">Measured current capacity</p>
            </div>
          </div>
          <Button onClick={handleUpdateHealth} className="mt-4 w-full md:w-auto">
            Calculate Health
          </Button>
        </Card>

        {/* Status Card */}
        <Card className={`p-6 border-2 ${getStatusColor(healthData.status)}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              {getStatusIcon(healthData.status)}
              <div>
                <h3 className="text-2xl font-bold capitalize">{healthData.status} Condition</h3>
                <p className="text-sm opacity-80">Battery Health Status</p>
              </div>
            </div>
            <div className="text-right">
              <div className="text-4xl font-bold">{healthData.healthPercentage.toFixed(1)}%</div>
              <p className="text-sm opacity-80">Health Score</p>
            </div>
          </div>
        </Card>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="p-5 hover:shadow-lg transition-smooth">
            <div className="text-sm text-muted-foreground mb-2">Current Capacity</div>
            <div className="text-3xl font-bold text-primary">{healthData.currentCapacity.toFixed(1)}</div>
            <div className="text-xs text-muted-foreground mt-1">kWh</div>
          </Card>

          <Card className="p-5 hover:shadow-lg transition-smooth">
            <div className="text-sm text-muted-foreground mb-2">Original Capacity</div>
            <div className="text-3xl font-bold text-secondary">{healthData.originalCapacity.toFixed(1)}</div>
            <div className="text-xs text-muted-foreground mt-1">kWh</div>
          </Card>

          <Card className="p-5 hover:shadow-lg transition-smooth">
            <div className="text-sm text-muted-foreground mb-2">Charge Cycles</div>
            <div className="text-3xl font-bold text-accent">{healthData.totalCycles}</div>
            <div className="text-xs text-muted-foreground mt-1">full cycles</div>
          </Card>

          <Card className="p-5 hover:shadow-lg transition-smooth">
            <div className="text-sm text-muted-foreground mb-2">Degradation</div>
            <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">
              {healthData.degradationRate.toFixed(1)}%
            </div>
            <div className="text-xs text-muted-foreground mt-1">total loss</div>
          </Card>
        </div>

        {/* Detailed Analysis */}
        <Card className="p-6 md:p-8 border-border/50 shadow-lg">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <span>📈</span>
            Battery Analysis
          </h2>
          
          <div className="space-y-6">
            {/* Health Progress Bar */}
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium">Battery Health</span>
                <span className="text-sm font-bold text-primary">{healthData.healthPercentage.toFixed(1)}%</span>
              </div>
              <div className="w-full h-4 bg-muted rounded-full overflow-hidden">
                <div 
                  className={`h-full rounded-full transition-all duration-500 ${
                    healthData.healthPercentage >= 90 
                      ? "bg-gradient-to-r from-green-500 to-emerald-500"
                      : healthData.healthPercentage >= 80
                      ? "bg-gradient-to-r from-blue-500 to-cyan-500"
                      : healthData.healthPercentage >= 70
                      ? "bg-gradient-to-r from-yellow-500 to-orange-500"
                      : "bg-gradient-to-r from-red-500 to-rose-500"
                  }`}
                  style={{ width: `${healthData.healthPercentage}%` }}
                />
              </div>
            </div>

            {/* Estimated Life Remaining */}
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium">Estimated Battery Life Remaining</span>
                <span className="text-sm font-bold text-secondary">{healthData.estimatedLifeRemaining.toFixed(0)}%</span>
              </div>
              <div className="w-full h-4 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-secondary to-accent rounded-full transition-all duration-500"
                  style={{ width: `${healthData.estimatedLifeRemaining}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Based on {healthData.totalCycles} cycles out of ~1000 typical lifespan
              </p>
            </div>

            {/* Recommendations */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              <div className="p-4 bg-primary/10 border border-primary/20 rounded-lg">
                <h3 className="font-semibold text-primary mb-2 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" />
                  Best Practices
                </h3>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• Keep battery charge between 20-80%</li>
                  <li>• Avoid frequent DC fast charging</li>
                  <li>• Don't leave battery fully charged for long</li>
                  <li>• Moderate temperature exposure</li>
                </ul>
              </div>
              
              <div className="p-4 bg-secondary/10 border border-secondary/20 rounded-lg">
                <h3 className="font-semibold text-secondary mb-2 flex items-center gap-2">
                  <Info className="w-4 h-4" />
                  Health Tips
                </h3>
                <ul className="text-sm text-muted-foreground space-y-1">
                  <li>• {healthData.healthPercentage >= 90 ? "Excellent health! Keep it up" : "Consider battery health practices"}</li>
                  <li>• {healthData.totalCycles < 500 ? "Battery is relatively new" : "Battery showing normal wear"}</li>
                  <li>• Monitor capacity every 6 months</li>
                  <li>• Expected 70-80% at 8-10 years</li>
                </ul>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

