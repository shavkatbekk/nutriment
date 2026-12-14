export const matchedAllergens = (result, profile) =>
  (result?.detected_allergens ?? []).filter((a) => profile.allergens.includes(a))

export function riskOf(score) {
  if (score >= 80) return 'safe'
  if (score >= 50) return 'low'
  return 'high'
}

// Pill / bar colours follow the reference: olive "Low", orange "8am", black "Insomniac".
export const RISK_STYLE = {
  safe: { label: 'Safe', pill: 'bg-olive text-[#EEF3E2]', bar: 'bg-olive-bar', verdict: 'Safe', verdictTail: 'for your profile' },
  low: { label: 'Caution', pill: 'bg-orange text-white', bar: 'bg-orange', verdict: 'Caution', verdictTail: 'eat in moderation' },
  high: { label: 'High risk', pill: 'bg-ink text-white', bar: 'bg-ink', verdict: 'Avoid', verdictTail: 'for your profile' },
}

const STOPS = [
  [0, [201, 72, 62]],
  [50, [239, 154, 78]],
  [100, [126, 176, 112]],
]

/** Interpolates red → orange → sage green across 0–100 (used for the gauge glow). */
export function scoreColor(score) {
  const s = Math.max(0, Math.min(100, score))
  const i = s <= 50 ? 0 : 1
  const [s0, c0] = STOPS[i]
  const [s1, c1] = STOPS[i + 1]
  const t = (s - s0) / (s1 - s0)
  const [r, g, b] = c0.map((v, k) => Math.round(v + (c1[k] - v) * t))
  return `rgb(${r} ${g} ${b})`
}

export const GI_STYLE = {
  low: { label: 'Low' },
  medium: { label: 'Balanced' },
  high: { label: 'High' },
}
