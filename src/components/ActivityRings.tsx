import { useId } from 'react'

export interface RingLayer {
  id: string
  progress: number // 0 ~ 1.5
  colorStart: string
  colorEnd: string
  trackColor: string
}

interface ActivityRingsProps {
  size?: number
  strokeWidth?: number
  gap?: number
  showStartArrow?: boolean
  rings: [RingLayer, RingLayer, RingLayer]
}

/**
 * Apple Watch 风格同心圆环组件（SVG 渐变 + 圆角端点 + 起点方向箭头 + 平滑过渡）
 */
export function ActivityRings({
  size = 240,
  strokeWidth = 20,
  gap = 5,
  showStartArrow = false,
  rings,
}: ActivityRingsProps) {
  const uid = useId().replace(/:/g, '')
  const center = size / 2
  const outerRadius = center - strokeWidth / 2

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      aria-label="每日营养与热量三环"
      style={{ display: 'block', overflow: 'visible' }}
    >
      <defs>
        {rings.map((ring) => (
          <linearGradient
            key={ring.id}
            id={`${uid}-${ring.id}`}
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop offset="0%" stopColor={ring.colorStart} />
            <stop offset="100%" stopColor={ring.colorEnd} />
          </linearGradient>
        ))}
        <filter id={`${uid}-glow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="#000000" floodOpacity="0.65" />
        </filter>
      </defs>

      {rings.map((ring, idx) => {
        const radius = center - strokeWidth / 2 - idx * (strokeWidth + gap)
        if (radius <= 2) return null
        const circumference = 2 * Math.PI * radius
        const clamped = Math.max(0.015, Math.min(1, ring.progress))
        const dashOffset = circumference * (1 - clamped)

        return (
          <g key={ring.id} transform={`rotate(-90 ${center} ${center})`}>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={ring.trackColor}
              strokeWidth={strokeWidth}
            />
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={`url(#${uid}-${ring.id})`}
              strokeWidth={strokeWidth}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              filter={size >= 110 ? `url(#${uid}-glow)` : undefined}
              style={{
                transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </g>
        )
      })}

      {/* Apple Watch 外环 12 点钟方向起点微小向右箭头 */}
      {showStartArrow && outerRadius > 16 && (
        <g transform={`translate(${center}, ${center - outerRadius})`}>
          <path
            d="M -3.5 -2.2 L 1.8 0 L -3.5 2.2 M -0.2 -2.2 L 2.4 0 L -0.2 2.2"
            fill="none"
            stroke="#09090B"
            strokeWidth={1.6}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  )
}
