// Thin wrapper over window.Telegram.WebApp (loaded in index.html).
// Every call is a safe no-op when the app runs in a normal browser.

const tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined
export const isTelegram = Boolean(tg?.initData)

const CANVAS = '#F2EDE3'
const SHEET = '#FFFDF8'

/** Match Telegram's header bar to the top of the current screen. */
export function setHeaderColor(color) {
  if (!isTelegram || !tg.isVersionAtLeast?.('6.1')) return
  try {
    tg.setHeaderColor(color)
  } catch {
    /* ignore */
  }
}

const atLeast = (v) => Boolean(tg?.isVersionAtLeast?.(v))

export function initTelegram() {
  if (!isTelegram) return
  tg.ready()
  tg.expand()
  try {
    if (atLeast('6.1')) {
      tg.setHeaderColor(SHEET)
      tg.setBackgroundColor(CANVAS)
    }
    if (atLeast('7.10')) tg.setBottomBarColor(CANVAS)
    // Stop the sheet from collapsing when users scroll the scan screen.
    if (atLeast('7.7')) tg.disableVerticalSwipes()
  } catch {
    /* older clients */
  }
}

export function getTelegramUser() {
  const u = tg?.initDataUnsafe?.user
  return {
    id: u?.id ?? null,
    firstName: u?.first_name ?? 'Mehmon',
    photoUrl: u?.photo_url ?? null,
    isPremium: Boolean(u?.is_premium),
    // Telegram's language, else the browser's (e.g. "uz", "ru", "en-US").
    languageCode: (u?.language_code || (typeof navigator !== 'undefined' ? navigator.language : '') || '').toLowerCase(),
  }
}

/** Language for the safety notes from photoAnalysis.js, which has Uzbek and Russian texts. */
export const notesLang = (code = '') => (code.startsWith('ru') ? 'ru' : 'uz')
/** Language for the one-time Food Photo notice (Uzbek, Russian or English). */
export const noticeLang = (code = '') => (code.startsWith('ru') ? 'ru' : code.startsWith('uz') ? 'uz' : 'en')

/** Raw signed init data — send it to the backend so it can verify the user. */
export const telegramInitData = tg?.initData ?? ''

const hf = () => (isTelegram && atLeast('6.1') ? tg.HapticFeedback : null)
export const haptic = {
  tap: () => hf()?.impactOccurred('light'),
  press: () => hf()?.impactOccurred('medium'),
  select: () => hf()?.selectionChanged(),
  success: () => hf()?.notificationOccurred('success'),
  warning: () => hf()?.notificationOccurred('warning'),
  error: () => hf()?.notificationOccurred('error'),
}

/** Shows Telegram's native back button while `visible`, calling `onBack` on tap. */
export function bindBackButton(visible, onBack) {
  if (!isTelegram || !atLeast('6.1')) return () => {}
  const bb = tg.BackButton
  if (!visible) {
    bb.hide()
    return () => {}
  }
  bb.show()
  bb.onClick(onBack)
  return () => {
    bb.offClick(onBack)
    bb.hide()
  }
}
