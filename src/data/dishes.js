// Display data for the 21 UzbekNet classes: the dish photo and an English subtitle.
// NO allergen or nutrition facts live here. Allergens come only from src/lib/uzbekFoods.js
// (via src/lib/dishMap.js + photoAnalysis.js); calories from src/lib/nutrition_uz.json.
import { analyzePhoto } from '../lib/photoAnalysis.js'
import { CLASS_TO_FOOD_ID } from '../lib/dishMap.js'
import nutrition from '../lib/nutrition_uz.json'

export { ALLERGENS } from '../lib/allergens.js'
import { ALLERGENS as ALLERGEN_LIST, getAllergenLabel } from '../lib/allergens.js'
export const allergenLabel = (id) => getAllergenLabel(id, 'en')

export const DEFAULT_PROFILE = {
  allergens: ['gluten', 'dairy'],
  dailyCalories: 2000,
}

/** Older saved profiles used "nuts" for tree nuts and had health "conditions"; keep them working. */
export function migrateProfile(p) {
  const allergens = (p?.allergens ?? DEFAULT_PROFILE.allergens).map((a) => (a === 'nuts' ? 'tree_nuts' : a))
  return { ...DEFAULT_PROFILE, ...p, allergens: [...new Set(allergens)] }
}

// class name (exactly as the model outputs it) -> [photo slug, English subtitle]
const DISHES = {
  'Samarkand Palov': ['samarkand-palov', 'Samarkand-style plov'],
  "To'y Palov": ['toy-palov', 'Wedding plov'],
  'Xorazm Palov': ['xorazm-palov', 'Khorezm plov'],
  'Zigir Palov': ['zigir-palov', "Plov with zig'ir oil"],
  'Buxoro Oshi Sofi': ['buxoro-oshi-sofi', 'Bukhara plov'],
  Achichuk: ['achichuk', 'Tomato & onion salad'],
  Chuchvara: ['chuchvara', 'Small dumplings'],
  Manti: ['manti', 'Steamed dumplings'],
  Xonim: ['xonim', 'Steamed rolled dough'],
  "Ko'k Somsa": ['kok-somsa', 'Herb-filled somsa'],
  'Qatlama Somsa': ['qatlama-somsa', 'Layered somsa'],
  'Tandir Somsa': ['tandir-somsa', 'Tandoor-baked somsa'],
  Perashki: ['perashki', 'Fried pies'],
  Non: ['non', 'Tandir bread'],
  Shashlik: ['shashlik', 'Grilled skewers'],
  'Qozon Kabob': ['qozon-kabob', 'Pot-roasted meat & potatoes'],
  "Sho'rva": ['shorva', 'Meat & vegetable soup'],
  Mastava: ['mastava', 'Rice soup'],
  Moshkichiri: ['moshkichiri', 'Mung bean & rice porridge'],
  "Suyuq Lag'mon": ['suyuq-lagmon', 'Noodle soup'],
  Norin: ['norin', 'Cold noodles with meat'],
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
export const dishEnglish = (name) => DISHES[classOf(name)]?.[1] ?? null

/** A photo class for a dish-list id (for name-search results), e.g. "manti" -> "Manti". */
export const classForFood = (foodId) => Object.entries(CLASS_TO_FOOD_ID).find(([, id]) => id === foodId)?.[0] ?? null

/** Name to show for a history entry / result. */
export const entryName = (e) => e?.className ?? e?.title ?? 'Meal'

/** photoAnalysis/analyzeFood give caution labels in Uzbek/Russian; show them in English. */
export const englishLabel = (label) => ALLERGEN_LIST.find((a) => a.uz === label || a.ru === label || a.en === label)?.en ?? label

/** Midpoint of a {low, high} calorie range, or 0. */
export const kcalMid = (kcal) => (kcal ? Math.round((kcal.low + kcal.high) / 2) : 0)

/**
 * Demo history so the screens have something to show before the first real scan.
 * Built through the REAL photoAnalysis with made-up model outputs, so verdicts follow the same rules.
 */
export function buildMockHistory(profile = DEFAULT_PROFILE) {
  const plan = [
    [0, 13, 'Samarkand Palov', 0.93],
    [0, 13, 'Achichuk', 0.97],
    [0, 8, "Sho'rva", 0.91],
    [-1, 19, 'Shashlik', 0.95],
    [-1, 10, 'Tandir Somsa', 0.89],
    [-2, 20, 'Mastava', 0.88],
    [-2, 13, "Suyuq Lag'mon", 0.94],
    [-3, 13, "To'y Palov", 0.72],
    [-3, 9, 'Non', 0.96],
    [-4, 19, 'Manti', 0.99],
    [-5, 13, 'Moshkichiri', 0.9],
  ]
  const now = new Date()
  return plan.map(([dayOffset, hour, name, p], i) => {
    const d = new Date(now)
    d.setDate(d.getDate() + dayOffset)
    d.setHours(hour, 10 + i, 0, 0)
    const n = nutrition.dishes[name]
    const pred = {
      top3: [{ name, p }, { name: 'Non', p: 0.02 }, { name: 'Achichuk', p: 0.01 }],
      confident: p >= 0.87,
      palov_mass: 0,
      kcal_low: n?.kcal_low ?? null,
      kcal_high: n?.kcal_high ?? null,
      serving: n?.serving ?? null,
    }
    return {
      id: `mock-${i}`,
      date: d.toISOString(),
      className: name,
      confident: pred.confident,
      ...analyzePhoto(pred, profile.allergens, 'uz'),
    }
  })
}
