import { ArrowCounterClockwise, CaretLeft, DotsThree } from '@phosphor-icons/react'
import Gauge from '../components/Gauge'
import SwipePill from '../components/SwipePill'
import { DishPhoto } from '../components/ui'
import { SectionTitle, StickerBadge, TopButton } from '../components/kit'
import { allergenLabel, dishPhoto } from '../data/dishes'
import { STICKER } from '../data/stickers'
import { GI_STYLE, RISK_STYLE, matchedAllergens, riskOf } from '../lib/score'

export default function Scan({ scan, profile, onBack, onMenu, onSnap, onLog }) {
  const { status, result, photo, logged, error } = scan
  const loading = status === 'loading'
  const score = result?.safety_score ?? 0
  const risk = riskOf(score)
  const matched = matchedAllergens(result, profile)
  const others = (result?.detected_allergens ?? []).filter((a) => !matched.includes(a))
  const canLog = status === 'done' && !logged

  return (
    <div className="fade-in min-h-dvh px-5 pb-40 pt-[max(env(safe-area-inset-top),16px)]">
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

      {/* Hero readout — "121/80 · SYSmm/hg" */}
      <div className="mt-6 text-center">
        <p className="text-[46px] font-bold leading-none tracking-[-0.03em] text-ink">
          {loading || !result ? '––' : score}
          <span className="text-ink">/100</span>
        </p>
        <p className="mt-2.5 text-[14px] font-medium text-muted">
          {loading
            ? 'Qwen is analysing your meal…'
            : status === 'error'
              ? 'Could not analyse photo'
              : `${result.dish_name} · ${result.confidence_pct}% confidence`}
        </p>
      </div>

      {/* Gauge with the dish */}
      <div className="mt-10">
        <Gauge score={score} loading={loading}>
          <DishPhoto
            src={photo ?? (result ? dishPhoto(result.dish_name) : null)}
            size={150}
            ring={0}
            className={loading ? 'animate-pulse' : ''}
          />
        </Gauge>
        <p className="mt-5 text-center text-[16px] text-muted">
          {loading ? (
            'Reading ingredients…'
          ) : status === 'error' ? (
            <span className="text-alert">{error}</span>
          ) : (
            <>
              <b className="font-semibold text-ink">{RISK_STYLE[risk].verdict}</b> {RISK_STYLE[risk].verdictTail}
            </>
          )}
        </p>
      </div>

      {/* Main overview */}
      <section className="mt-8">
        <SectionTitle title="Main Overview" onDots={onMenu} />

        {loading ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="h-[168px] animate-pulse rounded-[26px] bg-card" />
            <div className="h-[168px] animate-pulse rounded-[26px] bg-tint-lavender" />
          </div>
        ) : result ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              {/* Allergens — turns peach with red text when it clashes with the profile */}
              <div className={`flex h-[168px] flex-col rounded-[26px] p-4 ${matched.length ? 'bg-tint-alert' : 'bg-card'}`}>
                <div className="flex items-center gap-2.5">
                  <StickerBadge src={STICKER.wheat} tint={matched.length ? 'bg-white' : 'bg-tint-oat'} />
                  <span className="text-[17px] font-semibold text-ink">Allergens</span>
                </div>
                <div className="mt-auto">
                  {matched.length ? (
                    <p className="text-[22px] font-semibold leading-tight text-alert">{matched.map(allergenLabel).join(', ')}</p>
                  ) : (
                    <p className="text-[28px] font-semibold leading-none text-ink">None</p>
                  )}
                  <p className="mt-1.5 text-[12px] leading-snug text-muted">
                    {matched.length
                      ? 'Conflicts with your profile'
                      : others.length
                        ? `Has ${others.map(allergenLabel).join(', ').toLowerCase()}, not in your profile`
                        : 'Matches your profile'}
                  </p>
                </div>
              </div>

              {/* Glycemic */}
              <div className="flex h-[168px] flex-col rounded-[26px] bg-tint-lavender p-4">
                <div className="flex items-center gap-2.5">
                  <StickerBadge src={STICKER.sugar} tint="bg-white" />
                  <span className="text-[17px] font-semibold text-ink">Glycemic</span>
                </div>
                <div className="mt-auto">
                  <p className="text-[28px] font-semibold leading-none text-ink">{GI_STYLE[result.glycemic_impact].label}</p>
                  {result.macros && (
                    <p className="mt-1.5 text-[12px] text-muted">
                      P {result.macros.protein_g}g · C {result.macros.carbs_g}g · F {result.macros.fat_g}g
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Qwen notes */}
            {result.notes && (
              <div className="rounded-[26px] bg-card p-4">
                <div className="flex items-center gap-2.5">
                  <StickerBadge src={STICKER.sparkle} tint="bg-tint-sage" />
                  <span className="flex-1 text-[17px] font-semibold text-ink">Qwen notes</span>
                  {result.calories_kcal && <span className="text-[15px] font-semibold text-ink">{result.calories_kcal} kcal</span>}
                </div>
                <p className="mt-3 text-[13.5px] leading-[1.55] text-muted">{result.notes}</p>
                {result.ingredients?.length > 0 && (
                  <div className="mt-3.5 flex flex-wrap gap-1.5">
                    {result.ingredients.map((i) => (
                      <span key={i} className="rounded-full bg-field px-3 py-1.5 text-[13px] font-medium text-ink-2">
                        {i}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        ) : null}
      </section>

      {/* Swipe action */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-10 mx-auto h-[calc(env(safe-area-inset-bottom)+120px)] max-w-[412px] bg-gradient-to-t from-canvas via-canvas/90 to-transparent" />
      <div className="fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+16px)] z-20 mx-auto max-w-[412px] px-5">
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
              ? 'Analysing your meal…'
              : canLog
                ? 'Swipe to log this meal'
                : status === 'error'
                  ? 'Swipe to try another photo'
                  : 'Swipe to snap food photo'
          }
          onComplete={canLog ? onLog : onSnap}
        />
      </div>
    </div>
  )
}
