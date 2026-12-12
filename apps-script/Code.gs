/**
 * @OnlyCurrentDoc  Limits this script's access to this one spreadsheet only.
 */
// Guitar app – points backup in your own Google Sheet.
// Paste this whole file into Extensions → Apps Script of a new Google Sheet,
// then Deploy → New deployment → Web app (Execute as: Me, Who has access: Anyone).
const KEY = '01816f08592c71e92fa05667'; // must match SYNC_KEY in index.html

function doGet(e) { return handle(e, null); }
function doPost(e) { return handle(e, JSON.parse(e.postData.contents)); }

function handle(e, body) {
  const key = (body && body.key) || (e.parameter && e.parameter.key);
  if (key !== KEY) return out({ error: 'bad key' });
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const props = PropertiesService.getScriptProperties();
    let stats = JSON.parse(props.getProperty('stats') || '{}');
    if (body && body.stats) {
      stats = merge(stats, body.stats);
      props.setProperty('stats', JSON.stringify(stats));
      writeSheet(stats);
    }
    return out({ stats: stats });
  } finally {
    lock.releaseLock();
  }
}

// Never lose progress: keep the larger value of everything
function merge(a, b) {
  const r = { days: {}, goal: {}, points: Math.max(a.points || 0, b.points || 0), prizes: Math.max(a.prizes || 0, b.prizes || 0) };
  [a.days || {}, b.days || {}].forEach(function (d) {
    Object.keys(d).forEach(function (k) { r.days[k] = Math.max(r.days[k] || 0, d[k] || 0); });
  });
  [a.goal || {}, b.goal || {}].forEach(function (g) {
    Object.keys(g).forEach(function (k) { if (g[k]) r.goal[k] = true; });
  });
  return r;
}

// A readable table: one row per day
function writeSheet(s) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = ss.getSheetByName('אימונים') || ss.insertSheet('אימונים');
  const rows = Object.keys(s.days).map(function (k) {
    const p = k.split('-').map(Number);
    return [new Date(p[0], p[1] - 1, p[2]), Math.round(s.days[k] / 60), s.goal[k] ? '✓' : ''];
  }).sort(function (x, y) { return y[0] - x[0]; });
  sh.clearContents();
  sh.getRange(1, 1, 1, 5).setValues([['תאריך', 'דקות', '15 דקות', 'סה"כ נקודות', 'פרסים שקיבל']]);
  sh.getRange(2, 4, 1, 2).setValues([[s.points, s.prizes]]);
  if (rows.length) sh.getRange(2, 1, rows.length, 3).setValues(rows);
  sh.getRange(2, 1, Math.max(rows.length, 1), 1).setNumberFormat('dd/MM/yyyy');
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
