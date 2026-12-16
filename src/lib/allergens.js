export const ALLERGENS = [
  { id: "gluten", emoji: "🌾", uz: "Gluten", ru: "Глютен", en: "Gluten" },
  { id: "dairy", emoji: "🥛", uz: "Sut mahsulotlari", ru: "Молочные продукты", en: "Dairy" },
  { id: "eggs", emoji: "🥚", uz: "Tuxum", ru: "Яйца", en: "Eggs" },
  { id: "peanuts", emoji: "🥜", uz: "Yer yong'og'i", ru: "Арахис", en: "Peanuts" },
  { id: "tree_nuts", emoji: "🌰", uz: "Yong'oq", ru: "Орехи", en: "Tree nuts" },
  { id: "soy", emoji: "🫘", uz: "Soya", ru: "Соя", en: "Soy" },
  { id: "sesame", emoji: "⚪", uz: "Kunjut", ru: "Кунжут", en: "Sesame" },
  { id: "fish", emoji: "🐟", uz: "Baliq", ru: "Рыба", en: "Fish" },
  { id: "shellfish", emoji: "🦐", uz: "Dengiz mahsulotlari", ru: "Морепродукты", en: "Shellfish" },
];

export const ALLERGEN_KEYWORDS = {
  gluten: [
    "gluten", "gliadin", "un", "bug'doy", "bugdoy", "non", "makaron", "lapsha", "lapsha",
    "noodle", "wheat", "flour", "bread", "bulgur", "seitan", "malt", "gluten",
    "глютен", "мука", "пшеница", "хлеб", "лапша", "макарон", "макарон", "выпечка",
    // Added with word-based matching: inflected forms the old substring search
    // caught by accident (or missed). Short keywords now match whole words only.
    "uni", "unli", "муки", "муку", "мукой", "муке", "пшенич", "мучн",
  ],
  dairy: [
    "milk", "dairy", "sut", "qatiq", "katyk", "yogurt", "yoghurt", "qaymoq", "cream",
    "cheese", "pishloq", "pishloq", "sariyog", "sariyog'", "butter", "whey", "casein",
    "lactose", "qurut", "ayran", "tvorog", "молоко", "молоч", "сыр", "сметана", "йогурт",
    "кефир", "творог", "сливки", "лактоз",
    // Added for word-based matching (Uzbek/Russian endings).
    "suti", "sutli", "sutdan", "молок", "сливоч", "сырн", "сыра",
  ],
  eggs: [
    "egg", "eggs", "tuxum", "tuxumlar", "albumin", "ovalbumin", "mayonnaise", "mayonez",
    "яйц", "яичн", "альбумин",
    // Added for word-based matching: "яйц" is 3 letters, so it now only matches the bare word.
    "яйцо", "яйца", "яиц",
  ],
  peanuts: [
    "peanut", "peanuts", "arachis", "yer yong'og", "yer yongog", "araxis", "groundnut",
    "арахис", "земляной орех",
  ],
  tree_nuts: [
    "nut", "nuts", "almond", "walnut", "hazelnut", "cashew", "pistachio", "pecan",
    "yong'oq", "yongoq", "bodom", "yong'og'i", "minadoli", "funduk", "keshyu",
    "орех", "миндаль", "грецкий", "фундук", "фисташк", "кешью",
  ],
  soy: [
    "soy", "soya", "soya bo'boni", "soya boboni", "tofu", "edamame", "lecithin",
    "соя", "соев", "лецитин", "тофу",
    // Added for word-based matching: "soy" now only matches the bare word.
    "soybean", "сои",
  ],
  sesame: [
    "sesame", "kunjut", "tahini", "tahin", "halva", "xalva", "halvo", "кунжут", "тахини", "халва",
  ],
  fish: [
    "fish", "baliq", "tuna", "salmon", "anchovy", "рыба", "рыбный", "тунец", "лосось",
  ],
  shellfish: [
    "shellfish", "shrimp", "crab", "lobster", "mussel", "oyster", "dengiz", "qisqichbaqa",
    "кревет", "краб", "моллюск", "устриц",
  ],
};

export function getAllergenLabel(id, lang = "uz") {
  const item = ALLERGENS.find((a) => a.id === id);
  if (!item) return id;
  return lang === "ru" ? item.ru : lang === "en" ? item.en || item.uz : item.uz;
}
