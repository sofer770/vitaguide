// מבנה המסך: סרגל עליון (עם כפתור חזרה בכל עמוד), Sidebar במחשב/טאבלט, Bottom Navigation במובייל,
// הודעת אופליין, הודעת עדכון גרסה, הבהרה רפואית קבועה ו-Footer.
import { useEffect, useState, type ReactNode } from 'react'
import { NavLink, Link, useLocation, useNavigate } from 'react-router-dom'
import { Home, Search, LayoutGrid, GitCompareArrows, BookOpen, Heart, Info, Moon, Sun, ArrowRight, WifiOff, Download, Shuffle, BarChart3 } from 'lucide-react'
import { useApp } from '../store/AppContext'
import Footer from './Footer'
import UpdatePrompt from './UpdatePrompt'
import { trackPage, isAdmin } from '../lib/analytics'
import { logEvent } from '../lib/events'
import { useUser } from '../lib/auth'
import { getItem, guides } from '../data'

const NAV = [
  { to: '/', label: 'בית', icon: Home, end: true },
  { to: '/search', label: 'חיפוש', icon: Search },
  { to: '/browse', label: 'קטגוריות', icon: LayoutGrid },
  { to: '/combinations', label: 'שילובים', icon: Shuffle },
  { to: '/compare', label: 'השוואה', icon: GitCompareArrows },
  { to: '/guides', label: 'מדריכים', icon: BookOpen },
  { to: '/favorites', label: 'מועדפים', icon: Heart },
]
const MOBILE_NAV = [NAV[0], NAV[1], NAV[2], NAV[3], NAV[4], NAV[6]]

const PAGE_TITLES: Record<string, string> = {
  '/': 'דף הבית', '/search': 'חיפוש', '/browse': 'קטגוריות', '/combinations': 'שילובים', '/compare': 'השוואה',
  '/guides': 'מדריכים', '/favorites': 'מועדפים', '/about': 'אודות', '/install': 'מדריך התקנה',
}

export const DISCLAIMER =
  'המידע באפליקציה מיועד למטרות לימוד והעשרה בלבד ואינו מהווה ייעוץ רפואי, אבחון או המלצה לטיפול. לפני נטילת תוסף תזונה, במיוחד במצבים רפואיים מיוחדים או בשילוב תרופות, יש להתייעץ עם רופא או רוקח.'

function BackButton() {
  const nav = useNavigate()
  const loc = useLocation()
  if (loc.pathname === '/') return null
  const back = () => {
    // אם נכנסו ישירות (ללא היסטוריה פנימית) – חזרה לדף הבית
    const idx = (window.history.state as { idx?: number } | null)?.idx ?? 0
    if (idx > 0) nav(-1)
    else nav('/', { replace: true })
  }
  return (
    <button type="button" onClick={back} className="btn-ghost h-10 px-3" aria-label="חזרה לעמוד הקודם">
      <ArrowRight className="h-5 w-5" />
      <span className="hidden sm:inline">חזרה</span>
    </button>
  )
}

function UserChip() {
  const u = useUser()
  if (!u) return null
  const first = (u.name || u.email).trim().split(/\s+/)[0]
  return (
    <Link to="/about#account" className="flex h-10 items-center gap-1.5 rounded-xl px-2 hover:bg-navy-900/5 dark:hover:bg-white/10" aria-label={`החשבון של ${u.name || u.email}`}>
      {u.pic ? <img src={u.pic} alt="" referrerPolicy="no-referrer" className="h-7 w-7 rounded-full" /> : <span className="grid h-7 w-7 place-items-center rounded-full bg-teal-600 text-sm font-bold text-white">{first[0]}</span>}
      <span className="hidden text-sm font-semibold sm:inline">{first}</span>
    </Link>
  )
}

function TopBar() {
  const { theme, toggleTheme, compare } = useApp()
  const loc = useLocation()
  return (
    <div className="sticky top-0 z-40 border-b border-navy-900/5 bg-[#f4f8f7]/85 backdrop-blur-lg safe-top dark:border-white/5 dark:bg-navy-950/85">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 md:px-6">
        <BackButton />
        <Link to="/" className={`flex items-center gap-2 md:hidden ${loc.pathname === '/' ? '' : 'ms-1'}`} aria-label="VitaGuide – דף הבית">
          <img src="icons/icon-192.png" alt="" className="h-8 w-8 rounded-lg" />
          <span className="font-extrabold tracking-tight">VitaGuide</span>
        </Link>
        <div className="ms-auto flex items-center gap-1">
          {compare.length > 0 && loc.pathname !== '/compare' && (
            <Link to="/compare" className="btn-ghost h-10 px-3 text-teal-700 dark:text-teal-300" aria-label={`השוואה (${compare.length})`}>
              <GitCompareArrows className="h-5 w-5" /> <span className="font-bold">{compare.length}</span>
            </Link>
          )}
          <Link to="/search" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-navy-900/5 md:hidden dark:hover:bg-white/10" aria-label="חיפוש"><Search className="h-5 w-5" /></Link>
          <UserChip />
          <button type="button" onClick={toggleTheme} className="grid h-10 w-10 place-items-center rounded-xl hover:bg-navy-900/5 dark:hover:bg-white/10" aria-label={theme === 'dark' ? 'מעבר למצב בהיר' : 'מעבר למצב כהה'}>
            {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <Link to="/about" className="grid h-10 w-10 place-items-center rounded-xl hover:bg-navy-900/5 dark:hover:bg-white/10" aria-label="אודות והגדרות"><Info className="h-5 w-5" /></Link>
        </div>
      </div>
    </div>
  )
}

function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col border-e border-navy-900/5 bg-white/70 p-4 backdrop-blur md:flex dark:border-white/5 dark:bg-navy-900/60" aria-label="ניווט ראשי">
      <Link to="/" className="mb-6 flex items-center gap-3 px-2 pt-2">
        <img src="icons/icon-192.png" alt="" className="h-11 w-11 rounded-xl shadow" />
        <div>
          <div className="text-lg font-extrabold leading-none tracking-tight">VitaGuide</div>
          <div className="mt-1 text-xs muted">ויטמינים ותוספי תזונה</div>
        </div>
      </Link>
      <nav className="flex flex-col gap-1">
        {NAV.map(({ to, label, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition ${isActive ? 'bg-teal-600 text-white shadow-md dark:bg-teal-500 dark:text-navy-950' : 'text-navy-800 hover:bg-navy-900/5 dark:text-slate-300 dark:hover:bg-white/5'}`}>
            <Icon className="h-5 w-5" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="mt-auto space-y-1">
        {isAdmin() && <NavLink to="/stats" className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${isActive ? 'bg-violet-100 font-semibold text-violet-900 dark:bg-violet-400/15 dark:text-violet-200' : 'text-violet-700 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-white/5'}`}><BarChart3 className="h-4 w-4" /> סטטיסטיקה (מנהל)</NavLink>}
        <NavLink to="/install" className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${isActive ? 'bg-navy-900/5 font-semibold dark:bg-white/10' : 'muted hover:bg-navy-900/5 dark:hover:bg-white/5'}`}><Download className="h-4 w-4" /> מדריך התקנה</NavLink>
        <NavLink to="/about" className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm ${isActive ? 'bg-navy-900/5 font-semibold dark:bg-white/10' : 'muted hover:bg-navy-900/5 dark:hover:bg-white/5'}`}><Info className="h-4 w-4" /> אודות ומקורות</NavLink>
      </div>
    </aside>
  )
}

