// Reference data + mock Qwen responses.
// `dish_name` is the exact UzbekNet 2.0 class label, so mock data and the real model agree.
// Allergen ids are the contract with the backend.

export const ALLERGENS = [
  { id: 'gluten', label: 'Gluten' },
  { id: 'dairy', label: 'Dairy' },
  { id: 'eggs', label: 'Eggs' },
  { id: 'nuts', label: 'Tree nuts' },
  { id: 'peanuts', label: 'Peanuts' },
  { id: 'sesame', label: 'Sesame' },
  { id: 'soy', label: 'Soy' },
  { id: 'fish', label: 'Fish' },
  { id: 'shellfish', label: 'Shellfish' },
]

export const CONDITIONS = [
  { id: 'low_glycemic', label: 'Low Glycemic' },
  { id: 'low_sodium', label: 'Low Sodium' },
  { id: 'low_fat', label: 'Low Fat' },
  { id: 'vegetarian', label: 'Vegetarian' },
  { id: 'weight_loss', label: 'Weight Loss' },
]

export const DEFAULT_PROFILE = {
  allergens: ['gluten', 'dairy'],
  conditions: ['low_glycemic'],
  dailyCalories: 2000,
}

export const allergenLabel = (id) => ALLERGENS.find((a) => a.id === id)?.label ?? id
export const conditionLabel = (id) => CONDITIONS.find((c) => c.id === id)?.label ?? id

const dish = (slug, dish_name, dish_name_en, base_score, confidence_pct, detected_allergens, glycemic_impact, calories_kcal, [protein_g, carbs_g, fat_g], ingredients, flags, notes) => ({
  slug, dish_name, dish_name_en, base_score, confidence_pct, detected_allergens, glycemic_impact, calories_kcal,
  macros: { protein_g, carbs_g, fat_g }, ingredients, flags, notes,
})

