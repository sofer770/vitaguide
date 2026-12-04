// נקודת כניסה לשכבת הנתונים. להוספת פריט: להוסיף אותו לאחד מקובצי items/ – הממשק יתעדכן אוטומטית.
import type { Nutrient, Category, SubCategory, Evidence, Combination, ScienceSource } from '../types/nutrient'
import { fatSolubleVitamins } from './items/vitamins-fat'
import { waterSolubleVitamins } from './items/vitamins-water'
import { macroMinerals } from './items/minerals-macro'
import { traceMinerals } from './items/minerals-trace'
import { supplementsA } from './items/supplements-a'
import { supplementsB } from './items/supplements-b'
import { supplementsC } from './items/supplements-c'
import { extraCombinations } from './items/combinations-vitamins'
import { allCombinations } from './items/combinations-all'

export const CONTENT_VERSION = '2026.12.3'

const allItems: Nutrient[] = [
  ...fatSolubleVitamins, ...waterSolubleVitamins,
  ...macroMinerals, ...traceMinerals,
  ...supplementsA, ...supplementsB, ...supplementsC,
]

// מיזוג שילובים משלימים (combinations-vitamins.ts) לתוך הפריטים, ללא כפילויות
export const items: Nutrient[] = allItems.map((i) => {
  type E = { good?: Combination[]; ok?: Combination[]; avoid?: Combination[]; sources?: ScienceSource[] }
  const extras = [extraCombinations[i.id], allCombinations[i.id]].filter(Boolean) as E[]
  if (!extras.length) return i
  const merge = <T extends { label: string }>(a: T[], b: T[] = []) => [...a, ...b.filter((x) => !a.some((y) => y.label === x.label))]
  let c = { good: i.combinations?.good ?? [], ok: i.combinations?.ok ?? [], avoid: i.combinations?.avoid ?? [] }
  let sources = i.sources
  for (const e of extras) {
    c = { good: merge(c.good, e.good), ok: merge(c.ok, e.ok), avoid: merge(c.avoid, e.avoid) }
    const es = e.sources ?? []
    sources = [...sources, ...es.filter((s) => !sources.some((x) => x.url === s.url))]
  }
  return { ...i, combinations: c, sources }
})

const byId = new Map(items.map((i) => [i.id, i]))
export const getItem = (id: string) => byId.get(id)

export const CATEGORY_META: Record<Category, { label: string; plural: string; desc: string; icon: string; color: string }> = {
  vitamin: { label: 'ויטמין', plural: 'ויטמינים', desc: 'מסיסים בשומן ובמים', icon: 'Sun', color: '#f2a93b' },
  mineral: { label: 'מינרל', plural: 'מינרלים', desc: 'עיקריים ויסודות קורט', icon: 'Gem', color: '#3a8fb7' },
  supplement: { label: 'תוסף', plural: 'תוספי תזונה', desc: 'חומצות שומן, צמחים ועוד', icon: 'Pill', color: '#4aa58d' },
}

export const SUB_META: Record<SubCategory, string> = {
  'fat-soluble': 'מסיסים בשומן',
  'water-soluble': 'מסיסים במים',
  'vitamin-like': 'דמויי ויטמין',
  'macro-mineral': 'מינרלים עיקריים',
  'trace-element': 'יסודות קורט',
  'fatty-acid': 'חומצות שומן',
  'amino-acid': 'חומצות אמינו',
  antioxidant: 'נוגדי חמצון ומיטוכונדריה',
  'joint-skin': 'מפרקים, עור ורקמת חיבור',
  herbal: 'צמחים, אדפטוגנים ופטריות מרפא',
  gut: 'בריאות המעי',
  metabolic: 'מטבוליזם ומזונות-על',
  'sleep-mood': 'שינה ומצב רוח',
  performance: 'ספורט וביצועים',
}

export const EVIDENCE_META: Record<Evidence, { label: string; short: string; desc: string; tone: string }> = {
  strong: { label: 'ראיות חזקות', short: 'חזקות', desc: 'מבוסס על מחקרים מבוקרים רבים או על הנחיות רשמיות', tone: 'strong' },
  moderate: { label: 'ראיות בינוניות', short: 'בינוניות', desc: 'מחקרים מבוקרים תומכים, אך עם מגבלות', tone: 'moderate' },
  limited: { label: 'ראיות מוגבלות', short: 'מוגבלות', desc: 'מחקרים קטנים או לא עקביים; עדיין במחקר', tone: 'limited' },
  insufficient: { label: 'ראיות לא מספקות', short: 'לא מספקות', desc: 'אין ראיות מספקות, או טענה שיווקית לא מבוססת', tone: 'insufficient' },
}

export const NATURE_META: Record<Nutrient['nature'], string> = {
  'essential-vitamin': 'ויטמין חיוני',
  'essential-mineral': 'מינרל חיוני',
  'essential-nutrient': 'חומר מזין חיוני',
  'conditionally-essential': 'חיוני בתנאים מסוימים',
  'non-essential': 'אינו חיוני – תוסף',
  herbal: 'צמח / פטרייה',
  probiotic: 'מיקרואורגניזם חי',
}

export { guides } from './guides'
