// דפדוף לפי קטגוריה ותת-קטגוריה
import { useMemo } from 'react'
import { useSearchParams } from 'react-router-dom'
import { LayoutGrid, Sun, Gem, Pill } from 'lucide-react'
import { items, CATEGORY_META, SUB_META } from '../data'
import type { Category, SubCategory } from '../types/nutrient'
import { ItemCard, PageHeader } from '../components/ui'

const CATS: { id: Category | 'all'; label: string; icon: typeof Sun }[] = [
  { id: 'all', label: 'הכול', icon: LayoutGrid },
  { id: 'vitamin', label: 'ויטמינים', icon: Sun },
  { id: 'mineral', label: 'מינרלים', icon: Gem },
  { id: 'supplement', label: 'תוספי תזונה', icon: Pill },
]
const tab = (on: boolean) => `chip shrink-0 whitespace-nowrap px-3 py-1.5 text-sm transition ${on ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-navy-950' : 'bg-white text-navy-700 ring-1 ring-navy-900/10 hover:bg-teal-50 dark:bg-navy-900 dark:text-slate-300 dark:ring-white/10'}`

export default function Browse() {
  const [params, setParams] = useSearchParams()
  const cat = (params.get('cat') ?? 'all') as Category | 'all'
  const sub = params.get('sub') as SubCategory | null
  const top = params.get('top') === '1'

  const inCat = useMemo(() => items.filter((i) => cat === 'all' || i.category === cat), [cat])
  const subs = useMemo(() => [...new Set(inCat.map((i) => i.sub))], [inCat])
  const shown = inCat.filter((i) => (!sub || i.sub === sub) && (!top || i.israelTop))
  const set = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params)
    Object.entries(next).forEach(([k, v]) => (v ? p.set(k, v) : p.delete(k)))
    setParams(p, { replace: true })
  }
  // קיבוץ לפי תת-קטגוריה כשאין סינון ספציפי
  const groups = sub ? [[sub, shown] as const] : subs.map((s) => [s, shown.filter((i) => i.sub === s)] as const).filter(([, l]) => l.length)

  return (
    <div>
      <PageHeader
        title={cat === 'all' ? 'כל המאגר' : CATEGORY_META[cat].plural}
        subtitle={`${shown.length} פריטים${top ? ' · המובילים בישראל' : ''}`}
        icon={<LayoutGrid className="h-6 w-6" />}
      />
      <div className="flex gap-2 overflow-x-auto pb-1" role="group" aria-label="קטגוריה">
        {CATS.map((c) => (
          <button key={c.id} type="button" aria-pressed={cat === c.id} onClick={() => set({ cat: c.id === 'all' ? null : c.id, sub: null, top: null })} className={tab(cat === c.id)}>
            <c.icon className="h-4 w-4" /> {c.label}
          </button>
        ))}
      </div>
      <div className="mt-2 flex gap-2 overflow-x-auto pb-1" role="group" aria-label="תת-קטגוריה">
        <button type="button" aria-pressed={!sub && !top} onClick={() => set({ sub: null, top: null })} className={tab(!sub && !top)}>כל התת-קטגוריות</button>
        {subs.map((s) => (
          <button key={s} type="button" aria-pressed={sub === s} onClick={() => set({ sub: s, top: null })} className={tab(sub === s)}>{SUB_META[s]}</button>
        ))}
        {(cat === 'supplement' || cat === 'all') && (
          <button type="button" aria-pressed={top} onClick={() => set({ top: top ? null : '1', sub: null })} className={tab(top)}>מובילים בישראל</button>
        )}
      </div>

      <div className="mt-5 space-y-7">
        {groups.map(([s, list]) => (
          <section key={s} aria-label={SUB_META[s]}>
            <h2 className="h-section mb-3">{SUB_META[s]} <span className="text-sm font-normal muted">({list.length})</span></h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{list.map((i) => <ItemCard key={i.id} item={i} />)}</div>
          </section>
        ))}
      </div>
    </div>
  )
}
