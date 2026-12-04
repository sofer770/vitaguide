import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Search, Sun, Gem, Pill, BookOpen, Sparkles, History, Heart, ChevronLeft, GitCompareArrows, MapPin, Shuffle } from 'lucide-react'
import { items, getItem, guides, CATEGORY_META } from '../data'
import { useApp } from '../store/AppContext'
import { ItemCard, NutrientBadge, SectionTitle, EvidenceBadge } from '../components/ui'
import InstallButton from '../components/InstallButton'
import SearchBox from '../components/SearchBox'

const CATS = [
  { to: '/browse?cat=vitamin', icon: Sun, title: 'ויטמינים', count: items.filter((i) => i.category === 'vitamin').length, desc: CATEGORY_META.vitamin.desc, grad: 'from-amber-400 to-orange-500' },
  { to: '/browse?cat=mineral', icon: Gem, title: 'מינרלים', count: items.filter((i) => i.category === 'mineral').length, desc: CATEGORY_META.mineral.desc, grad: 'from-sky-500 to-navy-600' },
  { to: '/browse?cat=supplement', icon: Pill, title: 'תוספי תזונה', count: items.filter((i) => i.category === 'supplement').length, desc: CATEGORY_META.supplement.desc, grad: 'from-teal-400 to-emerald-600' },
  { to: '/guides', icon: BookOpen, title: 'מדריכים', count: guides.length, desc: 'ידע מקצועי בשפה פשוטה', grad: 'from-violet-500 to-indigo-600' },
]

