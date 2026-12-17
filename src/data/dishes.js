// Display data for the 21 UzbekNet classes: the dish photo and a short description in uz / ru / en.
// NO allergen or nutrition facts live here. Allergens come only from src/lib/uzbekFoods.js
// (via src/lib/dishMap.js + photoAnalysis.js); calories from src/lib/nutrition_uz.json.
import { analyzePhoto } from '../lib/photoAnalysis.js'
import { analyzeFood } from '../lib/analyzer.js'
import { getFoodById } from '../lib/uzbekFoods.js'
import { CLASS_TO_FOOD_ID } from '../lib/dishMap.js'
import nutrition from '../lib/nutrition_uz.json'
import { ALLERGENS as ALLERGEN_LIST, getAllergenLabel } from '../lib/allergens.js'

export { ALLERGEN_LIST as ALLERGENS }
export const allergenLabel = (id, lang = 'en') => getAllergenLabel(id, lang)

export const DEFAULT_PROFILE = {
  allergens: ['gluten', 'dairy'],
  dailyCalories: 2000,
}

/** Older saved profiles used "nuts" for tree nuts and had health "conditions"; keep them working. */
export function migrateProfile(p) {
  const allergens = (p?.allergens ?? DEFAULT_PROFILE.allergens).map((a) => (a === 'nuts' ? 'tree_nuts' : a))
  return { ...DEFAULT_PROFILE, ...p, allergens: [...new Set(allergens)] }
}

// class name (exactly as the model outputs it) -> [photo slug, { uz, ru, en } description]
const DISHES = {
  'Samarkand Palov': ['samarkand-palov', { uz: 'Samarqand oshi', ru: 'Самаркандский плов', en: 'Samarkand-style plov' }],
  "To'y Palov": ['toy-palov', { uz: 'To‘y oshi', ru: 'Свадебный плов', en: 'Wedding plov' }],
  'Xorazm Palov': ['xorazm-palov', { uz: 'Xorazm oshi', ru: 'Хорезмский плов', en: 'Khorezm plov' }],
  'Zigir Palov': ['zigir-palov', { uz: 'Zig‘ir yog‘idagi osh', ru: 'Плов на льняном масле', en: "Plov with zig'ir oil" }],
  'Buxoro Oshi Sofi': ['buxoro-oshi-sofi', { uz: 'Buxoro oshi', ru: 'Бухарский плов', en: 'Bukhara plov' }],
  Achichuk: ['achichuk', { uz: 'Pomidor va piyoz salati', ru: 'Салат из помидоров и лука', en: 'Tomato & onion salad' }],
  Chuchvara: ['chuchvara', { uz: 'Mayda chuchvara', ru: 'Маленькие пельмени', en: 'Small dumplings' }],
  Manti: ['manti', { uz: 'Bug‘da pishgan manti', ru: 'Манты на пару', en: 'Steamed dumplings' }],
  Xonim: ['xonim', { uz: 'Bug‘da pishgan o‘rama xamir', ru: 'Ханум (рулет на пару)', en: 'Steamed rolled dough' }],
  "Ko'k Somsa": ['kok-somsa', { uz: 'Ko‘katli somsa', ru: 'Самса с зеленью', en: 'Herb-filled somsa' }],
  'Qatlama Somsa': ['qatlama-somsa', { uz: 'Qatlama somsa', ru: 'Слоёная самса', en: 'Layered somsa' }],
  'Tandir Somsa': ['tandir-somsa', { uz: 'Tandir somsa', ru: 'Тандырная самса', en: 'Tandoor-baked somsa' }],
  Perashki: ['perashki', { uz: 'Qovurilgan pirojki', ru: 'Жареные пирожки', en: 'Fried pies' }],
  Non: ['non', { uz: 'Tandir non', ru: 'Тандырная лепёшка', en: 'Tandir bread' }],
  Shashlik: ['shashlik', { uz: 'Sixdagi kabob', ru: 'Шашлык на шампурах', en: 'Grilled skewers' }],
  'Qozon Kabob': ['qozon-kabob', { uz: 'Qozonda go‘sht va kartoshka', ru: 'Мясо с картофелем в казане', en: 'Pot-roasted meat & potatoes' }],
  "Sho'rva": ['shorva', { uz: 'Go‘shtli sho‘rva', ru: 'Мясной суп с овощами', en: 'Meat & vegetable soup' }],
  Mastava: ['mastava', { uz: 'Guruchli sho‘rva', ru: 'Рисовый суп', en: 'Rice soup' }],
  Moshkichiri: ['moshkichiri', { uz: 'Mosh va guruch bo‘tqasi', ru: 'Каша из маша и риса', en: 'Mung bean & rice porridge' }],
  "Suyuq Lag'mon": ['suyuq-lagmon', { uz: 'Suyuq lag‘mon', ru: 'Лагман (суп с лапшой)', en: 'Noodle soup' }],
  Norin: ['norin', { uz: 'Go‘shtli norin', ru: 'Нарын (лапша с мясом)', en: 'Cold noodles with meat' }],
}
export const CLASS_NAMES = Object.keys(DISHES)

