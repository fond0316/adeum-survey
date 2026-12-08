/*******************************************************************
 * 수행평가 채점 확인 서명부 · 백엔드 (Google Apps Script)
 * Made by Cheon_R
 *
 * [구조]
 *  - 구글 시트 한 개를 데이터베이스로 씁니다.
 *  - 일람표 1개(과목·반) = 시트 탭 1개  (탭 이름: "S_<일람표ID>")
 *      · A1: 메타정보(JSON) — 이름표/파일명/만든시각/학생 수
 *      · B1, C1, D1 … : 올린 나이스 xlsx 원본(base64)을 나눠 담은 칸
 *      · 2행: 머리글
 *      · 3행부터: 서명 한 줄씩 — [서명시각, 반/번호, 이름, 엑셀행, 서명이미지(dataURL)]
 *  - "_설정" 탭: 관리자 비밀번호 1줄 (숨김)
 *
 * [설치]
 *  1) 구글 드라이브에서 새 구글 시트를 만든다. (이름 예: 수행평가 서명부)
 *  2) 확장 프로그램 → Apps Script 를 연다.
 *  3) 기본 코드를 모두 지우고 이 코드를 붙여넣은 뒤 저장.
 *  4) 배포 → 새 배포 → 유형: 웹 앱 · 실행 계정: 나 · 액세스 권한: 모든 사용자 → 배포
 *  5) 나온 웹 앱 URL(.../exec)을 앱(HTML) "연결 주소" 칸에 붙여넣는다.
 *  ⚠ 코드를 고칠 때는 배포 → 배포 관리 → ✏ 수정 → 새 버전 으로만 다시 배포.
 *******************************************************************/

var GAS_VER = 1;                    // HTML의 NEED_GAS 와 맞춰요
var DEFAULT_PW = '수행평가서명부';    // 처음 비밀번호 (HTML의 INIT_PW 와 같아야 함). 첫 로그인 때 바꾸게 됨.
var CFG_SHEET = '_설정';
var TAB_PREFIX = 'S_';
var CELL_MAX = 45000;               // 한 칸에 담는 최대 글자 수 (구글 시트 한도 50,000)
var TZ = 'Asia/Seoul';

/* ============ 공통: 응답 (JSONP) ============ */
function doGet(e) { return handle(e); }
function doPost(e) { return handle(e); }

