import { Link } from 'react-router-dom'
import { Heart, History } from 'lucide-react'
import { getItem } from '../data'
import { useApp } from '../store/AppContext'
import { ItemCard, PageHeader, EmptyState, SectionTitle } from '../components/ui'

export default function Favorites() {
  const { favorites, recent } = useApp()
  const favItems = favorites.map(getItem).filter(Boolean)
  const recItems = recent.map(getItem).filter(Boolean)
  return (
    <div className="space-y-8">
      <PageHeader title="מועדפים" subtitle="נשמרים במכשיר וזמינים גם ללא אינטרנט" icon={<Heart className="h-6 w-6" />} />
      {favItems.length ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{favItems.map((i) => <ItemCard key={i!.id} item={i!} />)}</div>
      ) : (
        <EmptyState icon={<Heart className="h-7 w-7" />} title="אין עדיין מועדפים" text="לחצו על סמל הלב ♡ בכרטיס או בדף של רכיב כדי לשמור אותו כאן." action={<Link to="/browse" className="btn-primary mt-2">לדפדוף במאגר</Link>} />
      )}
      {recItems.length > 0 && (
        <section>
          <SectionTitle><span className="flex items-center gap-2"><History className="h-5 w-5" /> נצפו לאחרונה</span></SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{recItems.map((i) => <ItemCard key={i!.id} item={i!} compact />)}</div>
        </section>
      )}
    </div>
  )
}
