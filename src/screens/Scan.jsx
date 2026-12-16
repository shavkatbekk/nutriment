import { ArrowCounterClockwise, CaretLeft, DotsThree } from '@phosphor-icons/react'
import Gauge from '../components/Gauge'
import SwipePill from '../components/SwipePill'
import { DishPhoto } from '../components/ui'
import { SectionTitle, StickerBadge, TopButton } from '../components/kit'
import { allergenLabel, dishEnglish, dishPhoto, englishLabel } from '../data/dishes'
import { STICKER } from '../data/stickers'
import { verdictStyle } from '../lib/score'

const STAGE_TEXT = {
  download: 'Downloading the dish model (~87 MB, one time)… Wi-Fi recommended.',
  prepare: 'Preparing the dish model…',
  analyse: 'Analysing your photo on this phone…',
}

export default function Scan({ scan, onBack, onMenu, onSnap, onLog }) {
  const { status, stage, progress, result: r, photo, logged, error, errorDetail } = scan
  const loading = status === 'loading'
  const done = status === 'done' && r
  const isPhoto = r?.source === 'photo'
  const vs = verdictStyle(r?.verdict)
  const pct = isPhoto ? Math.round((r.confidence ?? 0) * 100) : 0
  const hits = (r?.hits ?? []).map((h) => allergenLabel(h.id))
  const cautions = (r?.cautions ?? []).map(englishLabel)
  const canLog = status === 'done' && !logged && isPhoto

  // ---- hero text ("121/80 · SYSmm/hg" in the reference)
  let heroTitle = 'Snap a dish'
  let heroSub = 'Take a photo to check it against your allergies'
  if (loading) {
    heroTitle = '··'
    heroSub = STAGE_TEXT[stage] ?? STAGE_TEXT.analyse
    if (stage === 'download' && progress?.loaded) {
      const mb = (n) => Math.round(n / 1048576)
      heroSub = progress.total
        ? `Downloading the dish model… ${mb(progress.loaded)} of ${mb(progress.total)} MB (one time). Keep the app open.`
        : `Downloading the dish model… ${mb(progress.loaded)} MB (one time). Keep the app open.`
    }
  } else if (status === 'error') {
    heroTitle = 'Try again'
    heroSub = error
  } else if (done && isPhoto) {
    heroTitle = r.confident ? r.className : 'Not sure'
    heroSub = r.confident
      ? `${dishEnglish(r.className) ?? r.title} · ${pct}% match`
      : `Best guess: ${r.className} · ${pct}%`
  } else if (done) {
    heroTitle = r.title
    heroSub = 'Typical recipe · from the dish list'
  }

  // ---- verdict line under the gauge ("15 Sec Left" in the reference)
  let tail = ''
  if (done) {
    if (r.verdict === 'unsafe') tail = `— contains ${hits.join(', ')}`
    else if (r.verdict === 'caution')
      tail = isPhoto ? '— a photo can’t see hidden ingredients' : `— may contain ${cautions.join(', ')}`
    else if (r.verdict === 'unknown') tail = '— check the ingredients yourself'
    else tail = 'in the typical recipe'
  }

  return (
    <div className="fade-in min-h-dvh px-5 pb-40 pt-[max(var(--sat),16px)]">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <TopButton label="Back" onClick={onBack}>
          <CaretLeft size={22} weight="bold" />
        </TopButton>
        <h1 className="text-[19px] font-semibold text-ink">Meal Analysis</h1>
        <TopButton label="Profile" onClick={onMenu}>
          <DotsThree size={24} weight="bold" />
        </TopButton>
      </div>

      {/* Hero */}
      <div className="mt-6 text-center">
        <p className="truncate text-[38px] font-bold leading-tight tracking-[-0.03em] text-ink">{heroTitle}</p>
        <p
          role={status === 'error' ? 'alert' : 'status'}
          aria-live="polite"
          className={`mx-auto mt-2 max-w-[320px] text-[14px] font-medium ${status === 'error' ? 'text-alert' : 'text-muted'}`}
        >
          {heroSub}
        </p>
        {status === 'error' && errorDetail && (
          <p className="mx-auto mt-1.5 max-w-[320px] break-words text-[11px] text-muted">Details: {errorDetail}</p>
        )}
      </div>

      {/* Gauge: model confidence; glow colour = verdict */}
      <div className="mt-10">
        <Gauge
          score={isPhoto ? pct : done ? 100 : 0}
          loading={loading && !(stage === 'download' && progress?.total)}
          tone={done ? vs.tone : undefined}
          progress={stage === 'download' && progress?.total ? Math.round((progress.loaded / progress.total) * 100) : null}
        >
          <DishPhoto
            src={photo ?? (r ? dishPhoto(r.className) : null)}
            size={150}
            ring={0}
            className={loading ? 'animate-pulse' : ''}
          />
        </Gauge>
        <p className="mt-5 text-center text-[16px] text-muted">
          {done ? (
            <>
              <b className="font-semibold text-ink">{vs.headline}</b> {tail}
            </>
          ) : loading ? (
            'Please keep the app open'
          ) : (
            'Your result appears here'
          )}
        </p>
      </div>

      {/* Main overview */}
      <section className="mt-8">
        <SectionTitle title="Main Overview" onDots={onMenu} />

        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="h-[168px] animate-pulse rounded-[26px] bg-card" />
            <div className="h-[168px] animate-pulse rounded-[26px] bg-tint-oat" />
          </div>
        ) : done ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {/* Allergens */}
              <div className={`flex h-[168px] flex-col rounded-[26px] p-4 ${hits.length ? 'bg-tint-alert' : 'bg-card'}`}>
                <div className="flex items-center gap-2.5">
                  <StickerBadge src={STICKER.wheat} tint={hits.length ? 'bg-white' : 'bg-tint-oat'} />
                  <span className="text-[17px] font-semibold text-ink">Allergens</span>
                </div>
                <div className="mt-auto">
                  {hits.length ? (
                    <p className="text-[22px] font-semibold leading-tight text-alert">{hits.join(', ')}</p>
                  ) : r.verdict === 'unknown' ? (
                    <p className="text-[24px] font-semibold leading-none text-ink">No data</p>
                  ) : (
                    <p className="text-[24px] font-semibold leading-none text-ink">None found</p>
                  )}
                  <p className="mt-1.5 text-[12px] leading-snug text-muted">
                    {hits.length
                      ? 'From your allergy profile'
                      : r.verdict === 'unknown'
                        ? 'Not in our dish list yet'
                        : cautions.length
                          ? `May contain: ${cautions.join(', ')}`
                          : 'In the typical recipe'}
                  </p>
                </div>
              </div>

              {/* Calories (estimates from nutrition_uz.json) */}
              <div className="flex h-[168px] flex-col rounded-[26px] bg-tint-oat p-4">
                <div className="flex items-center gap-2.5">
                  <StickerBadge src={STICKER.flame} tint="bg-white" />
                  <span className="text-[17px] font-semibold text-ink">Calories</span>
                </div>
                <div className="mt-auto">
                  {r.kcal ? (
                    <>
                      <p className="whitespace-nowrap text-[23px] font-semibold leading-none tracking-[-0.02em] text-ink">
                        {r.kcal.low}–{r.kcal.high}
                        <span className="ml-1 text-[12px] font-medium text-muted">kcal</span>
                      </p>
                      <p className="mt-1.5 text-[12px] leading-snug text-muted">Estimate · {r.kcal.serving}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-[26px] font-semibold leading-none text-ink">—</p>
                      <p className="mt-1.5 text-[12px] text-muted">No estimate yet</p>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Why this result */}
            <div className="rounded-[26px] bg-card p-4">
              <div className="flex items-center gap-2.5">
                <StickerBadge src={STICKER.sparkle} tint="bg-tint-sage" />
                <span className="flex-1 text-[17px] font-semibold text-ink">Why this result</span>
              </div>
              {r.notes && <p className="mt-3 whitespace-pre-line text-[13.5px] leading-[1.55] text-muted">{r.notes}</p>}

              {isPhoto && r.candidates?.length > 0 && (
                <>
                  <p className="mt-4 text-[13px] font-semibold text-ink">Model’s guesses</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {r.candidates.map((c) => (
                      <span key={c.name} className="rounded-full bg-field px-3 py-1.5 text-[13px] font-medium text-ink-2">
                        {c.name} · {Math.round(c.p * 100)}%
                      </span>
                    ))}
                  </div>
                </>
              )}

              {r.ingredients?.length > 0 && (
                <>
                  <p className="mt-4 text-[13px] font-semibold text-ink">Typical ingredients</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {r.ingredients.map((i) => (
                      <span key={i} className="rounded-full bg-field px-3 py-1.5 text-[13px] font-medium text-ink-2">
                        {i}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-[26px] bg-card p-5 text-center">
            <p className="text-[16px] font-semibold text-ink">No dish yet</p>
            <p className="mt-1 text-[13px] text-muted">Swipe the bar below to take a photo of your meal.</p>
          </div>
        )}
      </section>

      {/* Swipe action */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 mx-auto h-[calc(var(--sab)+120px)] max-w-[412px] bg-gradient-to-t from-canvas via-canvas/90 to-transparent" />
      <div className="fixed inset-x-0 bottom-[calc(var(--sab)+16px)] z-20 mx-auto max-w-[412px] px-5">
        {canLog && (
          <button
            onClick={onSnap}
            className="mx-auto mb-3 flex items-center gap-1.5 rounded-full bg-sheet px-4 py-2 text-[13px] font-medium text-ink-2 active:scale-95"
          >
            <ArrowCounterClockwise size={15} weight="bold" /> Retake photo
          </button>
        )}
        <SwipePill
          busy={loading}
          label={
            loading
              ? stage === 'download'
                ? 'Downloading model…'
                : 'Analysing your dish…'
              : canLog
                ? 'Swipe to log this meal'
                : status === 'error'
                  ? 'Swipe to try again'
                  : 'Swipe to snap a dish'
          }
          onComplete={canLog ? onLog : onSnap}
        />
      </div>
    </div>
  )
}
