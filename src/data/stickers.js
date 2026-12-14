// Your own 3D stickers (public/stickers, transparent PNG, 512px).
const s = (name) => `${import.meta.env.BASE_URL}stickers/${name}.png`

export const STICKER = {
  avatar: s('avatar'),
  shield: s('shield'),
  flame: s('flame'),
  sugar: s('sugar'),
  protein: s('protein'),
  wheat: s('wheat'),
  sparkle: s('ai_sparkle'),
  heart: s('heart'),
}
