"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { 
  Calculator, 
  LayoutDashboard, 
  History, 
  BarChart3, 
  Brain, 
  Wrench, 
  Globe, 
  Battery, 
  Scale, 
  Wallet, 
  Settings,
  Zap,
  Menu,
  X,
  LogOut
} from "lucide-react"

interface NavigationProps {
  currentPage: "home" | "dashboard" | "history" | "settings" | "comparison" | "savings" | "carbon" | "battery" | "stats" | "ml-health" | "ml-maintenance"
  onPageChange: (page: "home" | "dashboard" | "history" | "settings" | "comparison" | "savings" | "carbon" | "battery" | "stats" | "ml-health" | "ml-maintenance") => void
  onLogout: () => void
}

export function Navigation({ currentPage, onPageChange, onLogout }: NavigationProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navItems = [
    { id: "home", label: "Calculator", icon: Calculator },
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "history", label: "History", icon: History },
    { id: "stats", label: "Statistics", icon: BarChart3 },
    { id: "ml-health", label: "AI Health", icon: Brain },
    { id: "ml-maintenance", label: "Maintenance AI", icon: Wrench },
    { id: "carbon", label: "Carbon", icon: Globe },
    { id: "battery", label: "Battery", icon: Battery },
    { id: "comparison", label: "Compare", icon: Scale },
    { id: "savings", label: "Savings", icon: Wallet },
    { id: "settings", label: "Settings", icon: Settings },
  ] as const

  const handleNavClick = (page: (typeof navItems)[number]["id"]) => {
    onPageChange(page)
    setMobileMenuOpen(false)
  }

  return (
    <nav className="border-b border-border/50 bg-card/50 backdrop-blur-sm sticky top-0 z-50 shadow-sm">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-purple-pink flex items-center justify-center glow-pink">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-lg md:text-xl font-bold heading-gradient">Volterra</h1>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex gap-1">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => handleNavClick(id)}
                className={`flex items-center gap-2 px-3 py-2 rounded-lg transition-smooth text-sm font-medium ${
                  currentPage === id
                    ? "bg-primary text-primary-foreground shadow-md glow-primary"
                    : "text-foreground hover:bg-muted/50"
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-2">
            <ThemeToggle />
            <Button
              onClick={onLogout}
              variant="ghost"
              className="text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-smooth"
            >
              <LogOut className="w-4 h-4 mr-2" />
              Logout
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden p-2 hover:bg-muted rounded-lg transition-smooth"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="md:hidden pb-4 space-y-2 animate-in fade-in slide-in-from-top-2 duration-200">
            {navItems.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => handleNavClick(id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-smooth font-medium ${
                  currentPage === id ? "bg-primary text-primary-foreground glow-primary" : "text-foreground hover:bg-muted/50"
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-sm">{label}</span>
              </button>
            ))}
            <div className="flex items-center justify-between px-4 py-3 border-t border-border/50 mt-2 pt-4">
              <span className="text-sm font-medium">Theme</span>
              <ThemeToggle />
            </div>
            <button
              onClick={onLogout}
              className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-foreground hover:bg-muted/50 transition-smooth font-medium"
            >
              <LogOut className="w-5 h-5" />
              <span className="text-sm">Logout</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  )
}