function handle(e) {
  var out;
  try {
    var p = (e && e.parameter) || {};
    out = route(p);
    if (!out || typeof out !== 'object') out = { ok: true };
    out.ok = (out.ok !== false);
  } catch (err) {
    out = { ok: false, error: (err && err.message) ? err.message : String(err) };
  }
  out.gasVer = GAS_VER;
  var json = JSON.stringify(out);
  var cb = (e && e.parameter && e.parameter.callback) || '';
  if (cb) {
    if (!/^[A-Za-z0-9_$.]+$/.test(cb)) cb = 'cb';
    return ContentService.createTextOutput(cb + '(' + json + ')')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

/* ============ 라우팅 ============ */
function route(p) {
  var action = p.action || '';
  if (action === 'ping') return { ok: true };
  if (action === 'login') return apiLogin(p);

  // 여기부터는 모두 관리자(선생님) 비밀번호 필요
  requireAdmin(p);
  if (action === 'changePw')   return apiChangePw(p);
  if (action === 'chunk')      return apiChunk(p);       // 큰 데이터 나눠 보내기
  if (action === 'list')       return apiList(p);        // 일람표 목록 + 서명 수
  if (action === 'create')     return apiCreate(p);      // 일람표 올리기
  if (action === 'rename')     return apiRename(p);      // 이름표 바꾸기
  if (action === 'remove')     return apiRemove(p);      // 일람표 삭제
  if (action === 'getFile')    return apiGetFile(p);     // 원본 xlsx(base64)
  if (action === 'signedList') return apiSignedList(p);  // 서명한 학생 행 번호만 (가벼움)
  if (action === 'signs')      return apiSigns(p);       // 서명 전체 (이미지 포함)
  if (action === 'sign')       return apiSign(p);        // 서명 저장 (같은 학생이면 덮어쓰기)
  if (action === 'deleteSign') return apiDeleteSign(p);  // 서명 1건 지우기
  throw new Error('알 수 없는 요청이에요: ' + action);
}

/* ============ 설정 / 비밀번호 ============ */
function cfgSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(CFG_SHEET);
  if (!sh) {
    sh = ss.insertSheet(CFG_SHEET);
    sh.getRange('A1').setValue(JSON.stringify({ pw: DEFAULT_PW, mustChange: true }));
    try { sh.hideSheet(); } catch (e) {}
  }
  return sh;
}
function readCfg_() {
  var raw = cfgSheet_().getRange('A1').getValue();
  if (!raw) return { pw: DEFAULT_PW, mustChange: true };
  try { return JSON.parse(raw); } catch (e) { return { pw: DEFAULT_PW, mustChange: true }; }
}
function writeCfg_(cfg) { cfgSheet_().getRange('A1').setValue(JSON.stringify(cfg)); }

function requireAdmin(p) {
  var cfg = readCfg_();
  if (!p.pw || String(p.pw) !== String(cfg.pw)) throw new Error('비밀번호가 맞지 않아요. 다시 로그인해 주세요.');
}
function apiLogin(p) {
  var cfg = readCfg_();
  if (!p.pw || String(p.pw) !== String(cfg.pw)) return { ok: true, role: 'none' };
  return { ok: true, role: 'admin', mustChange: !!cfg.mustChange };
}
function apiChangePw(p) {
  var npw = String(p.newPw || '');
  if (npw.length < 4) throw new Error('새 비밀번호는 4자 이상이어야 해요.');
  var cfg = readCfg_();
  cfg.pw = npw; cfg.mustChange = false;
  writeCfg_(cfg);
  return { ok: true };
}

/* ============ 큰 데이터 나눠 받기 (주소 길이 제한 대비) ============ */
// 앱이 긴 글(xlsx, 서명 그림)을 여러 조각으로 보내면 잠깐 보관했다가 합칩니다.
function apiChunk(p) {
  var uid = String(p.uid || ''), i = parseInt(p.i, 10);
  if (!/^[A-Za-z0-9]+$/.test(uid) || !(i >= 0)) throw new Error('잘못된 요청이에요.');
  CacheService.getScriptCache().put('up_' + uid + '_' + i, String(p.d || ''), 21600);
  return { ok: true };
}
// 직접 온 값(p[key]) 또는 나눠 온 조각(p[key+'Uid'], p[key+'N'])을 합쳐 돌려줍니다.
function payload_(p, key) {
  if (p[key] != null && p[key] !== '') return String(p[key]);
  var uid = String(p[key + 'Uid'] || ''), n = parseInt(p[key + 'N'], 10);
  if (!uid || !(n > 0)) return '';
  var cache = CacheService.getScriptCache(), keys = [];
  for (var i = 0; i < n; i++) keys.push('up_' + uid + '_' + i);
  var got = cache.getAll(keys), out = '';
  for (var j = 0; j < n; j++) {
    if (got[keys[j]] == null) throw new Error('보내는 중 일부가 빠졌어요. 다시 시도해 주세요.');
    out += got[keys[j]];
  }
  try { cache.removeAll(keys); } catch (e) {}
  return out;
}

/* ============ 탭 도우미 ============ */
function tab_(id) {
  if (!/^[A-Za-z0-9]+$/.test(String(id || ''))) return null;
  return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TAB_PREFIX + id);
}
function mustTab_(id) {
  var sh = tab_(id);
  if (!sh) throw new Error('일람표를 찾을 수 없어요. 목록을 새로고침해 주세요.');
  return sh;
}
function readMeta_(sh) {
  try { return JSON.parse(sh.getRange('A1').getValue()); } catch (e) { return null; }
}
function writeMeta_(sh, meta) { sh.getRange('A1').setValue(JSON.stringify(meta)); }
function signCount_(sh) { return Math.max(0, sh.getLastRow() - 2); }
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }

/* ============ 일람표 ============ */
function apiList() {
  var sheets = SpreadsheetApp.getActiveSpreadsheet().getSheets(), list = [];
  for (var i = 0; i < sheets.length; i++) {
    if (sheets[i].getName().indexOf(TAB_PREFIX) !== 0) continue;
    var m = readMeta_(sheets[i]);
    if (!m || !m.id) continue;
    list.push({ id: m.id, label: m.label || '', subject: m.subject || '', klass: m.klass || '',
      fileName: m.fileName || '', total: m.total || 0, created: m.created || '', createdMs: m.createdMs || 0,
      signCount: signCount_(sheets[i]) });
  }
  list.sort(function (a, b) { return (b.createdMs || 0) - (a.createdMs || 0); });
  return { ok: true, list: list };
}

