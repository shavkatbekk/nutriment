import { ALLERGEN_KEYWORDS, getAllergenLabel } from "./allergens.js";

export const VERDICT = {
  SAFE: "safe",
  CAUTION: "caution",
  UNSAFE: "unsafe",
  UNKNOWN: "unknown",
};

// ---------------------------------------------------------------------------
// Word-based keyword matching.
// The old matcher used text.includes(keyword), so short keywords fired inside
// unrelated words: "un" in "sunflower"/"kunjut"/"tuna", "egg" in "eggplant",
// "nut" in "coconut". Rules now:
//   - the text is split into words (Unicode letters/digits; apostrophes inside
//     Uzbek words such as yong'oq, sariyog'i are kept);
//   - keywords of 3 characters or fewer match only a WHOLE word;
//   - longer keywords match at the START of a word ("молоч" -> "молочный");
//   - multi-word keywords match as a phrase of consecutive words, each word
//     following the same two rules;
//   - a few plant "milks"/"butters" do not count as dairy (see EXCEPTIONS).
// When in doubt we prefer a false alarm to a miss.
// ---------------------------------------------------------------------------

// All apostrophe look-alikes used in Uzbek Latin (o‘, gʻ, ’, `) become "'".
const APOSTROPHES = /[‘’ʻʼ`´]/g;

export function tokenize(text) {
  const s = String(text || "")
    .normalize("NFC")
    .toLowerCase()
    .replace(APOSTROPHES, "'")
    .replace(/ё/g, "е");
  return s.match(/[\p{L}\p{N}]+(?:'[\p{L}\p{N}]+)*/gu) || [];
}

const wordMatches = (word, kw) => (kw.length <= 3 ? word === kw : word.startsWith(kw));

// Phrases that must NOT count as a given allergen. Only the listed allergen is
// suppressed: "almond milk" is not dairy, but "almond" still flags tree_nuts.
const EXCEPTIONS = {
  dairy: [
    "coconut milk", "almond milk", "oat milk", "rice milk",
    "peanut butter", "cocoa butter", "shea butter",
    "кокосовое молоко", "миндальное молоко", "овсяное молоко", "рисовое молоко",
    "kokos suti", "bodom suti",
  ],
};

const tokenCache = new Map();
const kwTokens = (kw) => {
  if (!tokenCache.has(kw)) tokenCache.set(kw, tokenize(kw));
  return tokenCache.get(kw);
};

// Index of every position where the phrase starts, or [] if it does not occur.
function phraseStarts(words, phrase) {
  const out = [];
  if (!phrase.length) return out;
  for (let i = 0; i + phrase.length <= words.length; i++) {
    if (phrase.every((kw, j) => wordMatches(words[i + j], kw))) out.push(i);
  }
  return out;
}

// Returns the keywords from `keywords` that occur in `words`, ignoring any
// occurrence that lies inside an exception phrase for this allergen.
export function findKeywords(words, keywords, allergenId) {
  const masked = new Set();
  for (const ex of EXCEPTIONS[allergenId] || []) {
    const ph = kwTokens(ex);
    for (const s of phraseStarts(words, ph)) for (let j = 0; j < ph.length; j++) masked.add(s + j);
  }
  return keywords.filter((kw) => {
    const ph = kwTokens(kw);
    return phraseStarts(words, ph).some((s) => ph.every((_, j) => !masked.has(s + j)));
  });
}

export function analyzeText(text, userAllergens = [], lang = "uz") {
  const normalized = (text || "").toLowerCase();
  const words = tokenize(text);
  const hits = [];
  const cautions = [];

  for (const allergenId of userAllergens) {
    const keywords = ALLERGEN_KEYWORDS[allergenId] || [];
    const matched = findKeywords(words, keywords, allergenId);
    if (matched.length) {
      hits.push({
        id: allergenId,
        label: getAllergenLabel(allergenId, lang),
        keywords: matched.slice(0, 3),
      });
    }
  }

  if (!normalized.trim()) {
    return buildResult(VERDICT.UNKNOWN, hits, cautions, lang, text);
  }

  const mayContainPatterns = [
    "may contain", "can contain", "traces of", "manufactured in",
    "mumkin", "izlari", "izlari bo'lishi", "bo'lishi mumkin",
    "может содержать", "следы", "изготовлено",
  ];
  const hasMayContain = mayContainPatterns.some((p) => normalized.includes(p));

  if (hits.length) {
    return buildResult(VERDICT.UNSAFE, hits, cautions, lang, text);
  }
  if (hasMayContain) {
    cautions.push(lang === "ru" ? "Возможны следы аллергенов" : "Allergen izlari bo'lishi mumkin");
    return buildResult(VERDICT.CAUTION, hits, cautions, lang, text);
  }

  return buildResult(VERDICT.SAFE, hits, cautions, lang, text);
}

export function analyzeFood(food, userAllergens = [], lang = "uz") {
  const hits = [];
  const cautions = [];

  for (const allergenId of userAllergens) {
    if (food.allergens?.includes(allergenId)) {
      hits.push({
        id: allergenId,
        label: getAllergenLabel(allergenId, lang),
        keywords: [],
      });
    } else if (food.caution?.includes(allergenId)) {
      cautions.push(getAllergenLabel(allergenId, lang));
    }
  }

  let verdict = VERDICT.SAFE;
  if (hits.length) verdict = VERDICT.UNSAFE;
  else if (cautions.length) verdict = VERDICT.CAUTION;

  const title = lang === "ru" ? food.ru : food.uz;
  const notes = lang === "ru" ? food.notes_ru : lang === "en" ? food.notes_en || food.notes_uz : food.notes_uz;
  const desc = lang === "ru" ? food.description_ru : food.description_uz;

  return {
    verdict,
    title,
    subtitle: desc,
    hits,
    cautions,
    ingredients: food.ingredients,
    notes,
    source: "local",
  };
}

function buildResult(verdict, hits, cautions, lang, text) {
  const messages = {
    safe: {
      uz: { title: "Xavfsiz ko'rinadi", sub: "Profil allergenlari topilmadi" },
      ru: { title: "Похоже, безопасно", sub: "Аллергены из профиля не найдены" },
    },
    caution: {
      uz: { title: "Ehtiyot bo'ling", sub: "Aniq emas yoki izlari bo'lishi mumkin" },
      ru: { title: "Будьте осторожны", sub: "Неясно или возможны следы" },
    },
    unsafe: {
      uz: { title: "Iste'mol qilmang", sub: "Profil allergenlari aniqlandi" },
      ru: { title: "Не употреблять", sub: "Обнаружены аллергены из профиля" },
    },
    unknown: {
      uz: { title: "Ma'lumot yetarli emas", sub: "Ingredientlar aniq emas — ehtiyot bo'ling" },
      ru: { title: "Недостаточно данных", sub: "Состав неясен — будьте осторожны" },
    },
  };

  const msg = messages[verdict][lang] || messages[verdict].uz;

  return {
    verdict,
    title: msg.title,
    subtitle: msg.sub,
    hits,
    cautions,
    ingredients: extractIngredientTokens(text),
    notes: verdict === VERDICT.UNKNOWN
      ? (lang === "ru"
        ? "При серьёзной аллергии не полагайтесь только на приложение."
        : "Jiddiy allergiya bo'lsa faqat ilovaga tayanmang.")
      : "",
    source: "analysis",
    rawText: text,
  };
}

function extractIngredientTokens(text) {
  if (!text) return [];
  return text
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 1 && s.length < 80)
    .slice(0, 20);
}

export function verdictMeta(verdict) {
  const map = {
    safe: { className: "verdict-safe", badge: "badge-safe", label: "XAVFSIZ" },
    caution: { className: "verdict-caution", badge: "badge-caution", label: "EHTIYOT" },
    unsafe: { className: "verdict-unsafe", badge: "badge-unsafe", label: "XAVFLI" },
    unknown: { className: "verdict-caution", badge: "badge-caution", label: "NOANIQ" },
  };
  return map[verdict] || map.unknown;
}
