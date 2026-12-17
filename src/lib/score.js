// How each verdict looks (colours only; the words are in src/i18n.js as v.<verdict>.label / .headline). A PHOTO result is only ever "unsafe", "caution" or "unknown"
// (photoAnalysis.js guarantees it). "safe" can only come from a name search of the dish
// database (typical recipe), and is labelled as such.

export const VERDICT_STYLE = {
  unsafe: {
    pill: 'bg-ink text-white',
    bar: 'bg-ink',
    tone: 'rgb(201 72 62)', // gauge glow
  },
  caution: {
    pill: 'bg-orange text-white',
    bar: 'bg-orange',
    tone: 'rgb(239 154 78)',
  },
  unknown: {
    pill: 'bg-[#8F8A7F] text-white',
    bar: 'bg-[#8F8A7F]',
    tone: 'rgb(170 164 152)',
  },
  safe: {
    pill: 'bg-olive text-[#EEF3E2]',
    bar: 'bg-olive-bar',
    tone: 'rgb(126 176 112)',
  },
}

export const verdictStyle = (v) => VERDICT_STYLE[v] ?? VERDICT_STYLE.unknown

/** Allergen ids from the profile that this result flags. */
export const hitIds = (result) => (result?.hits ?? []).map((h) => h.id)