function BottomNav() {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-navy-900/5 bg-white/90 backdrop-blur-lg safe-bottom md:hidden dark:border-white/10 dark:bg-navy-900/90" aria-label="ניווט ראשי">
      <ul className="mx-auto grid max-w-lg grid-cols-6">
        {MOBILE_NAV.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} className={({ isActive }) => `flex flex-col items-center gap-0.5 py-2 text-[10.5px] font-medium transition ${isActive ? 'text-teal-600 dark:text-teal-300' : 'text-navy-500 dark:text-slate-400'}`}>
              {({ isActive }) => (
                <>
                  <span className={`grid h-8 w-11 place-items-center rounded-full transition ${isActive ? 'bg-teal-100 dark:bg-teal-400/15' : ''}`}><Icon className="h-5 w-5" /></span>
                  {label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

function AdminBanner() {
  const [msg, setMsg] = useState<string | null>(() => { try { const m = sessionStorage.getItem('vg-admin-msg'); sessionStorage.removeItem('vg-admin-msg'); return m } catch { return null } })
  useEffect(() => { if (msg) { const t = setTimeout(() => setMsg(null), 8000); return () => clearTimeout(t) } }, [msg])
  if (!msg) return null
  return (
    <div role="status" className="bg-violet-100 px-3 py-2 text-center text-sm font-semibold text-violet-900 dark:bg-violet-400/15 dark:text-violet-200">
      {msg === 'off' ? 'מצב מנהל הופעל: הכניסות מהמכשיר והדפדפן האלה לא ייספרו בסטטיסטיקה.' : 'מצב מנהל בוטל: המכשיר הזה ייספר שוב בסטטיסטיקה.'}
    </div>
  )
}

function OfflineBanner() {
  const { online } = useApp()
  if (online) return null
  return (
    <div role="status" className="flex items-center justify-center gap-2 bg-amber-100 px-3 py-2 text-sm font-medium text-amber-900 dark:bg-amber-400/15 dark:text-amber-200">
      <WifiOff className="h-4 w-4" /> אין חיבור לאינטרנט – האפליקציה עובדת במצב לא מקוון עם המידע השמור במכשיר
    </div>
  )
}

export default function Layout({ children }: { children: ReactNode }) {
  const loc = useLocation()
  useEffect(() => { window.scrollTo({ top: 0 }) }, [loc.pathname])
  // סטטיסטיקה: צפייה בעמוד (רק הנתיב, בלי מילות חיפוש)
  useEffect(() => {
    const p = loc.pathname
    const item = p.startsWith('/item/') ? getItem(p.slice(6)) : undefined
    const guide = p.startsWith('/guides/') ? guides.find((g) => g.id === p.slice(8)) : undefined
    if (p === '/stats') return
    trackPage(p, item ? item.nameHe : guide ? guide.title : PAGE_TITLES[p] ?? p)
    if (p.startsWith('/item/')) logEvent('view', 'item', p.slice(6))
    else if (p.startsWith('/guides/')) logEvent('view', 'guide', p.slice(8))
    else logEvent('view', p === '/' ? 'home' : p.slice(1).split('/')[0])
  }, [loc.pathname])
  return (
    <div className="flex min-h-dvh">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:start-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-white focus:p-2">דילוג לתוכן</a>
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <AdminBanner />
        <OfflineBanner />
        <TopBar />
        <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 pb-28 pt-4 md:px-6 md:pb-10">
          {children}
          <p className="mt-10 flex items-start gap-2 rounded-2xl bg-sage-50 p-4 text-xs leading-relaxed text-navy-700 dark:bg-white/5 dark:text-slate-400" role="note">
            <Info className="mt-0.5 h-4 w-4 shrink-0" /> {DISCLAIMER}
          </p>
          <Footer />
        </main>
      </div>
      <BottomNav />
      <UpdatePrompt />
    </div>
  )
}

