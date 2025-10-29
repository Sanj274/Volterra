"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useToast } from "@/components/ui/use-toast"
import { Calculator, Leaf, TrendingUp, Zap, DollarSign, Battery, Clock, Target } from "lucide-react"

interface SavingsData {
  monthlySavings: number
  annualSavings: number
  lifetimeSavings: number
  co2Reduction: number
  treesPlanted: number
  efficiencyGain: number
  paybackPeriod: number
}

export function EnergySavingsCalculator() {
  const [currentElectricityRate, setCurrentElectricityRate] = useState("0.15")
  const [optimizedRate, setOptimizedRate] = useState("0.12")
  const [monthlyKwh, setMonthlyKwh] = useState("300")
  const [evPrice, setEvPrice] = useState("45000")
  const [gasCarPrice, setGasCarPrice] = useState("30000")
  const [monthlyGasCost, setMonthlyGasCost] = useState("200")
  const [savings, setSavings] = useState<SavingsData | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    const settings = localStorage.getItem("userSettings")
    if (settings) {
      try {
        const parsed = JSON.parse(settings)
        setCurrentElectricityRate(parsed.defaultElectricityRate || "0.15")
      } catch (error) {
        console.error("Error parsing settings:", error)
      }
    }
  }, [])

  const calculateSavings = async () => {
    setIsLoading(true)
    
    // Simulate calculation delay
    await new Promise(resolve => setTimeout(resolve, 600))

    try {
      const currentRate = Number.parseFloat(currentElectricityRate)
      const optRate = Number.parseFloat(optimizedRate)
      const kwh = Number.parseFloat(monthlyKwh)
      const evCost = Number.parseFloat(evPrice)
      const gasCost = Number.parseFloat(gasCarPrice)
      const gasMonthly = Number.parseFloat(monthlyGasCost)

      if (currentRate <= 0 || optRate <= 0 || kwh <= 0 || evCost <= 0 || gasCost <= 0 || gasMonthly <= 0) {
        toast({
          title: "Invalid Input",
          description: "Please enter valid positive numbers",
          variant: "destructive",
        })
        setIsLoading(false)
        return
      }

      // Calculate electricity savings
      const currentMonthlyCost = kwh * currentRate
      const optimizedMonthlyCost = kwh * optRate
      const electricitySavings = currentMonthlyCost - optimizedMonthlyCost

      // Calculate EV vs Gas savings
      const evMonthlyCost = kwh * optRate
      const gasSavings = gasMonthly - evMonthlyCost

      // Total monthly savings
      const monthlySavings = electricitySavings + gasSavings
      const annualSavings = monthlySavings * 12

      // Lifetime savings (assuming 10 years)
      const lifetimeSavings = annualSavings * 10

      // CO2 reduction (approximate: 0.4 lbs CO2 per kWh)
      const co2Reduction = kwh * 0.4 * 12 // Annual

      // Trees planted equivalent (1 tree absorbs ~48 lbs CO2 per year)
      const treesPlanted = co2Reduction / 48

      // Efficiency gain
      const efficiencyGain = ((currentRate - optRate) / currentRate) * 100

      // Payback period (EV premium vs gas car)
      const evPremium = evCost - gasCost
      const paybackPeriod = evPremium / annualSavings

      setSavings({
        monthlySavings,
        annualSavings,
        lifetimeSavings,
        co2Reduction,
        treesPlanted,
        efficiencyGain,
        paybackPeriod,
      })

      toast({
        title: "Savings Calculated!",
        description: `You could save ₹${monthlySavings.toFixed(2)} per month!`,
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

  const getPaybackMessage = (paybackPeriod: number) => {
    if (paybackPeriod < 3) return "Excellent payback period! 🎉"
    if (paybackPeriod < 5) return "Good payback period! 👍"
    if (paybackPeriod < 8) return "Reasonable payback period ✅"
    return "Consider long-term benefits 📊"
  }

  const getEfficiencyMessage = (efficiency: number) => {
    if (efficiency > 20) return "Outstanding efficiency gain! ⚡"
    if (efficiency > 15) return "Great efficiency gain! 🔋"
    if (efficiency > 10) return "Good efficiency gain! ⚡"
    return "Room for improvement 📈"
  }

  return (
    <div className="max-w-4xl mx-auto">
      <div className="grid gap-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-5 mb-4">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl glass-effect flex items-center justify-center glow-accent">
              <Zap className="w-8 h-8 md:w-10 md:h-10 text-accent" />
            </div>
            <div className="flex-1">
              <h1 className="heading-gradient heading-glow text-4xl md:text-5xl mb-2">Energy Savings</h1>
              <p className="text-muted-foreground text-base md:text-lg">Calculate your potential energy and cost savings</p>
            </div>
          </div>
        </div>

        {/* Input Card */}
        <Card className="p-8 md:p-10 border-border/50 shadow-lg hover:shadow-xl transition-smooth">
          <h2 className="text-2xl md:text-3xl font-bold mb-8 flex items-center gap-2">
            <span>💰</span>
            Savings Parameters
          </h2>

          <div className="grid gap-6">
            {/* Electricity Rates */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                  <span>⚡</span>
                  Current Electricity Rate (₹/kWh)
                </label>
                <Input
                  type="number"
                  placeholder="e.g., 0.15"
                  value={currentElectricityRate}
                  onChange={(e) => setCurrentElectricityRate(e.target.value)}
                  step="0.01"
                  min="0.01"
                  className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                  <span>🎯</span>
                  Optimized Rate (₹/kWh)
                </label>
                <Input
                  type="number"
                  placeholder="e.g., 0.12"
                  value={optimizedRate}
                  onChange={(e) => setOptimizedRate(e.target.value)}
                  step="0.01"
                  min="0.01"
                  className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Monthly Usage */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                <span>📊</span>
                Monthly EV Charging (kWh)
              </label>
              <Input
                type="number"
                placeholder="e.g., 300"
                value={monthlyKwh}
                onChange={(e) => setMonthlyKwh(e.target.value)}
                step="10"
                min="10"
                className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
                disabled={isLoading}
              />
            </div>

            {/* Vehicle Costs */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                  <span>🚗</span>
                  EV Purchase Price (₹)
                </label>
                <Input
                  type="number"
                  placeholder="e.g., 45000"
                  value={evPrice}
                  onChange={(e) => setEvPrice(e.target.value)}
                  step="1000"
                  min="1000"
                  className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
                  disabled={isLoading}
                />
              </div>

              <div>
                <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                  <span>⛽</span>
                  Gas Car Price (₹)
                </label>
                <Input
                  type="number"
                  placeholder="e.g., 30000"
                  value={gasCarPrice}
                  onChange={(e) => setGasCarPrice(e.target.value)}
                  step="1000"
                  min="1000"
                  className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
                  disabled={isLoading}
                />
              </div>
            </div>

            {/* Monthly Gas Cost */}
            <div>
              <label className="flex items-center gap-2 text-sm font-semibold mb-3 text-foreground">
                <span>💸</span>
                Current Monthly Gas Cost (₹)
              </label>
              <Input
                type="number"
                placeholder="e.g., 200"
                value={monthlyGasCost}
                onChange={(e) => setMonthlyGasCost(e.target.value)}
                step="10"
                min="10"
                className="h-12 text-base bg-input border-border/50 focus:border-primary transition-smooth"
                disabled={isLoading}
              />
            </div>

            {/* Calculate Button */}
            <Button
              onClick={calculateSavings}
              disabled={isLoading}
              className="w-full h-12 bg-gradient-to-r from-primary to-accent hover:opacity-90 text-white font-semibold transition-smooth text-base disabled:opacity-50"
              size="lg"
            >
              {isLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  Calculating...
                </div>
              ) : (
                "💰 Calculate Savings"
              )}
            </Button>
          </div>
        </Card>

        {/* Results Card */}
        {savings && (
          <Card className="p-8 md:p-10 bg-gradient-to-br from-primary/5 via-accent/5 to-secondary/5 border-primary/20 animate-in fade-in slide-in-from-bottom-4 duration-300 shadow-lg">
            <h3 className="text-2xl md:text-3xl font-bold mb-8 flex items-center gap-2">
              <span>📈</span>
              Savings Analysis
            </h3>

            {/* Results Grid */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              <div className="bg-card rounded-xl p-5 border border-border/50 hover:border-primary/50 transition-smooth">
                <div className="text-xs md:text-sm text-muted-foreground mb-2 font-medium flex items-center gap-1">
                  <DollarSign className="w-4 h-4" />
                  Monthly Savings
                </div>
                <div className="text-3xl md:text-4xl font-bold text-primary">₹{savings.monthlySavings.toFixed(2)}</div>
              </div>

              <div className="bg-card rounded-xl p-5 border border-border/50 hover:border-secondary/50 transition-smooth">
                <div className="text-xs md:text-sm text-muted-foreground mb-2 font-medium flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" />
                  Annual Savings
                </div>
                <div className="text-3xl md:text-4xl font-bold text-secondary">₹{savings.annualSavings.toFixed(2)}</div>
              </div>

              <div className="bg-card rounded-xl p-5 border border-border/50 hover:border-accent/50 transition-smooth">
                <div className="text-xs md:text-sm text-muted-foreground mb-2 font-medium flex items-center gap-1">
                  <Target className="w-4 h-4" />
                  10-Year Savings
                </div>
                <div className="text-3xl md:text-4xl font-bold text-accent">₹{savings.lifetimeSavings.toFixed(2)}</div>
              </div>

              <div className="bg-card rounded-xl p-5 border border-border/50 hover:border-primary/50 transition-smooth">
                <div className="text-xs md:text-sm text-muted-foreground mb-2 font-medium flex items-center gap-1">
                  <Clock className="w-4 h-4" />
                  Payback Period
                </div>
                <div className="text-3xl md:text-4xl font-bold text-primary">{savings.paybackPeriod.toFixed(1)}</div>
                <div className="text-xs text-muted-foreground mt-1">years</div>
              </div>
            </div>

            {/* Environmental Impact */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="bg-card rounded-xl p-6 border border-border/50">
                <h4 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <Leaf className="w-5 h-5 text-green-500" />
                  Environmental Impact
                </h4>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Annual CO₂ Reduction:</span>
                    <span className="font-semibold text-green-600">{savings.co2Reduction.toFixed(1)} lbs</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Trees Planted Equivalent:</span>
                    <span className="font-semibold text-green-600">{savings.treesPlanted.toFixed(1)} trees</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Efficiency Gain:</span>
                    <span className="font-semibold text-blue-600">{savings.efficiencyGain.toFixed(1)}%</span>
                  </div>
                </div>
              </div>

              <div className="bg-card rounded-xl p-6 border border-border/50">
                <h4 className="text-lg font-semibold mb-3 flex items-center gap-2">
                  <Battery className="w-5 h-5 text-blue-500" />
                  Financial Analysis
                </h4>
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Payback Period:</span>
                    <span className="font-semibold text-blue-600">{savings.paybackPeriod.toFixed(1)} years</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">ROI (10 years):</span>
                    <span className="font-semibold text-green-600">{((savings.lifetimeSavings / (Number.parseFloat(evPrice) - Number.parseFloat(gasCarPrice))) * 100).toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Monthly ROI:</span>
                    <span className="font-semibold text-green-600">{((savings.monthlySavings / (Number.parseFloat(evPrice) - Number.parseFloat(gasCarPrice))) * 100).toFixed(2)}%</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Insights */}
            <div className="bg-card rounded-xl p-6 border border-border/50">
              <h4 className="text-lg font-semibold mb-4 flex items-center gap-2">
                <span>💡</span>
                Key Insights
              </h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <span className="text-green-500">✅</span>
                    <span>{getPaybackMessage(savings.paybackPeriod)}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-blue-500">⚡</span>
                    <span>{getEfficiencyMessage(savings.efficiencyGain)}</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-green-500">🌱</span>
                    <span>You're helping plant {savings.treesPlanted.toFixed(1)} trees annually!</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex items-start gap-2">
                    <span className="text-primary">💰</span>
                    <span>Save ₹{savings.annualSavings.toFixed(2)} per year on energy costs</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-primary">📊</span>
                    <span>Reduce CO₂ emissions by {savings.co2Reduction.toFixed(0)} lbs annually</span>
                  </div>
                  <div className="flex items-start gap-2">
                    <span className="text-primary">🎯</span>
                    <span>Break even in {savings.paybackPeriod.toFixed(1)} years</span>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* Tips Card */}
        <Card className="p-6 bg-gradient-to-r from-accent/5 to-primary/5 border-accent/20">
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <span>🚀</span>
            Maximize Your Savings
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-primary">⏰</span>
                <span>Charge during off-peak hours (usually 9 PM - 6 AM)</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary">🏠</span>
                <span>Install a smart charger with scheduling features</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary">☀️</span>
                <span>Consider solar panels for even greater savings</span>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-primary">🔋</span>
                <span>Maintain optimal battery temperature</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary">🚗</span>
                <span>Drive efficiently to maximize range</span>
              </div>
              <div className="flex items-start gap-2">
                <span className="text-primary">📱</span>
                <span>Use apps to find free charging stations</span>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}


