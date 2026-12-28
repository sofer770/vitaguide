// מצב גלובלי: מועדפים, נצפו לאחרונה, ערכת נושא, רשימת השוואה וסטטוס רשת.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { storage } from '../lib/storage'
import { bump } from '../lib/events'

type Theme = 'light' | 'dark'
interface Ctx {
  favorites: string[]
  isFavorite: (id: string) => boolean
  toggleFavorite: (id: string) => void
  recent: string[]
  addRecent: (id: string) => void
  theme: Theme
  toggleTheme: () => void
  compare: string[]
  toggleCompare: (id: string) => void
  setCompare: (ids: string[]) => void
  online: boolean
  refresh: () => void
}
const AppCtx = createContext<Ctx | null>(null)

export function AppProvider({ children }: { children: ReactNode }) {
  const [favorites, setFavorites] = useState<string[]>([])
  const [recent, setRecent] = useState<string[]>([])
  const [compare, setCompareState] = useState<string[]>(() => {
    try { return JSON.parse(sessionStorage.getItem('vg-compare') || '[]') } catch { return [] }
  })
  const [theme, setTheme] = useState<Theme>(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'))
  const [online, setOnline] = useState(navigator.onLine)

  const refresh = useCallback(() => {
    storage.favorites().then((f) => setFavorites(f.map((e) => e.id)))
    storage.recent().then((r) => setRecent(r.map((e) => e.id)))
  }, [])
  useEffect(refresh, [refresh])

  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    addEventListener('online', on); addEventListener('offline', off)
    return () => { removeEventListener('online', on); removeEventListener('offline', off) }
  }, [])

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
    try { localStorage.setItem('vg-theme', theme) } catch { /* */ }
  }, [theme])

  useEffect(() => { sessionStorage.setItem('vg-compare', JSON.stringify(compare)) }, [compare])

  // פונקציות יציבות (useCallback) – כדי שלא ייווצרו לולאות רינדור בדפים שמשתמשים בהן בתוך useEffect
  const addRecent = useCallback((id: string) => {
    setRecent((r) => (r[0] === id ? r : [id, ...r.filter((x) => x !== id)].slice(0, 20)))
    storage.addRecent(id)
  }, [])
  const setCompare = useCallback((ids: string[]) => setCompareState(ids.slice(0, 3)), [])
  const toggleCompare = useCallback((id: string) => setCompareState((c) => { if (!c.includes(id)) bump('compareAdds'); return c.includes(id) ? c.filter((x) => x !== id) : [...c, id].slice(-3) }), [])

  const value = useMemo<Ctx>(() => ({
    favorites,
    isFavorite: (id) => favorites.includes(id),
    toggleFavorite: (id) => {
      if (favorites.includes(id)) { setFavorites((f) => f.filter((x) => x !== id)); storage.removeFavorite(id) }
      else { setFavorites((f) => [id, ...f]); storage.addFavorite(id); bump('favAdds') }
    },
    recent,
    addRecent,
    theme,
    toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
    compare,
    toggleCompare,
    setCompare,
    online,
    refresh,
  }), [favorites, recent, theme, compare, online, refresh, addRecent, setCompare, toggleCompare])

  return <AppCtx.Provider value={value}>{children}</AppCtx.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useApp = () => {
  const c = useContext(AppCtx)
  if (!c) throw new Error('useApp outside provider')
  return c
}
