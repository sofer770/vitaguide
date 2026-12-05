// דף פריט מלא: 10 סעיפים + צורות כימיות + שילובים, ניווט פנימי דביק
import { useEffect, useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  Info, Activity, Stethoscope, TrendingDown, TrendingUp, Apple, Gauge, Shuffle, ShieldAlert, Library,
  FlaskConical, Share2, AlertTriangle, CheckCircle2, XCircle, CircleDot, ExternalLink, Clock, Pill, Link2,
} from 'lucide-react'
import { getItem, CATEGORY_META, SUB_META, NATURE_META, EVIDENCE_META } from '../data'
import { useApp } from '../store/AppContext'
import type { ChemicalForm, Combination, Nutrient } from '../types/nutrient'
import { NutrientBadge, EvidenceBadge, FavoriteButton, CompareButton, EmptyState } from '../components/ui'
import { useShowEvidence } from '../lib/prefs'
import { DoseChart, FoodBars } from '../components/Charts'
import { trackEvent } from '../lib/analytics'

const SECTIONS = [
  { id: 'general', label: 'כללי', icon: Info },
  { id: 'functions', label: 'תפקידים', icon: Activity },
  { id: 'uses', label: 'שימושים', icon: Stethoscope },
  { id: 'deficiency', label: 'מחסור', icon: TrendingDown },
  { id: 'excess', label: 'עודף', icon: TrendingUp },
  { id: 'foods', label: 'מזונות', icon: Apple },
  { id: 'dosage', label: 'מינון', icon: Gauge },
  { id: 'forms', label: 'שילובים', icon: FlaskConical },
  { id: 'interactions', label: 'אינטראקציות', icon: Shuffle },
  { id: 'cautions', label: 'זהירות', icon: ShieldAlert },
  { id: 'sources', label: 'מקורות', icon: Library },
] as const

const ABS: Record<ChemicalForm['absorption'], { label: string; cls: string }> = {
  high: { label: 'ספיגה גבוהה', cls: 'ev-strong' },
  medium: { label: 'ספיגה בינונית', cls: 'ev-moderate' },
  low: { label: 'ספיגה נמוכה', cls: 'ev-insufficient' },
  variable: { label: 'ספיגה משתנה', cls: 'ev-limited' },
}

