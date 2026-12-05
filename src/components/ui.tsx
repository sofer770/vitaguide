// רכיבי ממשק משותפים
import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Heart, X, GitCompareArrows, Check } from 'lucide-react'
import type { Evidence, Nutrient } from '../types/nutrient'
import { CATEGORY_META, EVIDENCE_META, SUB_META } from '../data'
import { useApp } from '../store/AppContext'
import { useShowEvidence } from '../lib/prefs'

export function EvidenceBadge({ level, full = false }: { level: Evidence; full?: boolean }) {
  const m = EVIDENCE_META[level]
  const show = useShowEvidence()
  if (!show) return null
  return (
    <span className={`chip ev-${level}`} title={m.desc}>
      <span className="flex gap-0.5" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span key={i} className={`h-1.5 w-1.5 rounded-full ${i < { strong: 3, moderate: 2, limited: 1, insufficient: 0 }[level] ? 'bg-current' : 'bg-current opacity-25'}`} />
        ))}
      </span>
      {full ? m.label : m.short}
    </span>
  )
}

/** איור/תג לכל רכיב: סמל בעיגול צבעוני עם גרדיאנט */
export function NutrientBadge({ item, size = 56 }: { item: Pick<Nutrient, 'symbol' | 'color' | 'nameHe'>; size?: number }) {
  const len = item.symbol.length
  const fs = size * (len <= 1 ? 0.46 : len === 2 ? 0.38 : len === 3 ? 0.3 : 0.25)
  return (
    <div
      aria-hidden
      className="relative shrink-0 overflow-hidden rounded-2xl text-white shadow-md"
      style={{ width: size, height: size, background: `radial-gradient(120% 120% at 25% 15%, ${item.color}ee, ${item.color} 45%, ${shade(item.color, -35)})` }}
    >
      <span className="absolute -start-2 -top-3 h-2/3 w-2/3 rounded-full bg-white/25 blur-md" />
      <span className="absolute inset-0 grid place-items-center font-extrabold tracking-tight" dir="ltr" style={{ fontSize: fs, textShadow: '0 1px 2px rgba(0,0,0,.25)' }}>
        {item.symbol}
      </span>
    </div>
  )
}

function shade(hex: string, pct: number) {
  const n = parseInt(hex.slice(1), 16)
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (pct / 100) * 255)))
  return `rgb(${f(n >> 16)}, ${f((n >> 8) & 255)}, ${f(n & 255)})`
}

export function FavoriteButton({ id, className = '' }: { id: string; className?: string }) {
  const { isFavorite, toggleFavorite } = useApp()
  const fav = isFavorite(id)
  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFavorite(id) }}
      aria-pressed={fav}
      aria-label={fav ? 'הסרה מהמועדפים' : 'הוספה למועדפים'}
      className={`grid h-9 w-9 place-items-center rounded-full transition hover:bg-rose-50 dark:hover:bg-white/10 ${className}`}
    >
      <Heart className={`h-5 w-5 transition ${fav ? 'fill-rose-500 text-rose-500 scale-110' : 'text-navy-400 dark:text-slate-400'}`} />
    </button>
  )
}

export function CompareButton({ id, compact = false }: { id: string; compact?: boolean }) {
  const { compare, toggleCompare } = useApp()
  const on = compare.includes(id)
  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleCompare(id) }}
      aria-pressed={on}
      className={`${compact ? 'grid h-9 w-9 place-items-center rounded-full hover:bg-teal-50 dark:hover:bg-white/10' : 'btn-ghost'} ${on ? 'text-teal-600 dark:text-teal-300' : ''}`}
      aria-label={on ? 'הסרה מההשוואה' : 'הוספה להשוואה'}
      title={on ? 'בהשוואה' : 'הוספה להשוואה'}
    >
      {on ? <Check className="h-5 w-5" /> : <GitCompareArrows className="h-5 w-5" />}
      {!compact && (on ? 'בהשוואה' : 'להשוואה')}
    </button>
  )
}

export function ItemCard({ item, compact = false }: { item: Nutrient; compact?: boolean }) {
  return (
    <Link to={`/item/${item.id}`} className="card card-hover group flex gap-3 p-3.5 animate-fade-up">
      <NutrientBadge item={item} size={compact ? 44 : 56} />
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-1">
          <div className="min-w-0">
            <h3 className="truncate font-bold leading-tight text-navy-900 group-hover:text-teal-700 dark:text-white dark:group-hover:text-teal-300">{item.nameHe}</h3>
            <p className="truncate text-xs muted" dir="ltr" style={{ textAlign: 'right' }}>{item.nameEn}</p>
          </div>
          <div className="-mt-1 -me-1 flex">
            <CompareButton id={item.id} compact />
            <FavoriteButton id={item.id} />
          </div>
        </div>
        {!compact && <p className="mt-1.5 line-clamp-2 text-sm leading-snug text-navy-800/80 dark:text-slate-300">{item.summary}</p>}
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          <span className="chip bg-sage-100 text-sage-800 dark:bg-white/10 dark:text-slate-300">{SUB_META[item.sub]}</span>
          {item.category === 'supplement' && <EvidenceBadge level={item.overallEvidence} />}
          {!compact && item.category !== 'supplement' && <span className="chip bg-navy-50 text-navy-700 dark:bg-white/5 dark:text-slate-400">{CATEGORY_META[item.category].label}</span>}
        </div>
      </div>
    </Link>
  )
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-2">
      <h2 className="h-section">{children}</h2>
      {action}
    </div>
  )
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const prev = document.activeElement as HTMLElement | null
    ref.current?.querySelector<HTMLElement>('button, a')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    addEventListener('keydown', onKey)
    return () => { removeEventListener('keydown', onKey); prev?.focus() }
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[60] grid place-items-end sm:place-items-center" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 bg-navy-950/50 backdrop-blur-sm" onClick={onClose} aria-label="סגירה" tabIndex={-1} />
      <div ref={ref} className="card relative m-0 w-full max-w-md animate-fade-up rounded-b-none p-5 sm:m-4 sm:rounded-3xl safe-bottom">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-bold">{title}</h2>
          <button onClick={onClose} className="grid h-9 w-9 place-items-center rounded-full hover:bg-navy-900/5 dark:hover:bg-white/10" aria-label="סגירה"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  )
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-2 px-6 py-10 text-center">
      <div className="grid h-14 w-14 place-items-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-400/10 dark:text-teal-300">{icon}</div>
      <h3 className="font-bold">{title}</h3>
      <p className="max-w-sm text-sm muted">{text}</p>
      {action}
    </div>
  )
}

export function PageHeader({ title, subtitle, icon }: { title: string; subtitle?: string; icon?: ReactNode }) {
  return (
    <header className="mb-5 flex items-center gap-3">
      {icon && <div className="grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br from-teal-500 to-navy-700 text-white shadow-md">{icon}</div>}
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight text-navy-900 dark:text-white md:text-3xl">{title}</h1>
        {subtitle && <p className="text-sm muted">{subtitle}</p>}
      </div>
    </header>
  )
}
