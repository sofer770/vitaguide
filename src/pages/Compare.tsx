// השוואה בין 2-3 רכיבים
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { GitCompareArrows, Plus, X } from 'lucide-react'
import { items, getItem, SUB_META, NATURE_META } from '../data'
import { useApp } from '../store/AppContext'
import type { Nutrient } from '../types/nutrient'
import { NutrientBadge, EvidenceBadge, PageHeader, EmptyState } from '../components/ui'
import { useShowEvidence } from '../lib/prefs'
import SearchBox from '../components/SearchBox'

const PRESETS = [
  { ids: ['magnesium', 'zinc'], label: 'מגנזיום מול אבץ' },
  { ids: ['vitamin-d', 'vitamin-k'], label: 'ויטמין D מול K' },
  { ids: ['omega-3', 'omega-6'], label: 'אומגה 3 מול אומגה 6' },
  { ids: ['iron', 'calcium'], label: 'ברזל מול סידן' },
  { ids: ['folate', 'vitamin-b12'], label: 'חומצה פולית מול B12' },
  { ids: ['collagen', 'hyaluronic-acid', 'msm'], label: 'קולגן, חומצה היאלורונית ו-MSM' },
  { ids: ['ashwagandha', 'rhodiola', 'ginseng'], label: 'אשווגנדה, רודיולה וג\'ינסנג' },
  { ids: ['probiotics', 'prebiotics'], label: 'פרוביוטיקה מול פרהביוטיקה' },
]

