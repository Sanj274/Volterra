"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { Calculator, Fuel, Leaf, TrendingUp, Zap, DollarSign, Battery, RefreshCw } from "lucide-react"

interface FuelPrices {
  petrol: number
  diesel: number
  electricity: number
  cng?: number
  lastUpdated: string
  location: string
  source: string
  note?: string
}

interface ComparisonData {
  evCost: number
  petrolCost: number
  dieselCost: number
  petrolSavings: number
  dieselSavings: number
  co2ReductionPetrol: number
  co2ReductionDiesel: number
  savingsPercentPetrol: number
  savingsPercentDiesel: number
}

export function CostComparison() {
  const [fuelPrices, setFuelPrices] = useState<FuelPrices | null>(null)
  const [kmDriven, setKmDriven] = useState("1000")
  const [petrolMileage, setPetrolMileage] = useState("15") // km per liter
  const [dieselMileage, setDieselMileage] = useState("20") // km per liter
  const [evEfficiency, setEvEfficiency] = useState("6") // km per kWh
  const [comparison, setComparison] = useState<ComparisonData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isFetchingPrices, setIsFetchingPrices] = useState(false)
  const { toast } = useToast()

  // Auto-fetch prices on component mount
  useEffect(() => {
    fetchFuelPrices()
  }, [])

  // Auto-calculate when prices are loaded or inputs change
  useEffect(() => {
    if (fuelPrices) {
      calculateComparison()
    }
  }, [fuelPrices, kmDriven, petrolMileage, dieselMileage, evEfficiency])

  const fetchFuelPrices = async () => {
    setIsFetchingPrices(true)
    try {
      const response = await fetch('/api/fuel-prices')
      if (!response.ok) throw new Error('Failed to fetch prices')
      
      const data = await response.json()
      setFuelPrices(data)
      
      toast({
        title: "Prices Updated",
        description: `Latest fuel prices for ${data.location}`,
      })
      } catch (error) {
      console.error("Error fetching fuel prices:", error)
      toast({
        title: "Error",
        description: "Failed to fetch real-time prices. Using default values.",
        variant: "destructive",
      })
      
      // Set fallback prices
      setFuelPrices({
        petrol: 106.31,
        diesel: 94.27,
        electricity: 7.5,
        lastUpdated: new Date().toISOString(),
        location: "India (Average)",
        source: "fallback"
      })
    } finally {
      setIsFetchingPrices(false)
    }
  }

  const calculateComparison = () => {
    if (!fuelPrices) return
    
    setIsLoading(true)

    try {
      const km = Number.parseFloat(kmDriven)
      const petrolKmpl = Number.parseFloat(petrolMileage)
      const dieselKmpl = Number.parseFloat(dieselMileage)
      const evKmpKwh = Number.parseFloat(evEfficiency)

      if (km <= 0 || petrolKmpl <= 0 || dieselKmpl <= 0 || evKmpKwh <= 0) {
        setIsLoading(false)
        return
      }

      // Calculate fuel needed
      const petrolLitersNeeded = km / petrolKmpl
      const dieselLitersNeeded = km / dieselKmpl
      const kwhNeeded = km / evKmpKwh

      // Calculate costs
      const petrolCost = petrolLitersNeeded * fuelPrices.petrol
      const dieselCost = dieselLitersNeeded * fuelPrices.diesel
      const evCost = kwhNeeded * fuelPrices.electricity

      // Calculate savings
      const petrolSavings = petrolCost - evCost
      const dieselSavings = dieselCost - evCost
      
      // Calculate savings percentages
      const savingsPercentPetrol = (petrolSavings / petrolCost) * 100
      const savingsPercentDiesel = (dieselSavings / dieselCost) * 100

      // CO2 reduction (approximate: 2.31 kg CO2 per liter of petrol, 2.68 kg per liter of diesel)
      const co2ReductionPetrol = petrolLitersNeeded * 2.31
      const co2ReductionDiesel = dieselLitersNeeded * 2.68

      setComparison({
        evCost,
        petrolCost,
        dieselCost,
        petrolSavings,
        dieselSavings,
        co2ReductionPetrol,
        co2ReductionDiesel,
        savingsPercentPetrol,
        savingsPercentDiesel,
      })
    } catch (error) {
      console.error("Calculation error:", error)
    } finally {
      setIsLoading(false)
    }
  }

  const getSavingsMessage = (savings: number) => {
    if (savings > 3000) return "Excellent savings! 🎉"
    if (savings > 1500) return "Great savings! 👍"
    if (savings > 500) return "Good savings! ✅"
    return "Moderate savings 📊"
  }

  const formatLastUpdated = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('en-IN', { 
      dateStyle: 'medium', 
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata'
    })
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid gap-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-5 mb-4">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl glass-effect flex items-center justify-center glow-secondary">
              <Calculator className="w-8 h-8 md:w-10 md:h-10 text-secondary" />
            </div>
            <div className="flex-1">
              <h1 className="heading-gradient heading-glow text-4xl md:text-5xl mb-2">Cost Comparison</h1>
              <p className="text-muted-foreground text-base md:text-lg">Compare EV vs Petrol vs Diesel costs in India</p>
            </div>
          </div>
        </div>

        {/* Real-time Price Card */}
        {fuelPrices && (
          <Card className="p-6 bg-gradient-to-r from-blue-500/10 to-green-500/10 border-blue-500/20">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold flex items-center gap-2">
                <span>⛽</span>
                Real-Time Fuel Prices
              </h3>
              <Button
                onClick={fetchFuelPrices}
                disabled={isFetchingPrices}
                variant="outline"
                size="sm"
                className="gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isFetchingPrices ? 'animate-spin' : ''}`} />
                Refresh
              </Button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="bg-card/50 rounded-lg p-4 border border-border/50">
                <div className="text-sm text-muted-foreground mb-1">Petrol</div>
                <div className="text-2xl font-bold text-orange-600">₹{fuelPrices.petrol.toFixed(2)}</div>
                <div className="text-xs text-muted-foreground">per liter</div>
              </div>
              <div className="bg-card/50 rounded-lg p-4 border border-border/50">
                <div className="text-sm text-muted-foreground mb-1">Diesel</div>
                <div className="text-2xl font-bold text-yellow-600">₹{fuelPrices.diesel.toFixed(2)}</div>
                <div className="text-xs text-muted-foreground">per liter</div>
              </div>
              <div className="bg-card/50 rounded-lg p-4 border border-border/50">
                <div className="text-sm text-muted-foreground mb-1">Electricity</div>
                <div className="text-2xl font-bold text-green-600">₹{fuelPrices.electricity.toFixed(2)}</div>
                <div className="text-xs text-muted-foreground">per kWh</div>
              </div>
            </div>
            <div className="mt-3 text-xs text-muted-foreground flex items-center justify-between">
              <span>📍 {fuelPrices.location}</span>
              <span>🕒 Updated: {formatLastUpdated(fuelPrices.lastUpdated)}</span>
            </div>
            {fuelPrices.note && (
              <div className="mt-2 text-xs text-yellow-600/80 flex items-start gap-1">
                <span>ℹ️</span>
                <span>{fuelPrices.note}</span>
              </div>
            )}
          </Card>
        )}

        {/* Input Card */}
        <Card className="p-8 md:p-10 border-border/50 shadow-lg hover:shadow-xl transition-smooth">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 flex items-center gap-2">
            <span>📊</span>
            Vehicle Efficiency Parameters
          </h2>

          <div className="grid gap-6">
            {/* KM Driven */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                <span>📏</span>
                Monthly Distance (km)
              </label>
              <Input
                type="number"
                placeholder="e.g., 1000"
                value={kmDriven}
                onChange={(e) => setKmDriven(e.target.value)}
                step="100"
                min="100"
                className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
              />
            </div>

            {/* Grid for Mileage */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                  <span>🚗</span>
                  Petrol Car (km/L)
              </label>
              <Input
                type="number"
                  placeholder="e.g., 15"
                  value={petrolMileage}
                  onChange={(e) => setPetrolMileage(e.target.value)}
                  step="1"
                  min="1"
                className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
              />
            </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                  <span>🚙</span>
                  Diesel Car (km/L)
                </label>
                <Input
                  type="number"
                  placeholder="e.g., 20"
                  value={dieselMileage}
                  onChange={(e) => setDieselMileage(e.target.value)}
                  step="1"
                  min="1"
                  className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                  <span>🔋</span>
                  EV (km/kWh)
                </label>
                <Input
                  type="number"
                  placeholder="e.g., 6"
                  value={evEfficiency}
                  onChange={(e) => setEvEfficiency(e.target.value)}
                  step="0.5"
                  min="0.5"
                  className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
                />
              </div>
            </div>

            <div className="text-xs text-muted-foreground bg-accent/10 p-3 rounded-lg">
              <span>💡 </span>
              <span>Adjust the efficiency values based on your vehicle specifications. Calculations update automatically!</span>
            </div>
          </div>
        </Card>

        {/* Results Card */}
        {comparison && (
          <Card className="p-8 md:p-10 bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 border-primary/20 animate-in fade-in slide-in-from-bottom-4 duration-300 shadow-lg">
            <h3 className="text-2xl md:text-3xl font-bold mb-8 flex items-center gap-2">
              <span>📊</span>
              Cost Comparison Results
            </h3>

            {/* Main Cost Comparison */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
              <div className="bg-gradient-to-br from-green-500/10 to-green-600/5 rounded-xl p-6 border-2 border-green-500/30 relative overflow-hidden">
                <div className="absolute top-2 right-2 bg-green-500 text-white text-xs px-2 py-1 rounded-full font-bold">
                  BEST VALUE
                </div>
                <div className="text-sm text-muted-foreground mb-2 font-medium flex items-center gap-2">
                  <Zap className="w-5 h-5 text-green-600" />
                  Electric Vehicle
                </div>
                <div className="text-4xl md:text-5xl font-bold text-green-600 mb-2">₹{comparison.evCost.toFixed(0)}</div>
                <div className="text-xs text-muted-foreground">per month</div>
              </div>

              <div className="bg-card rounded-xl p-6 border border-border/50 hover:border-orange-500/30 transition-smooth">
                <div className="text-sm text-muted-foreground mb-2 font-medium flex items-center gap-2">
                  <Fuel className="w-5 h-5 text-orange-600" />
                  Petrol Vehicle
                </div>
                <div className="text-4xl md:text-5xl font-bold text-orange-600 mb-2">₹{comparison.petrolCost.toFixed(0)}</div>
                <div className="text-xs text-muted-foreground">per month</div>
                <div className="mt-3 text-sm text-red-600 font-semibold">
                  +₹{comparison.petrolSavings.toFixed(0)} more expensive
                </div>
              </div>

              <div className="bg-card rounded-xl p-6 border border-border/50 hover:border-yellow-500/30 transition-smooth">
                <div className="text-sm text-muted-foreground mb-2 font-medium flex items-center gap-2">
                  <Fuel className="w-5 h-5 text-yellow-600" />
                  Diesel Vehicle
                </div>
                <div className="text-4xl md:text-5xl font-bold text-yellow-600 mb-2">₹{comparison.dieselCost.toFixed(0)}</div>
                <div className="text-xs text-muted-foreground">per month</div>
                <div className="mt-3 text-sm text-red-600 font-semibold">
                  +₹{comparison.dieselSavings.toFixed(0)} more expensive
                </div>
              </div>
            </div>

            {/* Savings Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-card rounded-xl p-6 border border-border/50">
                <h4 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  EV vs Petrol Savings
                </h4>
                <p className="text-sm text-muted-foreground mb-3">
                  {getSavingsMessage(comparison.petrolSavings)}
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Monthly Savings:</span>
                    <span className="font-semibold text-green-600">₹{comparison.petrolSavings.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Annual Savings:</span>
                    <span className="font-semibold text-green-600">₹{(comparison.petrolSavings * 12).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Savings %:</span>
                    <span className="font-semibold text-green-600">{comparison.savingsPercentPetrol.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>5-Year Savings:</span>
                    <span className="font-semibold text-green-600">₹{(comparison.petrolSavings * 60).toFixed(0)}</span>
                  </div>
                </div>
              </div>

              <div className="bg-card rounded-xl p-6 border border-border/50">
                <h4 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-green-500" />
                  EV vs Diesel Savings
                </h4>
                <p className="text-sm text-muted-foreground mb-3">
                  {getSavingsMessage(comparison.dieselSavings)}
                </p>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Monthly Savings:</span>
                    <span className="font-semibold text-green-600">₹{comparison.dieselSavings.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Annual Savings:</span>
                    <span className="font-semibold text-green-600">₹{(comparison.dieselSavings * 12).toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Savings %:</span>
                    <span className="font-semibold text-green-600">{comparison.savingsPercentDiesel.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span>5-Year Savings:</span>
                    <span className="font-semibold text-green-600">₹{(comparison.dieselSavings * 60).toFixed(0)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Environmental Impact */}
            <div className="bg-gradient-to-r from-green-500/10 to-blue-500/10 rounded-xl p-6 border border-green-500/20">
              <h4 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <Leaf className="w-5 h-5 text-green-500" />
                Environmental Impact (CO₂ Reduction)
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-card/50 rounded-lg p-4">
                  <div className="text-sm text-muted-foreground mb-1">vs Petrol</div>
                  <div className="text-3xl font-bold text-green-600">{comparison.co2ReductionPetrol.toFixed(1)} kg</div>
                  <div className="text-xs text-muted-foreground mt-1">CO₂ saved per month</div>
                  <div className="text-xs text-green-600 mt-2 font-semibold">
                    {(comparison.co2ReductionPetrol * 12).toFixed(0)} kg/year
                  </div>
                </div>
                <div className="bg-card/50 rounded-lg p-4">
                  <div className="text-sm text-muted-foreground mb-1">vs Diesel</div>
                  <div className="text-3xl font-bold text-green-600">{comparison.co2ReductionDiesel.toFixed(1)} kg</div>
                  <div className="text-xs text-muted-foreground mt-1">CO₂ saved per month</div>
                  <div className="text-xs text-green-600 mt-2 font-semibold">
                    {(comparison.co2ReductionDiesel * 12).toFixed(0)} kg/year
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Tips Card */}
        <Card className="p-6 bg-gradient-to-r from-accent/5 to-primary/5 border-accent/20">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span>💡</span>
            Tips to Maximize Your EV Savings in India
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-primary">⚡</span>
                <span>Charge during off-peak hours (typically 10 PM - 6 AM) for lower rates</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary">🏠</span>
                <span>Install rooftop solar with net metering to reduce electricity costs</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary">🔋</span>
                <span>Maintain battery health by avoiding full charges/discharges</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary">🎯</span>
                <span>Apply for FAME II subsidy and state EV incentives</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-primary">🚗</span>
                <span>Drive efficiently: smooth acceleration, regenerative braking</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary">📱</span>
                <span>Use apps like PlugShare, Statiq to find charging stations</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary">🌡️</span>
                <span>Pre-cool/heat while plugged in to save battery range</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary">💰</span>
                <span>Consider time-of-use (ToU) tariffs from your electricity provider</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

