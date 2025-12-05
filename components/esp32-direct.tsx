"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { RefreshCw, ExternalLink } from "lucide-react"
import { useToast } from "@/components/ui/use-toast"

export function ESP32Direct() {
  const esp32IP = "10.153.36.162" // Fixed IP from user's ESP32
  const [iframeKey, setIframeKey] = useState(0)
  const { toast } = useToast()

  const handleRefresh = () => {
    setIframeKey(prev => prev + 1) // Force iframe reload
    toast({
      title: "Refreshed",
      description: "Dashboard reloaded",
    })
  }

  const openInNewTab = () => {
    window.open(`http://${esp32IP}`, '_blank')
  }

  return (
    <div className="h-full w-full">
      {/* Minimal Header with Controls */}
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-3xl md:text-4xl font-bold gradient-text">⚡ Charging Dashboard</h1>
        <div className="flex gap-2">
          <Button onClick={handleRefresh} variant="outline" size="sm">
            <RefreshCw className="w-4 h-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={openInNewTab} variant="outline" size="sm">
            <ExternalLink className="w-4 h-4 mr-2" />
            Open in Tab
          </Button>
        </div>
      </div>

      {/* Full-Screen ESP32 Interface */}
      <div className="w-full rounded-lg border border-border/50 bg-card shadow-lg overflow-hidden" style={{ height: 'calc(100vh - 200px)' }}>
        <iframe
          key={iframeKey}
          src={`http://${esp32IP}`}
          className="w-full h-full border-0"
          title="ESP32 Charging Dashboard"
          sandbox="allow-same-origin allow-scripts allow-forms allow-popups"
          loading="eager"
        />
      </div>
    </div>
  )
}

