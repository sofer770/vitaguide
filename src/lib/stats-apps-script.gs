/**
 * VitaGuide | שרת סטטיסטיקה בגיליון Google
 * הוראות: הרחבות ← Apps Script (או script.google.com), הדביקו את הקוד, שמרו,
 * ואז: פריסה ← פריסה חדשה ← אפליקציית אינטרנט (הפעלה בתור: אני, גישה: כל אחד).
 * את כתובת ה-exec שולחים למפתח, או מדביקים ב-STATS_URL בקובץ src/lib/config.ts.
 * הסיסמה ההתחלתית: 1234 (מחליפים מיד מתוך עמוד הסטטיסטיקה באפליקציה).
 * בעדכון גרסה: פריסה ← ניהול פריסות ← עיפרון ← גרסה: "גרסה חדשה" ← פריסה.
 */
const VER = 2;
const SHEET = 'events';
const HEAD = ['time', 'day', 'device', 'type', 'a', 'b', 'c'];
const TYPES = ['open', 'install', 'login', 'view', 'search', 'act', 'admin', 'unadmin'];

/* הגיליון: אם הקוד נפתח מתוך גיליון (הרחבות ← Apps Script) משתמשים בו.
   אחרת נוצר פעם אחת גיליון בשם "VitaGuide - נתוני סטטיסטיקה" בתיקייה הראשית של Google Drive. */
function ss_() {
  const active = SpreadsheetApp.getActiveSpreadsheet();
  if (active) return active;
  const props = PropertiesService.getScriptProperties(), id = props.getProperty('SHEET_ID');
  if (id) { try { return SpreadsheetApp.openById(id); } catch (err) { /* הגיליון נמחק: יוצרים חדש */ } }
  const ss = SpreadsheetApp.create('VitaGuide - נתוני סטטיסטיקה');
  props.setProperty('SHEET_ID', ss.getId());
  return ss;
}
function sheet_() {
  const ss = ss_();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) { sh = ss.insertSheet(SHEET); sh.appendRow(HEAD); sh.setFrozenRows(1); }
  return sh;
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function pass_() { return PropertiesService.getScriptProperties().getProperty('ADMIN_PASS') || '1234'; }
function events_() { const sh = sheet_(), n = sh.getLastRow() - 1; return n > 0 ? sh.getRange(2, 1, n, 7).getValues() : []; }

function doPost(e) {
  let d = {};
  try { d = JSON.parse((e.postData && e.postData.contents) || '{}'); } catch (err) { return out_({ ok: false }); }
  if (d.action === 'deluser') return delUser_(d);
  if (d.action === 'setpass') {
    if (String(d.pass) !== pass_()) return out_({ ok: false, error: 'bad' });
    if (!d.newpass || String(d.newpass).length < 4) return out_({ ok: false, error: 'short' });
    PropertiesService.getScriptProperties().setProperty('ADMIN_PASS', String(d.newpass));
    return out_({ ok: true });
  }
  const rows = (Array.isArray(d.batch) ? d.batch : []).slice(0, 200)
    .filter(function (r) { return Array.isArray(r) && r.length === 7 && TYPES.indexOf(String(r[3])) >= 0; })
    .map(function (r) { return r.map(function (v, i) { return i === 0 ? Number(v) || Date.now() : String(v).slice(0, 120); }); });
  if (!rows.length) return out_({ ok: true, n: 0 });
  const lock = LockService.getScriptLock(); lock.waitLock(10000);
  try { const sh = sheet_(); sh.getRange(sh.getLastRow() + 1, 1, rows.length, 7).setValues(rows); }
  finally { lock.releaseLock(); }
  return out_({ ok: true, n: rows.length });
}

function doGet(e) {
  const p = e.parameter || {};
  if (p.action !== 'stats') return out_({ ok: true, service: 'vitaguide-stats', ver: VER });
  // כתובת הגיליון מוצגת רק למי שיודע את הסיסמה
  if (String(p.pass) !== pass_()) return out_({ ok: false, error: 'bad' });
  const events = events_();
  return out_({ ok: true, ver: VER, events: events, sheet: ss_().getUrl() });
}

/* מחיקת נרשמים מדף הסטטיסטיקה: מוחק את שורות הכניסה שלהם.
   נתוני הצפייה האנונימיים (לפי מכשיר) נשארים. אם הנרשם ייכנס שוב, הוא יופיע שוב כנרשם חדש. */
function delUser_(d) {
  if (String(d.pass) !== pass_()) return out_({ ok: false, error: 'bad' });
  const del = {}; (Array.isArray(d.emails) ? d.emails : []).forEach(function (x) { const em = String(x || '').trim().toLowerCase(); if (em) del[em] = 1; });
  if (!Object.keys(del).length) return out_({ ok: false, error: 'missing' });
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  let removed = 0;
  try {
    const sh = sheet_(), n = sh.getLastRow() - 1;
    if (n > 0) {
      const rows = sh.getRange(2, 1, n, 7).getValues();
      const keep = rows.filter(function (r) { return !(r[3] === 'login' && del[String(r[4]).toLowerCase()]); });
      removed = rows.length - keep.length;
      if (removed) {
        sh.getRange(2, 1, n, 7).clearContent();
        if (keep.length) sh.getRange(2, 1, keep.length, 7).setValues(keep);
        if (sh.getMaxRows() > keep.length + 1) sh.deleteRows(keep.length + 2, sh.getMaxRows() - keep.length - 1);
      }
    }
  } finally { lock.releaseLock(); }
  return out_({ ok: true, removed: removed });
}
