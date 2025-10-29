"use client"

import { useState, useEffect } from "react"
import { Login } from "@/components/auth/login"
import { Signup } from "@/components/auth/signup"
import { AppLayout } from "@/components/app-layout"

export default function Home() {
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [authMode, setAuthMode] = useState<"login" | "signup">("login")
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const user = localStorage.getItem("currentUser")
    if (user) {
      setIsAuthenticated(true)
    }
    setIsLoading(false)
  }, [])

  const handleLogin = (email: string) => {
    localStorage.setItem("currentUser", JSON.stringify({ email, loginTime: new Date().toISOString() }))
    setIsAuthenticated(true)
  }

  const handleSignup = (email: string) => {
    localStorage.setItem("currentUser", JSON.stringify({ email, signupTime: new Date().toISOString() }))
    setIsAuthenticated(true)
  }

  const handleLogout = () => {
    localStorage.removeItem("currentUser")
    setIsAuthenticated(false)
    setAuthMode("login")
  }

  if (isLoading) {
    return (
      <div className="min-h-screen animated-gradient flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 rounded-full border-4 border-primary border-t-transparent animate-spin mx-auto mb-4 glow-primary"></div>
          <p className="text-foreground text-lg font-semibold gradient-text">Loading...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen animated-gradient">
        {authMode === "login" ? (
          <Login onLogin={handleLogin} onSwitchToSignup={() => setAuthMode("signup")} />
        ) : (
          <Signup onSignup={handleSignup} onSwitchToLogin={() => setAuthMode("login")} />
        )}
      </div>
    )
  }

  return <AppLayout onLogout={handleLogout} />
}
