// (לא בשימוש כרגע – תמונת השיתוף היא public/og-icon.jpg, האייקון בלבד) תמונת שיתוף רחבה 1200x630.
const { chromium } = require('playwright')
const fs = require('fs'), path = require('path')
const root = path.resolve(__dirname, '..')
const icon = fs.readFileSync(path.join(root, 'assets/generated/icon-1024-rounded.png')).toString('base64')
const font = fs.readFileSync(path.join(root, 'node_modules/@fontsource-variable/heebo/files/heebo-hebrew-wght-normal.woff2')).toString('base64')
const fontLatin = fs.readFileSync(path.join(root, 'node_modules/@fontsource-variable/heebo/files/heebo-latin-wght-normal.woff2')).toString('base64')
const html = `<!doctype html><html dir="rtl"><head><style>
@font-face{font-family:H;src:url(data:font/woff2;base64,${font}) format('woff2');font-weight:100 900;unicode-range:U+0590-05FF}
@font-face{font-family:H;src:url(data:font/woff2;base64,${fontLatin}) format('woff2');font-weight:100 900}
body{margin:0;width:1200px;height:630px;font-family:H;color:#fff;display:flex;align-items:center;gap:56px;padding:0 80px;box-sizing:border-box;
background:radial-gradient(circle at 85% 15%,rgba(255,255,255,.14),transparent 40%),linear-gradient(135deg,#0d9488 0%,#0f766e 45%,#0f3a4a 100%)}
img{width:360px;height:360px;border-radius:80px;box-shadow:0 20px 50px rgba(0,0,0,.35)}
h1{font-size:104px;font-weight:900;margin:0;letter-spacing:-2px;direction:ltr;text-align:right}
p{font-size:42px;font-weight:600;margin:6px 0 0;line-height:1.3}
.tags{margin-top:30px;display:flex;gap:12px;flex-wrap:wrap}
.tags span{font-size:26px;font-weight:600;background:rgba(255,255,255,.16);padding:8px 20px;border-radius:999px}
.by{margin-top:26px;font-size:26px;opacity:.85}
</style></head><body><img src="data:image/png;base64,${icon}"><div>
<h1>VitaGuide</h1><p>המדריך המקיף לוויטמינים,<br>מינרלים ותוספי תזונה</p>
<div class="tags"><span>61 רכיבים</span><span>שילובים</span><span>חינם</span><span>עובד אופליין</span></div>
<div class="by">המרכז לבריאות טבעית</div></div></body></html>`
;(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 630 } })
  await p.setContent(html); await p.waitForTimeout(300)
  await p.screenshot({ path: path.join(root, 'public/og-image-wide.jpg'), type: 'jpeg', quality: 85 })
  await b.close(); console.log('public/og-image-wide.jpg ✓')
})()
