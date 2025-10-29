"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/components/ui/use-toast"
import { saveThingSpeakConfig, getThingSpeakConfig } from "@/lib/thingspeak"

interface UserSettings {
  defaultElectricityRate: string
  defaultBatteryCapacity: string
  chargerPower: string
}

export function Settings() {
  const [settings, setSettings] = useState<UserSettings>({
    defaultElectricityRate: "0.15",
    defaultBatteryCapacity: "60",
    chargerPower: "7",
  })

  const [thingSpeakChannelId, setThingSpeakChannelId] = useState("")
  const [thingSpeakApiKey, setThingSpeakApiKey] = useState("")
  const [thingSpeakField, setThingSpeakField] = useState("1")
  const [thingSpeakConfigured, setThingSpeakConfigured] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const { toast } = useToast()

  useEffect(() => {
    const stored = localStorage.getItem("userSettings")
    if (stored) {
      try {
        setSettings(JSON.parse(stored))
      } catch (error) {
        console.error("Error parsing settings:", error)
      }
    }

    const config = getThingSpeakConfig()
    if (config) {
      setThingSpeakChannelId(config.channelId)
      setThingSpeakApiKey(config.readApiKey)
      setThingSpeakField(config.field.toString())
      setThingSpeakConfigured(true)
    }
  }, [])

  const handleSave = () => {
    try {
      const rate = Number.parseFloat(settings.defaultElectricityRate)
      const capacity = Number.parseFloat(settings.defaultBatteryCapacity)
      const power = Number.parseFloat(settings.chargerPower)

      if (Number.isNaN(rate) || Number.isNaN(capacity) || Number.isNaN(power)) {
        toast({
          title: "Invalid Input",
          description: "Please enter valid numbers for all settings",
          variant: "destructive",
        })
        return
      }

      if (rate <= 0 || capacity <= 0 || power <= 0) {
        toast({
          title: "Invalid Values",
          description: "All values must be positive numbers",
          variant: "destructive",
        })
        return
      }

      localStorage.setItem("userSettings", JSON.stringify(settings))
      toast({
        title: "Success",
        description: "Settings saved successfully!",
      })
    } catch (error) {
      console.error("Error saving settings:", error)
      toast({
        title: "Error",
        description: "Failed to save settings. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleSaveThingSpeakConfig = () => {
    try {
      if (!thingSpeakChannelId || !thingSpeakApiKey) {
        toast({
          title: "Missing Fields",
          description: "Please fill in all ThingSpeak fields",
          variant: "destructive",
        })
        return
      }

      const field = Number.parseInt(thingSpeakField)
      if (Number.isNaN(field) || field < 1 || field > 8) {
        toast({
          title: "Invalid Field",
          description: "Field number must be between 1 and 8",
          variant: "destructive",
        })
        return
      }

      saveThingSpeakConfig({
        channelId: thingSpeakChannelId,
        readApiKey: thingSpeakApiKey,
        field,
      })

      setThingSpeakConfigured(true)
      toast({
        title: "Success",
        description: "ThingSpeak connected successfully!",
      })
    } catch (error) {
      console.error("Error saving ThingSpeak config:", error)
      toast({
        title: "Error",
        description: "Failed to connect ThingSpeak. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleClearThingSpeakConfig = () => {
    try {
      localStorage.removeItem("thingSpeakConfig")
      setThingSpeakChannelId("")
      setThingSpeakApiKey("")
      setThingSpeakField("1")
      setThingSpeakConfigured(false)
      toast({
        title: "Disconnected",
        description: "ThingSpeak has been disconnected",
      })
    } catch (error) {
      console.error("Error clearing ThingSpeak config:", error)
      toast({
        title: "Error",
        description: "Failed to disconnect ThingSpeak. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleExportData = () => {
    try {
      const history = JSON.parse(localStorage.getItem("chargingHistory") || "[]")
      if (history.length === 0) {
        toast({
          title: "No Data",
          description: "No charging sessions to export",
          variant: "destructive",
        })
        return
      }

      const csv = convertToCSV(history)
      const element = document.createElement("a")
      element.setAttribute("href", "data:text/csv;charset=utf-8," + encodeURIComponent(csv))
      element.setAttribute("download", `ev-charging-data-${new Date().toISOString().split("T")[0]}.csv`)
      element.style.display = "none"
      document.body.appendChild(element)
      element.click()
      document.body.removeChild(element)
      toast({
        title: "Success",
        description: "Data exported as CSV",
      })
    } catch (error) {
      console.error("Error exporting data:", error)
      toast({
        title: "Error",
        description: "Failed to export data. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleExportJSON = () => {
    try {
      const history = JSON.parse(localStorage.getItem("chargingHistory") || "[]")
      const userSettings = JSON.parse(localStorage.getItem("userSettings") || "{}")

      const data = {
        exportDate: new Date().toISOString(),
        sessions: history,
        settings: userSettings,
      }

      const element = document.createElement("a")
      element.setAttribute("href", "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(data, null, 2)))
      element.setAttribute("download", `ev-charging-backup-${new Date().toISOString().split("T")[0]}.json`)
      element.style.display = "none"
      document.body.appendChild(element)
      element.click()
      document.body.removeChild(element)
      toast({
        title: "Success",
        description: "Backup exported as JSON",
      })
    } catch (error) {
      console.error("Error exporting backup:", error)
      toast({
        title: "Error",
        description: "Failed to export backup. Please try again.",
        variant: "destructive",
      })
    }
  }

  const handleImportJSON = (event: React.ChangeEvent<HTMLInputElement>) => {
    try {
      const file = event.target.files?.[0]
      if (!file) return

      setIsLoading(true)
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string)
          if (data.sessions && Array.isArray(data.sessions)) {
            localStorage.setItem("chargingHistory", JSON.stringify(data.sessions))
            if (data.settings) {
              localStorage.setItem("userSettings", JSON.stringify(data.settings))
              setSettings(data.settings)
            }
            toast({
              title: "Success",
              description: "Data imported successfully!",
            })
            window.location.reload()
          } else {
            toast({
              title: "Invalid File",
              description: "Please ensure it's a valid backup file",
              variant: "destructive",
            })
          }
        } catch (error) {
          console.error("Error parsing import file:", error)
          toast({
            title: "Error",
            description: "Error importing file. Please ensure it's a valid backup file.",
            variant: "destructive",
          })
        } finally {
          setIsLoading(false)
        }
      }
      reader.readAsText(file)
    } catch (error) {
      console.error("Error importing data:", error)
      toast({
        title: "Error",
        description: "Failed to import data. Please try again.",
        variant: "destructive",
      })
      setIsLoading(false)
    }
  }

  const handleClearAllData = () => {
    try {
      localStorage.clear()
      setSettings({
        defaultElectricityRate: "0.15",
        defaultBatteryCapacity: "60",
        chargerPower: "7",
      })
      toast({
        title: "Success",
        description: "All data has been cleared",
      })
    } catch (error) {
      console.error("Error clearing data:", error)
      toast({
        title: "Error",
        description: "Failed to clear data. Please try again.",
        variant: "destructive",
      })
    }
  }

  return (
    <div className="max-w-2xl mx-auto">
      <div className="grid gap-6">
        {/* Default Settings */}
        <Card className="p-6">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <span className="text-primary">⚙️</span>
            Default Settings
          </h2>

          <div className="grid gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Default Electricity Rate (₹/kWh)</label>
              <Input
                type="number"
                placeholder="e.g., 0.15"
                value={settings.defaultElectricityRate}
                onChange={(e) => setSettings({ ...settings, defaultElectricityRate: e.target.value })}
                step="0.01"
                min="0.01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Default Battery Capacity (kWh)</label>
              <Input
                type="number"
                placeholder="e.g., 60"
                value={settings.defaultBatteryCapacity}
                onChange={(e) => setSettings({ ...settings, defaultBatteryCapacity: e.target.value })}
                step="1"
                min="1"
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Charger Power (kW)</label>
              <Input
                type="number"
                placeholder="e.g., 7"
                value={settings.chargerPower}
                onChange={(e) => setSettings({ ...settings, chargerPower: e.target.value })}
                step="0.5"
                min="0.5"
              />
            </div>

            <Button
              onClick={handleSave}
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
              size="lg"
            >
              Save Settings
            </Button>
          </div>
        </Card>

        <Card className="p-6 border-primary/20 bg-primary/5">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <span className="text-primary">📡</span>
            ThingSpeak Integration
          </h2>

          <div className="grid gap-4">
            <div>
              <label className="block text-sm font-medium mb-2">Channel ID</label>
              <Input
                type="text"
                placeholder="e.g., 123456"
                value={thingSpeakChannelId}
                onChange={(e) => setThingSpeakChannelId(e.target.value)}
                disabled={thingSpeakConfigured}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Read API Key</label>
              <Input
                type="password"
                placeholder="Your ThingSpeak Read API Key"
                value={thingSpeakApiKey}
                onChange={(e) => setThingSpeakApiKey(e.target.value)}
                disabled={thingSpeakConfigured}
              />
            </div>

            <div>
              <label className="block text-sm font-medium mb-2">Field Number (1-8)</label>
              <Input
                type="number"
                min="1"
                max="8"
                placeholder="1"
                value={thingSpeakField}
                onChange={(e) => setThingSpeakField(e.target.value)}
                disabled={thingSpeakConfigured}
              />
            </div>

            {thingSpeakConfigured ? (
              <div className="space-y-2">
                <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-sm text-green-700 dark:text-green-400">
                  ThingSpeak is connected and will auto-update meter readings every 15 seconds
                </div>
                <Button
                  onClick={handleClearThingSpeakConfig}
                  variant="outline"
                  className="w-full bg-transparent text-destructive hover:bg-destructive/10"
                  size="lg"
                >
                  Disconnect ThingSpeak
                </Button>
              </div>
            ) : (
              <Button
                onClick={handleSaveThingSpeakConfig}
                className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
                size="lg"
              >
                Connect ThingSpeak
              </Button>
            )}
          </div>
        </Card>

        {/* Data Management */}
        <Card className="p-6">
          <h2 className="text-2xl font-bold mb-6 flex items-center gap-2">
            <span className="text-secondary">📥</span>
            Data Management
          </h2>

          <div className="grid gap-3">
            <Button
              onClick={handleExportData}
              variant="outline"
              className="w-full bg-transparent justify-start"
              size="lg"
              disabled={isLoading}
            >
              Export as CSV
            </Button>

            <Button
              onClick={handleExportJSON}
              variant="outline"
              className="w-full bg-transparent justify-start"
              size="lg"
              disabled={isLoading}
            >
              Export as JSON (Backup)
            </Button>

            <div className="relative">
              <input
                type="file"
                accept=".json"
                onChange={handleImportJSON}
                className="hidden"
                id="import-file"
                disabled={isLoading}
              />
              <Button
                onClick={() => document.getElementById("import-file")?.click()}
                variant="outline"
                className="w-full bg-transparent justify-start"
                size="lg"
                disabled={isLoading}
              >
                Import from Backup
              </Button>
            </div>

            <Button
              onClick={handleClearAllData}
              variant="outline"
              className="w-full bg-transparent justify-start text-destructive hover:bg-destructive/10"
              size="lg"
              disabled={isLoading}
            >
              Clear All Data
            </Button>
          </div>
        </Card>

        {/* Info Card */}
        <Card className="p-6 bg-muted/50">
          <h3 className="font-bold mb-2">About Your Data</h3>
          <p className="text-sm text-muted-foreground">
            All your charging sessions and settings are stored locally in your browser. Export your data regularly to
            create backups. You can import backups to restore your data on this or another device.
          </p>
        </Card>
      </div>
    </div>
  )
}

function convertToCSV(data: any[]): string {
  if (data.length === 0) return ""

  const headers = [
    "Date",
    "Start Meter (kWh)",
    "End Meter (kWh)",
    "Energy Used (kWh)",
    "Cost (₹)",
    "Duration (seconds)",
    "Cost per kWh (₹/kWh)",
  ]

  const rows = data.map((session) => [
    new Date(session.timestamp).toLocaleString(),
    session.startMeterReading.toFixed(2),
    session.endMeterReading.toFixed(2),
    session.energyUsed.toFixed(2),
    session.cost.toFixed(2),
    session.duration,
    (session.cost / session.energyUsed).toFixed(3),
  ])

  const csv = [headers, ...rows].map((row) => row.map((cell) => `"${cell}"`).join(",")).join("\n")

  return csv
}
