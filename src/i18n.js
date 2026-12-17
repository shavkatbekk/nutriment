// All on-screen text in Uzbek (Latin), Russian and English.
// Default: Russian for Russian-language Telegram users, Uzbek for everyone else; the UZ/RU/EN switch
// in the header overrides it and is remembered on this phone.
import { createContext, createElement, useCallback, useContext, useMemo, useState } from 'react'

export const LANGS = ['uz', 'ru', 'en']
const STORE_KEY = 'nutriment_lang'

export function initialLang(telegramCode = '') {
  try {
    const saved = localStorage.getItem(STORE_KEY)
    if (LANGS.includes(saved)) return saved
  } catch {
    /* ignore */
  }
  return telegramCode.startsWith('ru') ? 'ru' : 'uz'
}

// ---------------------------------------------------------------------------------------------
// Strings. {name} placeholders are filled by t(key, { name }).
// ---------------------------------------------------------------------------------------------
const S = {
  // header & home
  guest: { uz: 'Mehmon', ru: 'Гость', en: 'Guest' }, // shown when there is no Telegram name
  language: { uz: 'Til', ru: 'Язык', en: 'Language' },
  searchPlaceholder: { uz: 'Taom yoki masalliq qidiring…', ru: 'Поиск блюд и продуктов…', en: 'Search dishes, ingredients…' },
  search: { uz: 'Qidirish', ru: 'Поиск', en: 'Search' },
  clearSearch: { uz: 'Qidiruvni tozalash', ru: 'Очистить поиск', en: 'Clear search' },
  noMatch: { uz: '“{q}” bo‘yicha taom topilmadi.', ru: 'По запросу «{q}» ничего не найдено.', en: 'No dishes match “{q}”.' },
  healthScore: { uz: 'Salomatlik', ru: 'Здоровье', en: 'Health Score' },
  history: { uz: 'Tarix', ru: 'История', en: 'History' },
  profile: { uz: 'Profil', ru: 'Профиль', en: 'Profile' },
  allergenCheck: { uz: 'Allergen tekshiruvi', ru: 'Проверка аллергенов', en: 'Allergen Check' },
  checkSummary: {
    uz: 'Bugun {n} ta taomdan {clear} tasida {list} topilmadi.',
    ru: 'Сегодня {list} не найдены в {clear} из {n} блюд.',
    en: 'No {list} found in {clear} of {n} meals today.',
  },
  checkEmpty: {
    uz: 'Bugungi tekshiruvni boshlash uchun birinchi taomni suratga oling.',
    ru: 'Сфотографируйте первое блюдо, чтобы начать проверку.',
    en: 'Snap your first dish to start today’s check.',
  },
  yourAllergens: { uz: 'allergenlaringiz', ru: 'ваши аллергены', en: 'your allergens' },
  smartMetrics: { uz: 'Ko‘rsatkichlar', ru: 'Показатели', en: 'Smart Health Metrics' },
  seeAll: { uz: 'Barchasi', ru: 'Все', en: 'See All' },
  clearStreak: { uz: 'Toza seriya', ru: 'Чистая серия', en: 'Clear Streak' },
  and: { uz: 'va', ru: 'и', en: '&' },
  clearToday: { uz: 'bugun {clear}/{n} toza', ru: '{clear}/{n} чисто сегодня', en: '{clear}/{n} clear today' },
  calories: { uz: 'Kaloriya', ru: 'Калории', en: 'Calories' },
  kcalLeft: { uz: 'kkal qoldi', ru: 'ккал осталось', en: 'kcal left' },
  kcalEaten: { uz: '~{k} kkal yeyildi', ru: '~{k} ккал съедено', en: '~{k} kcal eaten' },
  alerts: { uz: 'Xavflar', ru: 'Сигналы', en: 'Alerts' },
  todayUnit: { uz: 'bugun', ru: 'сегодня', en: 'today' },
  withNoData: { uz: '{n} tasi noma’lum', ru: 'без данных: {n}', en: '{n} with no data' },
  scans: { uz: 'Skanlar', ru: 'Сканы', en: 'Scans' },
  inTotal: { uz: 'jami {n}', ru: 'всего {n}', en: '{n} in total' },
  todaysMeals: { uz: 'Bugungi taomlar', ru: 'Блюда за сегодня', en: 'Today’s Meals' },
  nothingToday: { uz: 'Bugun hali hech narsa skanerlanmadi.', ru: 'Сегодня ещё ничего не сканировали.', en: 'Nothing scanned yet today.' },
  activeProfile: { uz: 'Faol profil', ru: 'Активный профиль', en: 'Active Profile' },
  noRestrictions: { uz: 'Hali cheklovlar yo‘q', ru: 'Ограничений пока нет', en: 'No restrictions yet' },
  editRestrictions: { uz: 'Cheklovlarni o‘zgartirish', ru: 'Изменить ограничения', en: 'Edit restrictions' },
  snapFood: { uz: 'Taomni suratga olish', ru: 'Сфотографировать блюдо', en: 'Snap food photo' },
  typicalRecipe: { uz: 'Odatiy retsept', ru: 'Типичный рецепт', en: 'Typical recipe' },
  foundList: { uz: '{list} topildi', ru: 'Найдено: {list}', en: '{list} found' },
  noDataYet: { uz: 'Ma’lumot hali yo‘q', ru: 'Нет данных', en: 'No data yet' },
  noAllergensFound: { uz: 'Allergen topilmadi', ru: 'Аллергенов не найдено', en: 'No allergens found' },
  options: { uz: 'Boshqa', ru: 'Ещё', en: 'More' },

  // verdicts
  'v.unsafe.label': { uz: 'Yemang', ru: 'Избегать', en: 'Avoid' },
  'v.unsafe.headline': { uz: 'Yemang', ru: 'Не ешьте', en: 'Avoid' },
  'v.caution.label': { uz: 'Tekshiring', ru: 'Проверьте', en: 'Check first' },
  'v.caution.headline': { uz: 'Yeyishdan oldin tekshiring', ru: 'Проверьте перед едой', en: 'Check before eating' },
  'v.unknown.label': { uz: 'Ma’lumot yo‘q', ru: 'Нет данных', en: 'No data' },
  'v.unknown.headline': { uz: 'Allergen ma’lumoti hali yo‘q', ru: 'Данных об аллергенах пока нет', en: 'No allergen data yet' },
  'v.safe.label': { uz: 'Allergensiz', ru: 'Без аллергенов', en: 'No allergens' },
  'v.safe.headline': { uz: 'Profil allergenlari yo‘q', ru: 'Аллергенов из профиля нет', en: 'No profile allergens' },

  // meal analysis
  mealAnalysis: { uz: 'Taom tahlili', ru: 'Анализ блюда', en: 'Meal Analysis' },
  back: { uz: 'Orqaga', ru: 'Назад', en: 'Back' },
  snapADish: { uz: 'Taomni suratga oling', ru: 'Сфотографируйте блюдо', en: 'Snap a dish' },
  snapSub: {
    uz: 'Allergiyalaringizga tekshirish uchun suratga oling',
    ru: 'Сделайте фото, чтобы проверить блюдо на ваши аллергены',
    en: 'Take a photo to check it against your allergies',
  },
  'stage.download': {
    uz: 'Taom modeli yuklanmoqda (~87 MB, bir marta)… Wi-Fi tavsiya etiladi.',
    ru: 'Загрузка модели блюд (~87 МБ, один раз)… Лучше через Wi-Fi.',
    en: 'Downloading the dish model (~87 MB, one time)… Wi-Fi recommended.',
  },
  'stage.progress': {
    uz: 'Taom modeli yuklanmoqda… {a} / {b} MB (bir marta). Ilovani yopmang.',
    ru: 'Загрузка модели… {a} из {b} МБ (один раз). Не закрывайте приложение.',
    en: 'Downloading the dish model… {a} of {b} MB (one time). Keep the app open.',
  },
  'stage.progressNoTotal': {
    uz: 'Taom modeli yuklanmoqda… {a} MB (bir marta). Ilovani yopmang.',
    ru: 'Загрузка модели… {a} МБ (один раз). Не закрывайте приложение.',
    en: 'Downloading the dish model… {a} MB (one time). Keep the app open.',
  },
  'stage.prepare': { uz: 'Taom modeli tayyorlanmoqda…', ru: 'Подготовка модели…', en: 'Preparing the dish model…' },
  'stage.analyse': { uz: 'Rasm shu telefonda tahlil qilinmoqda…', ru: 'Анализ фото на этом телефоне…', en: 'Analysing your photo on this phone…' },
  tryAgain: { uz: 'Qayta urining', ru: 'Попробуйте снова', en: 'Try again' },
  notSure: { uz: 'Aniq emas', ru: 'Не уверены', en: 'Not sure' },
  match: { uz: '{name} · {pct}% moslik', ru: '{name} · совпадение {pct}%', en: '{name} · {pct}% match' },
  bestGuess: { uz: 'Taxmin: {name} · {pct}%', ru: 'Скорее всего: {name} · {pct}%', en: 'Best guess: {name} · {pct}%' },
  typicalFromList: { uz: 'Odatiy retsept · taomlar ro‘yxatidan', ru: 'Типичный рецепт · из списка блюд', en: 'Typical recipe · from the dish list' },
  'tail.contains': { uz: '— tarkibida {list} bor', ru: '— содержит: {list}', en: '— contains {list}' },
  'tail.photoHidden': { uz: '— rasm yashirin masalliqlarni ko‘rmaydi', ru: '— на фото не видно скрытых ингредиентов', en: '— a photo can’t see hidden ingredients' },
  'tail.mayContain': { uz: '— tarkibida {list} bo‘lishi mumkin', ru: '— может содержать: {list}', en: '— may contain {list}' },
  'tail.checkYourself': { uz: '— tarkibini o‘zingiz tekshiring', ru: '— проверьте состав сами', en: '— check the ingredients yourself' },
  'tail.typical': { uz: 'odatiy retseptda', ru: 'в типичном рецепте', en: 'in the typical recipe' },
  keepOpen: { uz: 'Iltimos, ilovani yopmang', ru: 'Пожалуйста, не закрывайте приложение', en: 'Please keep the app open' },
  resultHere: { uz: 'Natija shu yerda chiqadi', ru: 'Здесь появится результат', en: 'Your result appears here' },
  mainOverview: { uz: 'Umumiy ko‘rinish', ru: 'Обзор', en: 'Main Overview' },
  allergens: { uz: 'Allergenlar', ru: 'Аллергены', en: 'Allergens' },
  noData: { uz: 'Ma’lumot yo‘q', ru: 'Нет данных', en: 'No data' },
  noneFound: { uz: 'Topilmadi', ru: 'Не найдено', en: 'None found' },
  fromProfile: { uz: 'Allergiya profilingizdan', ru: 'Из вашего профиля аллергий', en: 'From your allergy profile' },
  notInList: { uz: 'Hali taomlar ro‘yxatida yo‘q', ru: 'Пока нет в списке блюд', en: 'Not in our dish list yet' },
  mayContain: { uz: 'Bo‘lishi mumkin: {list}', ru: 'Может содержать: {list}', en: 'May contain: {list}' },
  inTypical: { uz: 'Odatiy retseptda', ru: 'В типичном рецепте', en: 'In the typical recipe' },
  kcal: { uz: 'kkal', ru: 'ккал', en: 'kcal' },
  estimate: { uz: 'Taxminan · {serving}', ru: 'Оценка · {serving}', en: 'Estimate · {serving}' },
  noEstimate: { uz: 'Hali baho yo‘q', ru: 'Оценки пока нет', en: 'No estimate yet' },
  whyResult: { uz: 'Nega bunday natija', ru: 'Почему такой результат', en: 'Why this result' },
  modelGuesses: { uz: 'Model taxminlari', ru: 'Предположения модели', en: 'Model’s guesses' },
  typicalIngredients: { uz: 'Odatiy masalliqlar', ru: 'Типичные ингредиенты', en: 'Typical ingredients' },
  noDishYet: { uz: 'Hali taom yo‘q', ru: 'Блюда пока нет', en: 'No dish yet' },
  swipeHint: {
    uz: 'Taomni suratga olish uchun pastdagi tugmani suring.',
    ru: 'Проведите по кнопке внизу, чтобы сфотографировать блюдо.',
    en: 'Swipe the bar below to take a photo of your meal.',
  },
  retake: { uz: 'Qayta suratga olish', ru: 'Переснять', en: 'Retake photo' },
  'pill.downloading': { uz: 'Model yuklanmoqda…', ru: 'Загрузка модели…', en: 'Downloading model…' },
  'pill.analysing': { uz: 'Taom tahlil qilinmoqda…', ru: 'Анализ блюда…', en: 'Analysing your dish…' },
  'pill.log': { uz: 'Taomni saqlash', ru: 'Сохранить блюдо', en: 'Swipe to log this meal' },
  'pill.retry': { uz: 'Qayta urinish', ru: 'Повторить', en: 'Swipe to try again' },
  'pill.snap': { uz: 'Taomni suratga olish', ru: 'Сделать фото', en: 'Swipe to snap a dish' },
  details: { uz: 'Tafsilot', ru: 'Подробности', en: 'Details' },

  // errors & toasts
  'err.start': {
    uz: 'Model yuklandi, lekin bu telefonda ishga tushmadi. Boshqa ilovalarni yopib, qayta urining.',
    ru: 'Модель загружена, но не запустилась на этом телефоне. Закройте другие приложения и попробуйте снова.',
    en: 'The model downloaded but could not start on this phone. Close other apps and try again.',
  },
  'err.download': {
    uz: 'Modelni yuklab bo‘lmadi. Internetni tekshirib, qayta urining yoki nomi bo‘yicha qidiring.',
    ru: 'Не удалось загрузить модель. Проверьте интернет и повторите или найдите по названию.',
    en: 'Model could not be downloaded. Check your connection and try again, or search by name.',
  },
  'err.analyse': {
    uz: 'Rasmni tahlil qilib bo‘lmadi. Boshqa rasm bilan urining yoki nomi bo‘yicha qidiring.',
    ru: 'Не удалось проанализировать фото. Попробуйте другое фото или найдите по названию.',
    en: 'Could not analyse this photo. Try another photo, or search by name.',
  },
  'err.killed': {
    uz: 'Rasmni tahlil qilishda telefon xotirasi yetmadi. Boshqa ilovalarni yopib, yana bir bor urining yoki nomi bo‘yicha qidiring.',
    ru: 'Телефону не хватило памяти для анализа фото. Закройте другие приложения и попробуйте ещё раз или найдите по названию.',
    en: 'This phone ran out of memory while analysing the photo. Close other apps and try once more, or search by name.',
  },
  'err.killedDetail': {
    uz: 'tahlil paytida telefon sahifani qayta yukladi',
    ru: 'телефон перезагрузил страницу во время анализа',
    en: 'the page was reloaded by the phone during analysis',
  },
  'toast.added': { uz: '{name} bugungi ro‘yxatga qo‘shildi', ru: '{name} — добавлено за сегодня', en: '{name} added to today' },
  'toast.profile': { uz: 'Profil yangilandi', ru: 'Профиль обновлён', en: 'Profile updated' },

  // history
  jumpToday: { uz: 'Bugunga o‘tish', ru: 'К сегодняшнему дню', en: 'Jump to today' },
  prevWeek: { uz: 'Oldingi hafta', ru: 'Предыдущая неделя', en: 'Previous week' },
  nextWeek: { uz: 'Keyingi hafta', ru: 'Следующая неделя', en: 'Next week' },
  profileOverview: { uz: 'Profil haqida', ru: 'Обзор профиля', en: 'Profile Overview' },
  edit: { uz: 'Tahrirlash', ru: 'Изменить', en: 'Edit' },
  allergiesTracked: { uz: 'Allergiyalaringiz', ru: 'Ваши аллергии', en: 'Allergies tracked' },
  tapPlus: { uz: 'Qo‘shish uchun + ni bosing', ru: 'Нажмите +, чтобы добавить', en: 'Tap + to add' },
  editAllergens: { uz: 'Allergenlarni o‘zgartirish', ru: 'Изменить аллергены', en: 'Edit allergens' },
  recentScans: { uz: 'So‘nggi skanlar', ru: 'Последние сканы', en: 'Recent Scans' },
  noMealsDay: { uz: 'Bu kunda taom yo‘q', ru: 'В этот день блюд нет', en: 'No meals on this day' },
  noMealsDayHint: {
    uz: 'Boshqa kunni tanlang yoki hozir taomni suratga oling.',
    ru: 'Выберите другой день или сфотографируйте блюдо сейчас.',
    en: 'Pick another day, or snap a meal now.',
  },
  matchPct: { uz: '{pct}% moslik', ru: 'совпадение {pct}%', en: '{pct}% match' },

  // profile sheet
  yourProfile: { uz: 'Profilingiz', ru: 'Ваш профиль', en: 'Your Profile' },
  profileSub: { uz: 'Har bir skan shu bo‘yicha tekshiriladi.', ru: 'Каждый скан проверяется по этим данным.', en: 'Every scan is scored against these.' },
  allergensToAvoid: { uz: 'Qochish kerak bo‘lgan allergenlar', ru: 'Аллергены, которых нужно избегать', en: 'Allergens to avoid' },
  dailyTarget: { uz: 'Kunlik kaloriya me’yori', ru: 'Дневная норма калорий', en: 'Daily calorie target' },
  dailyTargetSub: { uz: 'Kaloriya hisobi uchun', ru: 'Для подсчёта калорий', en: 'Used for your calorie budget' },
  decrease: { uz: 'Kamaytirish', ru: 'Уменьшить', en: 'Decrease' },
  increase: { uz: 'Ko‘paytirish', ru: 'Увеличить', en: 'Increase' },
  saveProfile: { uz: 'Saqlash', ru: 'Сохранить', en: 'Save profile' },
  close: { uz: 'Yopish', ru: 'Закрыть', en: 'Close' },
}