/** The 21 UzbekNet 2.0 classes, with typical (approximate) nutrition per serving. */
export const CATALOG = [
  dish('samarkand-palov', 'Samarkand Palov', 'Samarkand-style plov', 94, 96, [], 'medium', 650, [24, 70, 30],
    ['Devzira rice', 'Beef', 'Yellow carrot', 'Chickpeas', 'Cottonseed oil', 'Cumin'], { meat: true, fatty: true },
    'Layered Samarkand plov: rice on top, meat and carrots beneath. No gluten or dairy detected. Rice portion looks moderate — pair with achichuk to soften the glycemic load.'),
  dish('toy-palov', "To'y Palov", 'Wedding plov', 88, 94, ['eggs'], 'medium', 690, [26, 72, 32],
    ['Rice', 'Lamb', 'Carrot', 'Raisins', 'Boiled quail eggs', 'Garlic'], { meat: true, fatty: true },
    'Festive wedding plov topped with boiled quail eggs and whole garlic. Contains egg. Rich and oily — keep to one serving.'),
  dish('xorazm-palov', 'Xorazm Palov', 'Khorezm plov', 92, 90, [], 'medium', 630, [24, 68, 28],
    ['White rice', 'Lamb', 'Carrot', 'Onion', 'Raisins'], { meat: true, fatty: true },
    'Khorezm-style plov with paler rice and sweet raisins. No common allergens detected.'),
  dish('zigir-palov', 'Zigir Palov', "Plov with zig'ir (flaxseed) oil", 90, 89, ['eggs'], 'medium', 640, [25, 70, 27],
    ['Rice', 'Beef', 'Carrot', 'Flaxseed oil', 'Boiled eggs'], { meat: true, fatty: true },
    "Plov cooked in zig'ir oil — a good source of omega-3. Boiled eggs on top."),
  dish('buxoro-oshi-sofi', 'Buxoro Oshi Sofi', 'Bukhara plov', 92, 87, [], 'medium', 620, [22, 70, 26],
    ['Rice', 'Beef', 'Carrot', 'Chickpeas', 'Cumin'], { meat: true, fatty: true },
    'Bukhara-style plov. No gluten or dairy detected.'),
  dish('achichuk', 'Achichuk', 'Tomato & onion salad', 98, 97, [], 'low', 90, [2, 10, 5],
    ['Tomato', 'Cucumber', 'Onion', 'Herbs', 'Black pepper'], {},
    'Fresh tomato and cucumber salad. Very low calorie — a great side for plov or bread.'),
  dish('chuchvara', 'Chuchvara', 'Small dumplings', 86, 91, ['gluten', 'eggs', 'dairy'], 'medium', 480, [22, 48, 20],
    ['Wheat dough', 'Egg', 'Minced beef', 'Onion', 'Qatiq', 'Dill'], { meat: true },
    'Small wheat dumplings, usually served with qatiq (dairy). Contains gluten and egg.'),
  dish('manti', 'Manti', 'Steamed dumplings', 88, 93, ['gluten', 'dairy'], 'medium', 520, [24, 46, 26],
    ['Wheat dough', 'Minced lamb', 'Onion', 'Tail fat', 'Qatiq'], { meat: true, fatty: true },
    'Steamed wheat dumplings — contains gluten. Often served with qatiq or sour cream (dairy).'),
  dish('xonim', 'Xonim', 'Steamed rolled dough', 86, 85, ['gluten'], 'medium', 430, [14, 56, 16],
    ['Wheat dough', 'Potato', 'Pumpkin', 'Onion', 'Tail fat'], {},
    'Steamed rolled dough with vegetable or meat filling — contains gluten.'),
  dish('kok-somsa', "Ko'k Somsa", 'Herb-filled somsa', 88, 88, ['gluten'], 'medium', 280, [8, 36, 11],
    ['Wheat dough', 'Spring greens', 'Dill', 'Green onion', 'Oil'], {},
    'Thin wheat pastry filled with fresh spring greens. Contains gluten; otherwise light.'),
  dish('qatlama-somsa', 'Qatlama Somsa', 'Layered somsa', 84, 92, ['gluten', 'dairy', 'sesame'], 'high', 340, [10, 34, 18],
    ['Laminated dough', 'Butter', 'Minced lamb', 'Onion', 'Sesame seeds'], { meat: true, fatty: true },
    'Flaky buttery layers — contains gluten, dairy (butter) and sesame.'),
  dish('tandir-somsa', 'Tandir Somsa', 'Tandoor-baked somsa', 86, 94, ['gluten', 'eggs', 'sesame'], 'high', 320, [11, 32, 16],
    ['Wheat dough', 'Lamb', 'Onion', 'Egg wash', 'Sesame seeds'], { meat: true, fatty: true },
    'Tandir-baked wheat pastry — contains gluten. Glossy egg-washed crust with sesame.'),
  dish('perashki', 'Perashki', 'Fried pies', 78, 90, ['gluten', 'eggs'], 'high', 300, [8, 38, 14],
    ['Wheat dough', 'Egg', 'Potato', 'Onion', 'Frying oil'], { fatty: true },
    'Deep-fried wheat pies. Contains gluten and egg; high in oil.'),
  dish('non', 'Non', 'Tandir bread', 82, 95, ['gluten', 'sesame'], 'high', 270, [9, 52, 3],
    ['Wheat flour', 'Yeast', 'Nigella', 'Sesame seeds'], {},
    'Round tandir bread — contains gluten; sesame on the crust.'),
  dish('shashlik', 'Shashlik', 'Grilled skewers', 94, 95, [], 'low', 420, [34, 4, 28],
    ['Lamb', 'Onion', 'Cumin', 'Black pepper'], { meat: true, fatty: true },
    'Charcoal-grilled meat skewers. No common allergens; low carb.'),
  dish('qozon-kabob', 'Qozon Kabob', 'Pot-roasted meat & potatoes', 92, 88, [], 'medium', 610, [30, 34, 38],
    ['Lamb', 'Potato', 'Onion', 'Cottonseed oil', 'Cumin'], { meat: true, fatty: true },
    'Meat and potatoes fried in a qozon. Allergen-free for most profiles, but oily.'),
  dish('shorva', "Sho'rva", 'Meat & vegetable soup', 93, 91, [], 'low', 380, [28, 22, 18],
    ['Lamb on the bone', 'Potato', 'Carrot', 'Onion', 'Tomato', 'Herbs'], { meat: true, salty: true },
    'Clear lamb broth with vegetables. Allergen-free; skim visible fat if watching intake.'),
  dish('mastava', 'Mastava', 'Rice soup', 90, 87, ['dairy'], 'medium', 340, [16, 40, 12],
    ['Rice', 'Beef', 'Carrot', 'Tomato', 'Qatiq', 'Dill'], { meat: true, salty: true },
    'Rice and vegetable soup, traditionally finished with a spoon of qatiq (dairy).'),
  dish('moshkichiri', 'Moshkichiri', 'Mung bean & rice porridge', 94, 84, [], 'low', 420, [20, 58, 12],
    ['Mung beans', 'Rice', 'Beef', 'Onion', 'Cumin'], { meat: true },
    'Hearty mung bean and rice porridge. Fibre from mung beans keeps the glycemic impact low.'),
  dish('suyuq-lagmon', "Suyuq Lag'mon", 'Noodle soup', 86, 93, ['gluten'], 'high', 560, [26, 64, 20],
    ['Hand-pulled wheat noodles', 'Beef', 'Bell pepper', 'Radish', 'Tomato'], { meat: true, salty: true },
    'Hand-pulled wheat noodles in broth — contains gluten. Broth is likely high in sodium.'),
  dish('norin', 'Norin', 'Cold noodles with horse meat', 86, 86, ['gluten'], 'medium', 450, [28, 44, 18],
    ['Fine wheat noodles', 'Horse meat (qazi)', 'Onion', 'Black pepper'], { meat: true, salty: true },
    'Finely cut wheat noodles with boiled meat — contains gluten.'),
]

