import { ArrowCounterClockwise, CaretLeft, User } from '@phosphor-icons/react'
import Gauge from '../components/Gauge'
import SwipePill from '../components/SwipePill'
import { DishPhoto } from '../components/ui'
import { SectionTitle, StickerBadge, TopButton } from '../components/kit'
import { allergenLabel, dishPhoto, dishSubtitle, labelIn } from '../data/dishes'
import { ingredientName, servingText, useI18n } from '../i18n'
import { STICKER } from '../data/stickers'
import { verdictStyle } from '../lib/score'

export default function Scan({ scan, onBack, onMenu, onSnap, onLog }) {
  const { lang, t } = useI18n()
  const { status, stage, progress, result: r, photo, logged, errorKey, errorDetail, errorDetailKey } = scan
  const loading = status === 'loading'
  const done = status === 'done' && r
  const isPhoto = r?.source === 'photo'
  const vs = verdictStyle(r?.verdict)
  const pct = isPhoto ? Math.round((r.confidence ?? 0) * 100) : 0
  const hits = (r?.hits ?? []).map((h) => allergenLabel(h.id, lang))
  const cautions = (r?.cautions ?? []).map((c) => labelIn(c, lang))
  const canLog = status === 'done' && !logged && isPhoto

  // ---- hero text: dish name and subtitle above the gauge
  let heroTitle = t('snapADish')
  let heroSub = t('snapSub')
  if (loading) {
    heroTitle = '··'
    heroSub = t(`stage.${stage || 'analyse'}`)
    if (stage === 'download' && progress?.loaded) {
      const mb = (n) => Math.round(n / 1048576)
      heroSub = progress.total
        ? t('stage.progress', { a: mb(progress.loaded), b: mb(progress.total) })
        : t('stage.progressNoTotal', { a: mb(progress.loaded) })
    }
  } else if (status === 'error') {
    heroTitle = t('tryAgain')
    heroSub = t(errorKey || 'err.analyse')
  } else if (done && isPhoto) {
    heroTitle = r.confident ? r.className : t('notSure')
    heroSub = r.confident
      ? t('match', { name: dishSubtitle(r.className, lang) ?? r.title, pct })
      : t('bestGuess', { name: r.className, pct })
  } else if (done) {
    heroTitle = r.title
    heroSub = t('typicalFromList')
  }

  // ---- verdict line under the gauge, e.g. "Avoid — contains: Gluten"
  let tail = ''
  if (done) {
    if (r.verdict === 'unsafe') tail = t('tail.contains', { list: hits.join(', ') })
    else if (r.verdict === 'caution')
      tail = isPhoto ? t('tail.photoHidden') : t('tail.mayContain', { list: cautions.join(', ') })
    else if (r.verdict === 'unknown') tail = t('tail.checkYourself')
    else tail = t('tail.typical')
  }

  return (
    <div className="fade-in min-h-dvh px-5 pb-40 pt-[max(var(--sat),16px)]">
      {/* Top bar */}
      <div className="flex items-center justify-between">
        <TopButton label={t('back')} onClick={onBack}>
          <CaretLeft size={22} weight="bold" />
        </TopButton>
        <h1 className="text-[19px] font-semibold text-ink">{t('mealAnalysis')}</h1>
        <TopButton label={t('profile')} onClick={onMenu}>
          <User size={22} weight="bold" />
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
        {status === 'error' && (errorDetail || errorDetailKey) && (
          <p className="mx-auto mt-1.5 max-w-[320px] break-words text-[11px] text-muted">{t('details')}: {errorDetailKey ? t(errorDetailKey) : errorDetail}</p>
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
              <b className="font-semibold text-ink">{t(`v.${r.verdict in { unsafe: 1, caution: 1, unknown: 1, safe: 1 } ? r.verdict : 'unknown'}.headline`)}</b> {tail}
            </>
          ) : loading ? (
            t('keepOpen')
          ) : (
            t('resultHere')
          )}
        </p>
      </div>

      {/* Main overview */}
      <section className="mt-8">
        <SectionTitle title={t('mainOverview')} onDots={onMenu} />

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
                  <span className="text-[17px] font-semibold text-ink">{t('allergens')}</span>
                </div>
                <div className="mt-auto">
                  {hits.length ? (
                    <p className="text-[22px] font-semibold leading-tight text-alert">{hits.join(', ')}</p>
                  ) : r.verdict === 'unknown' ? (
                    <p className="text-[24px] font-semibold leading-none text-ink">{t('noData')}</p>
                  ) : (
                    <p className="text-[24px] font-semibold leading-none text-ink">{t('noneFound')}</p>
                  )}
                  <p className="mt-1.5 text-[12px] leading-snug text-muted">
                    {hits.length
                      ? t('fromProfile')
                      : r.verdict === 'unknown'
                        ? t('notInList')
                        : cautions.length
                          ? t('mayContain', { list: cautions.join(', ') })
                          : t('inTypical')}
                  </p>
                </div>
              </div>

              {/* Calories (estimates from nutrition_uz.json) */}
              <div className="flex h-[168px] flex-col rounded-[26px] bg-tint-oat p-4">
                <div className="flex items-center gap-2.5">
                  <StickerBadge src={STICKER.flame} tint="bg-white" />
                  <span className="text-[17px] font-semibold text-ink">{t('calories')}</span>
                </div>
                <div className="mt-auto">
                  {r.kcal ? (
                    <>
                      <p className="whitespace-nowrap text-[23px] font-semibold leading-none tracking-[-0.02em] text-ink">
                        {r.kcal.low}–{r.kcal.high}
                        <span className="ml-1 text-[12px] font-medium text-muted">{t('kcal')}</span>
                      </p>
                      <p className="mt-1.5 text-[12px] leading-snug text-muted">{t('estimate', { serving: servingText(r.kcal.serving, lang) })}</p>
                    </>
                  ) : (
                    <>
                      <p className="text-[26px] font-semibold leading-none text-ink">—</p>
                      <p className="mt-1.5 text-[12px] text-muted">{t('noEstimate')}</p>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Why this result */}
            <div className="rounded-[26px] bg-card p-4">
              <div className="flex items-center gap-2.5">
                <StickerBadge src={STICKER.sparkle} tint="bg-tint-sage" />
                <span className="flex-1 text-[17px] font-semibold text-ink">{t('whyResult')}</span>
              </div>
              {r.notes && <p className="mt-3 whitespace-pre-line text-[13.5px] leading-[1.55] text-muted">{r.notes}</p>}

              {isPhoto && r.candidates?.length > 0 && (
                <>
                  <p className="mt-4 text-[13px] font-semibold text-ink">{t('modelGuesses')}</p>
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
                  <p className="mt-4 text-[13px] font-semibold text-ink">{t('typicalIngredients')}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {r.ingredients.map((i) => (
                      <span key={i} className="rounded-full bg-field px-3 py-1.5 text-[13px] font-medium text-ink-2">
                        {ingredientName(i, lang)}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="rounded-[26px] bg-card p-5 text-center">
            <p className="text-[16px] font-semibold text-ink">{t('noDishYet')}</p>
            <p className="mt-1 text-[13px] text-muted">{t('swipeHint')}</p>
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
            <ArrowCounterClockwise size={15} weight="bold" /> {t('retake')}
          </button>
        )}
        <SwipePill
          busy={loading}
          label={
            loading
              ? stage === 'download'
                ? t('pill.downloading')
                : t('pill.analysing')
              : canLog
                ? t('pill.log')
                : status === 'error'
                  ? t('pill.retry')
                  : t('pill.snap')
          }
          onComplete={canLog ? onLog : onSnap}
        />
      </div>
    </div>
  )
}