/** "1 meal / 2 meals", "1 блюдо / 2 блюда / 5 блюд", Uzbek "ta taom" for any number. */
export function mealsWord(n, lang) {
  if (lang === 'uz') return 'ta taom'
  if (lang === 'en') return n === 1 ? 'meal' : 'meals'
  const m10 = n % 10, m100 = n % 100
  if (m10 === 1 && m100 !== 11) return 'блюдо'
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return 'блюда'
  return 'блюд'
}

export function translate(lang, key, vars) {
  const entry = S[key]
  let s = entry ? entry[lang] ?? entry.en : key
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v))
  return s
}

// ---------------------------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------------------------
const I18n = createContext({ lang: 'uz', setLang: () => {}, t: (k, v) => translate('uz', k, v) })

export function I18nProvider({ initial = 'uz', children }) {
  const [lang, setLangState] = useState(initial)
  const setLang = useCallback((l) => {
    setLangState(l)
    try {
      localStorage.setItem(STORE_KEY, l)
    } catch {
      /* ignore */
    }
    if (typeof document !== 'undefined') document.documentElement.lang = l
  }, [])
  const t = useCallback((k, v) => translate(lang, k, v), [lang])
  const value = useMemo(() => ({ lang, setLang, t }), [lang, setLang, t])
  return createElement(I18n.Provider, { value }, children)
}

