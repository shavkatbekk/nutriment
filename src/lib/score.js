// How each verdict looks. A PHOTO result is only ever "unsafe", "caution" or "unknown"
// (photoAnalysis.js guarantees it). "safe" can only come from a name search of the dish
// database (typical recipe), and is labelled as such.

export const VERDICT_STYLE = {
  unsafe: {
    label: 'Avoid',
    pill: 'bg-ink text-white',
    bar: 'bg-ink',
    tone: 'rgb(201 72 62)', // gauge glow
    headline: 'Avoid',
  },
  caution: {
    label: 'Check first',
    pill: 'bg-orange text-white',
    bar: 'bg-orange',
    tone: 'rgb(239 154 78)',
    headline: 'Check before eating',
  },
  unknown: {
    label: 'No data',
    pill: 'bg-[#8F8A7F] text-white',
    bar: 'bg-[#8F8A7F]',
    tone: 'rgb(170 164 152)',
    headline: 'No allergen data yet',
  },
  safe: {
    label: 'No allergens',
    pill: 'bg-olive text-[#EEF3E2]',
    bar: 'bg-olive-bar',
    tone: 'rgb(126 176 112)',
    headline: 'No profile allergens',
  },
}

export const verdictStyle = (v) => VERDICT_STYLE[v] ?? VERDICT_STYLE.unknown

/** Allergen ids from the profile that this result flags. */
export const hitIds = (result) => (result?.hits ?? []).map((h) => h.id)
