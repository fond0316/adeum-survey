// 아주 작은 Apps Script 모의 환경: 등록부 Code.js를 그대로 실행해 보기 위한 용도
const vm = require('vm');
const fs = require('fs');

const FIXED = Date.UTC(2026, 11, 4, 3, 0, 0); // 2026-12-04 12:00 KST
let clock = FIXED;
class FDate extends Date {
  constructor(...a) { if (a.length === 0) super(clock); else super(...a); }
  static now() { return clock; }
}

function pad(n, w = 2) { return String(n).padStart(w, '0'); }
function fmt(d, tz, f) {
  const t = new Date(new Date(d).getTime() + 9 * 3600e3);
  return f.replace('yyyy', t.getUTCFullYear()).replace('MM', pad(t.getUTCMonth() + 1)).replace('dd', pad(t.getUTCDate()))
    .replace('HH', pad(t.getUTCHours())).replace('mm', pad(t.getUTCMinutes())).replace('ss', pad(t.getUTCSeconds()));
}

class Sheet {
  constructor(ss, name) { this.ss = ss; this.name = name; this.d = []; this.maxRows = 1000; }
  getName() { return this.name; }
  getLastRow() { for (let r = this.d.length; r > 0; r--) if ((this.d[r - 1] || []).some(v => v !== '' && v != null)) return r; return 0; }
  getLastColumn() { let m = 0; this.d.forEach(row => { for (let c = row.length; c > 0; c--) if (row[c - 1] !== '' && row[c - 1] != null) { m = Math.max(m, c); break; } }); return m; }
  getMaxRows() { return Math.max(this.maxRows, this.d.length); }
  getMaxColumns() { return Math.max(26, this.getLastColumn()); }
  insertRowsAfter(a, n) { this.maxRows += n; }
  insertColumnsAfter() {}
  cell(r, c) { while (this.d.length < r) this.d.push([]); const row = this.d[r - 1]; while (row.length < c) row.push(''); return row; }
  get(r, c) { const row = this.d[r - 1]; return row && row[c - 1] != null ? row[c - 1] : ''; }
  set(r, c, v) { this.cell(r, c)[c - 1] = v instanceof Date ? new FDate(v.getTime()) : v; }
  getRange(r, c, nr, nc) {
    if (typeof r === 'string') throw new Error('A1 notation not mocked: ' + r);
    if (r < 1 || c < 1) throw new Error('bad range ' + r + ',' + c);
    return new Range(this, r, c, nr || 1, nc || 1);
  }
  getDataRange() { return new Range(this, 1, 1, Math.max(1, this.getLastRow()), Math.max(1, this.getLastColumn())); }
  appendRow(vals) { const r = this.getLastRow() + 1; vals.forEach((v, i) => this.set(r, i + 1, v)); return this; }
  deleteRow(r) { this.d.splice(r - 1, 1); }
  deleteRows(r, n) { this.d.splice(r - 1, n); }
  setFrozenRows() {}
  hideSheet() {} showSheet() {} setTabColor() {} setColumnWidth() {} autoResizeColumns() {}
}
class Range {
  constructor(sh, r, c, nr, nc) { Object.assign(this, { sh, r, c, nr, nc }); }
  getValues() { const o = []; for (let i = 0; i < this.nr; i++) { const row = []; for (let j = 0; j < this.nc; j++) row.push(this.sh.get(this.r + i, this.c + j)); o.push(row); } return o; }
  getValue() { return this.sh.get(this.r, this.c); }
  setValues(v) { if (v.length !== this.nr || v.some(x => x.length !== this.nc)) throw new Error(`setValues size mismatch on ${this.sh.name}: range ${this.nr}x${this.nc}, data ${v.length}x${v[0] && v[0].length}`); v.forEach((row, i) => row.forEach((x, j) => this.sh.set(this.r + i, this.c + j, x))); return this; }
  setValue(x) { this.sh.set(this.r, this.c, x); return this; }
  clearContent() { for (let i = 0; i < this.nr; i++) for (let j = 0; j < this.nc; j++) this.sh.set(this.r + i, this.c + j, ''); return this; }
  sort(spec) {
    const rows = this.getValues(); const specs = Array.isArray(spec) ? spec : [spec];
    rows.sort((a, b) => { for (const s of specs) { const col = (typeof s === 'number' ? s : s.column) - this.c, asc = typeof s === 'number' ? true : s.ascending !== false; const x = a[col], y = b[col]; if (x < y) return asc ? -1 : 1; if (x > y) return asc ? 1 : -1; } return 0; });
    this.setValues(rows); return this;
  }
  setFontWeight() { return this; } setNumberFormat() { return this; } insertCheckboxes() { return this; } setBackground() { return this; }
  setFontColor() { return this; } setHorizontalAlignment() { return this; } setWrap() { return this; } setDataValidation() { return this; } setNote() { return this; }
}
class Spreadsheet {
  constructor(name) { this.name = name; this.sheets = []; this.copies = []; this.failCopy = false; }
  getName() { return this.name; }
  getId() { return 'ssid'; }
  getUrl() { return 'https://docs.google.com/spreadsheets/d/ssid'; }
  getSheetByName(n) { return this.sheets.find(s => s.name === n) || null; }
  getSheets() { return this.sheets.slice(); }
  insertSheet(n) { if (this.getSheetByName(n)) throw new Error('dup sheet ' + n); const s = new Sheet(this, n); this.sheets.push(s); return s; }
  copy(name) { if (this.failCopy) throw new Error('copy failed (mock)'); const c = { name, snapshot: this.dump() }; this.copies.push(c); return { getUrl: () => 'https://docs.google.com/spreadsheets/d/copy' + this.copies.length, getName: () => name }; }
  dump() { const o = {}; this.sheets.forEach(s => { o[s.name] = JSON.parse(JSON.stringify(s.d.slice(0, s.getLastRow()).map(r => r.map(v => v instanceof Date ? 'D:' + v.toISOString() : v)))); }); return o; }
  clone() { const n = new Spreadsheet(this.name); this.sheets.forEach(s => { const t = n.insertSheet(s.name); t.d = s.d.map(r => r.map(v => v instanceof Date ? new FDate(v.getTime()) : v)); t.maxRows = s.maxRows; }); return n; }
}

function load(codePath, ss) {
  const cache = new Map();
  const ctx = {
    Date: FDate, Math, JSON, console,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    CacheService: { getScriptCache: () => ({ get: k => cache.has(k) ? cache.get(k) : null, put: (k, v) => cache.set(k, v), remove: k => cache.delete(k) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, tryLock() { return true; }, releaseLock() {} }) },
    Utilities: { formatDate: fmt },
    ContentService: { MimeType: { JAVASCRIPT: 'js', JSON: 'json' }, createTextOutput: t => ({ text: t, setMimeType() { return this; } }) },
    Logger: { log() {} },
  };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(codePath, 'utf8'), ctx, { filename: codePath });
  ctx.__call = p => {
    const o = ctx.doGet({ parameter: Object.assign({ callback: 'cb' }, p) });
    const t = o.text; const m = /^cb\(([\s\S]*)\)$/.exec(t); if (!m) throw new Error('bad output ' + t.slice(0, 80));
    return JSON.parse(m[1]);
  };
  ctx.__cache = cache;
  return ctx;
}
module.exports = { load, Spreadsheet, setClock: t => { clock = t; }, FIXED };
