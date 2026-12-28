// מסך חיפוש וסינון: חיפוש חופשי + מסננים + היסטוריית חיפוש מקומית
import { useEffect, useMemo, useState } from 'react'
import { logEvent } from '../lib/events'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search as SearchIcon, History, Trash2, SlidersHorizontal } from 'lucide-react'
import { items } from '../data'
import { search, FIELD_LABEL } from '../lib/search'
import { storage } from '../lib/storage'
import type { Nutrient } from '../types/nutrient'
import SearchBox from '../components/SearchBox'
import { ItemCard, PageHeader, EmptyState } from '../components/ui'
import { useShowEvidence } from '../lib/prefs'

export const FILTERS: { id: string; label: string; test: (i: Nutrient) => boolean }[] = [
  { id: 'all', label: 'הכול', test: () => true },
  { id: 'vitamin', label: 'ויטמינים', test: (i) => i.category === 'vitamin' },
  { id: 'mineral', label: 'מינרלים', test: (i) => i.category === 'mineral' },
  { id: 'supplement', label: 'תוספים', test: (i) => i.category === 'supplement' },
  { id: 'fat', label: 'מסיסים בשומן', test: (i) => i.sub === 'fat-soluble' },
  { id: 'water', label: 'מסיסים במים', test: (i) => i.sub === 'water-soluble' },
  { id: 'strong', label: 'תוספים – ראיות חזקות/בינוניות', test: (i) => i.category === 'supplement' && (i.overallEvidence === 'strong' || i.overallEvidence === 'moderate') },
  { id: 'weak', label: 'תוספים – ראיות מוגבלות', test: (i) => i.category === 'supplement' && (i.overallEvidence === 'limited' || i.overallEvidence === 'insufficient') },
  { id: 'il', label: 'מובילים בישראל', test: (i) => !!i.israelTop },
]

export default function SearchPage() {
  const [params, setParams] = useSearchParams()
  const nav = useNavigate()
  const [q, setQ] = useState(params.get('q') ?? '')
  const filter = params.get('f') ?? 'all'
  const showEv = useShowEvidence()
  const [history, setHistory] = useState<string[]>([])

  const urlQ = params.get('q') ?? ''
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setQ((cur) => (cur === urlQ ? cur : urlQ)) }, [urlQ])
  useEffect(() => { storage.searches().then((s) => setHistory(s.map((e) => e.id))) }, [])
  // סנכרון השאילתה עם הכתובת (לשיתוף ולכפתור חזרה)
  useEffect(() => {
    const t = setTimeout(() => {
      const p = new URLSearchParams(params)
      if ((p.get('q') ?? '') !== q) {
        if (q) p.set('q', q); else p.delete('q')
        setParams(p, { replace: true })
      }
      if (q.trim().length > 2) storage.addSearch(q).then(() => storage.searches().then((s) => setHistory(s.map((e) => e.id))))
    }, 500)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q])

  const f = FILTERS.find((x) => x.id === filter) ?? FILTERS[0]
  const results = useMemo(() => {
    if (!q.trim()) return items.filter(f.test).map((item) => ({ item, fields: [] as string[] }))
    return search(q).filter((h) => f.test(h.item))
  }, [q, f])
  // סטטיסטיקה: מילת החיפוש ומספר התוצאות (אחרי שהמשתמש סיים להקליד)
  const nRes = results.length
  useEffect(() => {
    const k = q.trim().slice(0, 40)
    if (k.length < 2) return
    const t = setTimeout(() => logEvent('search', k, nRes), 1500)
    return () => clearTimeout(t)
  }, [q, nRes])

  return (
    <div>
      <PageHeader title="חיפוש וסינון" subtitle={`${items.length} פריטים במאגר`} icon={<SearchIcon className="h-6 w-6" />} />
      <div role="search">
        <SearchBox value={q} onChange={setQ} onPick={(id) => { storage.addSearch(q); nav(`/item/${id}`) }} autoFocus={!q} />
      </div>

      <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1" role="group" aria-label="סינון">
        <SlidersHorizontal className="h-4 w-4 shrink-0 muted" />
        {FILTERS.filter((x) => showEv || (x.id !== 'strong' && x.id !== 'weak')).map((x) => (
          <button
            key={x.id}
            type="button"
            aria-pressed={x.id === filter}
            onClick={() => { const p = new URLSearchParams(params); p.set('f', x.id); setParams(p, { replace: true }) }}
            className={`chip shrink-0 whitespace-nowrap px-3 py-1.5 text-sm transition ${x.id === filter ? 'bg-teal-600 text-white dark:bg-teal-500 dark:text-navy-950' : 'bg-white text-navy-700 ring-1 ring-navy-900/10 hover:bg-teal-50 dark:bg-navy-900 dark:text-slate-300 dark:ring-white/10'}`}
          >
            {x.label}
          </button>
        ))}
      </div>

      {!q && history.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <History className="h-4 w-4 muted" />
          {history.map((h) => (
            <button key={h} type="button" onClick={() => setQ(h)} className="chip bg-sage-100 text-sm text-sage-800 hover:bg-sage-200 dark:bg-white/10 dark:text-slate-300">{h}</button>
          ))}
          <button type="button" onClick={() => storage.clearSearches().then(() => setHistory([]))} className="chip text-xs muted hover:text-rose-600" aria-label="מחיקת היסטוריית החיפוש"><Trash2 className="h-3.5 w-3.5" /> ניקוי</button>
        </div>
      )}

      <p className="mt-5 text-sm muted" aria-live="polite">{q ? `נמצאו ${results.length} תוצאות עבור "${q}"` : `${results.length} פריטים`}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {results.map(({ item, fields }) => (
          <div key={item.id} className="flex flex-col">
            <ItemCard item={item} />
            {fields.length > 0 && !fields.every((x) => x === 'names') && (
              <p className="mt-1 px-2 text-[11px] muted">נמצא לפי: {fields.map((x) => FIELD_LABEL[x]).join(' · ')}</p>
            )}
          </div>
        ))}
      </div>
      {results.length === 0 && (
        <div className="mt-4">
          <EmptyState icon={<SearchIcon className="h-7 w-7" />} title="לא נמצאו תוצאות" text="נסו מילה אחרת, שם באנגלית, סימפטום (למשל 'עייפות') או מזון (למשל 'טחינה'), או הסירו את הסינון." />
        </div>
      )}
    </div>
  )
}
