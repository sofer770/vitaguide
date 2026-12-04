// מודל הנתונים האחיד לכל רכיב במאגר (ויטמין, מינרל, תוסף וכו').
// כל קובץ תוכן חייב לעמוד בממשק הזה, כך שהוספת פריט חדש לא מצריכה שינוי בממשק המשתמש.

export type Category = 'vitamin' | 'mineral' | 'supplement'

export type SubCategory =
  | 'fat-soluble'
  | 'water-soluble'
  | 'vitamin-like'
  | 'macro-mineral'
  | 'trace-element'
  | 'fatty-acid'
  | 'amino-acid'
  | 'antioxidant'
  | 'joint-skin'
  | 'herbal'
  | 'gut'
  | 'metabolic'
  | 'sleep-mood'
  | 'performance'

/** רמת ראיות מחקריות */
export type Evidence = 'strong' | 'moderate' | 'limited' | 'insufficient'

/** סוג החומר – הבחנה חשובה בין חומר מזין חיוני לבין תוסף */
export type Nature =
  | 'essential-vitamin'
  | 'essential-mineral'
  | 'essential-nutrient'
  | 'conditionally-essential'
  | 'non-essential'
  | 'herbal'
  | 'probiotic'

export interface UseCase {
  condition: string
  evidence: Evidence
  note: string
}

export interface FoodSource {
  food: string
  amount: string
  serving: string
  /** ערך יחסי (0-100) להצגה בגרף בלבד – מחושב מהכמות לכל מנה */
  value?: number
  note?: string
}

export interface DoseRow {
  group: string
  value: string
  /** מספר לגרף (באותה יחידה) */
  num?: number
  ul?: string
  ulNum?: number
  kind?: 'RDA' | 'AI' | 'CDRR' | 'מחקרי'
}

export interface ChemicalForm {
  name: string
  nameEn: string
  /** הערכת ספיגה/זמינות ביולוגית יחסית */
  absorption: 'high' | 'medium' | 'low' | 'variable'
  /** אחוז היסוד בתרכובת, כשרלוונטי */
  elemental?: string
  tolerance?: string
  bestFor?: string
  note: string
}

export interface Combination {
  /** מזהה פריט אחר במאגר (לקישור), או undefined לחומר שאינו במאגר */
  with?: string
  label: string
  note: string
  evidence?: Evidence
}

export interface ScienceSource {
  title: string
  org: string
  year?: string
  url: string
  reliability: 'high' | 'medium'
  type: 'official' | 'review' | 'trial' | 'guideline'
}

export interface Nutrient {
  id: string
  category: Category
  sub: SubCategory
  nature: Nature
  nameHe: string
  nameEn: string
  symbol: string
  aliases: string[]
  family: string
  color: string
  popular?: boolean
  /** מבין התוספים המובילים בישראל */
  israelTop?: boolean
  summary: string
  description: string
  functions: string[]
  systems: string[]
  processes: string[]
  /** רמת הראיות הכוללת לשימוש כתוסף (לא לחיוניות התזונתית) */
  overallEvidence: Evidence
  uses: UseCase[]
  deficiency: {
    signs: string[]
    shortTerm?: string[]
    longTerm: string[]
    riskGroups: string[]
    labTests: string[]
    note?: string
  }
  excess: {
    signs: string[]
    longTerm: string[]
    ulNote: string
    foodVsSupplement: string
  }
  foods: FoodSource[]
  bioavailability: string[]
  dosage: {
    unit: string
    rows: DoseRow[]
    notes: string[]
  }
  forms?: ChemicalForm[]
  /** good = מומלץ (משפר ספיגה/פעולה), ok = מותר (אין אינטראקציה משמעותית ידועה), avoid = להימנע / להפריד */
  combinations?: { good: Combination[]; ok?: Combination[]; avoid: Combination[] }
  interactions: {
    nutrients: string[]
    drugs: string[]
    absorption: string[]
    timing: string[]
  }
  cautions: { group: string; note: string }[]
  sources: ScienceSource[]
  /** תאריך בדיקה אחרון של התוכן */
  reviewed: string
  /** סטטוס אימות: verified = נבדק מול מקורות רשמיים; partial = חלק מהסעיפים חסרים בנתונים רשמיים */
  status: 'verified' | 'partial'
  statusNote?: string
}

export interface Guide {
  id: string
  title: string
  subtitle: string
  icon: string
  readMinutes: number
  related: string[]
  sections: { heading: string; body: string[]; bullets?: string[]; table?: { head: string[]; rows: string[][] } }[]
  sources: ScienceSource[]
}
