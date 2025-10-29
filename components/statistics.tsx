"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { BarChart3, TrendingUp, DollarSign, Zap, Calendar, Download } from "lucide-react"
import { BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, Area, AreaChart } from "recharts"
import { CarVisual } from "@/components/car-visual"
import { EvCarIcon } from "@/components/ev-car-icon"

interface ChargingSession {
  startMeterReading: number
  endMeterReading: number
  energyUsed: number
  cost: number
  duration: number
  timestamp: string
}

interface MonthlyData {
  month: string
  energy: number
  cost: number
  sessions: number
}

interface DailyData {
  day: string
  energy: number
  cost: number
}

export function Statistics() {
  const [sessions, setSessions] = useState<ChargingSession[]>([])
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([])
  const [weeklyData, setWeeklyData] = useState<DailyData[]>([])
  const [loading, setLoading] = useState(true)
  const [timeRange, setTimeRange] = useState<"week" | "month" | "year">("month")

  // Generate dummy data for demonstration
  const generateDummyData = (): ChargingSession[] => {
    const dummyData: ChargingSession[] = []
    const now = new Date()
    
    // Generate 30 dummy sessions over the past 6 months
    for (let i = 0; i < 30; i++) {
      const daysAgo = Math.floor(Math.random() * 180) // Random day in last 6 months
      const timestamp = new Date(now.getTime() - daysAgo * 24 * 60 * 60 * 1000)
      
      const energyUsed = 20 + Math.random() * 40 // 20-60 kWh
      const cost = energyUsed * (5 + Math.random() * 3) // ₹5-8 per kWh
      const duration = energyUsed * 60 * 60 / 7 // Assuming 7kW charger
      
      dummyData.push({
        startMeterReading: Math.random() * 1000,
        endMeterReading: Math.random() * 1000 + energyUsed,
        energyUsed,
        cost,
        duration,
        timestamp: timestamp.toISOString()
      })
    }
    
    return dummyData.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
  }

  useEffect(() => {
    loadData()
  }, [timeRange])

  const loadData = () => {
    setLoading(true)
    try {
      let history = JSON.parse(localStorage.getItem("chargingHistory") || "[]")
      
      // Add dummy data if no sessions exist
      if (history.length === 0) {
        history = generateDummyData()
        // Don't save dummy data to localStorage to avoid persistence
      }
      
      setSessions(history)
      
      // Process monthly data
      const monthlyMap = new Map<string, { energy: number; cost: number; sessions: number }>()
      const weeklyMap = new Map<string, { energy: number; cost: number }>()
      
      const now = new Date()
      const monthsAgo = new Date(now)
      monthsAgo.setMonth(now.getMonth() - 12)
      
      history.forEach((session: ChargingSession) => {
        const date = new Date(session.timestamp)
        
        // Monthly aggregation
        const monthKey = date.toLocaleDateString("en-US", { year: "numeric", month: "short" })
        if (!monthlyMap.has(monthKey)) {
          monthlyMap.set(monthKey, { energy: 0, cost: 0, sessions: 0 })
        }
        const monthData = monthlyMap.get(monthKey)!
        monthData.energy += session.energyUsed
        monthData.cost += session.cost
        monthData.sessions += 1
        
        // Weekly aggregation (last 7 days)
        const daysAgo = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24))
        if (daysAgo < 7) {
          const dayKey = date.toLocaleDateString("en-US", { weekday: "short" })
          if (!weeklyMap.has(dayKey)) {
            weeklyMap.set(dayKey, { energy: 0, cost: 0 })
          }
          const dayData = weeklyMap.get(dayKey)!
          dayData.energy += session.energyUsed
          dayData.cost += session.cost
        }
      })
      
      const monthly = Array.from(monthlyMap.entries())
        .map(([month, data]) => ({ month, ...data }))
        .slice(-12)
        .reverse()
      
      // Create all 7 days with proper ordering
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
      const todayIndex = now.getDay()
      const orderedDays = []
      
      // Generate last 7 days in order
      for (let i = 6; i >= 0; i--) {
        const dayIndex = (todayIndex - i + 7) % 7
        const dayName = dayNames[dayIndex]
        orderedDays.push({
          day: dayName,
          energy: weeklyMap.get(dayName)?.energy || 0,
          cost: weeklyMap.get(dayName)?.cost || 0
        })
      }
      
      const weekly = orderedDays
      
      setMonthlyData(monthly)
      setWeeklyData(weekly)
    } catch (error) {
      console.error("Error loading statistics:", error)
    } finally {
      setLoading(false)
    }
  }

  const totalSessions = sessions.length
  const totalCost = sessions.reduce((sum, s) => sum + s.cost, 0)
  const totalEnergy = sessions.reduce((sum, s) => sum + s.energyUsed, 0)
  const avgCost = totalSessions > 0 ? totalCost / totalSessions : 0
  const avgEnergy = totalSessions > 0 ? totalEnergy / totalSessions : 0

  // Calculate trends
  const recentSessions = sessions.slice(0, 10)
  const olderSessions = sessions.slice(10, 20)
  const recentAvgCost = recentSessions.length > 0 ? recentSessions.reduce((sum, s) => sum + s.cost, 0) / recentSessions.length : 0
  const olderAvgCost = olderSessions.length > 0 ? olderSessions.reduce((sum, s) => sum + s.cost, 0) / olderSessions.length : 0
  const costTrend = olderAvgCost > 0 ? ((recentAvgCost - olderAvgCost) / olderAvgCost) * 100 : 0

  // Cost distribution by range
  const costRanges = [
    { name: "₹0-₹200", value: sessions.filter(s => s.cost < 200).length },
    { name: "₹200-₹400", value: sessions.filter(s => s.cost >= 200 && s.cost < 400).length },
    { name: "₹400-₹600", value: sessions.filter(s => s.cost >= 400 && s.cost < 600).length },
    { name: "₹600+", value: sessions.filter(s => s.cost >= 600).length },
  ]

  const COLORS = ["#8b5cf6", "#3b82f6", "#10b981", "#f59e0b"]

  const exportStatsPDF = () => {
    // For now, we'll create a detailed text report that can be printed to PDF
    const report = `
EV CHARGING STATISTICS REPORT
Generated: ${new Date().toLocaleDateString()}

SUMMARY
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Total Sessions: ${totalSessions}
Total Energy: ${totalEnergy.toFixed(2)} kWh
Total Cost: ₹${totalCost.toFixed(2)}
Average Cost per Session: ₹${avgCost.toFixed(2)}
Average Energy per Session: ${avgEnergy.toFixed(2)} kWh

MONTHLY BREAKDOWN
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
${monthlyData.map(m => `${m.month}: ${m.sessions} sessions, ${m.energy.toFixed(2)} kWh, ₹${m.cost.toFixed(2)}`).join('\n')}

TRENDS
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Cost Trend: ${costTrend >= 0 ? '+' : ''}${costTrend.toFixed(2)}%
Recent Average: ₹${recentAvgCost.toFixed(2)} per session
Previous Average: ₹${olderAvgCost.toFixed(2)} per session

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
Generated by Volterra - EV Charging Cost Calculator
    `.trim()

    const blob = new Blob([report], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = `charging-statistics-${new Date().toISOString().split("T")[0]}.txt`
    link.click()
    URL.revokeObjectURL(url)
  }

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="text-center py-12">
          <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading statistics...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-7xl mx-auto">
      <div className="grid gap-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-5">
              <div className="relative">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-xl glass-effect flex items-center justify-center glow-accent">
                  <BarChart3 className="w-8 h-8 md:w-10 md:h-10 text-accent" />
                </div>
              </div>
              <div className="flex-1">
                <h1 className="heading-gradient heading-glow text-4xl md:text-5xl mb-2">Statistics</h1>
                <p className="text-muted-foreground text-base md:text-lg">Comprehensive analytics of your charging history</p>
              </div>
            </div>
            <Button onClick={exportStatsPDF} variant="outline" className="glass-effect border-primary/30 hover-glow">
              <Download className="w-4 h-4 mr-2" />
              Export Report
            </Button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="p-5 bg-gradient-to-br from-purple-500/10 to-purple-600/5 border-purple-500/20 hover:shadow-lg transition-smooth">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-purple-500/20 flex items-center justify-center">
                <Calendar className="w-5 h-5 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="text-sm text-muted-foreground font-medium">Total Sessions</div>
            </div>
            <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">{totalSessions}</div>
          </Card>

          <Card className="p-5 bg-gradient-to-br from-blue-500/10 to-blue-600/5 border-blue-500/20 hover:shadow-lg transition-smooth">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-blue-500/20 flex items-center justify-center">
                <Zap className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              </div>
              <div className="text-sm text-muted-foreground font-medium">Total Energy</div>
            </div>
            <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">{totalEnergy.toFixed(1)}</div>
            <div className="text-xs text-muted-foreground mt-1">kWh</div>
          </Card>

          <Card className="p-5 bg-gradient-to-br from-green-500/10 to-green-600/5 border-green-500/20 hover:shadow-lg transition-smooth">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-green-500/20 flex items-center justify-center">
                <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
              </div>
              <div className="text-sm text-muted-foreground font-medium">Total Cost</div>
            </div>
            <div className="text-3xl font-bold text-green-600 dark:text-green-400">₹{totalCost.toFixed(2)}</div>
          </Card>

          <Card className="p-5 bg-gradient-to-br from-orange-500/10 to-orange-600/5 border-orange-500/20 hover:shadow-lg transition-smooth">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-lg bg-orange-500/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              </div>
              <div className="text-sm text-muted-foreground font-medium">Avg Cost</div>
            </div>
            <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">₹{avgCost.toFixed(2)}</div>
            <div className="text-xs text-muted-foreground mt-1">per session</div>
          </Card>
        </div>

        {/* Trend Card */}
        <Card className={`p-6 ${costTrend >= 0 ? 'bg-red-500/10 border-red-500/20' : 'bg-green-500/10 border-green-500/20'}`}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <TrendingUp className={`w-6 h-6 ${costTrend >= 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`} />
              <div>
                <h3 className="text-lg font-bold">Cost Trend</h3>
                <p className="text-sm text-muted-foreground">Recent 10 sessions vs previous 10</p>
              </div>
            </div>
            <div className="text-right">
              <div className={`text-3xl font-bold ${costTrend >= 0 ? 'text-red-600 dark:text-red-400' : 'text-green-600 dark:text-green-400'}`}>
                {costTrend >= 0 ? '+' : ''}{costTrend.toFixed(1)}%
              </div>
              <p className="text-sm text-muted-foreground">{costTrend >= 0 ? 'Increasing' : 'Decreasing'}</p>
            </div>
          </div>
        </Card>

        {/* Charts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Monthly Energy Chart */}
          <Card className="p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-primary" />
              Monthly Energy Usage
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                <XAxis 
                  dataKey="month" 
                  stroke="#8b5cf6" 
                  fontSize={13} 
                  tick={{ fill: '#a78bfa', fontWeight: 500 }}
                  tickLine={{ stroke: '#8b5cf6' }}
                  axisLine={{ stroke: '#8b5cf6', strokeWidth: 2 }}
                />
                <YAxis 
                  stroke="#8b5cf6" 
                  fontSize={13} 
                  tick={{ fill: '#a78bfa', fontWeight: 500 }}
                  tickLine={{ stroke: '#8b5cf6' }}
                  axisLine={{ stroke: '#8b5cf6', strokeWidth: 2 }}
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
                  formatter={(value: number) => [`${value.toFixed(2)} kWh`, 'Energy']}
                />
                <Bar dataKey="energy" fill="#8b5cf6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          {/* Monthly Cost Chart */}
          <Card className="p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
              Monthly Cost Trend
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                <XAxis 
                  dataKey="month" 
                  stroke="#10b981" 
                  fontSize={13} 
                  tick={{ fill: '#34d399', fontWeight: 500 }}
                  tickLine={{ stroke: '#10b981' }}
                  axisLine={{ stroke: '#10b981', strokeWidth: 2 }}
                />
                <YAxis 
                  stroke="#10b981" 
                  fontSize={13} 
                  tick={{ fill: '#34d399', fontWeight: 500 }}
                  tickLine={{ stroke: '#10b981' }}
                  axisLine={{ stroke: '#10b981', strokeWidth: 2 }}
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
                  formatter={(value: number) => [`₹${value.toFixed(2)}`, 'Cost']}
                />
                <Area 
                  type="monotone" 
                  dataKey="cost" 
                  stroke="#10b981" 
                  fill="#10b981"
                  fillOpacity={0.3}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          {/* Weekly Trend */}
          <Card className="p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Zap className="w-5 h-5 text-accent" />
              Last 7 Days Activity
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={weeklyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                <XAxis 
                  dataKey="day" 
                  stroke="#3b82f6" 
                  fontSize={13} 
                  tick={{ fill: '#60a5fa', fontWeight: 500 }}
                  tickLine={{ stroke: '#3b82f6' }}
                  axisLine={{ stroke: '#3b82f6', strokeWidth: 2 }}
                />
                <YAxis 
                  stroke="#3b82f6" 
                  fontSize={13} 
                  tick={{ fill: '#60a5fa', fontWeight: 500 }}
                  tickLine={{ stroke: '#3b82f6' }}
                  axisLine={{ stroke: '#3b82f6', strokeWidth: 2 }}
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
                  formatter={(value: number) => [`${value.toFixed(2)} kWh`, 'Energy']}
                />
                <Line 
                  type="monotone" 
                  dataKey="energy" 
                  stroke="#3b82f6" 
                  strokeWidth={3}
                  dot={{ fill: "#3b82f6", r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </Card>

          {/* Cost Distribution */}
          <Card className="p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-orange-600 dark:text-orange-400" />
              Cost Distribution
            </h3>
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={costRanges}
                  cx="50%"
                  cy="50%"
                  labelLine={true}
                  label={({ name, percent }) => `${name} (${(percent * 100).toFixed(0)}%)`}
                  outerRadius={90}
                  fill="#8884d8"
                  dataKey="value"
                  stroke="#ffffff"
                  strokeWidth={2}
                >
                  {costRanges.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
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
                  formatter={(value: number) => `${value} sessions`}
                />
              </PieChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Insights Card */}
        <Card className="p-6 bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
          <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
            <span>💡</span>
            Insights & Recommendations
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-semibold">Usage Patterns</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• Average {avgEnergy.toFixed(1)} kWh per session</li>
                <li>• Average cost ₹{avgCost.toFixed(2)} per session</li>
                <li>• Most sessions cost between ₹200-₹400</li>
              </ul>
            </div>
            <div className="space-y-2">
              <h4 className="font-semibold">Cost Optimization</h4>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>• {costTrend >= 0 ? 'Consider charging during off-peak hours' : 'Great cost management!'}</li>
                <li>• Monitor electricity rate changes</li>
                <li>• Track charging efficiency over time</li>
              </ul>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

