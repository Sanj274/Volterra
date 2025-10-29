"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Leaf, TreePine, Car, Zap } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"

interface CarbonFootprintData {
  totalEnergyUsed: number
  carbonSaved: number
  treesEquivalent: number
  gasolineEquivalent: number
  milesEquivalent: number
}

export function CarbonFootprint() {
  const [carbonData, setCarbonData] = useState<CarbonFootprintData>({
    totalEnergyUsed: 0,
    carbonSaved: 0,
    treesEquivalent: 0,
    gasolineEquivalent: 0,
    milesEquivalent: 0,
  })
  const [loading, setLoading] = useState(true)
  const [gridCarbonIntensity, setGridCarbonIntensity] = useState("0.92") // lbs CO2 per kWh (US average)
  const [gasolineVehicleMPG, setGasolineVehicleMPG] = useState("25")
  const { toast } = useToast()

  useEffect(() => {
    calculateCarbonFootprint()
  }, [])

  const calculateCarbonFootprint = () => {
    setLoading(true)
    try {
      const history = JSON.parse(localStorage.getItem("chargingHistory") || "[]")
      const totalEnergy = history.reduce((sum: number, session: any) => sum + (session.energyUsed || 0), 0)
      
      // Carbon saved compared to gasoline vehicle
      // Average gasoline vehicle: 19.6 lbs CO2 per gallon
      // Average EV: 0.92 lbs CO2 per kWh (US grid average)
      // Average EV efficiency: 3 miles per kWh
      // Average gas car: 25 MPG
      
      const carbonIntensity = Number.parseFloat(gridCarbonIntensity)
      const mpg = Number.parseFloat(gasolineVehicleMPG)
      
      const evCO2 = totalEnergy * carbonIntensity // lbs CO2 from EV charging
      const milesFromEV = totalEnergy * 3 // Approx 3 miles per kWh for average EV
      const gallonsOfGasoline = milesFromEV / mpg
      const gasolineCO2 = gallonsOfGasoline * 19.6 // lbs CO2 from gasoline
      
      const carbonSaved = gasolineCO2 - evCO2 // Net CO2 saved in lbs
      
      // One tree absorbs approximately 48 lbs of CO2 per year
      const treesEquivalent = carbonSaved / 48
      
      setCarbonData({
        totalEnergyUsed: totalEnergy,
        carbonSaved: Math.max(0, carbonSaved),
        treesEquivalent: Math.max(0, treesEquivalent),
        gasolineEquivalent: gallonsOfGasoline,
        milesEquivalent: milesFromEV,
      })
    } catch (error) {
      console.error("Error calculating carbon footprint:", error)
      toast({
        title: "Error",
        description: "Failed to calculate carbon footprint",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateSettings = () => {
    const intensity = Number.parseFloat(gridCarbonIntensity)
    const mpg = Number.parseFloat(gasolineVehicleMPG)
    
    if (Number.isNaN(intensity) || Number.isNaN(mpg)) {
      toast({
        title: "Invalid Input",
        description: "Please enter valid numbers",
        variant: "destructive",
      })
      return
    }
    
    if (intensity <= 0 || mpg <= 0) {
      toast({
        title: "Invalid Values",
        description: "Values must be positive",
        variant: "destructive",
      })
      return
    }
    
    calculateCarbonFootprint()
    toast({
      title: "Updated",
      description: "Carbon footprint recalculated with new settings",
    })
  }

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto">
        <div className="text-center py-12">
          <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Calculating carbon footprint...</p>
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
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl glass-effect flex items-center justify-center glow-secondary">
              <Leaf className="w-8 h-8 md:w-10 md:h-10 text-secondary" />
            </div>
            <div className="flex-1">
              <h1 className="heading-gradient heading-glow text-4xl md:text-5xl mb-2">Carbon Footprint</h1>
              <p className="text-muted-foreground text-base md:text-lg">Track your environmental impact from EV charging</p>
            </div>
          </div>
        </div>

        {/* Settings Card */}
        <Card className="p-6 border-border/50 shadow-lg">
          <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>⚙️</span>
            Carbon Calculation Settings
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Grid Carbon Intensity (lbs CO₂/kWh)
              </label>
              <Input
                type="number"
                step="0.01"
                min="0"
                value={gridCarbonIntensity}
                onChange={(e) => setGridCarbonIntensity(e.target.value)}
                placeholder="0.92"
              />
              <p className="text-xs text-muted-foreground mt-1">US average: 0.92</p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Comparison Vehicle MPG
              </label>
              <Input
                type="number"
                step="1"
                min="1"
                value={gasolineVehicleMPG}
                onChange={(e) => setGasolineVehicleMPG(e.target.value)}
                placeholder="25"
              />
              <p className="text-xs text-muted-foreground mt-1">Average gas car: 25 MPG</p>
            </div>
          </div>
          <Button onClick={handleUpdateSettings} className="mt-4 w-full md:w-auto">
            Recalculate
          </Button>
        </Card>

        {/* Main Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="p-6 bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20 hover:shadow-lg transition-smooth">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                <Leaf className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div className="text-sm text-muted-foreground font-medium">CO₂ Saved</div>
            </div>
            <div className="text-3xl font-bold text-green-600 dark:text-green-400">
              {carbonData.carbonSaved.toFixed(1)}
            </div>
            <div className="text-xs text-muted-foreground mt-1">lbs CO₂</div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-emerald-500/10 to-emerald-600/5 border-emerald-500/20 hover:shadow-lg transition-smooth">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                <TreePine className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="text-sm text-muted-foreground font-medium">Trees</div>
            </div>
            <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
              {carbonData.treesEquivalent.toFixed(1)}
            </div>
            <div className="text-xs text-muted-foreground mt-1">annual equivalent</div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20 hover:shadow-lg transition-smooth">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                <Car className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="text-sm text-muted-foreground font-medium">Gasoline</div>
            </div>
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
              {carbonData.gasolineEquivalent.toFixed(1)}
            </div>
            <div className="text-xs text-muted-foreground mt-1">gallons saved</div>
          </Card>

          <Card className="p-6 bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20 hover:shadow-lg transition-smooth">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                <Zap className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="text-sm text-muted-foreground font-medium">Distance</div>
            </div>
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">
              {carbonData.milesEquivalent.toFixed(0)}
            </div>
            <div className="text-xs text-muted-foreground mt-1">miles driven</div>
          </Card>
        </div>

        {/* Impact Breakdown */}
        <Card className="p-6 md:p-8 border-border/50 shadow-lg">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <span>🌱</span>
            Environmental Impact Breakdown
          </h2>
          
          <div className="space-y-6">
            {/* Energy Bar */}
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium">Total Energy Consumed</span>
                <span className="text-sm font-bold text-primary">{carbonData.totalEnergyUsed.toFixed(2)} kWh</span>
              </div>
              <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-primary to-accent rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, (carbonData.totalEnergyUsed / 1000) * 100)}%` }}
                />
              </div>
            </div>

            {/* Carbon Saved Bar */}
            <div>
              <div className="flex justify-between mb-2">
                <span className="text-sm font-medium">Carbon Emissions Avoided</span>
                <span className="text-sm font-bold text-green-600 dark:text-green-400">
                  {carbonData.carbonSaved.toFixed(1)} lbs CO₂
                </span>
              </div>
              <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-green-500 to-emerald-500 rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, (carbonData.carbonSaved / 500) * 100)}%` }}
                />
              </div>
            </div>

            {/* Info Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-6">
              <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                <h3 className="font-semibold text-green-700 dark:text-green-400 mb-2">Environmental Impact</h3>
                <p className="text-sm text-muted-foreground">
                  By charging your EV, you've saved the equivalent of <strong>{carbonData.treesEquivalent.toFixed(1)}</strong> trees 
                  working for a year to absorb CO₂ from the atmosphere.
                </p>
              </div>
              
              <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                <h3 className="font-semibold text-blue-700 dark:text-blue-400 mb-2">Gasoline Comparison</h3>
                <p className="text-sm text-muted-foreground">
                  Compared to a gas car, you've avoided burning <strong>{carbonData.gasolineEquivalent.toFixed(1)}</strong> gallons 
                  of gasoline for the same <strong>{carbonData.milesEquivalent.toFixed(0)}</strong> miles.
                </p>
              </div>
            </div>

            {/* Fun Facts */}
            <Card className="p-4 bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
              <h3 className="font-semibold mb-2 flex items-center gap-2">
                <span>💡</span>
                Did You Know?
              </h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• The average tree absorbs about 48 lbs of CO₂ per year</li>
                <li>• Electric vehicles are typically 3-4x more efficient than gas cars</li>
                <li>• Grid carbon intensity varies by region - renewables make EVs even cleaner</li>
                <li>• Every gallon of gasoline burned produces about 19.6 lbs of CO₂</li>
              </ul>
            </Card>
          </div>
        </Card>
      </div>
    </div>
  )
}

