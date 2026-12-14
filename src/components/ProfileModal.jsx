import { useState } from 'react'
import { Check, Minus, Plus, X } from '@phosphor-icons/react'
import { ALLERGENS, CONDITIONS } from '../data/dishes'
import { haptic } from '../lib/telegram'

export default function ProfileModal({ profile, onClose, onSave }) {
  const [draft, setDraft] = useState(profile)

  const toggle = (key, id) => {
    haptic.select()
    setDraft((d) => ({
      ...d,
      [key]: d[key].includes(id) ? d[key].filter((x) => x !== id) : [...d[key], id],
    }))
  }
  const stepCalories = (delta) => {
    haptic.tap()
    setDraft((d) => ({ ...d, dailyCalories: Math.min(4000, Math.max(1000, d.dailyCalories + delta)) }))
  }

  return (
    <div className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-obsidian/40" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="sheet-up no-scrollbar max-h-[90dvh] w-full max-w-[412px] overflow-y-auto rounded-t-[34px] bg-canvas px-5 pb-[calc(env(safe-area-inset-bottom)+18px)] pt-3"
      >
        <div className="mx-auto mb-4 h-1.5 w-11 rounded-full bg-[#DCD1C0]" />
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-[23px] font-semibold tracking-[-0.015em] text-ink">Your Profile</h2>
            <p className="mt-0.5 text-[13px] text-muted">Every scan is scored against these.</p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="grid size-[52px] shrink-0 place-items-center rounded-[17px] bg-cream text-ink active:scale-95"
          >
            <X size={20} weight="bold" />
          </button>
        </div>

        <Group title="Allergens to avoid">
          {ALLERGENS.map((a) => (
            <Chip key={a.id} on={draft.allergens.includes(a.id)} onClick={() => toggle('allergens', a.id)}>
              {a.label}
            </Chip>
          ))}
        </Group>

        <Group title="Dietary conditions & goals">
          {CONDITIONS.map((c) => (
            <Chip key={c.id} on={draft.conditions.includes(c.id)} onClick={() => toggle('conditions', c.id)}>
              {c.label}
            </Chip>
          ))}
        </Group>

        <div className="mt-6 flex items-center justify-between rounded-[24px] bg-card p-4">
          <div>
            <p className="text-[16px] font-semibold text-ink">Daily calorie target</p>
            <p className="mt-0.5 text-[12px] text-muted">Used for your calorie budget</p>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={() => stepCalories(-100)} aria-label="Decrease" className="grid size-10 place-items-center rounded-[13px] bg-cream text-ink active:scale-95">
              <Minus size={16} weight="bold" />
            </button>
            <span className="w-14 text-center text-[18px] font-semibold text-ink">{draft.dailyCalories}</span>
            <button onClick={() => stepCalories(100)} aria-label="Increase" className="grid size-10 place-items-center rounded-[13px] bg-cream text-ink active:scale-95">
              <Plus size={16} weight="bold" />
            </button>
          </div>
        </div>

        <button
          onClick={() => {
            haptic.success()
            onSave(draft)
          }}
          className="mt-6 h-[60px] w-full rounded-full bg-obsidian text-[15px] font-medium text-white active:scale-[0.98]"
        >
          Save profile
        </button>
      </div>
    </div>
  )
}

function Group({ title, children }) {
  return (
    <div className="mt-6">
      <p className="mb-3 text-[17px] font-semibold text-ink">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  )
}

function Chip({ on, onClick, children }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={on}
      className={`flex items-center gap-1.5 rounded-full px-4 py-2.5 text-[14px] font-medium transition active:scale-95 ${
        on ? 'bg-forest text-white' : 'bg-card text-ink-2'
      }`}
    >
      {on && <Check size={15} weight="bold" />}
      {children}
    </button>
  )
}
