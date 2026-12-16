import { useEffect, useMemo, useRef, useState } from 'react'
import Home from './screens/Home'
import Scan from './screens/Scan'
import History from './screens/History'
import ProfileModal from './components/ProfileModal'
import PhotoNotice, { markPhotoNoticeSeen, photoNoticeSeen } from './components/PhotoNotice'
import { DEFAULT_PROFILE, buildMockHistory, classForFood, entryName, migrateProfile } from './data/dishes'
import { predictDish, prepareModel, warmUp, getModelStatus, getModelError, isModelCached, onModelProgress } from './lib/dishApi'
import { analyzePhoto } from './lib/photoAnalysis'
import { analyzeFood } from './lib/analyzer'
import { compressImage } from './lib/image'
import { bindBackButton, getTelegramUser, haptic, initTelegram, notesLang, noticeLang, setHeaderColor } from './lib/telegram'

function usePersistentState(key, init) {
  const [value, setValue] = useState(() => {
    try {
      const raw = localStorage.getItem(key)
      if (raw) return JSON.parse(raw)
    } catch {
      /* ignore */
    }
    return typeof init === 'function' ? init() : init
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      /* storage full / disabled */
    }
  }, [key, value])
  return [value, setValue]
}

// If iOS runs out of memory it kills the page and Safari/Telegram reloads it, with no error at all.
// We note when a scan starts and clear it when it ends; finding the note on start-up means the
// last scan was killed, so we can say so instead of silently starting over.
const SCAN_KEY = 'nutriment_scan_inflight'
const markScanStarted = () => {
  try {
    localStorage.setItem(SCAN_KEY, String(Date.now()))
  } catch {
    /* ignore */
  }
}
const markScanFinished = () => {
  try {
    localStorage.removeItem(SCAN_KEY)
  } catch {
    /* ignore */
  }
}
const scanWasKilled = () => {
  try {
    const t = Number(localStorage.getItem(SCAN_KEY))
    localStorage.removeItem(SCAN_KEY)
    return t > 0 && Date.now() - t < 15 * 60 * 1000
  } catch {
    return false
  }
}

