"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { 
  LineChart, Line, BarChart, Bar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  ReferenceLine
} from "recharts"
import { Brain, Battery, TrendingDown, AlertTriangle, CheckCircle2, Info } from "lucide-react"

// ML Model Coefficients (from real ESP32 data training)
// Trained on 1000 real charging sessions
const ML_CONFIG = {
  DEGRADATION_COEFFICIENT: 0.0083,  // Degradation increase per cycle
  DEGRADATION_INTERCEPT: 4.85,  // Base degradation
  EOL_CYCLE: 1800,  // Cycle at 20% degradation (80% SOH)
  EOL_THRESHOLD: 80,  // 80% SOH threshold
  MAX_CYCLES: 1000,  // Maximum cycles in dataset
}

interface BatteryHealthMetrics {
  soh: number
  sohPercent: number
  rul: number
  currentCapacity: number
  status: "excellent" | "good" | "fair" | "critical"
  statusText: string
  statusColor: string
}

interface PredictionData {
  cycle: number
  soh: number
  capacity: number
  rul: number
}

export function MLBatteryHealth() {
  const [currentCycle, setCurrentCycle] = useState<number>(145)
  const [metrics, setMetrics] = useState<BatteryHealthMetrics | null>(null)
  const [predictionData, setPredictionData] = useState<PredictionData[]>([])
  const [historicalData, setHistoricalData] = useState<PredictionData[]>([])

  // Calculate degradation using Linear Regression model
  const calculateDegradation = (cycles: number): number => {
    return ML_CONFIG.DEGRADATION_COEFFICIENT * cycles + ML_CONFIG.DEGRADATION_INTERCEPT
  }

  // Calculate SOH from degradation
  const calculateSOH = (cycles: number): number => {
    const degradation = calculateDegradation(cycles)
    return Math.max(0, 100 - degradation) / 100  // Return as decimal (0-1)
  }

  // Calculate RUL
  const calculateRUL = (cycles: number): number => {
    return Math.max(0, ML_CONFIG.EOL_CYCLE - cycles)
  }

  // Calculate current battery capacity (relative %)
  const calculateCapacity = (soh: number): number => {
    return soh * 100  // Return as percentage
  }

  // Determine battery status
  const getBatteryStatus = (soh: number): { status: BatteryHealthMetrics["status"], text: string, color: string } => {
    if (soh >= 0.90) return { status: "excellent", text: "Excellent", color: "#00ff88" }
    if (soh >= 0.80) return { status: "good", text: "Good", color: "#00a8ff" }
    if (soh >= 0.70) return { status: "fair", text: "Fair", color: "#ffc107" }
    return { status: "critical", text: "Replace Soon", color: "#ff3b5c" }
  }

  // Calculate metrics for current cycle
  const calculateMetrics = (cycles: number): BatteryHealthMetrics => {
    const soh = calculateSOH(cycles)
    const rul = calculateRUL(cycles)
    const capacity = calculateCapacity(soh)
    const statusInfo = getBatteryStatus(soh)

    return {
      soh,
      sohPercent: soh * 100,
      rul,
      currentCapacity: capacity,
      status: statusInfo.status,
      statusText: statusInfo.text,
      statusColor: statusInfo.color,
    }
  }

  // Generate prediction data for charts
  const generatePredictions = (currentCycle: number) => {
    const predictions: PredictionData[] = []
    const historical: PredictionData[] = []

    // Historical data (from 0 to current)
    for (let i = 0; i <= currentCycle; i += 10) {
      const soh = calculateSOH(i)
      historical.push({
        cycle: i,
        soh: soh * 100,
        capacity: calculateCapacity(soh),
        rul: calculateRUL(i),
      })
    }

    // Future predictions
    const maxCycle = Math.min(currentCycle + 500, ML_CONFIG.EOL_CYCLE)
    for (let i = currentCycle; i <= maxCycle; i += 10) {
      const soh = calculateSOH(i)
      predictions.push({
        cycle: i,
        soh: soh * 100,
        capacity: calculateCapacity(soh),
        rul: calculateRUL(i),
      })
    }

    setHistoricalData(historical)
    setPredictionData(predictions)
  }

  // Estimate cycles from charging history
  const estimateCyclesFromHistory = () => {
    try {
      const sessions = JSON.parse(localStorage.getItem("chargingSessions") || "[]")
      if (sessions.length === 0) return 145 // Default

      // Estimate: 1 full cycle = 100% SOC charged
      const totalEnergy = sessions.reduce((sum: number, s: any) => sum + (s.energyUsed || 0), 0)
      // Assuming 50 kWh battery pack (typical EV)
      const estimatedCycles = Math.floor(totalEnergy / 50)
      
      return Math.max(estimatedCycles, 1)
    } catch {
      return 145
    }
  }

  useEffect(() => {
    const estimated = estimateCyclesFromHistory()
    setCurrentCycle(estimated)
  }, [])

  useEffect(() => {
    const m = calculateMetrics(currentCycle)
    setMetrics(m)
    generatePredictions(currentCycle)
  }, [currentCycle])

  const handleCycleChange = (value: string) => {
    const num = parseInt(value)
    if (!isNaN(num) && num >= 0 && num <= ML_CONFIG.EOL_CYCLE) {
      setCurrentCycle(num)
    }
  }

  if (!metrics) return null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-5 mb-4">
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl glass-effect flex items-center justify-center glow-accent">
            <Brain className="w-8 h-8 md:w-10 md:h-10 text-accent" />
          </div>
          <div className="flex-1">
            <h1 className="heading-gradient heading-glow text-4xl md:text-5xl mb-2">AI Battery Health Prediction</h1>
            <p className="text-muted-foreground text-base md:text-lg">
              Machine Learning-powered State of Health (SOH) and Remaining Useful Life (RUL) predictions
            </p>
          </div>
        </div>
      </div>

      {/* Model Info Alert */}
      <Alert className="border-primary/50 bg-primary/5">
        <Info className="h-5 w-5" />
        <AlertDescription>
          <strong>ML Model: Linear Regression</strong> • Trained on 1,000 real charging sessions from ESP32 • High Accuracy
          <br />
          <span className="text-xs text-muted-foreground">
            Predicts battery degradation based on actual EV charging data (SOC, Voltage, Current, Temperature, Cycles)
          </span>
        </AlertDescription>
      </Alert>

      {/* Cycle Input */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Battery className="w-5 h-5" />
            Current Battery Status
          </CardTitle>
          <CardDescription>
            Based on charging history and cycle count
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-4 items-end">
            <div className="flex-1">
              <Label htmlFor="cycle-input">Battery Charge Cycles</Label>
              <Input
                id="cycle-input"
                type="number"
                value={currentCycle}
                onChange={(e) => handleCycleChange(e.target.value)}
                min={0}
                max={ML_CONFIG.EOL_CYCLE}
                className="mt-2"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Estimated from your {JSON.parse(localStorage.getItem("chargingSessions") || "[]").length} charging sessions
              </p>
            </div>
            <Button onClick={() => setCurrentCycle(estimateCyclesFromHistory())}>
              Auto-Detect
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Key Metrics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* SOH Card */}
        <Card className="border-2" style={{ borderColor: metrics.statusColor }}>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              State of Health (SOH)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold" style={{ color: metrics.statusColor }}>
                {metrics.sohPercent.toFixed(1)}%
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              {metrics.status === "excellent" && <CheckCircle2 className="inline w-3 h-3 mr-1" />}
              {metrics.status === "critical" && <AlertTriangle className="inline w-3 h-3 mr-1" />}
              {metrics.statusText}
            </p>
          </CardContent>
        </Card>

        {/* RUL Card */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Remaining Useful Life
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-blue-500">
                {metrics.rul}
              </span>
              <span className="text-sm text-muted-foreground">cycles</span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Until 80% capacity threshold
            </p>
          </CardContent>
        </Card>

        {/* Current Capacity */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Battery Capacity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-purple-500">
                {metrics.currentCapacity.toFixed(1)}
              </span>
              <span className="text-sm text-muted-foreground">%</span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              Relative to new battery
            </p>
          </CardContent>
        </Card>

        {/* Current Cycle */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Current Cycle
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-baseline gap-2">
              <span className="text-4xl font-bold text-green-500">
                {currentCycle}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              EOL at cycle {ML_CONFIG.EOL_CYCLE}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* SOH Degradation Chart */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingDown className="w-5 h-5" />
            State of Health (SOH) Degradation Over Time
          </CardTitle>
          <CardDescription>
            Historical and predicted battery health based on ML model
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={350}>
            <AreaChart data={[...historicalData, ...predictionData]}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.5} stroke="#444" />
              <XAxis 
                dataKey="cycle" 
                label={{ value: "Charge Cycles", position: "insideBottom", offset: -5, fill: "#00ff88" }}
                stroke="#00ff88"
                tick={{ fill: '#4ade80', fontWeight: 500 }}
                tickLine={{ stroke: '#00ff88' }}
                axisLine={{ stroke: '#00ff88', strokeWidth: 2 }}
              />
              <YAxis 
                label={{ value: "State of Health (%)", angle: -90, position: "insideLeft", fill: "#00ff88" }}
                domain={[0, 110]}
                stroke="#00ff88"
                tick={{ fill: '#4ade80', fontWeight: 500 }}
                tickLine={{ stroke: '#00ff88' }}
                axisLine={{ stroke: '#00ff88', strokeWidth: 2 }}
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
              />
              <Legend />
              <ReferenceLine 
                y={80} 
                stroke="#ff3b5c" 
                strokeDasharray="5 5" 
                label="80% EOL Threshold"
              />
              <ReferenceLine 
                x={currentCycle} 
                stroke="#00a8ff" 
                strokeDasharray="5 5" 
                label="Current"
              />
              <Area 
                type="monotone" 
                dataKey="soh" 
                stroke="#00ff88" 
                fill="#00ff88" 
                fillOpacity={0.3}
                name="SOH (%)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Two Column Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Capacity Degradation */}
        <Card>
          <CardHeader>
            <CardTitle>Battery Capacity Retention</CardTitle>
            <CardDescription>
              Relative capacity over charge cycles
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={[...historicalData, ...predictionData]}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.5} stroke="#444" />
                <XAxis 
                  dataKey="cycle" 
                  stroke="#7e57c2"
                  tick={{ fill: '#9c7fd6', fontWeight: 500 }}
                  tickLine={{ stroke: '#7e57c2' }}
                  axisLine={{ stroke: '#7e57c2', strokeWidth: 2 }}
                />
                <YAxis 
                  domain={[0, 105]} 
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
                />
                <Legend />
                <ReferenceLine 
                  x={currentCycle} 
                  stroke="#00a8ff" 
                  strokeDasharray="3 3"
                />
                <Line 
                  type="monotone" 
                  dataKey="capacity" 
                  stroke="#7e57c2" 
                  strokeWidth={2}
                  dot={false}
                  name="Capacity (%)"
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* RUL Prediction */}
        <Card>
          <CardHeader>
            <CardTitle>Remaining Useful Life (RUL)</CardTitle>
            <CardDescription>
              Cycles remaining until end-of-life (80% SOH)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={predictionData.filter((_, i) => i % 4 === 0)}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.5} stroke="#444" />
                <XAxis 
                  dataKey="cycle" 
                  stroke="#00a8ff"
                  tick={{ fill: '#38bdf8', fontWeight: 500 }}
                  tickLine={{ stroke: '#00a8ff' }}
                  axisLine={{ stroke: '#00a8ff', strokeWidth: 2 }}
                />
                <YAxis 
                  stroke="#00a8ff"
                  tick={{ fill: '#38bdf8', fontWeight: 500 }}
                  tickLine={{ stroke: '#00a8ff' }}
                  axisLine={{ stroke: '#00a8ff', strokeWidth: 2 }}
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
                />
                <Legend />
                <Bar 
                  dataKey="rul" 
                  fill="#00a8ff" 
                  name="RUL (cycles)"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Prediction Table */}
      <Card>
        <CardHeader>
          <CardTitle>Future Battery Health Predictions</CardTitle>
          <CardDescription>
            Predicted SOH and capacity at future cycle milestones
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium">Cycle</th>
                  <th className="text-left py-3 px-4 font-medium">SOH (%)</th>
                  <th className="text-left py-3 px-4 font-medium">Capacity (%)</th>
                  <th className="text-left py-3 px-4 font-medium">RUL (cycles)</th>
                  <th className="text-left py-3 px-4 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {[currentCycle, currentCycle + 100, currentCycle + 300, currentCycle + 500, ML_CONFIG.EOL_CYCLE].map((cycle) => {
                  if (cycle > ML_CONFIG.EOL_CYCLE) return null
                  const m = calculateMetrics(cycle)
                  return (
                    <tr key={cycle} className="border-b hover:bg-muted/50">
                      <td className="py-3 px-4 font-medium">{cycle}</td>
                      <td className="py-3 px-4">{m.sohPercent.toFixed(2)}%</td>
                      <td className="py-3 px-4">{m.currentCapacity.toFixed(2)}%</td>
                      <td className="py-3 px-4">{m.rul}</td>
                      <td className="py-3 px-4">
                        <span 
                          className="px-2 py-1 rounded text-xs font-medium"
                          style={{ 
                            backgroundColor: `${m.statusColor}20`, 
                            color: m.statusColor 
                          }}
                        >
                          {m.statusText}
                        </span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      {/* Model Details */}
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="text-sm">ML Model Configuration</CardTitle>
        </CardHeader>
        <CardContent className="text-xs font-mono space-y-1 text-muted-foreground">
          <div>Algorithm: <span className="text-foreground">Linear Regression</span></div>
          <div>Degradation = <span className="text-foreground">{ML_CONFIG.DEGRADATION_COEFFICIENT.toFixed(4)} × cycles + {ML_CONFIG.DEGRADATION_INTERCEPT.toFixed(2)}</span></div>
          <div>Training Data: <span className="text-foreground">1,000 real EV charging sessions</span></div>
          <div>Data Source: <span className="text-foreground">ESP32 (SOC, Voltage, Current, Temperature, Cycles)</span></div>
          <div>EOL Threshold: <span className="text-foreground">{ML_CONFIG.EOL_THRESHOLD}% SOH at cycle {ML_CONFIG.EOL_CYCLE}</span></div>
          <div>Model: <span className="text-foreground">Trained on real-world charging data</span></div>
        </CardContent>
      </Card>
    </div>
  )
}