// Match "Samarkand Palov", "samarkand_palov", "Samarqand palov" etc.
const norm = (s) => String(s ?? '').toLowerCase().replace(/samarqand/g, 'samarkand').replace(/[^a-z]/g, '')
const BY_NORM = new Map(CLASS_NAMES.map((c) => [norm(c), c]))
const classOf = (name) => BY_NORM.get(norm(name))

/** Photo (from UzbekNet 2.0) for a class name; null if unknown. */
export const dishPhoto = (name) => {
  const c = classOf(name)
  return c ? `${import.meta.env.BASE_URL}dishes/${DISHES[c][0]}.jpg` : null
}
/** Short description of a dish in the chosen language. */
export const dishSubtitle = (name, lang) => DISHES[classOf(name)]?.[1]?.[lang] ?? null

/** A photo class for a dish-list id (for name-search results), e.g. "manti" -> "Manti". */
export const classForFood = (foodId) => Object.entries(CLASS_TO_FOOD_ID).find(([, id]) => id === foodId)?.[0] ?? null

/** Name to show for a history entry / result. */
export const entryName = (e) => e?.className ?? e?.title ?? 'Meal'

/** analyzeFood gives caution labels as text in uz/ru; show them in the chosen language. */
export const labelIn = (label, lang) =>
  ALLERGEN_LIST.find((a) => a.uz === label || a.ru === label || a.en === label)?.[lang] ?? label

/** Midpoint of a {low, high} calorie range, or 0. */
export const kcalMid = (kcal) => (kcal ? Math.round((kcal.low + kcal.high) / 2) : 0)

/**
 * Re-derive a stored result in the current language and with the current allergy profile.
 * Photo results keep the model's raw output (`pred`), so nothing has to be re-scanned;
 * the safety rules (never "safe" for a photo) apply exactly as at scan time.
 */
export function localize(entry, profile, lang) {
  if (!entry) return entry
  if (entry.pred) return { ...entry, ...analyzePhoto(entry.pred, profile.allergens, lang) }
  if (entry.source === 'local' && entry.foodId) {
    const food = getFoodById(entry.foodId)
    if (food) return { ...entry, ...analyzeFood(food, profile.allergens, lang), title: lang === 'ru' ? food.ru : food.uz }
  }
  return entry
}

/**
 * Demo history so the screens have something to show before the first real scan.
 * Built through the REAL photoAnalysis with made-up model outputs, so verdicts follow the same rules.
 * Only meals up to now: nothing in the future.
 */
export function buildMockHistory(profile = DEFAULT_PROFILE) {
  // [days ago, minutes before now, class, model confidence]
  const plan = [
    [0, 20, 'Achichuk', 0.97],
    [0, 25, 'Samarkand Palov', 0.93],
    [0, 300, "Sho'rva", 0.91],
    [1, 0, 'Shashlik', 0.95],
    [1, 540, 'Tandir Somsa', 0.89],
    [2, 0, 'Mastava', 0.88],
    [2, 420, "Suyuq Lag'mon", 0.94],
    [3, 0, "To'y Palov", 0.72],
    [3, 600, 'Non', 0.96],
    [4, 120, 'Manti', 0.99],
    [5, 360, 'Moshkichiri', 0.9],
  ]
  const now = Date.now()
  return plan.map(([daysAgo, minsAgo, name, p], i) => {
    const d = new Date(now - minsAgo * 60000)
    d.setDate(d.getDate() - daysAgo)
    const n = nutrition.dishes[name]
    const pred = {
      top3: [{ name, p }, { name: 'Non', p: 0.02 }, { name: 'Achichuk', p: 0.01 }],
      confident: p >= 0.87,
      palov_mass: 0,
      kcal_low: n?.kcal_low ?? null,
      kcal_high: n?.kcal_high ?? null,
      serving: n?.serving ?? null,
    }
    return { id: `mock-${i}`, date: d.toISOString(), className: name, confident: pred.confident, pred, ...analyzePhoto(pred, profile.allergens, 'uz') }
  })
}
