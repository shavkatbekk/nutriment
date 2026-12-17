import { useMemo, useState } from 'react'
import { CalendarBlank, Camera, CaretRight, MagnifyingGlass, Plus, User, X } from '@phosphor-icons/react'
import { VerdictPill, DishPhoto } from '../components/ui'
import { SectionTitle } from '../components/kit'
import { allergenLabel, classForFood, dishPhoto, dishSubtitle, entryName, kcalMid } from '../data/dishes'
import { STICKER } from '../data/stickers'
import { hitIds } from '../lib/score'
import { fmtTime, sameDay } from '../lib/dates'
import { searchFoods } from '../lib/uzbekFoods'
import { analyzeFood } from '../lib/analyzer'
import { LANGS, mealsWord, useI18n, withoutTag } from '../i18n'
import { haptic } from '../lib/telegram'

export default function Home({ user, profile, history, onEditProfile, onOpenResult, onOpenFood, onOpenHistory, onSnap }) {
  const { lang, setLang, t } = useI18n()
  const [query, setQuery] = useState('')

  // Everything here is counted from photo results. A photo is never "safe", so we count
  // "no profile allergen found", not "safe".
  const stats = useMemo(() => {
    const today = history
      .filter((h) => sameDay(h.date, new Date()))
      .sort((a, b) => new Date(b.date) - new Date(a.date))
    const clearToday = today.filter((h) => hitIds(h).length === 0).length
    const clearPct = today.length ? Math.round((clearToday / today.length) * 100) : null

    let streak = 0
    for (const h of [...history].sort((a, b) => new Date(b.date) - new Date(a.date))) {
      if (hitIds(h).length) break
      streak++
    }
    const eaten = today.reduce((s, h) => s + kcalMid(h.kcal), 0)
    const alerts = today.filter((h) => h.verdict === 'unsafe').length
    const noData = today.filter((h) => h.verdict === 'unknown').length
    return { today, clearToday, clearPct, streak, eaten, alerts, noData, left: Math.max(0, profile.dailyCalories - eaten) }
  }, [history, profile])

  // Name search over the dish list (typical recipe, not a photo).
  const results = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return []
    return searchFoods(q).map((food) => ({ food, ...analyzeFood(food, profile.allergens, lang) }))
  }, [query, profile, lang])

  const avoidList = profile.allergens.map((a) => allergenLabel(a, lang)).join(` ${t('and')} `).toLowerCase() || t('yourAllergens')
  const tags = profile.allergens.map((a) => withoutTag(a, allergenLabel(a, lang), lang))

  // `tip` is a small real fact shown in the white tag over each sticker.
  const n = stats.today.length
  const metrics = [
    { id: 'streak', label: t('clearStreak'), tint: 'bg-tint-sage', patch: 'bg-tint-sage/90', sticker: STICKER.shield, value: stats.streak, unit: mealsWord(stats.streak, lang), tip: t('clearToday', { clear: stats.clearToday, n }) },
    { id: 'kcal', label: t('calories'), tint: 'bg-tint-oat', patch: 'bg-tint-oat/90', sticker: STICKER.flame, value: stats.left, unit: t('kcalLeft'), tip: t('kcalEaten', { k: stats.eaten }) },
    { id: 'alerts', label: t('alerts'), tint: 'bg-tint-peach', patch: 'bg-tint-peach/90', sticker: STICKER.wheat, value: stats.alerts, unit: t('todayUnit'), tip: t('withNoData', { n: stats.noData }) },
    { id: 'scans', label: t('scans'), tint: 'bg-tint-lavender', patch: 'bg-tint-lavender/90', sticker: STICKER.sparkle, value: n, unit: t('todayUnit'), tip: t('inTotal', { n: history.length }) },
  ]

  return (
    <div className="fade-in pb-32">
      {/* White top panel: greeting + search */}
      <header className="rounded-b-[34px] bg-sheet px-5 pb-5 pt-[max(var(--sat),16px)]">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="size-[44px] shrink-0 overflow-hidden rounded-[15px] bg-tint-sage">
              {user.photoUrl ? (
                <img src={user.photoUrl} alt="" className="size-full object-cover" />
              ) : (
                <img src={STICKER.avatar} alt="" className="size-full scale-[1.32] object-cover" />
              )}
            </div>
            <p className="min-w-0 truncate text-[18px] font-semibold leading-tight text-ink">{user.firstName || t('guest')}</p>
          </div>
          <LangSwitch lang={lang} onChange={(l) => { haptic.select(); setLang(l) }} label={t('language')} />
        </div>

        <label className="mt-4 flex h-[54px] items-center rounded-full bg-field pl-5 pr-[7px]">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-muted"
          />
          <button
            onClick={(e) => {
              e.preventDefault()
              setQuery('')
            }}
            aria-label={query ? t('clearSearch') : t('search')}
            className="grid size-[40px] shrink-0 place-items-center rounded-full bg-sheet text-ink"
          >
            {query ? <X size={17} /> : <MagnifyingGlass size={18} />}
          </button>
        </label>
      </header>

      <main className="space-y-5 px-5 pt-6">
        {query && (
          <div className="space-y-2">
            {results.length === 0 && <p className="rounded-[22px] bg-card p-5 text-[12.5px] text-muted">{t('noMatch', { q: query })}</p>}
            {results.map((r) => (
              <ListRow key={r.food.id} item={{ ...r, title: lang === 'ru' ? r.food.ru : r.food.uz }} onClick={() => onOpenFood(r.food)} pill />
            ))}
          </div>
        )}

        {/* Health score */}
        <section>
          <SectionTitle
            title={t('healthScore')}
            right={
              <div className="flex shrink-0 gap-1">
                <PillButton icon={<CalendarBlank size={15} weight="bold" />} label={t('history')} onClick={onOpenHistory} />
                <PillButton icon={<User size={15} weight="bold" />} label={t('profile')} onClick={onEditProfile} />
              </div>
            }
          />
          <div className="flex items-center gap-4 rounded-[26px] bg-card py-5 pl-5 pr-4">
            <div className="min-w-0 flex-1">
              <h3 className="text-[23px] font-semibold leading-tight tracking-[-0.01em] text-ink">{t('allergenCheck')}</h3>
              <p className="mt-2 text-[13px] leading-[1.45] text-muted">
                {stats.today.length
                  ? t('checkSummary', { list: avoidList, clear: stats.clearToday, n: stats.today.length })
                  : t('checkEmpty')}
              </p>
            </div>
            <ScoreRoller score={stats.clearPct} />
          </div>
        </section>

        {/* Smart health metrics: one horizontal row */}
        <section>
          <SectionTitle title={t('smartMetrics')} action={t('seeAll')} onAction={onOpenHistory} />
          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5">
            {metrics.map((m) => (
              <MetricCard key={m.id} {...m} />
            ))}
          </div>
        </section>

        {/* Today's meals: one card per row */}
        <section>
          <SectionTitle title={t('todaysMeals')} action={t('seeAll')} onAction={onOpenHistory} />
          <div className="space-y-2">
            {stats.today.length === 0 && <p className="rounded-[22px] bg-card p-5 text-center text-[12.5px] text-muted">{t('nothingToday')}</p>}
            {stats.today.map((h) => (
              <ListRow key={h.id} item={h} time={fmtTime(new Date(h.date))} onClick={() => onOpenResult(h)} />
            ))}
          </div>
        </section>

        {/* Active profile */}
        <section>
          <SectionTitle title={t('activeProfile')} onDots={onEditProfile} />
          <div className="flex items-center gap-3 rounded-[22px] bg-card py-3.5 pl-4 pr-3">
            <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
              {tags.length ? (
                tags.map((tag) => (
                  <span key={tag} className="rounded-full bg-field px-3 py-1.5 text-[13px] font-medium text-ink-2">
                    {tag}
                  </span>
                ))
              ) : (
                <span className="text-[12px] text-muted">{t('noRestrictions')}</span>
              )}
            </div>
            <button
              onClick={onEditProfile}
              aria-label={t('editRestrictions')}
              className="grid size-11 shrink-0 place-items-center rounded-[15px] bg-cream text-ink active:scale-95"
            >
              <Plus size={17} weight="bold" />
            </button>
          </div>
        </section>
      </main>

      {/* Scan CTA */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 mx-auto h-[calc(var(--sab)+104px)] max-w-[412px] bg-gradient-to-t from-canvas via-canvas/90 to-transparent" />
      <div className="fixed inset-x-0 bottom-[calc(var(--sab)+16px)] z-20 mx-auto max-w-[412px] px-5">
        <button onClick={onSnap} className="flex h-[60px] w-full items-center gap-4 rounded-full bg-obsidian p-[7px] pr-6 text-left active:scale-[0.98]">
          <span className="grid size-[46px] place-items-center rounded-full bg-white text-obsidian">
            <Camera size={21} weight="bold" />
          </span>
          <span className="flex-1 text-[13.5px] font-medium text-white">{t('snapFood')}</span>
          <CaretRight size={17} className="text-white/50" />
        </button>
      </div>
    </div>
  )
}

