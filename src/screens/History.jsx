import { useMemo, useState } from 'react'
import { CalendarBlank, Camera, CaretLeft, CaretRight, Plus } from '@phosphor-icons/react'
import { VerdictPill } from '../components/ui'
import { SectionTitle, TopButton } from '../components/kit'
import { allergenLabel, entryName } from '../data/dishes'
import { STICKER } from '../data/stickers'
import { hitIds, verdictStyle } from '../lib/score'
import { addDays, sameDay, weekOf } from '../lib/dates'
import { fmtMonthYear, fmtShortMonth, fmtWeekday, useI18n } from '../i18n'
import { haptic } from '../lib/telegram'

export default function History({ history, profile, onBack, onEditProfile, onOpenEntry, onSnap }) {
  const { lang, t } = useI18n()
  const [selected, setSelected] = useState(() => new Date())
  const week = weekOf(selected)
  const today = new Date()
  const isCurrentWeek = sameDay(week[0], weekOf(today)[0])

  const daysWithScans = useMemo(() => new Set(history.map((h) => new Date(h.date).toDateString())), [history])
  const entries = useMemo(
    () => history.filter((h) => sameDay(h.date, selected)).sort((a, b) => new Date(b.date) - new Date(a.date)),
    [history, selected],
  )

  const pick = (d) => {
    haptic.select()
    setSelected(d)
  }

  const restrictions = profile.allergens.length
  const restrictionNames = profile.allergens.map((a) => allergenLabel(a, lang))

  return (
    <div className="fade-in pb-32">
      {/* White calendar panel */}
      <header className="rounded-b-[34px] bg-sheet px-5 pb-6 pt-[max(var(--sat),16px)]">
        <div className="flex items-center justify-between">
          <TopButton label={t('back')} onClick={onBack}>
            <CaretLeft size={22} weight="bold" />
          </TopButton>
          <TopButton label={t('jumpToday')} onClick={() => pick(new Date())}>
            <CalendarBlank size={23} />
          </TopButton>
        </div>

        <div className="mt-6 flex items-center justify-between">
          <p className="text-[19px] font-semibold text-ink">{fmtMonthYear(selected, lang)}</p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => pick(addDays(selected, -7))}
              aria-label={t('prevWeek')}
              className="grid size-8 place-items-center rounded-[10px] bg-forest text-white active:scale-95"
            >
              <CaretLeft size={16} weight="bold" />
            </button>
            <button
              onClick={() => pick(addDays(selected, 7) > today ? today : addDays(selected, 7))}
              disabled={isCurrentWeek}
              aria-label={t('nextWeek')}
              className="grid size-8 place-items-center rounded-[10px] text-ink active:scale-95 disabled:opacity-30"
            >
              <CaretRight size={16} weight="bold" />
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-7 text-center">
          {week.map((d) => {
            const active = sameDay(d, selected)
            const future = d > today && !sameDay(d, today)
            return (
              <button
                key={d.toISOString()}
                onClick={() => !future && pick(d)}
                disabled={future}
                className="flex flex-col items-center gap-3 disabled:opacity-40"
              >
                <span className={`text-[13px] ${active ? 'font-semibold text-ink' : 'font-medium text-muted'}`}>{fmtWeekday(d, lang)}</span>
                <span
                  className={`relative grid size-[44px] place-items-center rounded-full text-[15px] font-semibold transition ${
                    active ? 'bg-forest text-white' : 'bg-field text-ink'
                  }`}
                >
                  {d.getDate()}
                  {daysWithScans.has(d.toDateString()) && !active && (
                    <span className="absolute bottom-[6px] size-[5px] rounded-full bg-olive" />
                  )}
                </span>
              </button>
            )
          })}
        </div>
      </header>

      <main className="space-y-6 px-5 pt-6">
        {/* Profile banner — "Sleep Overview" in the reference */}
        <section>
          <SectionTitle title={t('profileOverview')} action={t('edit')} onAction={onEditProfile} />
          <div
            className="relative mt-9 flex h-[118px] items-center rounded-[28px] pl-[140px] pr-4"
            style={{ background: 'linear-gradient(135deg, #C7E0C2 0%, #E3EFDC 100%)' }}
          >
            <img
              src={STICKER.heart}
              alt=""
              draggable="false"
              className="sticker absolute -top-[34px] left-[10px] size-[124px] object-contain"
            />
            <div className="min-w-0 flex-1">
              <p className="text-[30px] font-semibold leading-none text-ink">{restrictions}+</p>
              <p className="mt-1.5 line-clamp-2 text-[13.5px] font-medium leading-snug text-ink-2">{t('allergiesTracked')}</p>
              <p className="mt-1 truncate text-[12px] text-ink-2/70">{restrictionNames.join(' · ') || t('tapPlus')}</p>
            </div>
            <button
              onClick={onEditProfile}
              aria-label={t('editAllergens')}
              className="grid size-[42px] shrink-0 place-items-center rounded-full bg-white/75 text-ink active:scale-95"
            >
              <Plus size={19} weight="bold" />
            </button>
          </div>
        </section>

        {/* Recent scans — "Disease Risks" in the reference */}
        <section>
          <SectionTitle title={t('recentScans')} onDots={onEditProfile} />
          {entries.length === 0 ? (
            <div className="rounded-[24px] bg-card p-6 text-center">
              <p className="text-[15px] font-semibold text-ink">{t('noMealsDay')}</p>
              <p className="mt-1 text-[13px] text-muted">{t('noMealsDayHint')}</p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {entries.map((h) => {
                const d = new Date(h.date)
                const vs = verdictStyle(h.verdict)
                const hits = hitIds(h).map((id) => allergenLabel(id, lang))
                const isPhoto = h.source === 'photo'
                const pct = isPhoto ? Math.round((h.confidence ?? 0) * 100) : 100
                return (
                  <li key={h.id}>
                    <button
                      onClick={() => onOpenEntry(h)}
                      className="flex w-full items-center gap-3.5 rounded-[24px] bg-card p-3 pr-4 text-left active:scale-[0.99]"
                    >
                      <span className="flex size-[60px] shrink-0 flex-col items-center justify-center rounded-[18px] bg-field">
                        <span className="text-[12px] font-medium leading-none text-muted">{fmtShortMonth(d, lang)}</span>
                        <span className="mt-1 text-[20px] font-semibold leading-none text-ink">{d.getDate()}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center justify-between gap-2">
                          <span className="truncate text-[16px] font-semibold text-ink">{entryName(h)}</span>
                          <VerdictPill verdict={h.verdict} />
                        </span>
                        <span className="mt-2.5 block h-[4px] rounded-full bg-[#ECE4D6]">
                          <span
                            className={`block h-full rounded-full ${vs.bar}`}
                            style={{ width: `${Math.max(8, pct)}%` }}
                          />
                        </span>
                        <span className="mt-1.5 flex justify-between text-[11px]">
                          <span className="text-muted">{isPhoto ? t('matchPct', { pct }) : t('typicalRecipe')}</span>
                          <span className={hits.length ? 'font-medium text-alert' : 'text-muted'}>
                            {hits.length ? t('foundList', { list: hits.join(', ') }) : h.verdict === 'unknown' ? t('noDataYet') : t('noAllergensFound')}
                          </span>
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </main>

      {/* Scan CTA — same bar as Home */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 mx-auto h-[calc(var(--sab)+104px)] max-w-[412px] bg-gradient-to-t from-canvas via-canvas/90 to-transparent" />
      <div className="fixed inset-x-0 bottom-[calc(var(--sab)+16px)] z-20 mx-auto max-w-[412px] px-5">
        <button onClick={onSnap} className="flex h-[60px] w-full items-center gap-4 rounded-full bg-obsidian p-[7px] pr-6 text-left active:scale-[0.98]">
          <span className="grid size-[46px] place-items-center rounded-full bg-white text-obsidian">
            <Camera size={21} weight="bold" />
          </span>
          <span className="flex-1 text-[14px] font-medium text-white">{t('snapFood')}</span>
          <CaretRight size={17} className="text-white/50" />
        </button>
      </div>
    </div>
  )
}
