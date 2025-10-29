"use client"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { CalendarIcon, Download, Filter, Search, TrendingUp, TrendingDown, BarChart3, FileText } from "lucide-react"
import { format } from "date-fns"
import { cn } from "@/lib/utils"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts"
import { EvCarIcon } from "@/components/ev-car-icon"
import { CarVisual } from "@/components/car-visual"

interface ChargingSession {
  startMeterReading: number
  endMeterReading: number
  energyUsed: number
  cost: number
  duration: number
  timestamp: string
}

export function History() {
  const [sessions, setSessions] = useState<ChargingSession[]>([])
  const [filteredSessions, setFilteredSessions] = useState<ChargingSession[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [sortBy, setSortBy] = useState<"date" | "cost" | "energy" | "duration">("date")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const [dateFilter, setDateFilter] = useState<"all" | "week" | "month" | "year">("all")
  const [selectedDate, setSelectedDate] = useState<Date>()
  const [showCalendar, setShowCalendar] = useState(false)

  useEffect(() => {
    try {
      const history = JSON.parse(localStorage.getItem("chargingHistory") || "[]")
      
      // Clean up and validate session data
      const validSessions = history.filter((session: any) => {
        return session && 
               typeof session.timestamp === 'string' &&
               (session.energyUsed !== undefined || session.totalKwh !== undefined) &&
               (session.cost !== undefined || session.totalCost !== undefined)
      }).map((session: any) => {
        // Normalize property names for backward compatibility
        return {
          startMeterReading: session.startMeterReading || 0,
          endMeterReading: session.endMeterReading || 0,
          energyUsed: session.energyUsed || session.totalKwh || 0,
          cost: session.cost || session.totalCost || 0,
          duration: session.duration || 0,
          timestamp: session.timestamp,
        }
      })
      
      setSessions(
        validSessions.sort(
          (a: ChargingSession, b: ChargingSession) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime(),
        ),
      )
      
      // Save cleaned data back to localStorage
      if (validSessions.length !== history.length || 
          JSON.stringify(validSessions) !== JSON.stringify(history)) {
        localStorage.setItem("chargingHistory", JSON.stringify(validSessions))
      }
    } catch (error) {
      console.error("Error loading history:", error)
      setSessions([])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    let filtered = [...sessions]

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(session => 
        formatDate(session.timestamp).toLowerCase().includes(searchTerm.toLowerCase()) ||
        session.energyUsed.toString().includes(searchTerm) ||
        session.cost.toString().includes(searchTerm)
      )
    }

    // Date filter
    if (dateFilter !== "all") {
      const now = new Date()
      const filterDate = new Date()
      
      switch (dateFilter) {
        case "week":
          filterDate.setDate(now.getDate() - 7)
          break
        case "month":
          filterDate.setMonth(now.getMonth() - 1)
          break
        case "year":
          filterDate.setFullYear(now.getFullYear() - 1)
          break
      }
      
      filtered = filtered.filter(session => new Date(session.timestamp) >= filterDate)
    }

    // Specific date filter
    if (selectedDate) {
      filtered = filtered.filter(session => {
        const sessionDate = new Date(session.timestamp)
        return sessionDate.toDateString() === selectedDate.toDateString()
      })
    }

    // Sort
    filtered.sort((a, b) => {
      let aValue: number | string
      let bValue: number | string
      
      switch (sortBy) {
        case "date":
          aValue = new Date(a.timestamp).getTime()
          bValue = new Date(b.timestamp).getTime()
          break
        case "cost":
          aValue = a.cost
          bValue = b.cost
          break
        case "energy":
          aValue = a.energyUsed
          bValue = b.energyUsed
          break
        case "duration":
          aValue = a.duration
          bValue = b.duration
          break
        default:
          aValue = new Date(a.timestamp).getTime()
          bValue = new Date(b.timestamp).getTime()
      }
      
      if (sortOrder === "asc") {
        return aValue < bValue ? -1 : aValue > bValue ? 1 : 0
      } else {
        return aValue > bValue ? -1 : aValue < bValue ? 1 : 0
      }
    })

    setFilteredSessions(filtered)
  }, [sessions, searchTerm, sortBy, sortOrder, dateFilter, selectedDate])

  const deleteSession = (index: number) => {
    const sessionToDelete = filteredSessions[index]
    const originalIndex = sessions.findIndex(s => s.timestamp === sessionToDelete.timestamp)
    
    const updated = sessions.filter((_, i) => i !== originalIndex)
    setSessions(updated)
    localStorage.setItem("chargingHistory", JSON.stringify(updated))
  }

  const clearAll = () => {
    if (confirm("Are you sure you want to delete all sessions?")) {
      setSessions([])
      localStorage.setItem("chargingHistory", "[]")
    }
  }

  const exportToCSV = () => {
    if (filteredSessions.length === 0) {
      alert("No sessions to export")
      return
    }

    // Create CSV header
    const headers = [
      "Date",
      "Start Meter (kWh)",
      "End Meter (kWh)",
      "Energy Used (kWh)",
      "Duration",
      "Cost (₹)",
      "Cost per kWh (₹/kWh)",
    ]

    // Create CSV rows
    const rows = filteredSessions.map((session) => [
      formatDate(session.timestamp),
      (session.startMeterReading || 0).toFixed(2),
      (session.endMeterReading || 0).toFixed(2),
      (session.energyUsed || 0).toFixed(2),
      formatTime(session.duration || 0),
      (session.cost || 0).toFixed(2),
      ((session.cost || 0) / (session.energyUsed || 1)).toFixed(3),
    ])

    // Add summary rows
    rows.push([])
    rows.push(["Summary", "", "", "", "", "", ""])
    rows.push(["Total Sessions", filteredSessions.length.toString(), "", "", "", "", ""])
    rows.push(["Total Energy (kWh)", totalEnergy.toFixed(2), "", "", "", "", ""])
    rows.push(["Total Cost (₹)", totalCost.toFixed(2), "", "", "", "", ""])
    rows.push(["Average Cost per Session (₹)", avgCost.toFixed(2), "", "", "", "", ""])

    // Convert to CSV string
    const csvContent = [headers.join(","), ...rows.map((row) => row.map((cell) => `"${cell}"`).join(","))].join("\n")

    // Create blob and download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)
    link.setAttribute("href", url)
    link.setAttribute("download", `charging-history-${new Date().toISOString().split("T")[0]}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const exportToPDF = () => {
    if (filteredSessions.length === 0) {
      alert("No sessions to export")
      return
    }

    // Create a detailed PDF report as a formatted text document
    const report = `
EV CHARGING HISTORY REPORT
═══════════════════════════════════════════════════════════
Generated: ${new Date().toLocaleString()}
Filter Applied: ${dateFilter === "all" ? "All Time" : dateFilter}

SUMMARY STATISTICS
───────────────────────────────────────────────────────────
Total Sessions:        ${totalSessions}
Total Energy Used:     ${totalEnergy.toFixed(2)} kWh
Total Cost:            ₹${totalCost.toFixed(2)}
Average Cost/Session:  ₹${avgCost.toFixed(2)}
Average Cost/kWh:      ₹${avgCostPerKwh.toFixed(3)}

DETAILED SESSION HISTORY
───────────────────────────────────────────────────────────
${filteredSessions.map((session, index) => `
Session ${index + 1} - ${formatDate(session.timestamp)}
  Energy Used:    ${(session.energyUsed || 0).toFixed(2)} kWh
  Duration:       ${formatTime(session.duration || 0)}
  Cost:           ₹${(session.cost || 0).toFixed(2)}
  Rate:           ₹${((session.cost || 0) / (session.energyUsed || 1)).toFixed(3)}/kWh
  Meter Reading:  ${(session.startMeterReading || 0).toFixed(2)} → ${(session.endMeterReading || 0).toFixed(2)} kWh
`).join('\n')}

═══════════════════════════════════════════════════════════
Report generated by Volterra - EV Charging Cost Calculator
Visit your dashboard for more analytics and insights
═══════════════════════════════════════════════════════════
    `.trim()

    const blob = new Blob([report], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.setAttribute("href", url)
    link.setAttribute("download", `charging-report-${new Date().toISOString().split("T")[0]}.txt`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    return `${hours}h ${minutes}m`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const totalSessions = filteredSessions.length
  const totalCost = filteredSessions.reduce((sum, s) => sum + (s.cost || 0), 0)
  const totalEnergy = filteredSessions.reduce((sum, s) => sum + (s.energyUsed || 0), 0)
  const avgCost = totalSessions > 0 ? totalCost / totalSessions : 0
  const avgCostPerKwh = totalEnergy > 0 ? totalCost / totalEnergy : 0

  // Calculate trends
  const recentSessions = filteredSessions.slice(0, 5)
  const olderSessions = filteredSessions.slice(5, 10)
  const recentAvgCost = recentSessions.length > 0 ? recentSessions.reduce((sum, s) => sum + (s.cost || 0), 0) / recentSessions.length : 0
  const olderAvgCost = olderSessions.length > 0 ? olderSessions.reduce((sum, s) => sum + (s.cost || 0), 0) / olderSessions.length : 0
  const costTrend = recentAvgCost - olderAvgCost

  if (loading) {
    return (
      <div className="max-w-6xl mx-auto">
        <div className="text-center py-12">
          <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading charging history...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto">
      <div className="grid gap-6">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-5 mb-4">
            <div className="relative">
              <EvCarIcon className="w-20 h-20 md:w-24 md:h-24" variant="default" />
              <div className="absolute -bottom-1 -right-1 w-7 h-7 bg-primary/20 backdrop-blur-sm rounded-full flex items-center justify-center border border-primary/30">
                <span className="text-sm">📊</span>
              </div>
            </div>
            <div className="flex-1">
              <h1 className="heading-gradient heading-glow text-4xl md:text-5xl mb-2">Charging History</h1>
              <p className="text-muted-foreground text-base md:text-lg">Track and analyze your EV charging sessions</p>
            </div>
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="stat-card border-primary/30 hover:glow-primary relative overflow-hidden">
            <div className="energy-flow absolute inset-0 opacity-30" />
            <div className="relative z-10">
              <div className="text-xs text-muted-foreground mb-2 font-medium">Total Sessions</div>
              <div className="text-3xl md:text-4xl font-bold gradient-text-pink tracking-tight">{totalSessions}</div>
            </div>
          </div>

            <div className="stat-card border-secondary/30 hover:glow-secondary relative overflow-hidden">
            <div className="energy-flow absolute inset-0 opacity-30" />
            <div className="relative z-10">
              <div className="text-xs text-muted-foreground mb-2 font-medium">Total Cost</div>
              <div className="text-3xl md:text-4xl font-bold gradient-text-cyan tracking-tight">₹{totalCost.toFixed(2)}</div>
            </div>
          </div>

          <div className="stat-card border-accent/30 hover:glow-accent relative overflow-hidden">
            <div className="energy-flow absolute inset-0 opacity-30" />
            <div className="relative z-10">
              <div className="text-xs text-muted-foreground mb-2 font-medium">Total Energy</div>
              <div className="text-3xl md:text-4xl font-bold text-accent tracking-tight">{totalEnergy.toFixed(2)}</div>
              <div className="text-xs text-muted-foreground mt-1 font-semibold">kWh</div>
            </div>
          </div>

            <div className="stat-card border-primary/30 hover:glow-primary relative overflow-hidden">
            <div className="energy-flow absolute inset-0 opacity-30" />
            <div className="relative z-10">
              <div className="text-xs text-muted-foreground mb-2 font-medium">Avg Cost/Session</div>
              <div className="text-3xl md:text-4xl font-bold gradient-text-pink tracking-tight">₹{avgCost.toFixed(2)}</div>
              <div className="text-xs text-muted-foreground mt-1 font-semibold">
                ₹{avgCostPerKwh.toFixed(3)}/kWh
              </div>
            </div>
          </div>
        </div>

        {/* Car Visual Decoration */}
        {totalSessions > 0 && (
          <div className="relative overflow-hidden rounded-2xl glass-effect border border-accent/20 p-8">
            <div className="absolute inset-0 bg-gradient-to-br from-accent/10 via-primary/10 to-secondary/10" />
            <div className="relative z-10 grid md:grid-cols-2 gap-8 items-center">
              <CarVisual variant="top-view" className="w-full h-48 md:h-64" />
              <div className="text-center md:text-left space-y-2">
                <div className="text-2xl md:text-3xl font-bold heading-gradient">{totalSessions} Charging Sessions</div>
                <div className="text-lg text-muted-foreground">{totalEnergy.toFixed(1)} kWh Total Energy</div>
                <div className="text-lg text-muted-foreground">₹{totalCost.toFixed(2)} Total Cost</div>
              </div>
            </div>
          </div>
        )}

        {/* Trend Analysis */}
        {totalSessions > 5 && (
          <Card className="p-6 bg-gradient-to-r from-primary/5 to-accent/5 border-primary/20">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-primary" />
              <h3 className="text-lg font-semibold">Cost Trend Analysis</h3>
            </div>
            <div className="flex items-center gap-2 mb-4">
              {costTrend > 0 ? (
                <TrendingUp className="w-4 h-4 text-red-500" />
              ) : (
                <TrendingDown className="w-4 h-4 text-green-500" />
              )}
              <span className={`text-sm font-medium ${costTrend > 0 ? 'text-red-600' : 'text-green-600'}`}>
                {costTrend > 0 ? 'Increasing' : 'Decreasing'} by ₹{Math.abs(costTrend).toFixed(2)} per session
              </span>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Comparing recent 5 sessions vs previous 5 sessions
            </p>
            
            {/* Mini Chart */}
            <ResponsiveContainer width="100%" height={150}>
              <LineChart data={filteredSessions.slice(0, 10).reverse()}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.5} />
                <XAxis 
                  dataKey="timestamp" 
                  tickFormatter={(value) => new Date(value).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                  stroke="#3b82f6"
                  fontSize={11}
                  tick={{ fill: '#60a5fa', fontWeight: 500 }}
                  tickLine={{ stroke: '#3b82f6' }}
                  axisLine={{ stroke: '#3b82f6', strokeWidth: 2 }}
                />
                <YAxis 
                  stroke="#3b82f6" 
                  fontSize={11}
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
                  labelFormatter={(value) => new Date(value).toLocaleDateString()}
                  formatter={(value: number) => [`₹${value.toFixed(2)}`, 'Cost']}
                />
                <Line 
                  type="monotone" 
                  dataKey="cost" 
                  stroke="#3b82f6" 
                  strokeWidth={2}
                  dot={{ fill: "#3b82f6", r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </Card>
        )}

        {/* Filters and Controls */}
        <Card className="p-6">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between mb-6">
            <h2 className="text-2xl font-bold flex items-center gap-2">
              <span>📅</span>
              Charging Sessions
            </h2>
            
            {filteredSessions.length > 0 && (
              <div className="flex gap-2 flex-wrap">
                <Button onClick={exportToCSV} variant="outline" className="bg-transparent">
                  <Download className="w-4 h-4 mr-2" />
                  CSV
                </Button>
                <Button onClick={exportToPDF} variant="outline" className="bg-transparent">
                  <FileText className="w-4 h-4 mr-2" />
                  PDF Report
                </Button>
                <Button onClick={clearAll} variant="outline" className="bg-transparent text-destructive">
                  Clear All
                </Button>
              </div>
            )}
          </div>

          {/* Filter Controls */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search sessions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Sort By */}
            <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">Date</SelectItem>
                <SelectItem value="cost">Cost</SelectItem>
                <SelectItem value="energy">Energy</SelectItem>
                <SelectItem value="duration">Duration</SelectItem>
              </SelectContent>
            </Select>

            {/* Sort Order */}
            <Select value={sortOrder} onValueChange={(value: any) => setSortOrder(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Order" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="desc">Newest First</SelectItem>
                <SelectItem value="asc">Oldest First</SelectItem>
              </SelectContent>
            </Select>

            {/* Date Filter */}
            <Select value={dateFilter} onValueChange={(value: any) => setDateFilter(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Time period" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="week">Last Week</SelectItem>
                <SelectItem value="month">Last Month</SelectItem>
                <SelectItem value="year">Last Year</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Specific Date Filter */}
          <div className="flex items-center gap-2 mb-4">
            <Filter className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">Filter by specific date:</span>
            <Popover open={showCalendar} onOpenChange={setShowCalendar}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className={cn(
                    "w-[240px] justify-start text-left font-normal",
                    !selectedDate && "text-muted-foreground"
                  )}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {selectedDate ? format(selectedDate, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    setSelectedDate(date)
                    setShowCalendar(false)
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>
            {selectedDate && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedDate(undefined)}
                className="text-muted-foreground"
              >
                Clear
              </Button>
            )}
          </div>

          {/* Sessions List */}
          {filteredSessions.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <div className="text-4xl mb-4">📈</div>
              <p>
                {sessions.length === 0 
                  ? "No charging sessions yet. Start a session to see it here."
                  : "No sessions match your current filters."
                }
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredSessions.map((session, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-4 bg-muted rounded-lg hover:bg-muted/80 transition-colors"
                >
                  <div className="flex-1">
                    <div className="font-medium text-foreground">{formatDate(session.timestamp)}</div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {(session.energyUsed || 0).toFixed(2)} kWh • {formatTime(session.duration || 0)} • Meter:{" "}
                      {(session.startMeterReading || 0).toFixed(2)} → {(session.endMeterReading || 0).toFixed(2)}
                    </div>
                  </div>

                  <div className="text-right mr-4">
                    <div className="text-lg font-bold text-primary">₹{(session.cost || 0).toFixed(2)}</div>
                    <div className="text-xs text-muted-foreground">
                      ₹{((session.cost || 0) / (session.energyUsed || 1)).toFixed(3)}/kWh
                    </div>
                  </div>

                  <Button
                    onClick={() => deleteSession(index)}
                    variant="ghost"
                    size="sm"
                    className="text-destructive hover:bg-destructive/10"
                  >
                    🗑️
                  </Button>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}
