import { CATALOG, findDish, personalize } from '../data/dishes'
import { telegramInitData } from './telegram'

const SPACE_URL = (import.meta.env.VITE_HF_SPACE_URL ?? '').replace(/\/$/, '')
export const usingMock = !SPACE_URL

/**
 * Expected response from the Space (POST {SPACE_URL}/analyze, multipart):
 * {
 *   dish_name: string,            safety_score: 0-100,
 *   detected_allergens: string[], confidence_pct: 0-100,
 *   glycemic_impact: 'low' | 'medium' | 'high',
 *   notes: string,
 *   // optional extras the UI shows when present:
 *   // dish_name should be the UzbekNet class label, e.g. "Samarkand Palov", "Sho'rva".
 *   dish_name_en?, calories_kcal?, macros?: { protein_g, carbs_g, fat_g }, ingredients?: string[]
 * }
 */
export async function analyzeMeal(imageBlob, profile, { signal } = {}) {
  if (usingMock) return mockAnalyze(profile)

  const form = new FormData()
  form.append('image', imageBlob, 'meal.jpg')
  form.append('profile', JSON.stringify(profile))

  const res = await fetch(`${SPACE_URL}/analyze`, {
    method: 'POST',
    body: form,
    signal,
    headers: { 'X-Telegram-Init-Data': telegramInitData },
  })
  if (!res.ok) throw new Error(`Analysis failed (${res.status})`)
  return normalizeResult(await res.json())
}

export function normalizeResult(raw) {
  const pct = (n) => Math.max(0, Math.min(100, Math.round(Number(n) || 0)))
  const gi = String(raw.glycemic_impact ?? 'medium').toLowerCase()
  return {
    dish_name: raw.dish_name || 'Unknown dish',
    dish_name_en: raw.dish_name_en ?? findDish(raw.dish_name)?.dish_name_en ?? null,
    safety_score: pct(raw.safety_score),
    detected_allergens: (raw.detected_allergens ?? []).map((a) => String(a).toLowerCase()),
    confidence_pct: pct(raw.confidence_pct),
    glycemic_impact: ['low', 'medium', 'high'].includes(gi) ? gi : 'medium',
    notes: raw.notes ?? '',
    calories_kcal: raw.calories_kcal ?? null,
    macros: raw.macros ?? null,
    ingredients: raw.ingredients ?? [],
  }
}

let lastMock = 0
async function mockAnalyze(profile) {
  await new Promise((r) => setTimeout(r, 2200))
  lastMock = (lastMock + 1 + Math.floor(Math.random() * (CATALOG.length - 1))) % CATALOG.length
  return normalizeResult(personalize(CATALOG[lastMock], profile))
}
