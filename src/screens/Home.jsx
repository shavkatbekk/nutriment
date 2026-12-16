import { useMemo, useState } from 'react'
import { CalendarBlank, Camera, CaretRight, Cpu, DotsThree, MagnifyingGlass, Plus, Sparkle, X } from '@phosphor-icons/react'
import { VerdictPill, DishPhoto } from '../components/ui'
import { SectionTitle, TopButton } from '../components/kit'
import { allergenLabel, classForFood, dishEnglish, dishPhoto, entryName, kcalMid } from '../data/dishes'
import { STICKER } from '../data/stickers'
import { hitIds } from '../lib/score'
import { fmtTime, sameDay } from '../lib/dates'
import { searchFoods } from '../lib/uzbekFoods'
import { analyzeFood } from '../lib/analyzer'

export default function Home({ user, profile, history, lang, onEditProfile, onOpenResult, onOpenFood, onOpenHistory, onSnap }) {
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

  const avoidList = profile.allergens.map(allergenLabel).join(' & ').toLowerCase() || 'your allergens'
  const tags = profile.allergens.map((a) => `No ${allergenLabel(a)}`)

  // `tip` is a small real fact shown in the white tag over each sticker.
  const n = stats.today.length
  const metrics = [
    { label: 'Clear Streak', tint: 'bg-tint-sage', patch: 'bg-tint-sage/90', sticker: STICKER.shield, value: stats.streak, unit: 'meals', tip: `${stats.clearToday}/${n} clear today` },
    { label: 'Calories', tint: 'bg-tint-oat', patch: 'bg-tint-oat/90', sticker: STICKER.flame, value: stats.left, unit: 'kcal left', tip: `~${stats.eaten} kcal eaten` },
    { label: 'Alerts', tint: 'bg-tint-peach', patch: 'bg-tint-peach/90', sticker: STICKER.wheat, value: stats.alerts, unit: 'today', tip: `${stats.noData} with no data` },
    { label: 'Scans', tint: 'bg-tint-lavender', patch: 'bg-tint-lavender/90', sticker: STICKER.sparkle, value: n, unit: 'meals today', tip: `${history.length} in total` },
  ]

  return (
    <div className="fade-in pb-32">
      {/* White top panel: greeting + search */}
      <header className="rounded-b-[34px] bg-sheet px-5 pb-5 pt-[max(var(--sat),16px)]">
        <div className="flex items-center gap-2">
          <div className="size-[46px] shrink-0 overflow-hidden rounded-[17px] bg-tint-sage">
            {user.photoUrl ? (
              <img src={user.photoUrl} alt="" className="size-full object-cover" />
            ) : (
              <img src={STICKER.avatar} alt="" className="size-full scale-[1.32] object-cover" />
            )}
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex min-w-0 items-center gap-0.5 text-[17px] font-semibold leading-tight text-ink">
              <span className="truncate">Salom, {user.firstName}</span>
              <span className="shrink-0">👋</span>
            </p>
            <p className="mt-1.5 flex items-center gap-3 whitespace-nowrap text-[12px] text-muted">
              <span className="flex items-center gap-1">
                <Sparkle size={11} weight="fill" /> {stats.clearPct ?? '–'}% clear
              </span>
              <span className="flex items-center gap-1">
                <Cpu size={12} /> On-device AI
              </span>
            </p>
          </div>
          <div className="flex shrink-0 gap-1.5">
            <LabelButton label="History" onClick={onOpenHistory}>
              <CalendarBlank size={19} weight="bold" />
            </LabelButton>
            <LabelButton label="Profile" onClick={onEditProfile}>
              <DotsThree size={19} weight="bold" />
            </LabelButton>
          </div>
        </div>

        <label className="mt-4 flex h-[54px] items-center rounded-full bg-field pl-5 pr-[7px]">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search dishes, ingredients…"
            className="min-w-0 flex-1 bg-transparent text-[14px] text-ink outline-none placeholder:text-muted"
          />
          <button
            onClick={(e) => {
              e.preventDefault()
              setQuery('')
            }}
            aria-label={query ? 'Clear search' : 'Search'}
            className="grid size-[40px] shrink-0 place-items-center rounded-full bg-sheet text-ink"
          >
            {query ? <X size={17} /> : <MagnifyingGlass size={18} />}
          </button>
        </label>
      </header>

      <main className="space-y-5 px-5 pt-6">
        {query && (
          <div className="space-y-2">
            {results.length === 0 && <p className="rounded-[22px] bg-card p-5 text-[12.5px] text-muted">No dishes match “{query}”.</p>}
            {results.map((r) => (
              <ListRow key={r.food.id} item={{ ...r, title: r.food.uz }} onClick={() => onOpenFood(r.food)} pill />
            ))}
          </div>
        )}

        {/* Health score */}
        <section>
          <SectionTitle title="Health Score" onDots={onEditProfile} />
          <div className="flex items-center gap-4 rounded-[26px] bg-card py-5 pl-5 pr-4">
            <div className="min-w-0 flex-1">
              <h3 className="text-[23px] font-semibold leading-tight tracking-[-0.01em] text-ink">Allergen Check</h3>
              <p className="mt-2 text-[13px] leading-[1.45] text-muted">
                {stats.today.length
                  ? `No ${avoidList} found in ${stats.clearToday} of ${stats.today.length} meals today.`
                  : 'Snap your first dish to start today’s check.'}
              </p>
            </div>
            <ScoreRoller score={stats.clearPct} />
          </div>
        </section>

        {/* Smart health metrics: one horizontal row */}
        <section>
          <SectionTitle title="Smart Health Metrics" action="See All" onAction={onOpenHistory} />
          <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-3 overflow-x-auto scroll-px-5 px-5">
            {metrics.map((m) => (
              <MetricCard key={m.label} {...m} />
            ))}
          </div>
        </section>

        {/* Today's meals: one card per row */}
        <section>
          <SectionTitle title="Today’s Meals" action="See All" onAction={onOpenHistory} />
          <div className="space-y-2">
            {stats.today.length === 0 && <p className="rounded-[22px] bg-card p-5 text-center text-[12.5px] text-muted">Nothing scanned yet today.</p>}
            {stats.today.map((h) => (
              <ListRow key={h.id} item={h} time={fmtTime(new Date(h.date))} onClick={() => onOpenResult(h)} />
            ))}
          </div>
        </section>

        {/* Active profile */}
        <section>
          <SectionTitle title="Active Profile" onDots={onEditProfile} />
          <div className="flex items-center gap-3 rounded-[22px] bg-card py-3.5 pl-4 pr-3">
            <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">
              {tags.length ? (
                tags.map((t) => (
                  <span key={t} className="rounded-full bg-field px-3 py-1.5 text-[13px] font-medium text-ink-2">
                    {t}
                  </span>
                ))
              ) : (
                <span className="text-[12px] text-muted">No restrictions yet</span>
              )}
            </div>
            <button
              onClick={onEditProfile}
              aria-label="Edit restrictions"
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
          <span className="flex-1 text-[13.5px] font-medium text-white">Snap food photo</span>
          <CaretRight size={17} className="text-white/50" />
        </button>
      </div>
    </div>
  )
}