/** UZ · RU · EN segmented switch in the header. */
function LangSwitch({ lang, onChange, label }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex shrink-0 rounded-full bg-field p-1">
      {LANGS.map((l) => (
        <button
          key={l}
          role="radio"
          aria-checked={lang === l}
          onClick={() => lang !== l && onChange(l)}
          className={`h-8 min-w-[40px] rounded-full px-2.5 text-[12.5px] font-semibold uppercase transition ${
            lang === l ? 'bg-obsidian text-white' : 'text-ink-2 active:bg-cream'
          }`}
        >
          {l}
        </button>
      ))}
    </div>
  )
}

/** Small cream pill with an icon and a word (History / Profile next to the section title). */
function PillButton({ icon, label, onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex h-9 shrink-0 items-center gap-1 rounded-full bg-cream px-2.5 text-[12px] font-semibold text-ink active:scale-95"
    >
      {icon}
      {label}
    </button>
  )
}

/** 88 in a sage box, with 87 / 89 peeking above and below it. */
function ScoreRoller({ score }) {
  if (score == null)
    return <span className="grid h-[58px] w-[68px] place-items-center rounded-[18px] bg-tint-sage text-[24px] text-muted">–</span>
  return (
    <div className="relative h-[100px] w-[68px] shrink-0">
      <span className="absolute inset-x-0 top-0 text-center text-[16px] font-semibold leading-none text-ink/20">{Math.max(0, score - 1)}</span>
      <span className="absolute inset-x-0 top-1/2 grid h-[58px] -translate-y-1/2 place-items-center rounded-[18px] bg-tint-sage text-[31px] font-semibold text-ink">
        {score}
      </span>
      <span className="absolute inset-x-0 bottom-0 text-center text-[16px] font-semibold leading-none text-ink/20">{Math.min(100, score + 1)}</span>
    </div>
  )
}

