import React from 'react'

interface EvCarIconProps {
  className?: string
  variant?: 'default' | 'charging' | 'outline'
}

export function EvCarIcon({ className = '', variant = 'default' }: EvCarIconProps) {
  if (variant === 'charging') {
    return (
      <svg
        className={className}
        viewBox="0 0 200 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Car body with gradient */}
        <defs>
          <linearGradient id="carGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style={{ stopColor: 'oklch(0.7 0.2 190)', stopOpacity: 1 }} />
            <stop offset="50%" style={{ stopColor: 'oklch(0.65 0.24 285)', stopOpacity: 1 }} />
            <stop offset="100%" style={{ stopColor: 'oklch(0.7 0.28 320)', stopOpacity: 1 }} />
          </linearGradient>
          <linearGradient id="chargingGlow" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" style={{ stopColor: 'oklch(0.7 0.28 320)', stopOpacity: 0.8 }} />
            <stop offset="100%" style={{ stopColor: 'oklch(0.7 0.2 190)', stopOpacity: 0.8 }} />
          </linearGradient>
        </defs>
        
        {/* Car main body */}
        <path
          d="M 40 60 L 50 40 L 90 35 L 120 35 L 135 45 L 160 60 L 160 85 L 150 95 L 50 95 L 40 85 Z"
          fill="url(#carGradient)"
          stroke="currentColor"
          strokeWidth="2"
          className="opacity-90"
        />
        
        {/* Windows */}
        <path
          d="M 55 45 L 65 40 L 85 40 L 85 60 L 55 60 Z"
          fill="oklch(0.3 0.05 285)"
          className="opacity-60"
        />
        <path
          d="M 95 40 L 115 40 L 125 50 L 125 60 L 95 60 Z"
          fill="oklch(0.3 0.05 285)"
          className="opacity-60"
        />
        
        {/* Wheels */}
        <circle cx="65" cy="95" r="12" fill="oklch(0.2 0.05 285)" stroke="currentColor" strokeWidth="2" />
        <circle cx="65" cy="95" r="6" fill="oklch(0.4 0.1 285)" />
        <circle cx="135" cy="95" r="12" fill="oklch(0.2 0.05 285)" stroke="currentColor" strokeWidth="2" />
        <circle cx="135" cy="95" r="6" fill="oklch(0.4 0.1 285)" />
        
        {/* Charging bolt */}
        <path
          d="M 175 45 L 165 60 L 172 60 L 162 80 L 172 65 L 165 65 Z"
          fill="url(#chargingGlow)"
          className="charging-pulse"
        />
        
        {/* Headlight glow */}
        <circle cx="155" cy="70" r="4" fill="oklch(0.7 0.28 320)" className="opacity-80" />
      </svg>
    )
  }

  if (variant === 'outline') {
    return (
      <svg
        className={className}
        viewBox="0 0 200 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Minimalist outline car */}
        <path
          d="M 40 60 L 50 40 L 90 35 L 120 35 L 135 45 L 160 60 L 160 85 L 150 95 L 50 95 L 40 85 Z"
          stroke="currentColor"
          strokeWidth="3"
          fill="none"
          className="opacity-80"
        />
        
        {/* Windows outline */}
        <path
          d="M 55 45 L 65 40 L 85 40 L 85 60 M 95 40 L 115 40 L 125 50 L 125 60"
          stroke="currentColor"
          strokeWidth="2"
          className="opacity-60"
        />
        
        {/* Wheels */}
        <circle cx="65" cy="95" r="12" stroke="currentColor" strokeWidth="3" fill="none" />
        <circle cx="135" cy="95" r="12" stroke="currentColor" strokeWidth="3" fill="none" />
      </svg>
    )
  }

  // Default variant
  return (
    <svg
      className={className}
      viewBox="0 0 200 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id="defaultCarGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" style={{ stopColor: 'oklch(0.7 0.2 190)', stopOpacity: 1 }} />
          <stop offset="100%" style={{ stopColor: 'oklch(0.65 0.24 285)', stopOpacity: 1 }} />
        </linearGradient>
      </defs>
      
      {/* Car main body */}
      <path
        d="M 40 60 L 50 40 L 90 35 L 120 35 L 135 45 L 160 60 L 160 85 L 150 95 L 50 95 L 40 85 Z"
        fill="url(#defaultCarGradient)"
        stroke="currentColor"
        strokeWidth="2"
        className="opacity-90"
      />
      
      {/* Windows */}
      <path
        d="M 55 45 L 65 40 L 85 40 L 85 60 L 55 60 Z"
        fill="oklch(0.3 0.05 285)"
        className="opacity-60"
      />
      <path
        d="M 95 40 L 115 40 L 125 50 L 125 60 L 95 60 Z"
        fill="oklch(0.3 0.05 285)"
        className="opacity-60"
      />
      
      {/* Wheels */}
      <circle cx="65" cy="95" r="12" fill="oklch(0.2 0.05 285)" stroke="currentColor" strokeWidth="2" />
      <circle cx="65" cy="95" r="6" fill="oklch(0.4 0.1 285)" />
      <circle cx="135" cy="95" r="12" fill="oklch(0.2 0.05 285)" stroke="currentColor" strokeWidth="2" />
      <circle cx="135" cy="95" r="6" fill="oklch(0.4 0.1 285)" />
      
      {/* Headlight */}
      <circle cx="155" cy="70" r="4" fill="oklch(0.7 0.28 320)" className="opacity-60" />
    </svg>
  )
}


