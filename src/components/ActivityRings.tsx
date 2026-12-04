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
  rings: [RingLayer, RingLayer, RingLayer]
}

/**
 * Apple Watch 风格同心圆环组件（SVG 渐变 + 圆角端点 + 平滑 stroke-dashoffset 动画）
 * 架构参考自 GitHub 开源项目 5180118/activity-rings 与 iamadhitya1/react-macro-rings
 */
export function ActivityRings({
  size = 240,
  strokeWidth = 20,
  gap = 5,
  rings,
}: ActivityRingsProps) {
  const uid = useId().replace(/:/g, '')
  const center = size / 2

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
        // 限制单圈视觉上界为 100%，避免负 offset 引起路径回退穿帮
        const clamped = Math.max(0.015, Math.min(1, ring.progress))
        const dashOffset = circumference * (1 - clamped)

        return (
          <g key={ring.id} transform={`rotate(-90 ${center} ${center})`}>
            {/* 暗底轨道 */}
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={ring.trackColor}
              strokeWidth={strokeWidth}
            />
            {/* 动态发光前景环 */}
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
              filter={size >= 120 ? `url(#${uid}-glow)` : undefined}
              style={{
                transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
              }}
            />
          </g>
        )
      })}
    </svg>
  )
}
