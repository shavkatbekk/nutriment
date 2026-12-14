import { useEffect, useMemo, useRef, useState } from 'react'
import Home from './screens/Home'
import Scan from './screens/Scan'
import History from './screens/History'
import ProfileModal from './components/ProfileModal'
import { DEFAULT_PROFILE, PRELOADED_RESULT, buildMockHistory } from './data/dishes'
import { analyzeMeal } from './lib/api'
import { compressImage } from './lib/image'
import { matchedAllergens } from './lib/score'
import { bindBackButton, getTelegramUser, haptic, initTelegram, setHeaderColor } from './lib/telegram'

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

export default function App() {
  const user = useMemo(getTelegramUser, [])
  const [view, setView] = useState('home')
  const [profile, setProfile] = usePersistentState('uzscan.profile.v1', DEFAULT_PROFILE)
  const [history, setHistory] = usePersistentState('uzscan.history.v2', buildMockHistory)
  const [scan, setScan] = useState({ status: 'done', result: PRELOADED_RESULT, photo: null, logged: true, error: null })
  const [profileOpen, setProfileOpen] = useState(false)
  const [toast, setToast] = useState(null)
  const fileRef = useRef(null)
  const requestId = useRef(0)

  useEffect(() => initTelegram(), [])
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

  const openCamera = () => {
    haptic.press()
    fileRef.current?.click()
  }

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow picking the same photo twice
    if (!file) return

    const id = ++requestId.current
    const preview = URL.createObjectURL(file)
    setView('scan')
    setScan({ status: 'loading', result: null, photo: preview, logged: false, error: null })

    try {
      const { blob, dataUrl } = await compressImage(file, 600)
      URL.revokeObjectURL(preview)
      if (id !== requestId.current) return
      setScan((s) => ({ ...s, photo: dataUrl }))

      const result = await analyzeMeal(blob, profile)
      if (id !== requestId.current) return
      setScan((s) => ({ ...s, status: 'done', result }))
      if (matchedAllergens(result, profile).length) haptic.warning()
      else haptic.success()
    } catch (err) {
      if (id !== requestId.current) return
      setScan((s) => ({ ...s, status: 'error', error: err.message || 'Something went wrong' }))
      haptic.error()
    }
  }

  const logMeal = () => {
    const entry = { ...scan.result, id: crypto.randomUUID?.() ?? String(Date.now()), date: new Date().toISOString() }
    setHistory((h) => [entry, ...h])
    setScan((s) => ({ ...s, logged: true }))
    haptic.success()
    setToast(`${scan.result.dish_name} added to today`)
  }

  const openResult = (result) => {
    haptic.tap()
    requestId.current++
    setScan({ status: 'done', result, photo: null, logged: true, error: null })
    setView('scan')
  }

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
            onEditProfile={openProfile}
            onOpenResult={openResult}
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
        <div className="pointer-events-none fixed inset-x-0 top-[max(env(safe-area-inset-top),16px)] z-[60] flex justify-center">
          <div className="pop-in rounded-full bg-obsidian px-4 py-2.5 text-[13px] font-medium text-white">{toast}</div>
        </div>
      )}
    </div>
  )
}