export default function App() {
  const user = useMemo(getTelegramUser, [])
  const lang = notesLang(user.languageCode) // safety notes: Uzbek or Russian
  const [view, setView] = useState('home')
  const [storedProfile, setProfile] = usePersistentState('uzscan.profile.v1', DEFAULT_PROFILE)
  const profile = useMemo(() => migrateProfile(storedProfile), [storedProfile])
  // v3: entries are photoAnalysis results (verdict/hits/kcal), not the old score-based mock data.
  const [history, setHistory] = usePersistentState('uzscan.history.v3', () => buildMockHistory(DEFAULT_PROFILE))
  // status: idle | loading | done | error;  stage while loading: download | prepare | analyse
  const [scan, setScan] = useState({ status: 'idle', stage: null, result: null, photo: null, logged: true, error: null })
  const [noticeOpen, setNoticeOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const fileRef = useRef(null)
  const requestId = useRef(0)

  useEffect(() => initTelegram(), [])
  useEffect(() => {
    if (!scanWasKilled()) return
    console.warn('[Nutriment] the last photo scan was interrupted by a page reload (likely out of memory)')
    setView('scan')
    setScan({
      status: 'error',
      stage: null,
      result: null,
      photo: null,
      logged: true,
      error: 'This phone ran out of memory while analysing the photo. Close other apps and try once more, or search by name.',
      errorDetail: 'the page was reloaded by the phone during analysis',
    })
  }, [])
  useEffect(() => bindBackButton(view !== 'home', () => setView('home')), [view])
  useEffect(() => {
    window.scrollTo(0, 0)
    setHeaderColor(view === 'scan' ? '#F3EADF' : '#FFFFFF')
  }, [view])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), 2200)
    return () => clearTimeout(t)
  }, [toast])

  const navigate = (v) => {
    haptic.select()
    setView(v)
  }

  // Opens the phone's camera (or photo picker). The first time, the one-time notice comes first.
  // Must run inside the user's tap, so the browser allows the picker to open.
  const openCamera = () => {
    haptic.press()
    if (!photoNoticeSeen()) {
      setNoticeOpen(true)
      return
    }
    warmUp() // start loading the model while the user takes the photo
    fileRef.current?.click()
  }

  const acceptNotice = () => {
    markPhotoNoticeSeen()
    setNoticeOpen(false)
    warmUp()
    fileRef.current?.click() // still the same tap
  }

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow picking the same photo twice
    if (!file) return

    const id = ++requestId.current
    setView('scan')
    // No full-size preview: a 12 MP photo is ~48 MB once decoded, too much on older iPhones.
    setScan({ status: 'loading', stage: 'analyse', result: null, photo: null, logged: false, error: null })
    const stillCurrent = () => id === requestId.current

    try {
      // 1) Model first, while nothing else is using memory.
      if (getModelStatus() !== 'ready') {
        const stage = (await isModelCached()) ? 'prepare' : 'download'
        if (stillCurrent()) setScan((s) => ({ ...s, stage, progress: null }))
        // Show "34 of 83 MB" while it downloads (throttled to whole MBs).
        let lastMb = -1
        // The memory-heavy part starts once the file is here (closing the app mid-download is not a crash).
        if (stage !== 'download') markScanStarted()
        const stop = onModelProgress(({ loaded, total }) => {
          if (total && loaded >= total) markScanStarted()
          const mb = Math.floor(loaded / 1048576)
          if (mb !== lastMb && stillCurrent()) {
            lastMb = mb
            setScan((s) => ({ ...s, progress: { loaded, total } }))
          }
        })
        try {
          await prepareModel()
        } finally {
          stop()
        }
        if (stillCurrent()) setScan((s) => ({ ...s, stage: 'analyse', progress: null }))
      }

      markScanStarted() // if iOS kills the page from here on, we can explain it after the reload
      // 2) Decode the photo ONCE, straight to 512 px. The model only looks at 224 px, and the screen
      //    shows a 150 px circle, so both use this small copy.
      const small = await compressImage(file, 512)
      if (stillCurrent()) setScan((s) => ({ ...s, photo: small.dataUrl }))

      const pred = await predictDish(small.blob)
      markScanFinished()
      if (!stillCurrent()) return
      const result = {
        ...analyzePhoto(pred, profile.allergens, lang), // never "safe" for a photo
        className: pred.top3[0].name,
        confident: pred.confident,
      }
      setScan((s) => ({ ...s, status: 'done', stage: null, result }))
      if (result.verdict === 'unsafe') haptic.warning()
      else haptic.tap()
    } catch (err) {
      markScanFinished()
      console.error('[Nutriment] food photo failed:', err)
      if (!stillCurrent()) return
      const me = getModelStatus() === 'error' ? getModelError() : null
      const error =
        me?.stage === 'start'
          ? 'The model downloaded but could not start on this phone. Close other apps and try again.'
          : me
            ? 'Model could not be downloaded. Check your connection and try again, or search by name.'
            : 'Could not analyse this photo. Try another photo, or search by name.'
      // The technical reason, shown small under the message so testers can report it.
      const detail = me ? `${me.stage}: ${me.message}` : String(err?.message || err).slice(0, 200)
      setScan((s) => ({ ...s, status: 'error', stage: null, progress: null, error, errorDetail: detail }))
      haptic.error()
    }
  }

  const logMeal = () => {
    const entry = { ...scan.result, id: crypto.randomUUID?.() ?? String(Date.now()), date: new Date().toISOString() }
    setHistory((h) => [entry, ...h])
    setScan((s) => ({ ...s, logged: true }))
    haptic.success()
    setToast(`${entryName(scan.result)} added to today`)
  }

  // A logged meal, or a dish picked from name search (dish list, typical recipe).
  const openResult = (result) => {
    haptic.tap()
    requestId.current++
    setScan({ status: 'done', stage: null, result, photo: null, logged: true, error: null })
    setView('scan')
  }

  const openFoodFromSearch = (food) =>
    openResult({ ...analyzeFood(food, profile.allergens, lang), foodId: food.id, className: classForFood(food.id), title: food.uz })

  const openProfile = () => {
    haptic.tap()
    setProfileOpen(true)
  }

  return (
    <div className="min-h-dvh bg-canvas">
      <div className="relative mx-auto min-h-screen max-w-[412px] overflow-x-hidden">
        {view === 'home' && (
          <Home
            user={user}
            profile={profile}
            history={history}
            lang={lang}
            onEditProfile={openProfile}
            onOpenResult={openResult}
            onOpenFood={openFoodFromSearch}
            onOpenHistory={() => navigate('history')}
            onSnap={openCamera}
          />
        )}
        {view === 'scan' && (
          <Scan
            scan={scan}
            profile={profile}
            onBack={() => navigate('home')}
            onMenu={openProfile}
            onSnap={openCamera}
            onLog={logMeal}
          />
        )}
        {view === 'history' && (
          <History
            history={history}
            profile={profile}
            onBack={() => navigate('home')}
            onEditProfile={openProfile}
            onOpenEntry={openResult}
            onSnap={openCamera}
          />
        )}
      </div>

      <input ref={fileRef} type="file" accept="image/*" capture="environment" hidden onChange={handleFile} />

      {noticeOpen && (
        <PhotoNotice lang={noticeLang(user.languageCode)} onCancel={() => setNoticeOpen(false)} onAccept={acceptNotice} />
      )}

      {profileOpen && (
        <ProfileModal
          profile={profile}
          onClose={() => setProfileOpen(false)}
          onSave={(p) => {
            setProfile(p)
            setProfileOpen(false)
            setToast('Profile updated')
          }}
        />
      )}

      {toast && (
        <div className="pointer-events-none fixed inset-x-0 top-[max(var(--sat),16px)] z-[60] flex justify-center">
          <div className="pop-in rounded-full bg-obsidian px-4 py-2.5 text-[13px] font-medium text-white">{toast}</div>
        </div>
      )}
    </div>
  )
}