function MetricCard({ label, tint, patch, sticker, value, unit, tip }) {
  return (
    <div className="relative h-[206px] w-[196px] shrink-0 snap-start overflow-hidden rounded-[28px] bg-card">
      <div className="flex items-center gap-2.5 p-3.5">
        <span className={`grid size-[40px] shrink-0 place-items-center rounded-full ${tint}`}>
          <img src={sticker} alt="" draggable="false" className="sticker size-[26px] object-contain" />
        </span>
        <span className="line-clamp-2 text-[16px] font-semibold leading-[1.15] text-ink">{label}</span>
      </div>

      <img
        src={sticker}
        alt=""
        draggable="false"
        className="sticker absolute left-[54px] top-[60px] size-[124px] object-contain"
      />

      {/* small white fact tag over the sticker (the reference's "bpm" bubble, with real data) */}
      <span className="absolute right-[10px] top-[72px] rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-ink">{tip}</span>

      <div className={`absolute bottom-3.5 left-3.5 flex items-baseline gap-1 rounded-[14px] px-2.5 py-1.5 ${patch} backdrop-blur-[2px]`}>
        <span className="text-[28px] font-semibold leading-none text-ink">{value}</span>
        <span className="text-[11px] font-medium text-ink-2">{unit}</span>
      </div>
    </div>
  )
}

/** Row like "🔥 Calories Burned · 2000 kcal · No Suggestion". Works for logged meals and search results. */
function ListRow({ item, time, onClick, pill }) {
  const { lang, t } = useI18n()
  const hits = hitIds(item).map((id) => allergenLabel(id, lang))
  const cls = item.className ?? classForFood(item.food?.id ?? item.foodId)
  const note = hits.length ? t('foundList', { list: hits.join(', ') }) : item.verdict === 'unknown' ? t('noDataYet') : t('noAllergensFound')
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3.5 rounded-[24px] bg-card px-3.5 py-3 text-left active:scale-[0.99]">
      <DishPhoto src={dishPhoto(cls)} size={52} ring={0} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-semibold text-ink">{item.food ? item.title : entryName(item)}</span>
        <span className="mt-0.5 block truncate text-[12px] text-muted">
          {time ? `${time} · ` : ''}
          {item.food ? t('typicalRecipe') : dishSubtitle(cls, lang) ?? ''}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        {pill ? (
          <VerdictPill verdict={item.verdict} />
        ) : (
          <span className="text-[15px] font-semibold text-ink">{item.kcal ? `~${kcalMid(item.kcal)}` : '—'} {t('kcal')}</span>
        )}
        <span className={`text-[11px] ${hits.length ? 'font-medium text-alert' : 'text-muted'}`}>{note}</span>
      </span>
    </button>
  )
}
