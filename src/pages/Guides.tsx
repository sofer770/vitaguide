// רשימת מדריכים + דף מדריך
import { Link, useParams } from 'react-router-dom'
import { BookOpen, Clock, ChevronLeft, ShieldCheck, Droplets, FlaskConical, AlertTriangle, ScanText, Activity, Gauge, TestTube, Shuffle } from 'lucide-react'

const ICONS: Record<string, typeof BookOpen> = { BookOpen, ShieldCheck, Droplets, FlaskConical, AlertTriangle, ScanText, Activity, Gauge, TestTube, Shuffle }
import { guides, getItem } from '../data'
import { PageHeader, EmptyState, ItemCard } from '../components/ui'
import { SourceRow } from './ItemPage'
import { useShowEvidence } from '../lib/prefs'

function GuideIcon({ name, className }: { name: string; className?: string }) {
  const I = ICONS[name] ?? BookOpen
  return <I className={className} />
}

export function GuidesList() {
  return (
    <div>
      <PageHeader title="מדריכים" subtitle="ידע מקצועי בשפה פשוטה" icon={<BookOpen className="h-6 w-6" />} />
      <div className="grid gap-3 md:grid-cols-2">
        {guides.map((g) => (
          <Link key={g.id} to={`/guides/${g.id}`} className="card card-hover flex items-start gap-4 p-5">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-md"><GuideIcon name={g.icon} className="h-6 w-6" /></div>
            <div className="min-w-0 flex-1">
              <h2 className="font-bold leading-snug">{g.title}</h2>
              <p className="mt-0.5 text-sm muted">{g.subtitle}</p>
              <p className="mt-2 flex items-center gap-1 text-xs muted"><Clock className="h-3.5 w-3.5" /> {g.readMinutes} דקות קריאה</p>
            </div>
            <ChevronLeft className="mt-3 h-5 w-5 muted" />
          </Link>
        ))}
      </div>
    </div>
  )
}

export function GuidePage({ fixedId }: { fixedId?: string } = {}) {
  const params = useParams()
  const showEv = useShowEvidence()
  const id = fixedId ?? params.id
  const g = guides.find((x) => x.id === id)
  if (!g) return <EmptyState icon={<BookOpen className="h-7 w-7" />} title="המדריך לא נמצא" text="ייתכן שהקישור שגוי." action={<Link to="/guides" className="btn-primary mt-2">לכל המדריכים</Link>} />
  const related = g.related.map((r) => getItem(r)).filter(Boolean)
  return (
    <article className="mx-auto max-w-3xl">
      <header className="mb-6 flex items-start gap-4">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white shadow-md"><GuideIcon name={g.icon} className="h-7 w-7" /></div>
        <div>
          <h1 className="text-2xl font-black leading-tight md:text-3xl">{g.title}</h1>
          <p className="mt-1 muted">{g.subtitle}</p>
          <p className="mt-1 flex items-center gap-1 text-xs muted"><Clock className="h-3.5 w-3.5" /> {g.readMinutes} דקות קריאה</p>
        </div>
      </header>

      {g.sections.length > 2 && (
        <nav aria-label="תוכן העניינים" className="card mb-5 p-4">
          <h2 className="mb-2 text-sm font-bold">בדף זה</h2>
          <ol className="grid gap-1 text-sm sm:grid-cols-2">
            {g.sections.map((s, i) => <li key={i}><button type="button" onClick={() => document.getElementById(`s${i}`)?.scrollIntoView({ behavior: 'smooth' })} className="text-start text-teal-700 hover:underline dark:text-teal-300">{i + 1}. {s.heading}</button></li>)}
          </ol>
        </nav>
      )}

      <div className="space-y-5">
        {g.sections.map((s, i) => (
          <section key={i} id={`s${i}`} className="card scroll-mt-20 p-5 md:p-6">
            <h2 className="mb-3 text-xl font-extrabold">{s.heading}</h2>
            {s.body.map((p, j) => <p key={j} className="mb-3 leading-relaxed text-navy-800/90 last:mb-0 dark:text-slate-300">{p}</p>)}
            {s.bullets && (
              <ul className="mt-3 space-y-1.5">{s.bullets.map((b, j) => <li key={j} className="flex gap-2 leading-relaxed"><span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />{b}</li>)}</ul>
            )}
            {s.table && (
              <div className="mt-4 overflow-x-auto">
                <table className="table-clean">
                  <thead><tr>{s.table.head.map((h) => (showEv || h !== 'ראיות') && <th key={h}>{h}</th>)}</tr></thead>
                  <tbody>{s.table.rows.map((r, j) => <tr key={j}>{r.map((c, k) => (showEv || s.table!.head[k] !== 'ראיות') && <td key={k} className={k === 0 ? 'font-semibold' : ''}>{c}</td>)}</tr>)}</tbody>
                </table>
              </div>
            )}
          </section>
        ))}
      </div>

      {related.length > 0 && (
        <section className="mt-8" aria-labelledby="rel">
          <h2 id="rel" className="h-section mb-3">רכיבים קשורים</h2>
          <div className="grid gap-3 sm:grid-cols-2">{related.map((r) => <ItemCard key={r!.id} item={r!} compact />)}</div>
        </section>
      )}
      {g.sources.length > 0 && (
        <section className="card mt-6 p-5" aria-labelledby="src">
          <h2 id="src" className="mb-3 font-bold">מקורות</h2>
          <ol className="space-y-2.5">{g.sources.map((s, i) => <SourceRow key={i} s={s} />)}</ol>
        </section>
      )}
    </article>
  )
}
