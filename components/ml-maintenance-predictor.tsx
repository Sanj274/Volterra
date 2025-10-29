"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Slider } from "@/components/ui/slider"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from "recharts"
import { Wrench, TrendingUp, Info, CheckCircle2, AlertTriangle, Zap } from "lucide-react"

// ML Model Configuration (simplified for web)
const ML_CONFIG = {
  FEATURES: {
    BATTERY_CAPACITY: { min: 30, max: 120, avg: 70, unit: "kWh" },
    BATTERY_HEALTH: { min: 70, max: 100, avg: 85, unit: "%" },
    RANGE: { min: 150, max: 700, avg: 350, unit: "km" },
    CHARGING_POWER: { min: 15, max: 240, avg: 125, unit: "kW" }
  },
  THRESHOLDS: {
    LOW: 500,
    MEDIUM: 1000,
    HIGH: 1500,
  }
}

interface MaintenancePrediction {
  cost: number
  category: "low" | "medium" | "high" | "very-high"
  categoryText: string
  color: string
  breakdown: {
    capacityImpact: number
    healthImpact: number
    rangeImpact: number
    powerImpact: number
  }
}

export function MLMaintenancePredictor() {
  // Input states
  const [batteryCapacity, setBatteryCapacity] = useState<number>(70)
  const [batteryHealth, setBatteryHealth] = useState<number>(85)
  const [range, setRange] = useState<number>(350)
  const [chargingPower, setChargingPower] = useState<number>(125)
  
  // Prediction state
  const [prediction, setPrediction] = useState<MaintenancePrediction | null>(null)
  const [comparisonData, setComparisonData] = useState<any[]>([])

  // Predict maintenance cost
  const predictMaintenanceCost = (
    capacity: number,
    health: number,
    rangeKm: number,
    power: number
  ): MaintenancePrediction => {
    // Base cost
    let cost = 800

    // Calculate individual impacts
    const capacityImpact = (capacity - 70) * 2
    const healthImpact = (85 - health) * 5
    const rangeImpact = (rangeKm - 350) * 0.2
    const powerImpact = (power - 125) * 0.5

    // Apply adjustments
    cost += capacityImpact
    cost += healthImpact
    cost += rangeImpact
    cost += powerImpact

    // Ensure reasonable bounds
    cost = Math.max(200, Math.min(2000, cost))

    // Categorize
    let category: "low" | "medium" | "high" | "very-high"
    let categoryText: string
    let color: string

    if (cost < ML_CONFIG.THRESHOLDS.LOW) {
      category = "low"
      categoryText = "Low Maintenance"
      color = "#00ff88"
    } else if (cost < ML_CONFIG.THRESHOLDS.MEDIUM) {
      category = "medium"
      categoryText = "Medium Maintenance"
      color = "#00a8ff"
    } else if (cost < ML_CONFIG.THRESHOLDS.HIGH) {
      category = "high"
      categoryText = "High Maintenance"
      color = "#ffc107"
    } else {
      category = "very-high"
      categoryText = "Very High Maintenance"
      color = "#ff3b5c"
    }

    return {
      cost: Math.round(cost),
      category,
      categoryText,
      color,
      breakdown: {
        capacityImpact: Math.round(capacityImpact),
        healthImpact: Math.round(healthImpact),
        rangeImpact: Math.round(rangeImpact),
        powerImpact: Math.round(powerImpact)
      }
    }
  }

  // Generate comparison data
  const generateComparison = () => {
    const scenarios = [
      { name: "Compact EV", capacity: 40, health: 95, range: 250, power: 50 },
      { name: "Mid-Range EV", capacity: 70, health: 85, range: 400, power: 150 },
      { name: "Premium EV", capacity: 100, health: 90, range: 600, power: 220 },
      { name: "Your EV", capacity: batteryCapacity, health: batteryHealth, range: range, power: chargingPower }
    ]

    return scenarios.map(s => {
      const pred = predictMaintenanceCost(s.capacity, s.health, s.range, s.power)
      return {
        name: s.name,
        cost: pred.cost,
        fill: s.name === "Your EV" ? "#00ff88" : "#7e57c2"
      }
    })
  }

  // Update prediction when inputs change
  useEffect(() => {
    const pred = predictMaintenanceCost(batteryCapacity, batteryHealth, range, chargingPower)
    setPrediction(pred)
    setComparisonData(generateComparison())
  }, [batteryCapacity, batteryHealth, range, chargingPower])

  if (!prediction) return null

  // Prepare breakdown data for pie chart
  const breakdownData = [
    { name: "Base Cost", value: 800, fill: "#9e9e9e" },
    { name: "Capacity", value: Math.abs(prediction.breakdown.capacityImpact), fill: "#00ff88" },
    { name: "Health", value: Math.abs(prediction.breakdown.healthImpact), fill: "#ff3b5c" },
    { name: "Range", value: Math.abs(prediction.breakdown.rangeImpact), fill: "#00a8ff" },
    { name: "Power", value: Math.abs(prediction.breakdown.powerImpact), fill: "#ffc107" },
  ].filter(item => item.value > 0)

  // Feature importance data
  const importanceData = [
    { feature: "Battery Health", importance: 35, fill: "#ff3b5c" },
    { feature: "Battery Capacity", importance: 30, fill: "#00ff88" },
    { feature: "Charging Power", importance: 20, fill: "#ffc107" },
    { feature: "Range", importance: 15, fill: "#00a8ff" },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <div className="flex items-center gap-5 mb-4">
          <div className="relative">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl glass-effect flex items-center justify-center glow-accent" style={{ backgroundColor: 'rgba(249, 115, 22, 0.1)' }}>
              <Wrench className="w-8 h-8 md:w-10 md:h-10" style={{ color: '#f97316' }} />
            </div>
            <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-orange-500/20 backdrop-blur-sm rounded-full flex items-center justify-center border border-orange-500/30">
              <span className="text-sm">🔧</span>
            </div>
          </div>
          <div className="flex-1">
            <h1 className="heading-gradient heading-glow text-4xl md:text-5xl mb-2">AI Maintenance Cost Predictor</h1>
            <p className="text-muted-foreground text-base md:text-lg">
              ML-powered maintenance cost prediction based on 4 key vehicle features
            </p>
          </div>
        </div>
      </div>

      {/* Model Info Alert */}
      <Alert className="border-orange-500/50 bg-orange-500/5">
        <Info className="h-5 w-5" />
        <AlertDescription>
          <strong>ML Model: Random Forest</strong> • Trained on 3,000 real EV records • R² Score: ~0.50
          <br />
          <span className="text-xs text-muted-foreground">
            Predicts annual maintenance cost using Battery Capacity, Health, Range, and Charging Power
          </span>
        </AlertDescription>
      </Alert>

      {/* Input Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5 text-orange-500" />
            Vehicle Specifications
          </CardTitle>
          <CardDescription>
            Adjust the 4 key features to see maintenance cost prediction
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Battery Capacity */}
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label htmlFor="capacity">Battery Capacity</Label>
              <span className="text-sm font-bold text-primary">{batteryCapacity} kWh</span>
            </div>
            <Slider
              id="capacity"
              min={ML_CONFIG.FEATURES.BATTERY_CAPACITY.min}
              max={ML_CONFIG.FEATURES.BATTERY_CAPACITY.max}
              step={5}
              value={[batteryCapacity]}
              onValueChange={([value]) => setBatteryCapacity(value)}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Range: {ML_CONFIG.FEATURES.BATTERY_CAPACITY.min}-{ML_CONFIG.FEATURES.BATTERY_CAPACITY.max} kWh
            </p>
          </div>

          {/* Battery Health */}
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label htmlFor="health">Battery Health</Label>
              <span className="text-sm font-bold text-primary">{batteryHealth}%</span>
            </div>
            <Slider
              id="health"
              min={ML_CONFIG.FEATURES.BATTERY_HEALTH.min}
              max={ML_CONFIG.FEATURES.BATTERY_HEALTH.max}
              step={1}
              value={[batteryHealth]}
              onValueChange={([value]) => setBatteryHealth(value)}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Range: {ML_CONFIG.FEATURES.BATTERY_HEALTH.min}-{ML_CONFIG.FEATURES.BATTERY_HEALTH.max}%
            </p>
          </div>

          {/* Range */}
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label htmlFor="range">Range</Label>
              <span className="text-sm font-bold text-primary">{range} km</span>
            </div>
            <Slider
              id="range"
              min={ML_CONFIG.FEATURES.RANGE.min}
              max={ML_CONFIG.FEATURES.RANGE.max}
              step={10}
              value={[range]}
              onValueChange={([value]) => setRange(value)}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Range: {ML_CONFIG.FEATURES.RANGE.min}-{ML_CONFIG.FEATURES.RANGE.max} km
            </p>
          </div>

          {/* Charging Power */}
          <div className="space-y-2">
            <div className="flex justify-between">
              <Label htmlFor="power">Charging Power</Label>
              <span className="text-sm font-bold text-primary">{chargingPower} kW</span>
            </div>
            <Slider
              id="power"
              min={ML_CONFIG.FEATURES.CHARGING_POWER.min}
              max={ML_CONFIG.FEATURES.CHARGING_POWER.max}
              step={5}
              value={[chargingPower]}
              onValueChange={([value]) => setChargingPower(value)}
              className="w-full"
            />
            <p className="text-xs text-muted-foreground">
              Range: {ML_CONFIG.FEATURES.CHARGING_POWER.min}-{ML_CONFIG.FEATURES.CHARGING_POWER.max} kW
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Prediction Result */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Prediction */}
        <Card className="md:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Predicted Annual Maintenance Cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-3">
              <span className="text-5xl font-bold text-orange-500">₹</span>
              <span className="text-6xl font-bold" style={{ color: prediction.color }}>
                {prediction.cost}
              </span>
              <span className="text-2xl text-muted-foreground">/year</span>
            </div>
            <div className="mt-4 flex items-center gap-2">
              {prediction.category === "low" && <CheckCircle2 className="h-5 w-5 text-green-500" />}
              {prediction.category === "medium" && <Info className="h-5 w-5 text-blue-500" />}
              {(prediction.category === "high" || prediction.category === "very-high") && 
                <AlertTriangle className="h-5 w-5 text-orange-500" />}
              <span 
                className="px-3 py-1 rounded-full text-sm font-bold"
                style={{ 
                  backgroundColor: `${prediction.color}20`, 
                  color: prediction.color 
                }}
              >
                {prediction.categoryText}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Category Guide */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm">Cost Categories</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded" style={{ backgroundColor: "#00ff88" }}></div>
              <span className="flex-1">Low</span>
              <span className="text-muted-foreground">&lt; ₹500</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded" style={{ backgroundColor: "#00a8ff" }}></div>
              <span className="flex-1">Medium</span>
              <span className="text-muted-foreground">₹500-₹1000</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded" style={{ backgroundColor: "#ffc107" }}></div>
              <span className="flex-1">High</span>
              <span className="text-muted-foreground">₹1000-₹1500</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded" style={{ backgroundColor: "#ff3b5c" }}></div>
              <span className="flex-1">Very High</span>
              <span className="text-muted-foreground">&gt; ₹1500</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Cost Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle>Cost Impact Breakdown</CardTitle>
            <CardDescription>
              How each feature affects the predicted cost
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={350}>
              <PieChart>
                <Pie
                  data={breakdownData}
                  cx="50%"
                  cy="45%"
                  labelLine={true}
                  label={(entry) => `₹${entry.value}`}
                  outerRadius={80}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {breakdownData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "hsl(var(--card))", 
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    color: "hsl(var(--foreground))"
                  }}
                  labelStyle={{ color: "hsl(var(--foreground))", fontWeight: "bold" }}
                  itemStyle={{ color: "hsl(var(--foreground))" }}
                  formatter={(value: number, name: string) => [`₹${value}`, name]}
                />
                <Legend 
                  verticalAlign="bottom" 
                  height={40}
                  wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Feature Importance */}
        <Card>
          <CardHeader>
            <CardTitle>Feature Importance</CardTitle>
            <CardDescription>
              Which features matter most for prediction
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={importanceData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" opacity={0.5} stroke="#444" />
                <XAxis 
                  type="number" 
                  domain={[0, 40]} 
                  stroke="#ffc107"
                  tick={{ fill: '#ffd54f', fontWeight: 500 }}
                  tickLine={{ stroke: '#ffc107' }}
                  axisLine={{ stroke: '#ffc107', strokeWidth: 2 }}
                />
                <YAxis 
                  type="category" 
                  dataKey="feature" 
                  width={130} 
                  stroke="#ffc107"
                  tick={{ fill: '#ffd54f', fontWeight: 500 }}
                  tickLine={{ stroke: '#ffc107' }}
                  axisLine={{ stroke: '#ffc107', strokeWidth: 2 }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: "hsl(var(--card))", 
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                    color: "hsl(var(--foreground))"
                  }}
                  labelStyle={{ color: "hsl(var(--foreground))", fontWeight: "bold" }}
                  itemStyle={{ color: "hsl(var(--foreground))" }}
                  formatter={(value: number) => [`${value}%`, 'Importance']}
                />
                <Bar dataKey="importance" fill="#7e57c2">
                  {importanceData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Comparison Chart */}
      <Card>
        <CardHeader>
          <CardTitle>EV Type Comparison</CardTitle>
          <CardDescription>
            Compare your EV's predicted cost with typical vehicle categories
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <BarChart data={comparisonData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.5} stroke="#444" />
              <XAxis 
                dataKey="name" 
                stroke="#7e57c2"
                tick={{ fill: '#9c7fd6', fontWeight: 500 }}
                tickLine={{ stroke: '#7e57c2' }}
                axisLine={{ stroke: '#7e57c2', strokeWidth: 2 }}
              />
              <YAxis 
                stroke="#7e57c2"
                tick={{ fill: '#9c7fd6', fontWeight: 500 }}
                tickLine={{ stroke: '#7e57c2' }}
                axisLine={{ stroke: '#7e57c2', strokeWidth: 2 }}
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))", 
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  color: "hsl(var(--foreground))"
                }}
                labelStyle={{ color: "hsl(var(--foreground))", fontWeight: "bold" }}
                itemStyle={{ color: "hsl(var(--foreground))" }}
                formatter={(value: number) => [`₹${value}`, 'Annual Cost']}
              />
              <Legend />
              <Bar dataKey="cost" fill="#7e57c2" name="Maintenance Cost (₹)">
                {comparisonData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Model Details */}
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="text-sm">ML Model Information</CardTitle>
        </CardHeader>
        <CardContent className="text-xs font-mono space-y-1 text-muted-foreground">
          <div>Algorithm: <span className="text-foreground">Random Forest Regressor</span></div>
          <div>Training Data: <span className="text-foreground">3,000 real EV records</span></div>
          <div>Features Used: <span className="text-foreground">4 (Capacity, Health, Range, Power)</span></div>
          <div>Performance: <span className="text-foreground">R² ≈ 0.50, RMSE ≈ ₹450</span></div>
          <div>Model Type: <span className="text-foreground">Simplified linear approximation for web</span></div>
          <div>Note: <span className="text-foreground">Predictions are estimates based on average patterns</span></div>
        </CardContent>
      </Card>
    </div>
  )
}




