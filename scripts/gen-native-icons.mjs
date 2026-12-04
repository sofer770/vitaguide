// יצירת אייקונים ומסכי פתיחה לאנדרואיד ול-iOS מתוך האייקון שנוצר ב-gen-icons.mjs
// הרצה: node scripts/gen-icons.mjs && node scripts/gen-native-icons.mjs
import sharp from 'sharp'
import { existsSync, readdirSync, writeFileSync } from 'node:fs'

const FULL = 'assets/generated/icon-1024-full.png'
const ROUND = 'assets/generated/icon-1024-rounded.png'
const BG = '#0a8fa8'

// ---- Android ----
const RES = 'android/app/src/main/res'
const DENS = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 }
if (existsSync(RES)) {
  for (const [d, s] of Object.entries(DENS)) {
    const dir = `${RES}/mipmap-${d}`
    await sharp(ROUND).resize(s, s).png().toFile(`${dir}/ic_launcher.png`)
    const circle = Buffer.from(`<svg width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}"/></svg>`)
    await sharp(FULL).resize(s, s).composite([{ input: circle, blend: 'dest-in' }]).png().toFile(`${dir}/ic_launcher_round.png`)
    // foreground של אייקון אדפטיבי: 108dp, האזור הבטוח הוא 66% במרכז
    const fg = Math.round(s * 2.25), inner = fg
    const img = await sharp(FULL).resize(inner, inner).png().toBuffer()
    await sharp({ create: { width: fg, height: fg, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: img, gravity: 'center' }]).png().toFile(`${dir}/ic_launcher_foreground.png`)
  }
  writeFileSync(`${RES}/values/ic_launcher_background.xml`, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${BG}</color>\n</resources>\n`)
  // מסכי פתיחה: אייקון במרכז על רקע בהיר
  for (const dir of readdirSync(RES).filter((d) => d.startsWith('drawable'))) {
    const f = `${RES}/${dir}/splash.png`
    if (!existsSync(f)) continue
    const { width, height } = await sharp(f).metadata()
    const ic = Math.round(Math.min(width, height) * 0.32)
    const logo = await sharp(ROUND).resize(ic, ic).png().toBuffer()
    await sharp({ create: { width, height, channels: 4, background: '#f4f8f7' } }).composite([{ input: logo, gravity: 'center' }]).png().toFile(f + '.tmp')
    const { renameSync } = await import('node:fs'); renameSync(f + '.tmp', f)
  }
  console.log('Android icons + splash ✓')
}

// ---- iOS ----
const IOS = 'ios/App/App/Assets.xcassets'
if (existsSync(IOS)) {
  // אפל דורשת אייקון מרובע ללא שקיפות – המערכת מעגלת את הפינות בעצמה
  await sharp(FULL).resize(1024, 1024).flatten({ background: BG }).png().toFile(`${IOS}/AppIcon.appiconset/AppIcon-512@2x.png`)
  const sp = `${IOS}/Splash.imageset`
  if (existsSync(sp)) {
    const logo = await sharp(ROUND).resize(820, 820).png().toBuffer()
    for (const f of readdirSync(sp).filter((x) => x.endsWith('.png'))) {
      await sharp({ create: { width: 2732, height: 2732, channels: 3, background: '#f4f8f7' } }).composite([{ input: logo, gravity: 'center' }]).png().toFile(`${sp}/${f}`)
    }
  }
  console.log('iOS icon + splash ✓')
}
