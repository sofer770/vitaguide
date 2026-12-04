// יצירת כל אייקוני האפליקציה מתוך האייקון המקורי (assets/icon-source.jpg).
// הרצה: node scripts/gen-icons.mjs
// - גרסה "רגילה" עם פינות מעוגלות שקופות (PWA, favicon)
// - גרסה "מלאה" (full-bleed) שבה הפינות ממולאות בגרדיאנט התואם, עבור maskable, iOS ו-Android,
//   שמערכות ההפעלה מעגלות בעצמן.
import sharp from 'sharp'
import { mkdirSync, writeFileSync } from 'node:fs'

const SRC = 'assets/icon-source.jpg'
// גבולות הריבוע המעוגל בתמונת המקור (נמדדו מפיקסלי התמונה)
const CROP = { left: 14, top: 11, width: 946, height: 946 }
const SIZE = 1024
const RADIUS = 0.19 * SIZE

const roundMask = (inset = 4) => Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><rect x="${inset}" y="${inset}" width="${SIZE - inset * 2}" height="${SIZE - inset * 2}" rx="${RADIUS}" fill="#fff"/></svg>`,
)
const gradientBg = Buffer.from(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${SIZE}" height="${SIZE}"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#16c0d2"/><stop offset="1" stop-color="#047f9e"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/></svg>`,
)

const base = await sharp(SRC).extract(CROP).resize(SIZE, SIZE).png().toBuffer()
const rounded = await sharp(base).composite([{ input: roundMask(), blend: 'dest-in' }]).png().toBuffer()
// הגדלה קלה (110%) כדי שמסגרת הקצה של המקור תיחתך ולא תיראה כפולה במסכה של מערכת ההפעלה
const ZOOM = Math.round(SIZE * 1.1)
const zoomed = await sharp(rounded).resize(ZOOM, ZOOM).extract({ left: (ZOOM - SIZE) / 2 | 0, top: (ZOOM - SIZE) / 2 | 0, width: SIZE, height: SIZE }).png().toBuffer()
const fullBleed = await sharp(gradientBg).composite([{ input: zoomed }]).png().toBuffer()

mkdirSync('public/icons', { recursive: true })
mkdirSync('assets/generated', { recursive: true })
const out = [
  ['public/icons/icon-192.png', 192, rounded],
  ['public/icons/icon-512.png', 512, rounded],
  ['public/icons/icon-maskable-512.png', 512, fullBleed],
  ['public/icons/apple-touch-icon.png', 180, fullBleed],
  ['public/icons/favicon-48.png', 48, rounded],
  ['assets/generated/icon-1024-full.png', 1024, fullBleed],
  ['assets/generated/icon-1024-rounded.png', 1024, rounded],
]
for (const [file, size, buf] of out) await sharp(buf).resize(size, size).png().toFile(file)

// favicon.svg עוטף PNG קטן (תמיכה רחבה בדפדפנים)
const fav = (await sharp(rounded).resize(64, 64).png().toBuffer()).toString('base64')
writeFileSync('public/icons/favicon.svg', `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><image width="64" height="64" href="data:image/png;base64,${fav}"/></svg>`)
console.log('icons ok')
