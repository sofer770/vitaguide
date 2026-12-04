// מנוע חיפוש: Fuse.js עם נרמול עברית (ניקוד, גרשיים, אותיות סופיות), חיפוש בשמות, תפקידים,
// תסמיני מחסור ועודף, מצבים, מקורות מזון וקטגוריות. כולל השלמה אוטומטית.
import Fuse from 'fuse.js'
import type { Nutrient } from '../types/nutrient'
import { items, CATEGORY_META, SUB_META } from '../data'

const FINALS: Record<string, string> = { ך: 'כ', ם: 'מ', ן: 'נ', ף: 'פ', ץ: 'צ' }
export const normalize = (s: string) =>
  s
    .toLowerCase()
    .replace(/[֑-ׇ]/g, '')
    .replace(/[״"׳'`–\-_.()/]/g, ' ')
    .replace(/[ךםןףץ]/g, (c) => FINALS[c])
    .replace(/\s+/g, ' ')
    .trim()

// "ויטמין ד" / "ויטמין די" / "בי 12" → אותיות לטיניות כפי שהן מופיעות בשמות הפריטים
const VIT_LETTERS: [RegExp, string][] = [
  [/(^|\s)(ויטמינ\s*)(אי|איי|ה)(?=\s|$)/g, '$1$2e'],
  [/(^|\s)(ויטמינ\s*)(א)(?=\s|$)/g, '$1$2a'],
  [/(^|\s)(ויטמינ\s*)?(בי|ב)(?=\s*\d|\s|$)/g, '$1$2b'],
  [/(^|\s)(ויטמינ\s*)?(סי)(?=\s|$)/g, '$1$2c'],
  [/(^|\s)(ויטמינ\s*)?(די|ד)(?=\s|$)/g, '$1$2d'],
  [/(^|\s)(ויטמינ\s*)?(קיי|ק|כ)(?=\s|$|\d)/g, '$1$2k'],
]
const expandQuery = (q: string) => {
  if (!/ויטמינ|בי|סי|די/.test(q)) return q
  let out = q
  for (const [re, rep] of VIT_LETTERS) out = out.replace(re, rep)
  return out.replace(/ויטמינ\s*([abcdek])/g, 'ויטמינ $1').replace(/\s+(\d)/g, '$1')
}

interface Doc {
  id: string
  names: string
  functions: string
  deficiency: string
  excess: string
  conditions: string
  foods: string
  category: string
}

const docs: Doc[] = items.map((i) => ({
  id: i.id,
  names: normalize([i.nameHe, i.nameEn, i.symbol, ...i.aliases].join(' | ')),
  functions: normalize([...i.functions, ...i.systems, ...i.processes, i.summary].join(' | ')),
  deficiency: normalize([...i.deficiency.signs, ...i.deficiency.riskGroups].join(' | ')),
  excess: normalize(i.excess.signs.join(' | ')),
  conditions: normalize(i.uses.map((u) => u.condition).join(' | ')),
  foods: normalize(i.foods.map((f) => f.food).join(' | ')),
  category: normalize([CATEGORY_META[i.category].plural, SUB_META[i.sub], i.family].join(' | ')),
}))

const fuse = new Fuse(docs, {
  includeScore: true,
  includeMatches: true,
  ignoreLocation: true,
  threshold: 0.32,
  minMatchCharLength: 2,
  keys: [
    { name: 'names', weight: 5 },
    { name: 'category', weight: 1.5 },
    { name: 'conditions', weight: 1.4 },
    { name: 'functions', weight: 1.2 },
    { name: 'deficiency', weight: 1.2 },
    { name: 'excess', weight: 1 },
    { name: 'foods', weight: 1 },
  ],
})

export const FIELD_LABEL: Record<string, string> = {
  names: 'שם', functions: 'תפקיד בגוף', deficiency: 'סימני מחסור', excess: 'תסמיני עודף',
  conditions: 'מצב רלוונטי', foods: 'מקור מזון', category: 'קטגוריה',
}

export interface SearchHit { item: Nutrient; score: number; fields: string[] }

const byId = new Map(items.map((i) => [i.id, i]))

export function search(query: string): SearchHit[] {
  const q = expandQuery(normalize(query))
  if (q.length < 1) return []
  // התאמה מדויקת בתחילת שם מקבלת עדיפות (למשל "B12", "Mg")
  return fuse
    .search(q)
    .map((r) => {
      const item = byId.get(r.item.id)!
      const exact = docs.find((d) => d.id === r.item.id)!.names.split(' | ').some((n) => n === q || n.startsWith(q))
      return { item, score: (r.score ?? 1) - (exact ? 0.5 : 0), fields: [...new Set((r.matches ?? []).map((m) => m.key ?? ''))] }
    })
    .sort((a, b) => a.score - b.score)
}

/** הצעות השלמה אוטומטית: שמות פריטים + מושגים נפוצים */
export function suggest(query: string, limit = 7): { label: string; id?: string; hint: string }[] {
  const q = expandQuery(normalize(query))
  if (!q) return []
  const out: { label: string; id?: string; hint: string }[] = []
  for (const i of items) {
    const names = [i.nameHe, i.nameEn, ...i.aliases]
    const hit = names.find((n) => normalize(n).startsWith(q)) ?? names.find((n) => normalize(n).includes(q))
    if (hit) out.push({ label: i.nameHe, id: i.id, hint: hit === i.nameHe ? i.nameEn : hit })
  }
  if (out.length < limit) {
    for (const h of search(query).slice(0, limit)) if (!out.some((o) => o.id === h.item.id)) out.push({ label: h.item.nameHe, id: h.item.id, hint: h.fields.map((f) => FIELD_LABEL[f]).join(' · ') })
  }
  return out.slice(0, limit)
}
