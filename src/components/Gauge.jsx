import { useLayoutEffect, useRef, useState } from 'react'

// Rounded-square track, as in the reference blood-pressure timer.
const S = 236 // svg box
const M = 8 // inset so the stroke fits
const RR = 64 // corner radius
const GAP = 16 // half-height of the opening on the left edge
const CY = S / 2
const L = M
const R = S - M
const T = M
const B = S - M

// Clockwise from the left-middle opening: up, across the top, down the right, along the bottom, back up.
const TRACK = [
  `M ${L} ${CY - GAP}`,
  `L ${L} ${T + RR}`,
  `A ${RR} ${RR} 0 0 1 ${L + RR} ${T}`,
  `L ${R - RR} ${T}`,
  `A ${RR} ${RR} 0 0 1 ${R} ${T + RR}`,
  `L ${R} ${B - RR}`,
  `A ${RR} ${RR} 0 0 1 ${R - RR} ${B}`,
  `L ${L + RR} ${B}`,
  `A ${RR} ${RR} 0 0 1 ${L} ${B - RR}`,
  `L ${L} ${CY + GAP}`,
].join(' ')

const I = 30 // inner dotted ring inset
const INNER = `M ${I + 46} ${I} H ${S - I - 46} A 46 46 0 0 1 ${S - I} ${I + 46} V ${S - I - 46} A 46 46 0 0 1 ${S - I - 46} ${S - I} H ${I + 46} A 46 46 0 0 1 ${I} ${S - I - 46} V ${I + 46} A 46 46 0 0 1 ${I + 46} ${I} Z`

function Knob({ x, y }) {
  return <rect x={x - 9} y={y - 9} width="18" height="18" rx="5" fill="#141715" />
}

export default function Gauge({ score = 0, loading = false, tone, progress = null, children }) {
  // While the model downloads, the track fills with download progress instead of confidence.
  if (progress != null) score = progress
  const pathRef = useRef(null)
  const [geo, setGeo] = useState(null)

  useLayoutEffect(() => {
    const p = pathRef.current
    if (!p) return
    const len = p.getTotalLength()
    const at = (f) => {
      const pt = p.getPointAtLength(len * f)
      return { x: pt.x, y: pt.y }
    }
    setGeo({ knob: at(score / 100), quarter: at(0.25), half: at(0.5) })
  }, [score])

  // `score` is the model's confidence (0-100); `tone` colours the glow by verdict, never by confidence.
  const glow = loading || !tone ? '#B9C9A6' : tone

  return (
    <div className="relative mx-auto" style={{ width: S, height: S }}>
      <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} className="absolute inset-0 overflow-visible">
        <defs>
          <radialGradient id="gauge-glow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={glow} stopOpacity="0.7" />
            <stop offset="60%" stopColor={glow} stopOpacity="0.32" />
            <stop offset="100%" stopColor={glow} stopOpacity="0" />
          </radialGradient>
        </defs>

        <circle cx={S / 2} cy={S / 2} r={100} fill="url(#gauge-glow)" style={{ transition: 'all 600ms' }} />
        <path d={INNER} fill="none" stroke="#C4B8A3" strokeWidth="1.8" strokeDasharray="0.1 6" strokeLinecap="round" />

        <path ref={pathRef} d={TRACK} fill="none" stroke="#DED3C2" strokeWidth="10" strokeLinecap="round" />
        <path
          d={TRACK}
          pathLength="100"
          fill="none"
          stroke="#141715"
          strokeWidth="10"
          strokeLinecap="round"
          strokeDasharray={loading ? '20 80' : `${score} 100`}
          className={loading ? 'gauge-loading' : ''}
          style={loading ? undefined : { transition: 'stroke-dasharray 900ms cubic-bezier(.2,.8,.2,1)' }}
        />
        {!loading && geo && (
          <>
            <Knob {...geo.quarter} />
            {score > 3 && <Knob {...geo.knob} />}
          </>
        )}
      </svg>

      {/* Scale labels, outside the track like "0s / 15s / 20s" */}
      <span className="absolute -left-[24px] top-1/2 -translate-y-1/2 text-[14px] font-medium text-ink-2">0</span>
      <span className="absolute -top-[28px] left-1/2 -translate-x-1/2 text-[14px] font-medium text-ink-2">25</span>
      <span className="absolute -right-[30px] top-1/2 -translate-y-1/2 text-[14px] font-medium text-ink-2">50</span>

      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}