const ul = (list: string[], n = 5) => (
  <ul className="space-y-1">{list.slice(0, n).map((t, i) => <li key={i} className="flex gap-1.5"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-teal-500" />{t}</li>)}</ul>
)

function keyDiffs(list: Nutrient[], showEv = false): string[] {
  const d: string[] = []
  const cats = new Set(list.map((i) => i.category))
  if (cats.size > 1) d.push(`הרכיבים שייכים לקטגוריות שונות: ${list.map((i) => `${i.nameHe} (${SUB_META[i.sub]})`).join(', ')}.`)
  const ess = list.filter((i) => i.nature.startsWith('essential'))
  const non = list.filter((i) => !i.nature.startsWith('essential'))
  if (ess.length && non.length) d.push(`${ess.map((i) => i.nameHe).join(', ')} חיוני/ים לגוף, בעוד ש${non.map((i) => i.nameHe).join(', ')} אינו/ם חומר מזין חיוני.`)
  const fat = list.filter((i) => i.sub === 'fat-soluble').map((i) => i.nameHe)
  const water = list.filter((i) => i.sub === 'water-soluble').map((i) => i.nameHe)
  if (fat.length && water.length) d.push(`${fat.join(', ')} מסיס/ים בשומן (נאגר בגוף, יש לקחת עם ארוחה), ${water.join(', ')} מסיס/ים במים (עודף מופרש בשתן ברובו).`)
  const ev = [...list].sort((a, b) => ['strong', 'moderate', 'limited', 'insufficient'].indexOf(a.overallEvidence) - ['strong', 'moderate', 'limited', 'insufficient'].indexOf(b.overallEvidence))
  if (showEv && ev[0].overallEvidence !== ev[ev.length - 1].overallEvidence) d.push(`רמת הראיות לשימוש כתוסף גבוהה יותר עבור ${ev[0].nameHe} מאשר עבור ${ev[ev.length - 1].nameHe}.`)
  // שילובים מוגדרים ביניהם
  for (const a of list) for (const b of list) {
    if (a === b) continue
    const g = a.combinations?.good.find((c) => c.with === b.id)
    const v = a.combinations?.avoid.find((c) => c.with === b.id)
    if (g) d.push(`שילוב מומלץ – ${a.nameHe} + ${b.nameHe}: ${g.note}`)
    if (v) d.push(`לשים לב – ${a.nameHe} ו${b.nameHe}: ${v.note}`)
  }
  const withUL = list.filter((i) => i.dosage.rows.some((r) => r.ul && r.ul !== '-' && r.ul !== 'לא נקבע'))
  if (withUL.length && withUL.length < list.length) d.push(`גבול עליון (UL) רשמי נקבע רק עבור: ${withUL.map((i) => i.nameHe).join(', ')}.`)
  return d.length ? d : ['לרכיבים אלה מאפיינים דומים; עיינו בטבלה להבדלים בתפקידים, במקורות המזון ובמינון.']
}

export default function Compare() {
  const { compare, setCompare } = useApp()
  const showEv = useShowEvidence()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState('')

  // כתובת עם ?ids= גוברת (לשיתוף ולקיצורי דרך)
  useEffect(() => {
    const ids = params.get('ids')?.split(',').filter((id) => getItem(id))
    if (ids?.length) { setCompare(ids); setParams({}, { replace: true }) }
  }, [params, setCompare, setParams])

  const list = useMemo(() => compare.map((id) => getItem(id)).filter(Boolean) as Nutrient[], [compare])
  const add = (id: string) => { if (!compare.includes(id) && compare.length < 3) setCompare([...compare, id]); setQ('') }
  const remove = (id: string) => setCompare(compare.filter((x) => x !== id))

  const rows: { label: string; render: (i: Nutrient) => ReactNode }[] = [
    { label: 'סוג', render: (i) => <><div className="font-semibold">{SUB_META[i.sub]}</div><div className="text-xs muted">{NATURE_META[i.nature]}</div></> },
    ...(showEv ? [{ label: 'ראיות כתוסף', render: (i: Nutrient) => <EvidenceBadge level={i.overallEvidence} full /> }] : []),
    { label: 'תפקידים עיקריים', render: (i) => ul(i.functions, 4) },
    showEv ? { label: 'יתרונות (שימושים מבוססים)', render: (i: Nutrient) => ul(i.uses.filter((u) => u.evidence === 'strong' || u.evidence === 'moderate').map((u) => u.condition).concat(i.uses.every((u) => u.evidence === 'limited' || u.evidence === 'insufficient') ? ['אין שימוש בעל ראיות חזקות/בינוניות'] : []), 5) } : { label: 'שימושים עיקריים', render: (i: Nutrient) => ul(i.uses.map((u) => u.condition), 5) },
    { label: 'סימני מחסור', render: (i) => ul(i.deficiency.signs, 4) },
    { label: 'עודף', render: (i) => ul(i.excess.signs, 3) },
    { label: 'מקורות מזון', render: (i) => (i.foods.length ? ul(i.foods.map((f) => `${f.food} – ${f.amount}`), 4) : <span className="muted">-</span>) },
    { label: 'מינון למבוגר', render: (i) => ul(i.dosage.rows.filter((r) => /מבוגר|גברים|נשים|19|מבוגרים/.test(r.group)).slice(0, 3).map((r) => `${r.group}: ${r.value} ${i.dosage.unit}${r.ul && r.ul !== '-' ? ` (UL ${r.ul})` : ''}`).concat(i.dosage.rows.some((r) => /מבוגר|גברים|נשים|19/.test(r.group)) ? [] : i.dosage.rows.slice(0, 2).map((r) => `${r.group}: ${r.value}`)), 3) },
    { label: 'אינטראקציות עם תרופות', render: (i) => ul(i.interactions.drugs, 3) },
  ]

  return (
    <div>
      <PageHeader title="השוואת רכיבים" subtitle="בחרו 2 עד 3 רכיבים להשוואה זה לצד זה" icon={<GitCompareArrows className="h-6 w-6" />} />

      <div className="card p-4">
        <div className="flex flex-wrap items-center gap-2">
          {list.map((i) => (
            <span key={i.id} className="chip gap-2 bg-teal-50 py-1 pe-1 ps-1 text-sm text-teal-900 dark:bg-teal-400/10 dark:text-teal-100">
              <NutrientBadge item={i} size={24} /> {i.nameHe}
              <button type="button" onClick={() => remove(i.id)} className="grid h-6 w-6 place-items-center rounded-full hover:bg-teal-100 dark:hover:bg-white/10" aria-label={`הסרת ${i.nameHe}`}><X className="h-3.5 w-3.5" /></button>
            </span>
          ))}
          {list.length > 0 && <button type="button" onClick={() => setCompare([])} className="text-sm muted hover:text-rose-600">ניקוי הכול</button>}
        </div>
        {list.length < 3 && (
          <div className="mt-3">
            <SearchBox value={q} onChange={setQ} onPick={add} placeholder={list.length ? 'הוספת רכיב נוסף…' : 'חיפוש רכיב להשוואה…'} />
          </div>
        )}
        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="text-xs muted self-center">השוואות מוכנות:</span>
          {PRESETS.map((p) => (
            <button key={p.label} type="button" onClick={() => setCompare(p.ids)} className="chip bg-sage-100 text-xs text-sage-800 hover:bg-sage-200 dark:bg-white/10 dark:text-slate-300"><Plus className="h-3 w-3" />{p.label}</button>
          ))}
        </div>
      </div>

      {list.length < 2 ? (
        <div className="mt-5">
          <EmptyState icon={<GitCompareArrows className="h-7 w-7" />} title={list.length ? 'הוסיפו רכיב נוסף' : 'עדיין לא נבחרו רכיבים'} text="אפשר להוסיף רכיבים מהחיפוש למעלה, מהשוואות המוכנות, או בלחיצה על סמל ההשוואה בכל כרטיס." action={<Link to="/browse" className="btn-ghost mt-2">לדפדוף במאגר ({items.length})</Link>} />
        </div>
      ) : (
        <>
          <div className="card mt-5 overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-sm">
              <thead>
                <tr>
                  <th className="sticky start-0 z-10 w-32 bg-white p-3 dark:bg-navy-900" />
                  {list.map((i) => (
                    <th key={i.id} className="p-3 text-start align-top">
                      <Link to={`/item/${i.id}`} className="flex items-center gap-2 hover:text-teal-700 dark:hover:text-teal-300"><NutrientBadge item={i} size={40} /><span className="text-base font-extrabold">{i.nameHe}</span></Link>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label} className="border-t border-navy-900/5 dark:border-white/5">
                    <th scope="row" className="sticky start-0 z-10 bg-white p-3 text-start align-top text-xs font-bold text-navy-600 dark:bg-navy-900 dark:text-slate-400">{r.label}</th>
                    {list.map((i) => <td key={i.id} className="p-3 align-top leading-relaxed">{r.render(i)}</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <section className="card mt-5 p-5" aria-labelledby="diffs">
            <h2 id="diffs" className="h-section mb-3">הבדלים ונקודות מפתח</h2>
            {ul(keyDiffs(list, showEv), 20)}
          </section>
        </>
      )}
    </div>
  )
}
