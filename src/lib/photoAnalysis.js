// Turns a photo prediction into the same result shape the ResultSheet already uses.
//
// Safety rules (on purpose):
//  1. A photo can never produce "safe". It cannot see hidden ingredients, and the model is wrong on about 1 in 12 photos.
//  2. The warning is based on the WORST CASE among every plausible dish (top guess plus any other guess with p >= 0.10).
//  3. If the top guess has no allergen data yet, the verdict is "unknown", never "safe".
import { analyzeFood, VERDICT } from "./analyzer.js";
import { getFoodById } from "./uzbekFoods.js";
import { CLASS_TO_FOOD_ID, PALOV_CLASSES } from "./dishMap.js";

const PLAUSIBLE = 0.1;

const TXT = {
  uz: {
    unsure: "Taom aniq emas",
    photoNote:
      "Rasm yashirin ingredientlarni ko'rsata olmaydi. Natija taomning odatiy retseptiga asoslangan va tasdiqlanmagan. Jiddiy allergiya bo'lsa, ingredientlarni oshpazdan yoki yorliqdan tekshiring.",
    noData: "Bu taom uchun allergen ma'lumoti hali yo'q",
    typical: "Odatiy retsept bo'yicha profil allergenlari yo'q — lekin rasm bilan tasdiqlab bo'lmaydi",
    maybe: "Mumkin bo'lgan taomlar",
    palov: "Palov turlarini farqlash qiyin",
  },
  ru: {
    unsure: "Блюдо не определено",
    photoNote:
      "Фото не показывает скрытые ингредиенты. Результат основан на типичном рецепте и не проверен. При серьёзной аллергии уточняйте состав у повара или на этикетке.",
    noData: "Для этого блюда ещё нет данных об аллергенах",
    typical: "В типичном рецепте нет аллергенов из профиля, но фото это не подтверждает",
    maybe: "Возможные блюда",
    palov: "Виды плова трудно различать",
  },
  // English texts only (added for the UZ/RU/EN switch); the rules below are unchanged.
  en: {
    unsure: "Dish not recognised",
    photoNote:
      "A photo cannot show hidden ingredients. The result is based on the dish's typical recipe and is not verified. With a serious allergy, check the ingredients with the cook or on the label.",
    noData: "No allergen data for this dish yet",
    typical: "The typical recipe has none of your profile allergens, but a photo cannot confirm it",
    maybe: "Possible dishes",
    palov: "Plov varieties are hard to tell apart",
  },
};

export function analyzePhoto(pred, userAllergens = [], lang = "uz") {
  const tx = TXT[lang] || TXT.uz;
  const shown = pred.top3.filter((c, i) => i === 0 || c.p >= PLAUSIBLE);
  const hits = new Map();
  const cautions = new Set();
  const candidates = [];
  let topFood = null;

  shown.forEach((c, i) => {
    const id = CLASS_TO_FOOD_ID[c.name];
    const food = id ? getFoodById(id) : null;
    if (i === 0) topFood = food;
    if (food) {
      const r = analyzeFood(food, userAllergens, lang);
      r.hits.forEach((h) => hits.set(h.id, h));
      r.cautions.forEach((x) => cautions.add(x));
    }
    candidates.push({ name: c.name, p: c.p, mapped: Boolean(food) });
  });

  let verdict;
  if (hits.size) verdict = VERDICT.UNSAFE;
  else if (!topFood) verdict = VERDICT.UNKNOWN;
  else verdict = VERDICT.CAUTION;

  const best = pred.top3[0];
  const title = pred.confident ? (topFood ? (lang === "ru" ? topFood.ru : topFood.uz) : best.name) : tx.unsure;
  const subtitle = `${best.name} · ${Math.round(best.p * 100)}%` + (pred.confident ? "" : " · " + tx.maybe);

  const notes = [
    !topFood ? tx.noData : verdict === VERDICT.CAUTION ? tx.typical : "",
    pred.palov_mass >= 0.5 ? tx.palov : "",
    tx.photoNote,
  ].filter(Boolean).join("\n");

  return {
    verdict,
    title,
    subtitle,
    hits: [...hits.values()],
    cautions: [...cautions],
    ingredients: topFood?.ingredients || [],
    notes,
    source: "photo",
    confidence: best.p,
    candidates,
    kcal: pred.kcal_low ? { low: pred.kcal_low, high: pred.kcal_high, serving: pred.serving } : null,
    foodId: topFood?.id,
  };
}
