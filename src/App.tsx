import { lazy, Suspense } from 'react'
import { HashRouter, Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Home from './pages/Home'

// טעינה עצלה לדפים המשניים (כולם נשמרים ב-Service Worker לעבודה אופליין)
const SearchPage = lazy(() => import('./pages/SearchPage'))
const Browse = lazy(() => import('./pages/Browse'))
const ItemPage = lazy(() => import('./pages/ItemPage'))
const Compare = lazy(() => import('./pages/Compare'))
const GuidesList = lazy(() => import('./pages/Guides').then((m) => ({ default: m.GuidesList })))
const GuidePage = lazy(() => import('./pages/Guides').then((m) => ({ default: m.GuidePage })))
const Favorites = lazy(() => import('./pages/Favorites'))
const About = lazy(() => import('./pages/About'))
const Install = lazy(() => import('./pages/Install'))
const Stats = lazy(() => import('./pages/Stats'))
const NotFound = lazy(() => import('./pages/NotFound'))

const Loading = () => (
  <div className="grid min-h-[40vh] place-items-center" role="status" aria-label="טוען">
    <div className="h-10 w-10 animate-spin rounded-full border-4 border-teal-500 border-t-transparent" />
  </div>
)

export default function App() {
  return (
    <HashRouter>
      <Layout>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/browse" element={<Browse />} />
            <Route path="/item/:id" element={<ItemPage />} />
            <Route path="/compare" element={<Compare />} />
            <Route path="/guides" element={<GuidesList />} />
            <Route path="/guides/:id" element={<GuidePage />} />
            <Route path="/combinations" element={<GuidePage fixedId="combinations" />} />
            <Route path="/favorites" element={<Favorites />} />
            <Route path="/about" element={<About />} />
            <Route path="/install" element={<Install />} />
            <Route path="/stats" element={<Stats />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </Layout>
    </HashRouter>
  )
}
