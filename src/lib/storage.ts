// אחסון מקומי (IndexedDB): מועדפים, היסטוריית צפייה והיסטוריית חיפוש.
// בנוי כך שבעתיד ניתן יהיה לסנכרן מול שרת (כל רשומה כוללת חותמת זמן).
import { openDB, type IDBPDatabase } from 'idb'

interface Entry { id: string; at: number }
type StoreName = 'favorites' | 'recent' | 'searches'

let dbp: Promise<IDBPDatabase> | null = null
const db = () =>
  (dbp ??= openDB('vitaguide', 1, {
    upgrade(d) {
      for (const s of ['favorites', 'recent', 'searches']) d.createObjectStore(s, { keyPath: 'id' })
    },
  }))

async function list(store: StoreName): Promise<Entry[]> {
  try {
    const all = (await (await db()).getAll(store)) as Entry[]
    return all.sort((a, b) => b.at - a.at)
  } catch {
    return []
  }
}
async function put(store: StoreName, id: string) {
  try { await (await db()).put(store, { id, at: Date.now() }) } catch { /* מצב פרטי וכו' */ }
}
async function del(store: StoreName, id: string) {
  try { await (await db()).delete(store, id) } catch { /* */ }
}
async function trim(store: StoreName, max: number) {
  const all = await list(store)
  for (const e of all.slice(max)) await del(store, e.id)
}

export const storage = {
  favorites: () => list('favorites'),
  addFavorite: (id: string) => put('favorites', id),
  removeFavorite: (id: string) => del('favorites', id),
  recent: () => list('recent'),
  addRecent: async (id: string) => { await put('recent', id); await trim('recent', 20) },
  searches: () => list('searches'),
  addSearch: async (q: string) => { if (q.trim().length > 1) { await put('searches', q.trim()); await trim('searches', 12) } },
  clearSearches: async () => { for (const e of await list('searches')) await del('searches', e.id) },
  clearAll: async () => {
    for (const s of ['favorites', 'recent', 'searches'] as StoreName[]) for (const e of await list(s)) await del(s, e.id)
  },
}