export const useI18n = () => useContext(I18n)

// ---------------------------------------------------------------------------------------------
// Dates (own Uzbek/Russian names: browsers' built-in Uzbek support is patchy, especially on iOS)
// ---------------------------------------------------------------------------------------------
const MONTHS = {
  uz: ['Yanvar', 'Fevral', 'Mart', 'Aprel', 'May', 'Iyun', 'Iyul', 'Avgust', 'Sentabr', 'Oktabr', 'Noyabr', 'Dekabr'],
  ru: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
}
const MONTHS_SHORT = {
  uz: ['Yan', 'Fev', 'Mar', 'Apr', 'May', 'Iyn', 'Iyl', 'Avg', 'Sen', 'Okt', 'Noy', 'Dek'],
  ru: ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'],
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
}
const WEEKDAYS = {
  uz: ['Ya', 'Du', 'Se', 'Ch', 'Pa', 'Ju', 'Sh'],
  ru: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
  en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
}
export const fmtMonthYear = (d, lang) => `${MONTHS[lang][d.getMonth()]} ${d.getFullYear()}`
export const fmtShortMonth = (d, lang) => MONTHS_SHORT[lang][d.getMonth()]
export const fmtWeekday = (d, lang) => WEEKDAYS[lang][d.getDay()]

// ---------------------------------------------------------------------------------------------
// Data words: the dish list stores ingredients in Uzbek and servings in English.
// ---------------------------------------------------------------------------------------------
const INGREDIENTS = {
  guruch: ['rice', 'рис'], sabzi: ['carrot', 'морковь'], piyoz: ['onion', 'лук'], "yog'": ['oil', 'масло'],
  "go'sht": ['meat', 'мясо'], zira: ['cumin', 'зира'], nohot: ['chickpeas', 'нут'], un: ['flour', 'мука'],
  tuxum: ['egg', 'яйцо'], sut: ['milk', 'молоко'], kunjut: ['sesame', 'кунжут'], lapsha: ['noodles', 'лапша'],
  'bulgar qalampir': ['bell pepper', 'болгарский перец'], "sariyog'": ['butter', 'сливочное масло'],
  ziravorlar: ['spices', 'специи'], sirka: ['vinegar', 'уксус'], shakar: ['sugar', 'сахар'],
  qatiq: ['qatiq (yogurt)', 'катык'], tuz: ['salt', 'соль'], pomidor: ['tomato', 'помидор'],
  "ko'kat": ['herbs', 'зелень'], "bug'doy": ['wheat', 'пшеница'], kartoshka: ['potato', 'картофель'], asal: ['honey', 'мёд'],
}
/** "go'sht" -> "go‘sht" (uz) / "мясо" (ru) / "meat" (en). Unknown words are shown as they are. */
export function ingredientName(word, lang) {
  const tr = INGREDIENTS[word]
  if (lang === 'en' && tr) return tr[0]
  if (lang === 'ru' && tr) return tr[1]
  return word.replace(/([og])'/gi, '$1‘') // official Uzbek apostrophe in o‘ / g‘ (no lookbehind: old Safari)
}

const SERVING_UNITS = {
  '1 plate': ['1 likopcha', '1 тарелка'],
  '1 piece': ['1 dona', '1 штука'],
  '1 small bowl': ['1 kichik kosa', '1 маленькая миска'],
  '1 bowl': ['1 kosa', '1 миска'],
  '4 pieces': ['4 dona', '4 штуки'],
  'a quarter of a round loaf': ['nonning choragi', 'четверть лепёшки'],
  '2 skewers': ['2 six', '2 шампура'],
  '1 portion': ['1 porsiya', '1 порция'],
}
/** "1 plate (about 300 g)" -> "1 likopcha (~300 g)" / "1 тарелка (~300 г)". */
export function servingText(serving, lang) {
  if (!serving || lang === 'en') return serving
  const m = serving.match(/^(.+?) \(about (\d+) g\)$/)
  const unit = m && SERVING_UNITS[m[1]]
  if (!unit) return serving
  return lang === 'ru' ? `${unit[1]} (~${m[2]} г)` : `${unit[0]} (~${m[2]} g)`
}

// Allergen tag on the profile card: "No gluten" in each language (Russian needs the genitive).
const RU_WITHOUT = {
  gluten: 'Без глютена', dairy: 'Без молочного', eggs: 'Без яиц', peanuts: 'Без арахиса', tree_nuts: 'Без орехов',
  soy: 'Без сои', sesame: 'Без кунжута', fish: 'Без рыбы', shellfish: 'Без морепродуктов',
}
export function withoutTag(id, label, lang) {
  if (lang === 'ru') return RU_WITHOUT[id] ?? `Без: ${label}`
  if (lang === 'uz') return `${label}siz`
  return `No ${label}`
}