function Section({ id, title, icon: Icon, children }: { id: string; title: string; icon: typeof Info; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-h`} className="card scroll-mt-32 p-5 md:p-6">
      <h2 id={`${id}-h`} className="mb-4 flex items-center gap-2 text-xl font-extrabold">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-teal-50 text-teal-700 dark:bg-teal-400/10 dark:text-teal-300"><Icon className="h-5 w-5" /></span>
        {title}
      </h2>
      {children}
    </section>
  )
}

function List({ items, tone = 'dot' }: { items: string[]; tone?: 'dot' | 'warn' | 'ok' }) {
  if (!items.length) return <p className="text-sm muted">אין מידע רלוונטי.</p>
  return (
    <ul className="space-y-1.5 text-[15px] leading-relaxed">
      {items.map((t, i) => (
        <li key={i} className="flex gap-2">
          {tone === 'warn' ? <AlertTriangle className="mt-1 h-4 w-4 shrink-0 text-amber-500" />
            : tone === 'ok' ? <CheckCircle2 className="mt-1 h-4 w-4 shrink-0 text-emerald-500" />
            : <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-teal-500" />}
          <span>{t}</span>
        </li>
      ))}
    </ul>
  )
}

function Sub({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="mt-5 first:mt-0">
      <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-navy-600 dark:text-slate-400">{title}</h3>
      {children}
    </div>
  )
}

function CombinationList({ list, tone }: { list: Combination[]; tone: 'good' | 'ok' | 'avoid' }) {
  const good = tone === 'good'
  return (
    <ul className="space-y-2">
      {list.map((c, i) => {
        const other = c.with ? getItem(c.with) : undefined
        return (
          <li key={i} className={`rounded-xl p-3 ring-1 ${good ? 'bg-emerald-50/60 ring-emerald-200 dark:bg-emerald-400/5 dark:ring-emerald-400/20' : tone === 'ok' ? 'bg-sky-50/60 ring-sky-200 dark:bg-sky-400/5 dark:ring-sky-400/20' : 'bg-rose-50/60 ring-rose-200 dark:bg-rose-400/5 dark:ring-rose-400/20'}`}>
            <div className="flex flex-wrap items-center gap-2 font-bold">
              {good ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : tone === 'ok' ? <CircleDot className="h-4 w-4 text-sky-600" /> : <XCircle className="h-4 w-4 text-rose-600" />}
              {other ? <Link to={`/item/${other.id}`} className="underline decoration-dotted underline-offset-4 hover:text-teal-700 dark:hover:text-teal-300">{c.label}</Link> : c.label}
              {c.evidence && <EvidenceBadge level={c.evidence} />}
            </div>
            {c.note && <p className="mt-1 text-sm leading-relaxed text-navy-800/85 dark:text-slate-300">{c.note}</p>}
          </li>
        )
      })}
    </ul>
  )
}

export default function ItemPage() {
  const { id = '' } = useParams()
  const item = getItem(id)
  const { addRecent } = useApp()
  const showEv = useShowEvidence()
  const [active, setActive] = useState('general')
  const [shared, setShared] = useState(false)

  useEffect(() => { if (item) { addRecent(item.id); document.title = `${item.nameHe} | VitaGuide` } return () => { document.title = 'VitaGuide – ויטמינים ותוספי תזונה' } }, [item, addRecent])

  // הדגשת הסעיף הפעיל בניווט הפנימי
  useEffect(() => {
    const obs = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
      if (vis[0]) setActive(vis[0].target.id)
    }, { rootMargin: '-140px 0px -60% 0px' })
    SECTIONS.forEach((s) => { const el = document.getElementById(s.id); if (el) obs.observe(el) })
    return () => obs.disconnect()
  }, [id])

  if (!item) {
    return <EmptyState icon={<Pill className="h-7 w-7" />} title="הפריט לא נמצא" text="ייתכן שהקישור שגוי או שהפריט הוסר מהמאגר." action={<Link to="/browse" className="btn-primary mt-2">לכל הפריטים</Link>} />
  }

  const share = async () => {
    const url = location.href
    trackEvent('share-item', 'שיתוף פריט')
    try {
      if (navigator.share) await navigator.share({ title: `${item.nameHe} – VitaGuide`, text: item.summary, url })
      else { await navigator.clipboard.writeText(url); setShared(true); setTimeout(() => setShared(false), 2000) }
    } catch { /* המשתמש ביטל */ }
  }
  const jump = (sid: string) => document.getElementById(sid)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  return (
    <article className="space-y-5">
      {/* כותרת */}
      <header className="card overflow-hidden">
        <div className="h-2" style={{ background: `linear-gradient(90deg, ${item.color}, transparent)` }} />
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start md:p-6">
          <NutrientBadge item={item} size={88} />
          <div className="min-w-0 flex-1">
            <nav aria-label="מיקום" className="mb-1 text-xs muted">
              <Link to={`/browse?cat=${item.category}`} className="hover:underline">{CATEGORY_META[item.category].plural}</Link>
              {' / '}
              <Link to={`/browse?cat=${item.category}&sub=${item.sub}`} className="hover:underline">{SUB_META[item.sub]}</Link>
            </nav>
            <h1 className="text-3xl font-black tracking-tight md:text-4xl">{item.nameHe}</h1>
            <p className="mt-0.5 text-sm muted" dir="ltr" style={{ textAlign: 'right' }}>{item.nameEn}{item.aliases.length ? ` · ${item.aliases.slice(0, 3).join(' · ')}` : ''}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="chip bg-sage-100 text-sage-800 dark:bg-white/10 dark:text-slate-300">{NATURE_META[item.nature]}</span>
              <span className="chip bg-navy-50 text-navy-700 dark:bg-white/5 dark:text-slate-300">{item.family}</span>
              <EvidenceBadge level={item.overallEvidence} full />
              {item.israelTop && <span className="chip bg-teal-50 text-teal-800 dark:bg-teal-400/10 dark:text-teal-200">מוביל בישראל</span>}
            </div>
          </div>
          <div className="flex gap-1 sm:flex-col sm:items-end">
            <FavoriteButton id={item.id} className="h-11 w-11 bg-navy-900/5 dark:bg-white/5" />
            <CompareButton id={item.id} />
            <button type="button" onClick={share} className="btn-ghost" aria-label="שיתוף">
              {shared ? <><Link2 className="h-5 w-5" /> הועתק</> : <><Share2 className="h-5 w-5" /> שיתוף</>}
            </button>
          </div>
        </div>
        {item.status === 'partial' && (
          <div className="flex gap-2 border-t border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900 dark:border-amber-400/20 dark:bg-amber-400/10 dark:text-amber-200" role="note">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <span><b>מידע חלקי:</b> {item.statusNote ?? 'חלק מהנתונים אינם מבוססים על ערכים רשמיים מלאים.'}</span>
          </div>
        )}
      </header>

      {/* ניווט פנימי */}
      <nav aria-label="סעיפי הדף" className="sticky top-14 z-30 -mx-4 overflow-x-auto bg-[#f4f8f7]/90 px-4 py-2 backdrop-blur md:-mx-6 md:px-6 dark:bg-navy-950/90">
        <ul className="flex gap-1.5">
          {SECTIONS.filter((s) => s.id !== 'forms' || item.forms?.length || item.combinations).map((s) => (
            <li key={s.id}>
              <button type="button" onClick={() => jump(s.id)} aria-current={active === s.id ? 'true' : undefined}
                className={`chip whitespace-nowrap px-3 py-1.5 text-sm transition ${active === s.id ? 'bg-navy-800 text-white dark:bg-teal-400 dark:text-navy-950' : 'bg-white text-navy-700 ring-1 ring-navy-900/10 hover:bg-teal-50 dark:bg-navy-900 dark:text-slate-300 dark:ring-white/10'}`}>
                <s.icon className="h-3.5 w-3.5" /> {s.label}
              </button>
            </li>
          ))}
        </ul>
      </nav>

      <Section id="general" title="מידע כללי" icon={Info}>
        <p className="text-lg font-medium leading-relaxed text-navy-900 dark:text-white">{item.summary}</p>
        <p className="mt-3 leading-relaxed text-navy-800/90 dark:text-slate-300">{item.description}</p>
        <dl className={`mt-4 grid gap-3 text-sm ${showEv ? 'sm:grid-cols-3' : 'sm:grid-cols-2'}`}>
          <div className="rounded-xl bg-navy-900/[.03] p-3 dark:bg-white/5"><dt className="muted">קטגוריה</dt><dd className="font-bold">{CATEGORY_META[item.category].label} · {SUB_META[item.sub]}</dd></div>
          <div className="rounded-xl bg-navy-900/[.03] p-3 dark:bg-white/5"><dt className="muted">סוג</dt><dd className="font-bold">{NATURE_META[item.nature]}</dd></div>
          {showEv && <div className="rounded-xl bg-navy-900/[.03] p-3 dark:bg-white/5"><dt className="muted">ראיות לשימוש כתוסף</dt><dd className="font-bold">{EVIDENCE_META[item.overallEvidence].label}</dd></div>}
        </dl>
      </Section>

      <Section id="functions" title="תפקידים בגוף" icon={Activity}>
        <List items={item.functions} tone="ok" />
        {item.systems.length > 0 && <Sub title="מערכות גוף"><div className="flex flex-wrap gap-1.5">{item.systems.map((s) => <span key={s} className="chip bg-teal-50 text-teal-800 dark:bg-teal-400/10 dark:text-teal-200">{s}</span>)}</div></Sub>}
        {item.processes.length > 0 && <Sub title="תהליכים ביולוגיים"><List items={item.processes} /></Sub>}
      </Section>

      <Section id="uses" title={showEv ? 'שימושים נפוצים ורמת ראיות' : 'שימושים נפוצים'} icon={Stethoscope}>
        {showEv && <p className="mb-3 text-sm muted">כל שימוש מדורג לפי עוצמת הראיות המדעיות. דירוג "לא מספקות" אינו אומר שאין השפעה, אלא שלא הוכחה במחקר איכותי.</p>}
        <ul className="space-y-2.5">
          {item.uses.map((u, i) => (
            <li key={i} className="rounded-xl p-3 ring-1 ring-navy-900/10 dark:ring-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-bold">{u.condition}</span><EvidenceBadge level={u.evidence} full /></div>
              {u.note && <p className="mt-1 text-sm leading-relaxed text-navy-800/85 dark:text-slate-300">{u.note}</p>}
            </li>
          ))}
        </ul>
      </Section>

      <Section id="deficiency" title="מחסור" icon={TrendingDown}>
        <Sub title="סימנים אפשריים"><List items={item.deficiency.signs} /></Sub>
        {item.deficiency.shortTerm?.length ? <Sub title="השפעות בטווח הקצר"><List items={item.deficiency.shortTerm} /></Sub> : null}
        <Sub title="השפעות בטווח הארוך"><List items={item.deficiency.longTerm} /></Sub>
        <Sub title="קבוצות בסיכון"><div className="flex flex-wrap gap-1.5">{item.deficiency.riskGroups.map((r) => <span key={r} className="chip bg-amber-50 text-amber-900 dark:bg-amber-400/10 dark:text-amber-200">{r}</span>)}</div></Sub>
        <Sub title="בדיקות רלוונטיות"><List items={item.deficiency.labTests} /></Sub>
        {item.deficiency.note && <p className="mt-4 rounded-xl bg-sky-50 p-3 text-sm text-sky-900 dark:bg-sky-400/10 dark:text-sky-200">{item.deficiency.note}</p>}
        <p className="mt-4 text-xs muted">הסימנים אינם ייחודיים ואינם מאפשרים אבחון עצמי. אבחון מחסור נעשה ע"י רופא, על סמך בדיקה קלינית ובדיקות מעבדה.</p>
      </Section>

      <Section id="excess" title="עודף ורעילות" icon={TrendingUp}>
        <Sub title="תסמיני עודף"><List items={item.excess.signs} tone="warn" /></Sub>
        <Sub title="סיכונים בצריכה ממושכת"><List items={item.excess.longTerm} tone="warn" /></Sub>
        <Sub title="הגבול העליון (UL)"><p className="leading-relaxed">{item.excess.ulNote}</p></Sub>
        <Sub title="מזון מול תוסף"><p className="leading-relaxed">{item.excess.foodVsSupplement}</p></Sub>
      </Section>

      <Section id="foods" title="מקורות מזון" icon={Apple}>
        {item.foods.length ? (
          <>
            <div className="overflow-x-auto">
              <table className="table-clean">
                <thead><tr><th>מזון</th><th>מנה</th><th>כמות</th><th>הערה</th></tr></thead>
                <tbody>{item.foods.map((f) => <tr key={f.food}><td className="font-semibold">{f.food}</td><td>{f.serving}</td><td className="whitespace-nowrap">{f.amount}</td><td className="text-xs muted">{f.note ?? ''}</td></tr>)}</tbody>
              </table>
            </div>
            <div className="mt-5"><FoodBars foods={item.foods} /></div>
          </>
        ) : <p className="muted">אין מקורות מזון משמעותיים, או שהחומר מיוצר בגוף.</p>}
        {item.bioavailability.length > 0 && <Sub title="זמינות ביולוגית וספיגה"><List items={item.bioavailability} /></Sub>}
      </Section>

      <Section id="dosage" title="צריכה מומלצת ומינון" icon={Gauge}>
        <div className="overflow-x-auto">
          <table className="table-clean">
            <thead><tr><th>קבוצה</th><th>צריכה ({item.dosage.unit})</th><th>סוג</th><th>גבול עליון (UL)</th></tr></thead>
            <tbody>{item.dosage.rows.map((r) => <tr key={r.group}><td className="font-semibold">{r.group}</td><td>{r.value}</td><td className="text-xs">{r.kind ?? ''}</td><td>{r.ul ?? '-'}</td></tr>)}</tbody>
          </table>
        </div>
        <DoseChart rows={item.dosage.rows} unit={item.dosage.unit} />
        <p className="mt-3 text-xs muted">RDA = קצובה מומלצת · AI = צריכה נאותה · UL = הגבול העליון הנסבל · "מחקרי" = טווח מינונים שנבדק במחקרים, אינו המלצה רשמית.</p>
        {item.dosage.notes.length > 0 && <Sub title="הערות"><List items={item.dosage.notes} /></Sub>}
      </Section>

      {(item.forms?.length || item.combinations) && (
        <Section id="forms" title={item.forms?.length ? 'שילובים וצורות כימיות' : 'שילובים'} icon={FlaskConical}>
          {item.combinations && (
            <div className="grid gap-4 lg:grid-cols-3">
              <Sub title="✓ מומלץ לשלב">{item.combinations.good.length ? <CombinationList list={item.combinations.good} tone="good" /> : <p className="rounded-xl bg-navy-900/[.03] p-3 text-sm muted dark:bg-white/5">לא ידוע על שילוב שהוכח כמשפר את הספיגה או הפעולה.</p>}</Sub>
              <Sub title="○ מותר לשלב">{item.combinations.ok?.length ? <CombinationList list={item.combinations.ok} tone="ok" /> : <p className="rounded-xl bg-navy-900/[.03] p-3 text-sm muted dark:bg-white/5">אין מידע נוסף.</p>}</Sub>
              <Sub title="✗ להימנע / להפריד">{item.combinations.avoid.length ? <CombinationList list={item.combinations.avoid} tone="avoid" /> : <p className="rounded-xl bg-navy-900/[.03] p-3 text-sm muted dark:bg-white/5">לא ידוע על שילוב שיש להימנע ממנו. נוטלי תרופות קבועות יתייעצו עם רוקח.</p>}</Sub>
            </div>
          )}
          {item.forms?.length ? <div className="mt-6">            <Sub title="צורות בתוספים">
              <div className="grid gap-3 md:grid-cols-2">
                {item.forms.map((f) => (
                  <div key={f.name} className="rounded-xl p-3.5 ring-1 ring-navy-900/10 dark:ring-white/10">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div><span className="font-bold">{f.name}</span> <span className="text-xs muted" dir="ltr">{f.nameEn}</span></div>
                      <span className={`chip ${ABS[f.absorption].cls}`}>{ABS[f.absorption].label}</span>
                    </div>
                    <dl className="mt-2 space-y-1 text-sm">
                      {f.elemental && <div className="flex gap-1"><dt className="muted">יסוד:</dt><dd>{f.elemental}</dd></div>}
                      {f.tolerance && <div className="flex gap-1"><dt className="muted">סבילות:</dt><dd>{f.tolerance}</dd></div>}
                      {f.bestFor && <div className="flex gap-1"><dt className="muted">מתאים ל:</dt><dd>{f.bestFor}</dd></div>}
                    </dl>
                    <p className="mt-2 text-sm leading-relaxed text-navy-800/85 dark:text-slate-300">{f.note}</p>
                  </div>
                ))}
              </div>
            </Sub>
</div> : null}
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold text-teal-700 dark:text-teal-300">
            <Link to="/combinations" className="hover:underline">למדריך "שילובים: מה עם מה?" ←</Link>
            <Link to="/guides/magnesium-forms" className="hover:underline">למדריך הצורות הכימיות של המינרלים ←</Link>
          </div>
        </Section>
      )}

      <Section id="interactions" title="אינטראקציות" icon={Shuffle}>
        <div className="grid gap-x-6 md:grid-cols-2">
          <Sub title="עם ויטמינים ומינרלים"><List items={item.interactions.nutrients} /></Sub>
          <Sub title="עם תרופות"><List items={item.interactions.drugs} tone="warn" /></Sub>
          <Sub title="מה משפר / מעכב ספיגה"><List items={item.interactions.absorption} /></Sub>
          <Sub title="תזמון נטילה"><List items={item.interactions.timing} /></Sub>
        </div>
      </Section>

      <Section id="cautions" title="אזהרות וזהירות" icon={ShieldAlert}>
        <ul className="grid gap-2.5 md:grid-cols-2">
          {item.cautions.map((c) => (
            <li key={c.group} className="rounded-xl bg-amber-50/70 p-3 ring-1 ring-amber-200 dark:bg-amber-400/5 dark:ring-amber-400/20">
              <div className="flex items-center gap-1.5 font-bold text-amber-900 dark:text-amber-200"><AlertTriangle className="h-4 w-4" /> {c.group}</div>
              <p className="mt-1 text-sm leading-relaxed">{c.note}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section id="sources" title="מקורות מדעיים" icon={Library}>
        <ol className="space-y-2.5">
          {item.sources.map((s, i) => <SourceRow key={i} s={s} />)}
        </ol>
        <p className="mt-4 flex items-center gap-1.5 text-xs muted"><Clock className="h-3.5 w-3.5" /> נבדק לאחרונה: {item.reviewed}</p>
      </Section>
    </article>
  )
}

export function SourceRow({ s }: { s: Nutrient['sources'][number] }) {
  const TYPE = { official: 'גוף רשמי', review: 'סקירה', trial: 'מחקר', guideline: 'הנחיה' } as const
  return (
    <li className="flex gap-3 text-sm">
      <span className={`mt-1 h-2 w-2 shrink-0 rounded-full ${s.reliability === 'high' ? 'bg-emerald-500' : 'bg-amber-500'}`} title={s.reliability === 'high' ? 'אמינות גבוהה' : 'אמינות בינונית'} />
      <div className="min-w-0">
        <a href={s.url} target="_blank" rel="noopener noreferrer" className="font-semibold hover:text-teal-700 hover:underline dark:hover:text-teal-300" dir="auto">
          {s.title} <ExternalLink className="inline h-3 w-3" />
        </a>
        <div className="text-xs muted">{s.org}{s.year ? ` · ${s.year}` : ''} · {TYPE[s.type]}</div>
      </div>
    </li>
  )
}
