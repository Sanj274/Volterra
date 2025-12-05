"use client"

import { useState } from "react"
// import { Calculator } from "@/components/calculator"
import { History } from "@/components/history"
import { Settings } from "@/components/settings"
import { CostComparison } from "@/components/cost-comparison"
import { EnergySavingsCalculator } from "@/components/energy-savings"
import { CarbonFootprint } from "@/components/carbon-footprint"
import { BatteryHealth } from "@/components/battery-health"
import { Statistics } from "@/components/statistics"
import { ESP32Direct } from "@/components/esp32-direct"
import { MLBatteryHealth } from "@/components/ml-battery-health"
import { MLMaintenancePredictor } from "@/components/ml-maintenance-predictor"
import { Navigation } from "@/components/navigation"

interface AppLayoutProps {
  onLogout: () => void
}

export function AppLayout({ onLogout }: AppLayoutProps) {
  const [currentPage, setCurrentPage] = useState<"home" | "dashboard" | "history" | "settings" | "comparison" | "savings" | "carbon" | "battery" | "stats" | "ml-health" | "ml-maintenance">("home")

  return (
    <div className="min-h-screen bg-background">
      <Navigation currentPage={currentPage} onPageChange={setCurrentPage} onLogout={onLogout} />

      <main className="container mx-auto px-4 py-8">
        {currentPage === "home" && <ESP32Direct />}
        {currentPage === "dashboard" && <ESP32Direct />}
        {currentPage === "history" && <History />}
        {currentPage === "comparison" && <CostComparison />}
        {currentPage === "savings" && <EnergySavingsCalculator />}
        {currentPage === "carbon" && <CarbonFootprint />}
        {currentPage === "battery" && <BatteryHealth />}
        {currentPage === "stats" && <Statistics />}
        {currentPage === "ml-health" && <MLBatteryHealth />}
        {currentPage === "ml-maintenance" && <MLMaintenancePredictor />}
        {currentPage === "settings" && <Settings />}
      </main>
    </div>
  )
}
