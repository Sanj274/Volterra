import React from 'react'

interface CarVisualProps {
  className?: string
  variant?: 'top-view' | 'side-view' | 'charging-station'
}

export function CarVisual({ className = '', variant = 'top-view' }: CarVisualProps) {
  if (variant === 'side-view') {
    return (
      <div className={`relative ${className}`}>
        <svg viewBox="0 0 400 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <defs>
            <linearGradient id="carBodyGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="oklch(0.7 0.2 190)" stopOpacity="0.9" />
              <stop offset="50%" stopColor="oklch(0.65 0.24 285)" stopOpacity="0.95" />
              <stop offset="100%" stopColor="oklch(0.7 0.28 320)" stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id="carWindowGradient" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="oklch(0.2 0.05 285)" stopOpacity="0.4" />
              <stop offset="100%" stopColor="oklch(0.15 0.05 290)" stopOpacity="0.6" />
            </linearGradient>
            <filter id="glow">
              <feGaussianBlur stdDeviation="4" result="coloredBlur"/>
              <feMerge>
                <feMergeNode in="coloredBlur"/>
                <feMergeNode in="SourceGraphic"/>
              </feMerge>
            </filter>
          </defs>
          
          {/* Car Body */}
          <path
            d="M 80 100 L 100 70 L 140 60 L 240 60 L 280 70 L 320 100 L 320 140 L 310 150 L 90 150 L 80 140 Z"
            fill="url(#carBodyGradient)"
            stroke="oklch(0.7 0.28 320)"
            strokeWidth="2"
            filter="url(#glow)"
          />
          
          {/* Windows */}
          <path d="M 110 75 L 130 65 L 165 65 L 165 95 L 110 95 Z" fill="url(#carWindowGradient)" />
          <path d="M 175 65 L 230 65 L 260 80 L 260 95 L 175 95 Z" fill="url(#carWindowGradient)" />
          
          {/* Wheels */}
          <circle cx="120" cy="150" r="18" fill="oklch(0.2 0.05 285)" stroke="oklch(0.7 0.2 190)" strokeWidth="3" />
          <circle cx="120" cy="150" r="10" fill="oklch(0.4 0.1 285)" />
          <circle cx="280" cy="150" r="18" fill="oklch(0.2 0.05 285)" stroke="oklch(0.7 0.2 190)" strokeWidth="3" />
          <circle cx="280" cy="150" r="10" fill="oklch(0.4 0.1 285)" />
          
          {/* Headlights */}
          <circle cx="310" cy="110" r="6" fill="oklch(0.7 0.28 320)" className="opacity-80 animate-pulse" />
          <circle cx="310" cy="125" r="6" fill="oklch(0.7 0.28 320)" className="opacity-80 animate-pulse" />
          
          {/* Accent Line */}
          <path d="M 100 90 L 290 90" stroke="oklch(0.7 0.28 320)" strokeWidth="2" opacity="0.5" />
        </svg>
      </div>
    )
  }

  if (variant === 'charging-station') {
    return (
      <div className={`relative ${className}`}>
        <svg viewBox="0 0 300 300" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
          <defs>
            <linearGradient id="stationGradient" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="oklch(0.65 0.24 285)" />
              <stop offset="100%" stopColor="oklch(0.7 0.28 320)" />
            </linearGradient>
            <linearGradient id="energyFlow" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="oklch(0.7 0.2 190)" stopOpacity="0">
                <animate attributeName="offset" values="0;1" dur="2s" repeatCount="indefinite" />
              </stop>
              <stop offset="50%" stopColor="oklch(0.7 0.2 190)" stopOpacity="1">
                <animate attributeName="offset" values="0;1" dur="2s" repeatCount="indefinite" />
              </stop>
              <stop offset="100%" stopColor="oklch(0.7 0.2 190)" stopOpacity="0">
                <animate attributeName="offset" values="0;1" dur="2s" repeatCount="indefinite" />
              </stop>
            </linearGradient>
          </defs>
          
          {/* Charging Station */}
          <rect x="50" y="80" width="40" height="120" rx="8" fill="url(#stationGradient)" opacity="0.8" />
          <rect x="55" y="90" width="30" height="40" rx="4" fill="oklch(0.3 0.05 285)" />
          <circle cx="70" cy="110" r="3" fill="oklch(0.7 0.2 190)" className="animate-pulse" />
          
          {/* Charging Cable */}
          <path 
            d="M 90 140 Q 130 120, 170 140" 
            stroke="url(#energyFlow)" 
            strokeWidth="4" 
            fill="none"
            strokeLinecap="round"
          />
          
          {/* Car (simplified top view) */}
          <ellipse cx="210" cy="150" rx="80" ry="50" fill="oklch(0.18 0.05 285)" opacity="0.6" />
          <ellipse cx="210" cy="150" rx="60" ry="35" fill="oklch(0.3 0.05 285)" opacity="0.4" />
          
          {/* Charging Port Indicator */}
          <circle cx="170" cy="140" r="8" fill="oklch(0.7 0.2 190)" className="animate-pulse" />
          
          {/* Energy Bolts */}
          <path d="M 115 100 L 105 120 L 115 120 L 105 140" stroke="oklch(0.7 0.2 190)" strokeWidth="2" fill="none" className="animate-pulse" />
          <path d="M 135 110 L 125 130 L 135 130 L 125 150" stroke="oklch(0.7 0.28 320)" strokeWidth="2" fill="none" className="animate-pulse" style={{ animationDelay: '0.5s' }} />
        </svg>
      </div>
    )
  }

  // Default: top-view
  return (
    <div className={`relative ${className}`}>
      <svg viewBox="0 0 300 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="w-full h-full">
        <defs>
          <linearGradient id="topCarGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="oklch(0.7 0.2 190)" stopOpacity="0.8" />
            <stop offset="50%" stopColor="oklch(0.65 0.24 285)" stopOpacity="0.9" />
            <stop offset="100%" stopColor="oklch(0.7 0.28 320)" stopOpacity="0.8" />
          </linearGradient>
          <radialGradient id="chargingGlow">
            <stop offset="0%" stopColor="oklch(0.7 0.2 190)" stopOpacity="0.6" />
            <stop offset="100%" stopColor="oklch(0.7 0.2 190)" stopOpacity="0" />
          </radialGradient>
        </defs>
        
        {/* Charging Glow Effect */}
        <ellipse cx="150" cy="200" rx="140" ry="180" fill="url(#chargingGlow)" className="animate-pulse" />
        
        {/* Car Body */}
        <path
          d="M 150 80 L 80 120 L 60 200 L 60 320 L 80 360 L 220 360 L 240 320 L 240 200 L 220 120 Z"
          fill="url(#topCarGradient)"
          stroke="oklch(0.7 0.28 320)"
          strokeWidth="3"
          opacity="0.95"
        />
        
        {/* Windshield */}
        <path d="M 150 100 L 100 130 L 100 160 L 200 160 L 200 130 Z" fill="oklch(0.3 0.05 285)" opacity="0.5" />
        
        {/* Roof */}
        <ellipse cx="150" cy="220" rx="70" ry="90" fill="oklch(0.25 0.05 285)" opacity="0.3" />
        
        {/* Side Mirrors */}
        <ellipse cx="50" cy="180" rx="8" ry="12" fill="oklch(0.4 0.1 285)" />
        <ellipse cx="250" cy="180" rx="8" ry="12" fill="oklch(0.4 0.1 285)" />
        
        {/* Headlights */}
        <ellipse cx="130" cy="90" rx="10" ry="6" fill="oklch(0.7 0.2 190)" className="opacity-70" />
        <ellipse cx="170" cy="90" rx="10" ry="6" fill="oklch(0.7 0.2 190)" className="opacity-70" />
        
        {/* Charging Port */}
        <circle cx="220" cy="200" r="12" fill="oklch(0.7 0.2 190)" className="animate-pulse" />
        <circle cx="220" cy="200" r="8" fill="oklch(0.2 0.05 285)" />
        
        {/* Hood Lines */}
        <line x1="150" y1="100" x2="150" y2="140" stroke="oklch(0.7 0.28 320)" strokeWidth="2" opacity="0.3" />
        <line x1="120" y1="110" x2="120" y2="145" stroke="oklch(0.7 0.28 320)" strokeWidth="1.5" opacity="0.3" />
        <line x1="180" y1="110" x2="180" y2="145" stroke="oklch(0.7 0.28 320)" strokeWidth="1.5" opacity="0.3" />
        
        {/* Wheel Wells */}
        <ellipse cx="90" cy="130" rx="20" ry="25" fill="oklch(0.15 0.05 285)" />
        <ellipse cx="210" cy="130" rx="20" ry="25" fill="oklch(0.15 0.05 285)" />
        <ellipse cx="90" cy="310" rx="20" ry="25" fill="oklch(0.15 0.05 285)" />
        <ellipse cx="210" cy="310" rx="20" ry="25" fill="oklch(0.15 0.05 285)" />
      </svg>
    </div>
  )
}