const clamp = (n, lo, hi) => Math.max(lo, Math.min(hi, n))

/** Mimics what the fine-tuned model does: adjust the score for this user's profile. */
export function personalize(d, profile) {
  const matched = d.detected_allergens.filter((a) => profile.allergens.includes(a))
  let score = d.base_score - matched.length * 40
  const has = (c) => profile.conditions.includes(c)
  if (has('low_glycemic') && d.glycemic_impact === 'high') score -= 15
  if (has('vegetarian') && d.flags.meat) score -= 35
  if (has('low_sodium') && d.flags.salty) score -= 12
  if (has('low_fat') && d.flags.fatty) score -= 12
  if (has('weight_loss') && d.calories_kcal > 500) score -= 8

  return {
    dish_name: d.dish_name,
    dish_name_en: d.dish_name_en,
    safety_score: clamp(Math.round(score), 4, 99),
    detected_allergens: d.detected_allergens,
    confidence_pct: d.confidence_pct,
    glycemic_impact: d.glycemic_impact,
    calories_kcal: d.calories_kcal,
    macros: d.macros,
    ingredients: d.ingredients,
    notes: d.notes,
  }
}

// Match "Samarkand Palov", "samarkand_palov", "Samarqand palov" etc. to a catalog entry.
const norm = (s) => String(s ?? '').toLowerCase().replace(/samarqand/g, 'samarkand').replace(/[^a-z]/g, '')
const BY_NAME = new Map(CATALOG.flatMap((d) => [[norm(d.dish_name), d], [norm(d.slug), d]]))
export const findDish = (name) => BY_NAME.get(norm(name))

/** Photo (from UzbekNet 2.0) for a dish name the model returns; null if unknown. */
export const dishPhoto = (name) => {
  const d = findDish(name)
  return d ? `${import.meta.env.BASE_URL}dishes/${d.slug}.jpg` : null
}

/** The result shown on the analysis screen before the user has taken any photo. */
export const PRELOADED_RESULT = personalize(CATALOG[0], DEFAULT_PROFILE)

/** A few days of history relative to today, so the calendar has something to show. */
export function buildMockHistory() {
  const plan = [
    [0, 13, 'samarkand-palov'],
    [0, 13, 'achichuk'],
    [0, 8, 'shorva'],
    [-1, 19, 'shashlik'],
    [-1, 10, 'tandir-somsa'],
    [-2, 20, 'mastava'],
    [-2, 13, 'suyuq-lagmon'],
    [-3, 13, 'toy-palov'],
    [-3, 9, 'non'],
    [-4, 19, 'manti'],
    [-5, 13, 'moshkichiri'],
  ]
  const now = new Date()
  return plan.map(([dayOffset, hour, slug], i) => {
    const d = new Date(now)
    d.setDate(d.getDate() + dayOffset)
    d.setHours(hour, 10 + i, 0, 0)
    return { id: `mock-${i}`, date: d.toISOString(), ...personalize(CATALOG.find((c) => c.slug === slug), DEFAULT_PROFILE) }
  })
}