/** Cream square button with a small word under the icon, so its purpose is obvious. */
function LabelButton({ label, onClick, children }) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="flex h-[50px] w-[52px] shrink-0 flex-col items-center justify-center gap-[3px] rounded-[15px] bg-cream text-ink active:scale-95"
    >
      {children}
      <span className="text-[9.5px] font-semibold leading-none">{label}</span>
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
        <span className="truncate text-[17px] font-semibold text-ink">{label}</span>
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
  const hits = hitIds(item).map(allergenLabel)
  const cls = item.className ?? classForFood(item.food?.id ?? item.foodId)
  const note = hits.length ? `${hits.join(', ')} found` : item.verdict === 'unknown' ? 'No data yet' : 'No allergens found'
  return (
    <button onClick={onClick} className="flex w-full items-center gap-3.5 rounded-[24px] bg-card px-3.5 py-3 text-left active:scale-[0.99]">
      <DishPhoto src={dishPhoto(cls)} size={52} ring={0} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[16px] font-semibold text-ink">{item.food ? item.title : entryName(item)}</span>
        <span className="mt-0.5 block truncate text-[12px] text-muted">
          {time ? `${time} · ` : ''}
          {item.food ? 'Typical recipe' : dishEnglish(cls) ?? ''}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        {pill ? (
          <VerdictPill verdict={item.verdict} />
        ) : (
          <span className="text-[15px] font-semibold text-ink">{item.kcal ? `~${kcalMid(item.kcal)} kcal` : '— kcal'}</span>
        )}
        <span className={`text-[11px] ${hits.length ? 'font-medium text-alert' : 'text-muted'}`}>{note}</span>
      </span>
    </button>
  )
}