export default function Home() {
  const { recent, favorites } = useApp()
  const nav = useNavigate()
  const [q, setQ] = useState('')
  const featured = useMemo(() => {
    const day = Math.floor(Date.now() / 86_400_000)
    return items[day % items.length]
  }, [])
  const israelTop = items.filter((i) => i.israelTop)
  const popular = items.filter((i) => i.popular && !i.israelTop).slice(0, 8)
  const submit = (e: FormEvent) => { e.preventDefault(); nav(`/search?q=${encodeURIComponent(q)}`) }

  return (
    <div className="space-y-8">
      {/* Hero */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-bl from-teal-500 via-teal-700 to-navy-800 px-5 pb-6 pt-7 text-white shadow-lift md:px-10 md:pb-10 md:pt-10">
        <div className="pointer-events-none absolute -end-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 start-10 h-56 w-56 rounded-full bg-sage-300/20 blur-2xl" />
        <div className="relative flex items-center gap-4">
          <img src="icons/icon-192.png" alt="" className="hidden h-20 w-20 rounded-3xl shadow-xl ring-2 ring-white/30 sm:block" />
          <div>
            <h1 className="text-4xl font-black tracking-tight md:text-5xl">VitaGuide</h1>
            <p className="mt-1 text-base text-teal-50/90 md:text-lg">המדריך המקיף לוויטמינים, מינרלים ותוספי תזונה</p>
          </div>
        </div>
        <form onSubmit={submit} className="relative mt-6" role="search">
          <SearchBox value={q} onChange={setQ} onPick={(id) => nav(`/item/${id}`)} large placeholder="חיפוש: מגנזיום, עייפות, תרד, B12…" />
        </form>
        <div className="relative mt-3 flex flex-wrap gap-2 text-xs">
          {['ויטמין D', 'מגנזיום', 'ברזל', 'אומגה 3', 'עייפות', 'שינה'].map((t) => (
            <Link key={t} to={`/search?q=${encodeURIComponent(t)}`} className="rounded-full bg-white/15 px-3 py-1 backdrop-blur hover:bg-white/25">{t}</Link>
          ))}
        </div>
      </section>

      <InstallButton />

      {/* קטגוריות */}
      <section aria-labelledby="cats">
        <SectionTitle><span id="cats">קטגוריות ראשיות</span></SectionTitle>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {CATS.map(({ to, icon: Icon, title, count, desc, grad }) => (
            <Link key={to} to={to} className="card card-hover group p-4">
              <div className={`mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ${grad} text-white shadow-md transition group-hover:scale-105`}><Icon className="h-6 w-6" /></div>
              <h3 className="font-bold">{title}</h3>
              <p className="text-xs muted">{desc}</p>
              <p className="mt-2 text-xs font-semibold text-teal-700 dark:text-teal-300">{count} פריטים</p>
            </Link>
          ))}
        </div>
      </section>

      {/* רכיב מומלץ ללמידה */}
      <section aria-labelledby="featured">
        <SectionTitle><span id="featured" className="flex items-center gap-2"><Sparkles className="h-5 w-5 text-amber-500" /> הרכיב המומלץ ללמידה היום</span></SectionTitle>
        <Link to={`/item/${featured.id}`} className="card card-hover flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
          <NutrientBadge item={featured} size={84} />
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-xl font-extrabold">{featured.nameHe}</h3>
              <span className="text-sm muted" dir="ltr">{featured.nameEn}</span>
              {featured.category === 'supplement' && <EvidenceBadge level={featured.overallEvidence} />}
            </div>
            <p className="mt-1 text-sm leading-relaxed text-navy-800/80 dark:text-slate-300">{featured.summary}</p>
          </div>
          <span className="btn-primary self-start sm:self-center">לדף המלא <ChevronLeft className="h-4 w-4" /></span>
        </Link>
      </section>

      {/* מובילים בישראל */}
      <section aria-labelledby="il-top">
        <SectionTitle action={<Link to="/browse?cat=supplement&top=1" className="text-sm font-semibold text-teal-700 dark:text-teal-300">לכולם</Link>}>
          <span id="il-top" className="flex items-center gap-2"><MapPin className="h-5 w-5 text-teal-600" /> התוספים המובילים בישראל</span>
        </SectionTitle>
        <div className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 [scrollbar-width:thin]">
          {israelTop.map((i) => (
            <Link key={i.id} to={`/item/${i.id}`} className="card card-hover flex w-36 shrink-0 snap-start flex-col items-center gap-2 p-3 text-center">
              <NutrientBadge item={i} size={52} />
              <span className="line-clamp-2 text-sm font-bold leading-tight">{i.nameHe}</span>
              <EvidenceBadge level={i.overallEvidence} />
            </Link>
          ))}
        </div>
      </section>

      {/* נצפו לאחרונה */}
      {recent.length > 0 && (
        <section aria-labelledby="recent">
          <SectionTitle><span id="recent" className="flex items-center gap-2"><History className="h-5 w-5 text-navy-500" /> נצפו לאחרונה</span></SectionTitle>
          <div className="flex flex-wrap gap-2">
            {recent.slice(0, 8).map((id) => getItem(id)).filter(Boolean).map((i) => (
              <Link key={i!.id} to={`/item/${i!.id}`} className="card card-hover flex items-center gap-2 py-1.5 pe-4 ps-1.5 text-sm font-medium">
                <NutrientBadge item={i!} size={30} /> {i!.nameHe}
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* מועדפים */}
      <section aria-labelledby="favs">
        <SectionTitle action={<Link to="/favorites" className="text-sm font-semibold text-teal-700 dark:text-teal-300">לכל המועדפים</Link>}>
          <span id="favs" className="flex items-center gap-2"><Heart className="h-5 w-5 text-rose-500" /> קיצורי דרך למועדפים</span>
        </SectionTitle>
        {favorites.length ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {favorites.slice(0, 6).map((id) => getItem(id)).filter(Boolean).map((i) => <ItemCard key={i!.id} item={i!} compact />)}
          </div>
        ) : (
          <p className="card p-4 text-sm muted">עדיין אין מועדפים. לחצו על ♡ בכל כרטיס כדי לשמור אותו כאן – גם לשימוש ללא אינטרנט.</p>
        )}
      </section>

      {/* פופולריים */}
      <section aria-labelledby="pop">
        <SectionTitle action={<Link to="/browse" className="text-sm font-semibold text-teal-700 dark:text-teal-300">כל המאגר ({items.length})</Link>}><span id="pop">ויטמינים ומינרלים פופולריים</span></SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {popular.map((i) => <ItemCard key={i.id} item={i} />)}
        </div>
      </section>

      {/* גישה מהירה למאגר הידע */}
      <section aria-labelledby="kb" className="grid gap-3 md:grid-cols-2">
        <h2 id="kb" className="sr-only">גישה מהירה למאגר הידע</h2>
        <Link to="/compare?ids=vitamin-d,vitamin-k" className="card card-hover flex items-center gap-4 p-5">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-teal-50 text-teal-600 dark:bg-teal-400/10 dark:text-teal-300"><GitCompareArrows className="h-6 w-6" /></div>
          <div className="flex-1"><h3 className="font-bold">השוואת רכיבים</h3><p className="text-sm muted">למשל: ויטמין D מול ויטמין K2, מגנזיום מול אבץ</p></div>
          <ChevronLeft className="h-5 w-5 muted" />
        </Link>
        <Link to="/guides/magnesium-forms" className="card card-hover flex items-center gap-4 p-5">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-violet-50 text-violet-600 dark:bg-violet-400/10 dark:text-violet-300"><BookOpen className="h-6 w-6" /></div>
          <div className="flex-1"><h3 className="font-bold">צורות כימיות של מינרלים</h3><p className="text-sm muted">ציטראט, ביסגליצינאט, אוקסיד – מה ההבדל?</p></div>
          <ChevronLeft className="h-5 w-5 muted" />
        </Link>
        <Link to="/guides/combinations" className="card card-hover flex items-center gap-4 p-5 md:col-span-2">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-amber-50 text-amber-600 dark:bg-amber-400/10 dark:text-amber-300"><Shuffle className="h-6 w-6" /></div>
          <div className="flex-1"><h3 className="font-bold">שילובים: מה עם מה?</h3><p className="text-sm muted">מה לקחת יחד לספיגה טובה (ברזל + C, D + מגנזיום) ומה להפריד (ברזל וסידן, אבץ ונחושת)</p></div>
          <ChevronLeft className="h-5 w-5 muted" />
        </Link>
        <Link to="/search" className="card card-hover flex items-center gap-4 p-5 md:col-span-2">
          <div className="grid h-12 w-12 place-items-center rounded-2xl bg-sage-100 text-sage-700 dark:bg-white/10 dark:text-sage-300"><Search className="h-6 w-6" /></div>
          <div className="flex-1"><h3 className="font-bold">חיפוש וסינון מתקדם</h3><p className="text-sm muted">לפי שם, תפקיד בגוף, סימני מחסור, מצב רפואי, מקור מזון ורמת ראיות</p></div>
          <ChevronLeft className="h-5 w-5 muted" />
        </Link>
      </section>
    </div>
  )
}
