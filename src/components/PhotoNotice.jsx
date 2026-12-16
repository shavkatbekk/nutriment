import { StickerBadge } from './kit'
import { STICKER } from '../data/stickers'

// Shown once, before the first Food Photo scan.
const KEY = 'nutriment_photo_notice_v1'
export const photoNoticeSeen = () => {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false // storage blocked: show it again rather than skip it
  }
}
export const markPhotoNoticeSeen = () => {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    /* storage blocked: the notice simply appears again next time */
  }
}

const TEXT = {
  uz: {
    title: 'Taom rasmi haqida',
    points: [
      'Birinchi marta ilova taomni aniqlash modelini (~87 MB) bir marta yuklab oladi. Wi-Fi tavsiya etiladi.',
      'Rasm shu telefonda tahlil qilinadi va hech qayerga yuborilmaydi.',
      "Natijalar taxminiy, tibbiy maslahat emas. Jiddiy allergiya bo'lsa, tarkibini doim tekshiring.",
    ],
    ok: 'Davom etish',
    cancel: 'Bekor qilish',
  },
  ru: {
    title: 'О фото блюда',
    points: [
      'При первом использовании приложение один раз загрузит модель распознавания блюд (~87 МБ). Лучше через Wi-Fi.',
      'Фото анализируется на этом телефоне и никуда не отправляется.',
      'Результаты — это оценка, а не медицинская рекомендация. При серьёзной аллергии всегда проверяйте состав.',
    ],
    ok: 'Продолжить',
    cancel: 'Отмена',
  },
  en: {
    title: 'Before your first dish photo',
    points: [
      'The app downloads a food-recognition model (~87 MB) once. Wi-Fi is recommended.',
      'Your photo is analysed on this phone and is not uploaded anywhere.',
      'Results are estimates, not medical advice. With a serious allergy, always check the ingredients.',
    ],
    ok: 'Continue',
    cancel: 'Cancel',
  },
}

export default function PhotoNotice({ lang = 'en', onCancel, onAccept }) {
  const t = TEXT[lang] ?? TEXT.en
  return (
    <div className="fade-in fixed inset-0 z-50 flex items-end justify-center bg-obsidian/40" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="photo-notice-title"
        onClick={(e) => e.stopPropagation()}
        className="sheet-up w-full max-w-[412px] rounded-t-[34px] bg-canvas px-5 pb-[calc(var(--sab)+18px)] pt-3"
      >
        <div className="mx-auto mb-5 h-1.5 w-11 rounded-full bg-[#DCD1C0]" />
        <div className="flex items-center gap-3">
          <StickerBadge src={STICKER.sparkle} tint="bg-tint-sage" size={48} />
          <h2 id="photo-notice-title" className="text-[23px] font-semibold leading-tight tracking-[-0.015em] text-ink">
            {t.title}
          </h2>
        </div>
        <ul className="mt-5 space-y-3">
          {t.points.map((p) => (
            <li key={p} className="rounded-[20px] bg-card px-4 py-3 text-[14px] leading-snug text-ink-2">
              {p}
            </li>
          ))}
        </ul>
        <div className="mt-6 flex gap-2.5">
          <button onClick={onCancel} className="h-[58px] flex-1 rounded-full bg-cream text-[15px] font-medium text-ink active:scale-[0.98]">
            {t.cancel}
          </button>
          <button onClick={onAccept} className="h-[58px] flex-[1.4] rounded-full bg-obsidian text-[15px] font-medium text-white active:scale-[0.98]">
            {t.ok}
          </button>
        </div>
      </div>
    </div>
  )
}
