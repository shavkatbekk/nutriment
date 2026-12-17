import { ForkKnife } from '@phosphor-icons/react'
import { verdictStyle } from '../lib/score'
import { useI18n } from '../i18n'

/** Black "Avoid" / orange "Check first" / grey "No data" (/ olive "No allergens" for name search) pill. */
export function VerdictPill({ verdict, className = '' }) {
  const s = verdictStyle(verdict)
  const { t } = useI18n()
  return (
    <span className={`whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold ${s.pill} ${className}`}>
      {t(`v.${verdict in { unsafe: 1, caution: 1, unknown: 1, safe: 1 } ? verdict : 'unknown'}.label`)}
    </span>
  )
}

/** Round dish photo. `src` may be null (unknown dish) — then a fork-and-knife placeholder stands in. */
export function DishPhoto({ src, size, className = '', ring = 0 }) {
  return src ? (
    <img
      src={src}
      alt=""
      draggable="false"
      className={`shrink-0 rounded-full object-cover ${className}`}
      style={{ width: size, height: size, boxShadow: ring ? `0 0 0 ${ring}px #FFFFFF` : undefined }}
    />
  ) : (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-tint-oat text-muted ${className}`}
      style={{ width: size, height: size }}
    >
      <ForkKnife size={size * 0.36} />
    </span>
  )
}
