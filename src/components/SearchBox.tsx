// שדה חיפוש עם השלמה אוטומטית (נגיש: combobox + listbox, ניווט במקלדת)
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { suggest } from '../lib/search'
import { getItem } from '../data'
import { NutrientBadge } from './ui'

interface Props {
  value: string
  onChange: (v: string) => void
  onPick: (id: string) => void
  large?: boolean
  placeholder?: string
  autoFocus?: boolean
}

export default function SearchBox({ value, onChange, onPick, large, placeholder, autoFocus }: Props) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const listId = useId()
  const wrap = useRef<HTMLDivElement>(null)
  const sugg = useMemo(() => suggest(value), [value])

  useEffect(() => {
    const close = (e: MouseEvent) => { if (!wrap.current?.contains(e.target as Node)) setOpen(false) }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])
  useEffect(() => setActive(-1), [value])

  const show = open && value.trim().length > 0 && sugg.length > 0
  return (
    <div ref={wrap} className="relative">
      <Search className={`pointer-events-none absolute start-4 top-1/2 -translate-y-1/2 text-navy-400 ${large ? 'h-6 w-6' : 'h-5 w-5'}`} />
      <input
        type="search"
        role="combobox"
        aria-expanded={show}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
        aria-label="חיפוש במאגר"
        autoFocus={autoFocus}
        value={value}
        placeholder={placeholder ?? 'חיפוש לפי שם, תפקיד, סימפטום או מזון…'}
        onChange={(e) => { onChange(e.target.value); setOpen(true) }}
        onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (!show) return
          if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % sugg.length) }
          else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a <= 0 ? sugg.length - 1 : a - 1)) }
          else if (e.key === 'Enter' && active >= 0 && sugg[active].id) { e.preventDefault(); setOpen(false); onPick(sugg[active].id!) }
          else if (e.key === 'Escape') setOpen(false)
        }}
        className={`w-full rounded-2xl border-0 bg-white text-navy-900 shadow-card ring-1 ring-navy-900/10 placeholder:text-navy-400 focus:ring-2 focus:ring-teal-500 dark:bg-navy-900 dark:text-white dark:ring-white/10 [&::-webkit-search-cancel-button]:hidden ${large ? 'py-4 pe-12 ps-14 text-lg' : 'py-3 pe-11 ps-12 text-base'}`}
      />
      {value && (
        <button type="button" onClick={() => onChange('')} className="absolute end-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-navy-400 hover:bg-navy-900/5" aria-label="ניקוי החיפוש">
          <X className="h-4 w-4" />
        </button>
      )}
      {show && (
        <ul id={listId} role="listbox" className="card absolute inset-x-0 top-full z-50 mt-2 max-h-80 overflow-auto p-1.5 text-navy-900 dark:text-white">
          {sugg.map((s, i) => {
            const it = s.id ? getItem(s.id) : undefined
            return (
              <li key={(s.id ?? s.label) + i} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => { setOpen(false); if (s.id) onPick(s.id) }}
                  className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-start ${i === active ? 'bg-teal-50 dark:bg-white/10' : 'hover:bg-navy-900/5 dark:hover:bg-white/5'}`}
                >
                  {it && <NutrientBadge item={it} size={32} />}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{s.label}</span>
                    <span className="block truncate text-xs muted">{s.hint}</span>
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
