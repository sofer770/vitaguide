// גרפים קלים ב-SVG/CSS (ללא ספרייה כבדה – לטעינה מהירה ולעבודה אופליין):
// 1. מינון לפי קבוצת אוכלוסייה מול הגבול העליון (UL)
// 2. השוואת מקורות מזון
import type { DoseRow, FoodSource } from '../types/nutrient'

export function DoseChart({ rows, unit }: { rows: DoseRow[]; unit: string }) {
  const data = rows.filter((r) => typeof r.num === 'number')
  if (data.length < 2) return null
  const max = Math.max(...data.map((r) => Math.max(r.num ?? 0, r.ulNum ?? 0)))
  const hasUL = data.some((r) => r.ulNum)
  return (
    <figure className="mt-4" aria-label={`תרשים צריכה מומלצת ביחידות ${unit}`}>
      <div className="space-y-2.5">
        {data.map((r) => (
          <div key={r.group} className="grid grid-cols-[7.5rem_1fr] items-center gap-2 text-xs sm:grid-cols-[9rem_1fr]">
            <span className="truncate font-medium" title={r.group}>{r.group}</span>
            <div className="relative h-5 rounded-full bg-navy-900/5 dark:bg-white/5">
              {r.ulNum && <div className="absolute inset-y-0 start-0 rounded-full bg-rose-200/60 dark:bg-rose-400/15" style={{ width: `${(r.ulNum / max) * 100}%` }} />}
              <div className="absolute inset-y-0 start-0 flex items-center justify-end rounded-full bg-gradient-to-l from-teal-500 to-teal-400 pe-2 text-[10px] font-bold text-white" style={{ width: `max(2.2rem, ${((r.num ?? 0) / max) * 100}%)` }}>{r.value}</div>
            </div>
          </div>
        ))}
      </div>
      <figcaption className="mt-2 flex flex-wrap gap-3 text-[11px] muted">
        <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-teal-500" /> צריכה מומלצת ({unit})</span>
        {hasUL && <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-full bg-rose-300" /> עד הגבול העליון (UL)</span>}
      </figcaption>
    </figure>
  )
}

export function FoodBars({ foods }: { foods: FoodSource[] }) {
  const data = foods.filter((f) => typeof f.value === 'number')
  if (data.length < 2) return null
  return (
    <figure className="space-y-2" aria-label="השוואה יחסית בין מקורות מזון">
      {data.map((f) => (
        <div key={f.food} className="grid grid-cols-[8rem_1fr] items-center gap-2 text-xs sm:grid-cols-[11rem_1fr]">
          <span className="truncate" title={f.food}>{f.food}</span>
          <div className="h-3 rounded-full bg-navy-900/5 dark:bg-white/5">
            <div className="h-3 rounded-full bg-gradient-to-l from-sage-500 to-sage-300" style={{ width: `${Math.max(3, f.value ?? 0)}%` }} />
          </div>
        </div>
      ))}
      <figcaption className="text-[11px] muted">ערך יחסי למנה (המזון העשיר ביותר = 100%)</figcaption>
    </figure>
  )
}