function apiCreate(p) {
  var file = payload_(p, 'file');
  if (!file || file.length < 100) throw new Error('일람표 파일이 비어 있어요.');
  var id = 'x' + Date.now().toString(36) + Math.floor(Math.random() * 1000);
  var meta = {
    id: id,
    label: String(p.label || '').slice(0, 80),
    subject: String(p.subject || '').slice(0, 80),
    klass: String(p.klass || '').slice(0, 40),
    fileName: String(p.fileName || '').slice(0, 120),
    total: parseInt(p.total, 10) || 0,
    created: now_(),
    createdMs: Date.now(),
    parts: Math.ceil(file.length / CELL_MAX)
  };
  var sh = SpreadsheetApp.getActiveSpreadsheet().insertSheet(TAB_PREFIX + id);
  var row = [JSON.stringify(meta)];
  for (var i = 0; i < meta.parts; i++) row.push(file.substr(i * CELL_MAX, CELL_MAX));
  sh.getRange(1, 1, 1, row.length).setValues([row]);
  sh.getRange(2, 1, 1, 5).setValues([['서명시각', '반/번호', '이름', '엑셀행', '서명이미지']]);
  return { ok: true, id: id };
}

function apiRename(p) {
  var sh = mustTab_(p.id), m = readMeta_(sh);
  m.label = String(p.label || '').slice(0, 80);
  writeMeta_(sh, m);
  return { ok: true };
}

function apiRemove(p) {
  var sh = tab_(p.id);
  if (sh) SpreadsheetApp.getActiveSpreadsheet().deleteSheet(sh);
  return { ok: true };
}

function apiGetFile(p) {
  var sh = mustTab_(p.id), m = readMeta_(sh);
  var parts = m.parts || 1;
  var vals = sh.getRange(1, 2, 1, parts).getValues()[0];
  return { ok: true, meta: m, file: vals.join('') };
}

/* ============ 서명 ============ */
function signRows_(sh) {
  var last = sh.getLastRow();
  if (last < 3) return [];
  return sh.getRange(3, 1, last - 2, 5).getValues();
}

function apiSignedList(p) {
  var rows = signRows_(mustTab_(p.id)), out = [];
  for (var i = 0; i < rows.length; i++) {
    if (rows[i][3] === '' || rows[i][3] == null) continue;
    out.push({ xrow: Number(rows[i][3]), no: String(rows[i][1]), name: String(rows[i][2]), time: String(rows[i][0]) });
  }
  return { ok: true, signed: out };
}

function apiSigns(p) {
  var rows = signRows_(mustTab_(p.id)), out = [];
  for (var i = 0; i < rows.length; i++) {
    if (rows[i][3] === '' || rows[i][3] == null) continue;
    out.push({ xrow: Number(rows[i][3]), no: String(rows[i][1]), name: String(rows[i][2]),
      time: String(rows[i][0]), img: String(rows[i][4] || '') });
  }
  return { ok: true, signs: out };
}

function apiSign(p) {
  var sh = mustTab_(p.id);
  var xrow = parseInt(p.xrow, 10);
  if (!(xrow > 0)) throw new Error('학생 정보가 잘못됐어요.');
  var img = payload_(p, 'img');
  if (img.indexOf('data:image') !== 0) throw new Error('서명이 비어 있어요. 다시 서명해 주세요.');
  if (img.length > CELL_MAX) throw new Error('서명 그림이 너무 커요. 지우고 조금 간단히 서명해 주세요.');
  var no = String(p.no || ''), name = String(p.name || '');

  var lock = LockService.getScriptLock();
  try { lock.waitLock(10000); } catch (e) {}
  try {
    var rows = signRows_(sh), at = 0;
    for (var i = 0; i < rows.length; i++) {
      if (String(rows[i][3]) === String(xrow)) { at = i + 3; break; }
    }
    var line = [[now_(), no, name, xrow, img]];
    // 반/번호 "4/1" 이 날짜로 바뀌지 않게 글자 서식으로 고정
    if (at > 0) {
      sh.getRange(at, 2).setNumberFormat('@');
      sh.getRange(at, 1, 1, 5).setValues(line);
    } else {
      var r = sh.getLastRow() + 1;
      sh.getRange(r, 2).setNumberFormat('@');
      sh.getRange(r, 1, 1, 5).setValues(line);
    }
  } finally {
    try { lock.releaseLock(); } catch (e) {}
  }
  return { ok: true };
}

function apiDeleteSign(p) {
  var sh = mustTab_(p.id), xrow = String(parseInt(p.xrow, 10));
  var rows = signRows_(sh);
  for (var i = rows.length - 1; i >= 0; i--) {
    if (String(rows[i][3]) === xrow) sh.deleteRow(i + 3);
  }
  return { ok: true };
}
