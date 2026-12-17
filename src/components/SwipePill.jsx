import { useRef, useState } from 'react'
import { CaretRight } from '@phosphor-icons/react'
import { haptic } from '../lib/telegram'

const KNOB = 50
const PAD = 6

/**
 * Dark "Swipe to …" action bar at the bottom of the screen. Swipe the white knob to the end — or just tap —
 * to fire `onComplete`. It runs inside the pointer gesture so it may open the camera picker.
 */
export default function SwipePill({ label, onComplete, busy = false }) {
  const trackRef = useRef(null)
  const drag = useRef(null)
  const [x, setX] = useState(0)
  const [dragging, setDragging] = useState(false)

  const max = () => (trackRef.current?.clientWidth ?? 300) - KNOB - PAD * 2

  const down = (e) => {
    if (busy) return
    drag.current = { start: e.clientX, moved: false }
    setDragging(true)
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const move = (e) => {
    const d = drag.current
    if (!d) return
    const dx = Math.max(0, Math.min(max(), e.clientX - d.start))
    if (dx > 6) d.moved = true
    setX(dx)
  }
  const up = () => {
    const d = drag.current
    drag.current = null
    setDragging(false)
    if (!d) return
    if (!d.moved || x > max() * 0.7) {
      haptic.press()
      onComplete()
    }
    setX(0)
  }

  const progress = x / Math.max(1, max())

  return (
    <div
      ref={trackRef}
      role="button"
      tabIndex={0}
      aria-label={label}
      aria-disabled={busy}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        drag.current = null
        setDragging(false)
        setX(0)
      }}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !busy && onComplete()}
      className="relative flex h-[62px] w-full touch-none select-none items-center rounded-full bg-obsidian"
      style={{ padding: PAD }}
    >
      <span
        className="relative z-10 grid shrink-0 place-items-center rounded-full bg-white text-obsidian"
        style={{
          width: KNOB,
          height: KNOB,
          transform: `translateX(${x}px)`,
          transition: dragging ? 'none' : 'transform 300ms cubic-bezier(.2,.8,.2,1)',
        }}
      >
        {busy ? (
          <span className="size-5 animate-spin rounded-full border-[2.5px] border-black/15 border-t-obsidian" />
        ) : (
          <CaretRight size={22} weight="bold" />
        )}
      </span>
      <span className="ml-4 flex-1 text-[14px] font-medium text-white" style={{ opacity: 1 - progress * 1.4 }}>
        {label}
      </span>
      <span className="chevron-flow mr-3 flex text-white" style={{ opacity: 1 - progress }}>
        <CaretRight size={16} weight="bold" className="-mr-1.5" />
        <CaretRight size={16} weight="bold" className="-mr-1.5" />
        <CaretRight size={18} weight="bold" />
      </span>
    </div>
  )
}
