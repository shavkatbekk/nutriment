// Shared building blocks of the approved Home style, reused by every screen.
import { DotsThree } from '@phosphor-icons/react'
import { useI18n } from '../i18n'

/** 20–23px semibold section heading with either a "See All" link or a cream ••• chip. */
export function SectionTitle({ title, action, onAction, onDots, right }) {
  const { t } = useI18n()
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h2 className="min-w-0 truncate text-[23px] font-semibold tracking-[-0.015em] text-ink">{title}</h2>
      {right ? (
        right
      ) : action ? (
        <button onClick={onAction} className="text-[13px] font-medium text-muted active:opacity-60">
          {action}
        </button>
      ) : (
        <button
          onClick={onDots}
          aria-label={`${title}: ${t('options')}`}
          className="grid h-8 w-9 place-items-center rounded-[11px] bg-cream text-ink active:scale-95"
        >
          <DotsThree size={20} weight="bold" />
        </button>
      )}
    </div>
  )
}

/** Cream rounded-square button used in top bars (back, •••, calendar). */
export function TopButton({ children, label, onClick, className = '' }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className={`grid size-[52px] shrink-0 place-items-center rounded-[17px] bg-cream text-ink active:scale-95 ${className}`}
    >
      {children}
    </button>
  )
}

/** One of the user's 3D stickers in a tinted circle — the app's only kind of badge. */
export function StickerBadge({ src, tint, size = 40 }) {
  return (
    <span className={`grid shrink-0 place-items-center rounded-full ${tint}`} style={{ width: size, height: size }}>
      <img src={src} alt="" draggable="false" className="sticker object-contain" style={{ width: size * 0.65, height: size * 0.65 }} />
    </span>
  )
}
