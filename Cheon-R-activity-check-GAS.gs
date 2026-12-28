/**
 * ACTIVITY CHECK (학생 활동 자체점검) GAS 백엔드 — Made by Cheon_R
 * 모든 요청은 JSONP(doGet + callback) 방식
 * 재배포 시 반드시 [배포 관리] → [수정] → 새 버전 (새 배포 금지)
 */

/** GAS 코드 버전 — 코드를 고칠 때마다 1씩 올려요. 관리 화면이 이 번호로 업데이트가 필요한지 알려줘요. */
var GAS_VER = 20;
var MAX_Q = 100;     // 학생이 선생님께 남기는 질문 최대 글자수
var MAX_SUM = 1000;   // 학생 활동 요약 최대 글자수

var TZ = 'Asia/Seoul';
var DEFAULT_PW = 'activitycheck';   // 초기 비밀번호 — 첫 로그인 때 변경 강제
var CATS = ['자율', '진로', '교과', '동아리'];
var SCATS = ['자율', '진로', '모르겠어요'];   // 학생이 직접 추가하는 활동의 분류 ('모르겠어요'는 담임이 정해 줘요)
var MAX_STAR = 3;                   // 자율·진로 분류별로 '진로와 연결하기 좋은 활동'(⭐)을 고를 수 있는 개수 (그중 대표 🌟는 1개)
var MAX_SADD = 10;                  // 학생 1명이 추가할 수 있는 활동 수
var ATYPES = ['독서', '탐구보고서', '실험', '토론', '발표', '프로젝트', '기타'];   // 교과 활동 유형
var RTYPES = ['해성에듀', '학급자율활동앱', '직접링크', '없음'];
var MAX_FAIL = 5;                   // 학생 PIN을 이만큼 틀리면 10분 동안 잠깐 막아요
var MAX_ADMIN_FAIL = 8;             // 담임 비밀번호를 이만큼 틀리면 10분 동안 잠깐 막아요
var C_FRESH = 60;                   // 명단·항목·설정은 60초 동안 기억해 두고 써요 (접속이 몰려도 시트를 덜 읽게)

var SHEETS = {
  settings: { name: '설정', headers: ['항목', '값'] },
  students: { name: '학생명단', headers: ['학번', '이름', 'PIN', '진로희망', 'PIN설정시각', '동아리'] },
  items: { name: '항목', headers: ['ID', '분류', '항목명', '작성유의사항', '보고서종류', '기본링크', '담임제공', '순서', '사용', '교사용기재유의', '문구제공', '학기', '보낼곳', '확인필요', '마감일', '추가한학생'] },
  records: { name: '기록', headers: ['학번', '항목ID', '번호', '참여', '보고서', '링크', '주제', '진로연결', '요약', '수정시각', '교사확인', '교사메모', '활동유형', '학기', '자료', '대표', '심화', '반영한한마디', '반영시각', '학생질문', '질문시각', '질문확인', '한마디시각', '읽음시각', '눈여겨봄'] },
  roster: { name: '참여명단', headers: ['항목ID', '학번', '이름', '출처', '내용', '등록일', '제공문구', '학생소감'] },
  rchk: { name: '명단확인', headers: ['항목ID', '학번', '확인', '메모', '일시'] },
  ralias: { name: '명단별칭', headers: ['키', '항목ID', '횟수', '일시'] },
  rexc: { name: '명단제외', headers: ['항목ID', '학번', '이름', '이유', '메모', '일시', '출처', '내용', '제공문구', '학생소감'] },
};
var DEFAULT_SETTINGS = [['학년도', String(new Date().getFullYear())], ['학급명', '우리 반'], ['관리자비번', DEFAULT_PW]];

/* ---------- 진입점 ---------- */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = String(p.callback || 'callback');
  if (!/^[A-Za-z_$][\w$.]{0,60}$/.test(cb)) cb = 'callback';   // 콜백 이름은 글자·숫자만
  var out;
  try {
    setup_();
    var att0 = typeof attBefore_ === 'function' ? attBefore_(p) : null;   // [추가 12-28] 학생 파일 첨부 ('첨부' 파일이 있는 시트에서만)
    out = route_(p);
    if (typeof attAfter_ === 'function') attAfter_(p, out, att0);
  } catch (err) {
    var m = String(err && err.message || err);
    out = m === 'BUSY' ? { ok: false, busy: true, error: '지금 접속이 많아서 잠깐 밀렸어요. 자동으로 다시 시도해요.' } : { ok: false, error: m };
  }
  return ContentService
    .createTextOutput(cb + '(' + JSON.stringify(out) + ')')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function route_(p) {
  switch (p.action) {
    case 'ping': return { ok: true, className: getSetting_('학급명'), year: year_(), gasVer: GAS_VER };
    case 'sCheck': return sCheck_(p);
    case 'sSetPin': return sSetPin_(p);
    case 'sLoad': return sLoad_(p);
    case 'sSave': return sSave_(p);
    case 'sDelete': return sDelete_(p);
    case 'sCareer': return sCareer_(p);
    case 'sClub': return sClub_(p);
    case 'sStar': return sStar_(p);
    case 'sAck': return sAck_(p);
    case 'sAddItem': return sAddItem_(p);
    case 'sDelItem': return sDelItem_(p);
    case 'promoteSItem': return promoteSItem_(p);
    case 'mergeSItem': return mergeSItem_(p);
    case 'delSItem': return delSItem_(p);
    case 'login': return login_(p);
    case 'adminLoad': return adminLoad_(p);
    case 'saveItem': return saveItem_(p);
    case 'saveItems': return saveItems_(p);
    case 'saveGuide': return saveGuide_(p);
    case 'deleteItem': return deleteItem_(p);
    case 'deleteItems': return deleteItems_(p);
    case 'saveImpLog': return saveImpLog_(p);
    case 'rosterSave': return rosterSave_(p);
    case 'rosterDel': return rosterDel_(p);
    case 'rosterChk': return rosterChk_(p);
    case 'rosterAlias': return rosterAlias_(p);
    case 'rosterExc': return rosterExc_(p);
    case 'rosterExcBack': return rosterExcBack_(p);
    case 'rosterExcDel': return rosterExcDel_(p);
    case 'rosterSv': return rosterSv_(p);
    case 'syncGet': return syncGet_(p);
    case 'syncSave': return syncSave_(p);
    case 'reorderItems': return reorderItems_(p);
    case 'saveStudents': return saveStudents_(p);
    case 'resetPin': return resetPin_(p);
    case 'saveSettings': return saveSettings_(p);
    case 'tReview': return tReview_(p);
    case 'tPri': return tPri_(p);
    case 'sgbLast': need_(p); return { ok: true, at: getSetting_('생기부연동_마지막') || '' };   // [추가 12-18] 생기부AI가 마지막으로 가져간 때 (홈 화면용)
    case 'yearReset': return yearReset_(p);
    case 'adminExportForSaengibu':   // 생기부AI 연동 (아듬샘 시트에만 '생기부연동' 파일이 있어요 — 없으면 안내만 나가요)
    case 'saengibuSaveMap': return (typeof sgbRoute_ === 'function') ? sgbRoute_(p) : { ok: false, error: '생기부AI 연동 코드가 이 시트에는 설치되어 있지 않아요.' };
    default: return { ok: false, error: '알 수 없는 요청이에요.' };
  }
}

/* ---------- 시트 준비 (탭이 없으면 헤더 포함 자동 생성) ---------- */
function setup_() {
  var cache = CacheService.getScriptCache(), key = 'setup:' + GAS_VER;
  if (cache.get(key)) return;
  setupSheets_();
  cache.put(key, '1', 21600);
}
function setupSheets_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(function (k) {
    var def = SHEETS[k];
    var sh = ss.getSheetByName(def.name);
    if (!sh) {
      sh = ss.insertSheet(def.name);
      sh.getRange(1, 1, 1, def.headers.length).setValues([def.headers]).setFontWeight('bold');
      sh.getRange(1, 1, 1000, def.headers.length).setNumberFormat('@'); // 학번·날짜 자동변환 방지
      sh.setFrozenRows(1);
      if (k === 'settings') sh.getRange(2, 1, DEFAULT_SETTINGS.length, 2).setValues(DEFAULT_SETTINGS);
    } else {
      // 예전 버전 시트: 새로 생긴 칸의 머리글만 뒤에 채워 넣어요 (기존 데이터는 그대로)
      var cur = sh.getRange(1, 1, 1, def.headers.length).getValues()[0], first = -1;
      for (var i = 0; i < def.headers.length; i++) if (!cur[i]) { cur[i] = def.headers[i]; if (first < 0) first = i; }
      if (first >= 0) {
        sh.getRange(1, 1, 1, def.headers.length).setValues([cur]).setFontWeight('bold');
        sh.getRange(1, first + 1, 1000, def.headers.length - first).setNumberFormat('@');
      }
    }
  });
}
/** 탭 헤더가 지워졌을 때 수동 실행용 */
function 헤더복구() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(function (k) {
    var def = SHEETS[k], sh = ss.getSheetByName(def.name);
    if (sh) sh.getRange(1, 1, 1, def.headers.length).setValues([def.headers]).setFontWeight('bold');
  });
  setupSheets_();
}

/* ---------- 공통 유틸 ---------- */
function sh_(k) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS[k].name); }
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime()); }
function str_(v) {
  if (isDate_(v)) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm:ss');
  return v === null || v === undefined ? '' : String(v).trim();
}
function ensureRows_(sh, upTo) {
  var max = sh.getMaxRows();
  if (upTo > max) sh.insertRowsAfter(max, upTo - max + 100);
}
/** 행을 글자 형식으로 고정해서 쓰기 (자동 변환 방지) */
function writeRow_(sh, rowNum, row) {
  ensureRows_(sh, rowNum);
  sh.getRange(rowNum, 1, 1, row.length).setNumberFormat('@').setValues([row]);
}
function rows_(k) {
  var sh = sh_(k), last = sh.getLastRow();
  if (last < 2) return [];
  var n = SHEETS[k].headers.length;
  return sh.getRange(2, 1, last - 1, n).getValues().map(function (r) { return r.map(str_); });
}
/** 잠깐 기억해 두기 (접속이 몰릴 때 시트를 덜 읽어요) — 값이 바뀌는 곳에서는 cdel_로 지워요 */
function cached_(key, loader, force) {
  var c = CacheService.getScriptCache(), o = null;
  if (!force) {
    try { var t = c.get(key); o = t ? JSON.parse(t) : null; } catch (e) { o = null; }
  }
  if (o) {
    if (Date.now() - o.t < C_FRESH * 1000) return o.v;
    if (c.get('rf_' + key)) return o.v;          // 누군가 새로 읽는 중이면 직전 값을 받아요
    c.put('rf_' + key, '1', 15);
  }
  var v = loader();
  try { c.put(key, JSON.stringify({ t: Date.now(), v: v }), 21600); } catch (e) {}
  return v;
}
function cdel_(key) { CacheService.getScriptCache().remove(key); }
function settingsTable_(fresh) { return cached_('c_set', function () { return rows_('settings'); }, fresh); }
function getSetting_(key) {
  var r = settingsTable_().filter(function (x) { return x[0] === key; })[0];
  return r ? r[1] : '';
}
function setSetting_(key, val) {
  var sh = sh_('settings'), data = rows_('settings');
  cdel_('c_set');
  for (var i = 0; i < data.length; i++) {
    if (data[i][0] === key) { sh.getRange(i + 2, 2).setValue(String(val)); return; }
  }
  sh.appendRow([key, String(val)]);
}
function installId_() {
  var v = getSetting_('설치ID');
  if (!v) { v = Utilities.getUuid(); setSetting_('설치ID', v); }
  return v;
}
function year_() { return getSetting_('학년도') || Utilities.formatDate(new Date(), TZ, 'yyyy'); }
function lock_(fn) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(9000)) throw new Error('BUSY');   // 너무 몰리면 화면이 알아서 다시 시도해요
  try { return fn(); } finally { lock.releaseLock(); }
}
/** 길이 제한 (칸이 모두 글자 형식이라 =, - 로 시작해도 수식으로 실행되지 않아요) */
function cut_(v, n) {
  return String(v === null || v === undefined ? '' : v).replace(/\r\n?/g, '\n').trim().substring(0, n);
}
/** 기록 시트에서 (학번, 항목ID, 번호) 줄 위치만 빠르게 찾기 — 앞 3칸만 읽어요 */
function recIdx_(sh, sid, iid, n) {
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var d = sh.getRange(2, 1, last - 1, 3).getValues();
  for (var i = 0; i < d.length; i++) if (str_(d[i][0]) === sid && str_(d[i][1]) === iid && str_(d[i][2]) === String(n)) return i;
  return -1;
}
function okUrl_(u) { return /^https?:\/\/\S+$/i.test(u) && u.length <= 300; }
function hex_(bytes) {
  return bytes.map(function (b) { b = (b < 0 ? b + 256 : b); return ('0' + b.toString(16)).slice(-2); }).join('');
}
function hashPin_(sid, pin) {
  return hex_(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, installId_() + ':' + sid + ':' + pin));
}

/* ---------- 담임 로그인 ---------- */
function auth_(pw) {
  pw = String(pw || '');
  if (!pw) return '';
  var cache = CacheService.getScriptCache(), bad = Number(cache.get('bad_admin')) || 0;
  if (bad >= MAX_ADMIN_FAIL) throw new Error('비밀번호를 여러 번 틀려서 10분 동안 잠시 막았어요. 10분 뒤에 다시 해 보세요.');
  if (pw === getSetting_('관리자비번')) { if (bad) cache.remove('bad_admin'); return 'admin'; }
  cache.put('bad_admin', String(bad + 1), 600);
  return '';
}
function need_(p) {
  if (auth_(p.pw) !== 'admin') throw new Error('권한이 없어요. 비밀번호를 확인해 주세요.');
  if (String(p.pw) === DEFAULT_PW && p.action !== 'saveSettings') throw new Error('초기 비밀번호로는 쓸 수 없어요. 먼저 내 비밀번호로 바꿔 주세요.');   // 화면뿐 아니라 서버에서도 초기 비번은 비번 바꾸기만 허용
}
function login_(p) {
  var role = auth_(p.pw);
  if (!role) return { ok: true, role: '' };
  return { ok: true, role: role, gasVer: GAS_VER, installId: installId_(), className: getSetting_('학급명'),
    mustChange: String(p.pw) === DEFAULT_PW };
}

/* ---------- 항목 · 기록 변환 ---------- */
function itemObj_(r) {
  return { id: r[0], cat: r[1], title: r[2], note: r[3], rtype: r[4] || '없음', url: r[5], prov: r[6] === 'Y', order: Number(r[7]) || 0, on: r[8] !== 'N',
    tnote: r[9] || '', give: r[10] === 'Y', term: r[11] || '', dest: r[12] || '', chk: r[13] === 'Y', due: r[14] || '' };
}
/** 학생에게 보내는 항목 — 교사용 기재 유의·보낼곳·확인필요는 절대 넣지 않아요 */
function itemObjS_(r) {
  return { id: r[0], cat: r[1], title: r[2], note: r[3], rtype: r[4] || '없음', url: r[5], prov: r[6] === 'Y', order: Number(r[7]) || 0, on: true,
    give: r[10] === 'Y', term: r[11] || '', due: r[14] || '' };
}
function itemsS_(fresh) {
  return cached_('c_items_s', function () {
    return sortItems_(rows_('items').filter(function (r) { return r[0] && r[8] !== 'N' && !r[15]; }).map(itemObjS_));
  }, fresh);
}
/** 학생이 직접 추가한 활동 (추가한학생 칸에 학번이 있는 줄) — 담임이 정식 항목으로 올리기 전까지 그 학생에게만 보여요 */
function ownedS_(fresh) {
  return cached_('c_items_u', function () {
    return rows_('items').filter(function (r) { return r[0] && r[15]; }).map(function (r) { return { id: r[0], cat: r[1], title: r[2], by: r[15] }; });
  }, fresh);
}
function sortItems_(list) {
  return list.sort(function (a, b) { return (CATS.indexOf(a.cat) - CATS.indexOf(b.cat)) || (a.order - b.order); });
}
function recObj_(r) {
  return { sid: r[0], iid: r[1], n: Number(r[2]) || 1, part: r[3], report: r[4], link: r[5], topic: r[6], career: r[7], summary: r[8], at: r[9], tchk: r[10] === 'Y', tmemo: r[11], atype: r[12] || '', rterm: r[13] || '', ref: r[14] || '', star: r[15] === '1' || r[15] === '2' ? r[15] : '', deep: r[16] || '', ack: r[17] || '', ackAt: r[18] || '', q: r[19] || '', qAt: r[20] || '', qDone: r[21] || '', memoAt: r[22] || '', readAt: r[23] || '', pri: r[24] === 'Y' };
}
function findRec_(data, sid, iid, n) {
  for (var i = 0; i < data.length; i++) if (data[i][0] === sid && data[i][1] === iid && data[i][2] === String(n)) return i;
  return -1;
}

/* ---------- 학생용 ---------- */
function normName_(s) { return String(s || '').replace(/\s+/g, ''); }
function stuTable_(fresh) { return cached_('c_stu', function () { return rows_('students'); }, fresh); }
function stuRow_(sid, fresh) {
  sid = String(sid || '').trim();
  var data = stuTable_(fresh);
  for (var i = 0; i < data.length; i++) if (data[i][0] === sid) return { row: i + 2, v: data[i] };
  return null;
}
/** 학번+이름 확인 (PIN을 처음 만들 수 있는지도 알려줘요) */
function sCheck_(p) {
  var st = stuRow_(p.sid);
  if (!st || normName_(st.v[1]) !== normName_(p.name) || !st.v[2]) st = stuRow_(p.sid, true);   // 기억해 둔 값이 오래됐을 수 있어 한 번 더 확인
  if (!st || normName_(st.v[1]) !== normName_(p.name)) return { ok: false, error: '학번과 이름이 맞지 않아요. 담임선생님께 확인해 주세요.' };
  return { ok: true, name: st.v[1], needPin: !st.v[2] };
}
function sSetPin_(p) {
  var st = stuRow_(p.sid, true), pin = String(p.pin || '');
  if (!st || normName_(st.v[1]) !== normName_(p.name)) return { ok: false, error: '학번과 이름이 맞지 않아요.' };
  if (!/^\d{4}$/.test(pin)) return { ok: false, error: 'PIN은 숫자 4자리로 만들어 주세요.' };
  return lock_(function () {
    var cur = stuRow_(p.sid, true);
    if (cur.v[2]) return { ok: false, error: '이미 PIN이 만들어져 있어요. 기억나지 않으면 담임선생님께 PIN 초기화를 부탁해 주세요.' };
    var sh = sh_('students');
    sh.getRange(cur.row, 3).setNumberFormat('@').setValue(hashPin_(cur.v[0], pin));
    sh.getRange(cur.row, 5).setNumberFormat('@').setValue(now_());
    cdel_('c_stu');
    return { ok: true, name: cur.v[1] };
  });
}
/** PIN 확인 — 여러 번 틀리면 10분 동안 막아요 */
function stuAuth_(sid, pin) {
  sid = String(sid || '').trim(); pin = String(pin || '');
  var cache = CacheService.getScriptCache(), ck = 'bad_' + sid;
  var bad = Number(cache.get(ck)) || 0;
  if (bad >= MAX_FAIL) throw new Error('PIN을 여러 번 틀려서 잠시 막았어요. 10분 뒤에 다시 해 보거나 담임선생님께 PIN 초기화를 부탁해 주세요.');
  var st = stuRow_(sid) || stuRow_(sid, true);   // 못 찾으면 시트를 한 번 더 확인
  if (!st) throw new Error('명단에 없는 학번이에요.');
  if (!st.v[2]) { st = stuRow_(sid, true); if (!st || !st.v[2]) { var e = new Error('PIN을 먼저 만들어 주세요.'); throw e; } }
  if (st.v[2] !== hashPin_(sid, pin)) {
    var fr = stuRow_(sid, true);
    if (!fr || fr.v[2] !== hashPin_(sid, pin)) {
      cache.put(ck, String(bad + 1), 600);
      throw new Error('PIN이 맞지 않아요.' + (bad + 1 >= MAX_FAIL ? ' 잠시 뒤에 다시 해 주세요.' : ''));
    }
    st = fr;
  }
  if (bad) cache.remove(ck);
  return st;
}
function sLoad_(p) {
  var st = stuRow_(p.sid);
  if (st && !st.v[2]) st = stuRow_(p.sid, true);
  if (st && !st.v[2] && normName_(st.v[1]) === normName_(p.name || st.v[1])) return { ok: true, needPin: true, name: st.v[1] };
  st = stuAuth_(p.sid, p.pin);
  var sid = st.v[0];
  var items = itemsS_();
  var recs = rows_('records').filter(function (r) { return r[0] === sid; }).map(recObj_);
  return { ok: true, name: st.v[1], career: st.v[3], club: st.v[5] || '', className: getSetting_('학급명'), year: year_(), items: items, mine: ownedS_().filter(function (o) { return o.by === sid; }), records: recs, gasVer: GAS_VER };
}
function dataOf_(p) {   // 긴 글은 base64url(d64)로 와요 (주소 길이 줄이기). 예전 방식(data)도 그대로 받아요
  if (p.d64) {
    var s = Utilities.newBlob(Utilities.base64DecodeWebSafe(String(p.d64))).getDataAsString('UTF-8');
    return JSON.parse(s || '{}');
  }
  return JSON.parse(p.data || '{}');
}
function sSave_(p) {
  var st = stuAuth_(p.sid, p.pin), sid = st.v[0];
  var d = dataOf_(p);
  var iid0 = String(d.itemId);
  var byId = function (x) { return x.id === iid0; };
  var item = itemsS_().filter(byId)[0] || itemsS_(true).filter(byId)[0];
  if (!item) {   // 내가 직접 추가한 활동이면 그것으로 저장해요
    var ow = ownedS_().filter(byId)[0] || ownedS_(true).filter(byId)[0];
    if (ow && ow.by === sid) item = { id: ow.id, cat: ow.cat };
  }
  if (!item) throw new Error('없어진 항목이에요. 화면을 새로고침해 주세요.');
  if (item.cat === '동아리' && st.v[5] !== item.id) throw new Error('내 동아리로 고른 항목만 기록할 수 있어요.');
  var n = (item.cat === '교과' || item.cat === '동아리') ? Math.max(1, Math.min(9, parseInt(d.n, 10) || 1)) : 1;
  var part = (d.part === 'yes' || d.part === 'no') ? d.part : '';
  var report = (d.report === 'done' || d.report === 'todo') ? d.report : '';
  var link = String(d.link || '').trim();
  if (link.length > 300) throw new Error('링크·경로는 300자 이내로 적어 주세요.');   // 주소(https://…)나 경로 글(예: 해성에듀 > 내 보고서) 모두 가능
  var topic = cut_(d.topic, 60), career = cut_(d.career, 150), summary = cut_(d.summary, MAX_SUM), deep = cut_(d.deep, 200);
  var atype = ATYPES.indexOf(d.atype) >= 0 ? d.atype : '', rterm = (d.rterm === '1학기' || d.rterm === '2학기') ? d.rterm : '', ref = cut_(d.ref, 200);
  return lock_(function () {
    var sh = sh_('records'), idx = recIdx_(sh, sid, item.id, n);
    var memo = idx >= 0 ? str_(sh.getRange(idx + 2, 12).getValue()) : '';
    var star = idx >= 0 && part === 'yes' ? str_(sh.getRange(idx + 2, 16).getValue()) : '';   // ⭐ 표시는 그대로 지켜요 (참여 안 함으로 바꾸면 풀려요)
    if (star !== '1' && star !== '2') star = '';
    var at = now_();
    var ex = idx >= 0 ? sh.getRange(idx + 2, 18, 1, 8).getValues()[0].map(str_) : ['', '', '', '', '', '', '', ''];   // 반영·질문 칸은 그대로 지켜요 (writeRow_가 1~17칸만 쓰기 때문)
    writeRow_(sh, idx >= 0 ? idx + 2 : sh.getLastRow() + 1, [sid, item.id, String(n), part, report, link, topic, career, summary, at, '', memo, atype, rterm, ref, star, part === 'yes' ? deep : '']);   // 학생이 고치면 교사확인은 풀려요 (📌 눈여겨봄 칸은 writeRow_가 1~17칸만 써서 그대로 지켜져요)
    if (idx >= 0 && part !== 'yes' && ex[7] === 'Y') { sh.getRange(idx + 2, 25).setNumberFormat('@').setValue(''); ex[7] = ''; }   // 참여 안 함으로 바꾸면 📌도 풀려요
    return { ok: true, rec: { sid: sid, iid: item.id, n: n, part: part, report: report, link: link, topic: topic, career: career, summary: summary, at: at, tchk: false, tmemo: memo, atype: atype, rterm: rterm, ref: ref, star: star, deep: part === 'yes' ? deep : '', ack: ex[0], ackAt: ex[1], q: ex[2], qAt: ex[3], qDone: ex[4], memoAt: ex[5], readAt: ex[6], pri: ex[7] === 'Y' } };
  });
}
/** 진로와 연결하기 좋은 활동 표시 — level '0' 없음 / '1' ⭐ / '2' 🌟 대표 (분류별로 ⭐ 최대 3개, 대표는 1개) */
function sStar_(p) {
  var st = stuAuth_(p.sid, p.pin), sid = st.v[0], iid = String(p.iid || ''), level = String(p.level || '0');
  if (level !== '0' && level !== '1' && level !== '2') throw new Error('표시가 올바르지 않아요.');
  var catOf = {};
  itemsS_().forEach(function (it) { catOf[it.id] = it.cat; });
  ownedS_().forEach(function (o) { if (o.by === sid) catOf[o.id] = o.cat; });
  var cat = catOf[iid];
  if (!cat) throw new Error('없어진 항목이에요. 화면을 새로고침해 주세요.');
  if (cat === '모르겠어요') throw new Error('분류를 먼저 자율 또는 진로로 바꿔 주세요.');
  if (cat !== '자율' && cat !== '진로') throw new Error('자율·진로 활동에서만 고를 수 있어요.');
  return lock_(function () {
    var sh = sh_('records'), data = rows_('records'), idx = findRec_(data, sid, iid, 1);
    if (idx < 0 || data[idx][3] !== 'yes') throw new Error('먼저 "참여함"으로 💾 저장한 활동에서만 고를 수 있어요.');
    var changed = [], cnt = 0, mains = [];
    data.forEach(function (r, i) {
      if (r[0] !== sid || catOf[r[1]] !== cat || i === idx) return;
      if (r[15] === '1' || r[15] === '2') { cnt++; if (r[15] === '2') mains.push(i); }
    });
    if (level !== '0' && cnt >= MAX_STAR) throw new Error(cat + ' 활동은 ⭐를 ' + MAX_STAR + '개까지 고를 수 있어요. 다른 ⭐를 먼저 풀어 주세요.');
    if (level === '2') mains.forEach(function (i) {   // 대표는 하나뿐이라 이전 대표는 ⭐로 내려가요
      sh.getRange(i + 2, 16).setNumberFormat('@').setValue('1'); changed.push({ iid: data[i][1], star: '1' });
    });
    sh.getRange(idx + 2, 16).setNumberFormat('@').setValue(level === '0' ? '' : level);
    changed.push({ iid: iid, star: level === '0' ? '' : level });
    return { ok: true, changed: changed };
  });
}
/** 학생이 놓친 활동을 직접 추가 (id가 있으면 분류만 바꿔요) */
function sAddItem_(p) {
  var st = stuAuth_(p.sid, p.pin), sid = st.v[0];
  var d = JSON.parse(p.data || '{}');
  var cat = String(d.cat || '');
  if (SCATS.indexOf(cat) < 0) throw new Error('분류는 자율·진로·모르겠어요 중에서 골라 주세요.');
  var id = String(d.id || '');
  return lock_(function () {
    var sh = sh_('items'), data = rows_('items'), idx = -1;
    if (id) {
      for (var i = 0; i < data.length; i++) if (data[i][0] === id) { idx = i; break; }
      if (idx < 0 || data[idx][15] !== sid) throw new Error('내가 추가한 활동만 고칠 수 있어요.');
      sh.getRange(idx + 2, 2).setNumberFormat('@').setValue(cat);
      cdel_('c_items_u');
      return { ok: true, item: { id: id, cat: cat, title: data[idx][2], by: sid } };
    }
    var title = cut_(d.title, 60);
    if (!title) throw new Error('활동 이름을 적어 주세요.');
    var key = normName_(title).toLowerCase(), cnt = 0;
    data.forEach(function (r) {
      if (!r[0]) return;
      if (r[15] === sid) { cnt++; if (normName_(r[2]).toLowerCase() === key) throw new Error('이미 내가 추가한 활동이에요.'); }
      else if (!r[15] && r[8] !== 'N' && r[1] !== '동아리' && normName_(r[2]).toLowerCase() === key) throw new Error('이미 목록에 있는 활동이에요. 자율·진로 목록에서 찾아보세요.');
    });
    if (cnt >= MAX_SADD) throw new Error('직접 추가는 ' + MAX_SADD + '개까지 할 수 있어요. 선생님께 말씀해 주세요.');
    var nid = 'U' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    writeRow_(sh, sh.getLastRow() + 1, [nid, cat, title, '', '직접링크', '', '', '0', '', '', '', '', '', '', '', sid]);
    cdel_('c_items_u');
    return { ok: true, item: { id: nid, cat: cat, title: title, by: sid } };
  });
}
/** 내가 추가한 활동 지우기 (적어 둔 기록도 함께 지워져요) */
function sDelItem_(p) {
  var st = stuAuth_(p.sid, p.pin), sid = st.v[0], id = String(p.id || '');
  return lock_(function () {
    var sh = sh_('items'), data = rows_('items'), found = false;
    for (var i = 0; i < data.length; i++) if (data[i][0] === id && data[i][15] === sid) { sh.deleteRow(i + 2); found = true; break; }
    if (!found) throw new Error('내가 추가한 활동만 지울 수 있어요.');
    delRecsOf_(id);
    cdel_('c_items_u');
    return { ok: true };
  });
}
/** 어떤 항목의 학생 기록을 모두 지워요 (위에서부터 지우면 줄 번호가 밀려서 아래부터) */
function delRecsOf_(iid) {
  var sh = sh_('records'), last = sh.getLastRow();
  if (last < 2) return 0;
  var d = sh.getRange(2, 2, last - 1, 1).getValues(), n = 0;
  for (var i = d.length - 1; i >= 0; i--) if (str_(d[i][0]) === iid) { sh.deleteRow(i + 2); n++; }
  return n;
}
function sDelete_(p) {
  var st = stuAuth_(p.sid, p.pin), sid = st.v[0], iid = String(p.iid || ''), n = parseInt(p.n, 10) || 1;
  return lock_(function () {
    var sh = sh_('records'), idx = recIdx_(sh, sid, iid, n);
    if (idx >= 0) sh.deleteRow(idx + 2);
    return { ok: true };
  });
}
/** 내 동아리 고르기 (학생당 1개 · 바꿔도 돼요 · 비우려면 빈 값) */
function sClub_(p) {
  var st = stuAuth_(p.sid, p.pin), cid = String(p.club || '');
  if (cid) {
    var byId = function (x) { return x.id === cid && x.cat === '동아리'; };
    if (!itemsS_().filter(byId)[0] && !itemsS_(true).filter(byId)[0]) throw new Error('없는 동아리예요. 화면을 새로고침해 주세요.');
  }
  return lock_(function () {
    sh_('students').getRange(stuRow_(st.v[0], true).row, 6).setNumberFormat('@').setValue(cid);
    cdel_('c_stu');
    return { ok: true, club: cid };
  });
}
function sCareer_(p) {
  var st = stuAuth_(p.sid, p.pin), career = cut_(p.career, 80);
  return lock_(function () {
    sh_('students').getRange(stuRow_(st.v[0], true).row, 4).setNumberFormat('@').setValue(career);
    cdel_('c_stu');
    return { ok: true, career: career };
  });
}

/* ---------- 담임용 ---------- */
function adminLoad_(p) {
  need_(p);
  var allIt = rows_('items').filter(function (r) { return r[0]; });
  var items = sortItems_(allIt.filter(function (r) { return !r[15]; }).map(itemObj_));
  var nm = {}; rows_('students').forEach(function (r) { nm[r[0]] = r[1]; });
  var sItems = allIt.filter(function (r) { return r[15]; }).map(function (r) { return { id: r[0], cat: r[1], title: r[2], by: r[15], byName: nm[r[15]] || '' }; });
  var students = rows_('students').filter(function (r) { return r[0]; }).map(function (r) { return { sid: r[0], name: r[1], hasPin: !!r[2], career: r[3], club: r[5] || '' }; });
  var records = rows_('records').filter(function (r) { return r[0]; }).map(recObj_);
  return { ok: true, role: 'admin', gasVer: GAS_VER, className: getSetting_('학급명'), year: year_(), grade: getSetting_('학년'), guide: guide_(), impLog: impLog_(), roster: roster_(), rchk: rchk_(), alias: ralias_(), rexc: rexc_(),
    items: items, sItems: sItems, students: students, records: records, installId: installId_() };
}
/** 불러온 파일 기록 (엑셀·붙여넣기로 등록한 묶음) — 설정 탭에 JSON으로 보관 */
function impLog_() {
  try { var a = JSON.parse(getSetting_('불러온파일') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; }
}
function saveImpLog_(p) {
  need_(p);
  var a = JSON.parse(p.data || '[]');
  if (!Array.isArray(a)) throw new Error('기록 형식이 올바르지 않아요.');
  var KINDS = ['items', 'club', 'tt', 'paste'];
  var out = a.slice(-20).map(function (x) {
    return { id: cut_(x.id, 20), name: cut_(x.name, 80), kind: KINDS.indexOf(x.kind) >= 0 ? x.kind : 'items', count: Number(x.count) || 0, at: cut_(x.at, 20),
      ids: (Array.isArray(x.ids) ? x.ids : []).slice(0, 80).map(function (i) { return cut_(i, 30); }) };
  });
  var s = JSON.stringify(out);
  while (s.length > 40000 && out.length > 1) { out.shift(); s = JSON.stringify(out); }
  return lock_(function () { setSetting_('불러온파일', s); return { ok: true }; });
}
/** 부서에서 받은 '참여 명단'(엑셀) — 항목별로 학번·이름·내용을 보관해요. 학생 기록과는 따로 저장돼요 */
function roster_() {
  return rows_('roster').filter(function (r) { return r[0] && r[1]; }).map(function (r) { return { iid: r[0], sid: r[1], name: r[2], src: r[3], txt: r[4], at: r[5], giv: r[6] || '', sv: r[7] || '' }; });
}
function rosterWrite_(keep) {
  var sh = sh_('roster'), last = sh.getLastRow(), n = SHEETS.roster.headers.length;
  if (last >= 2) sh.getRange(2, 1, last - 1, n).clearContent();
  if (keep.length) { ensureRows_(sh, keep.length + 1); sh.getRange(2, 1, keep.length, n).setNumberFormat('@').setValues(keep); }
}
/** 긴 글(제공 문구)은 주소에 다 못 실어서 gzip+base64로 줄여 보내요 (p.gz). 작은 요청은 예전처럼 p.data */
function dataStr_(p) {
  if (p.gz) return Utilities.ungzip(Utilities.newBlob(Utilities.base64DecodeWebSafe(String(p.gz)), 'application/x-gzip')).getDataAsString('UTF-8');
  return p.data || '{}';
}
/** data = {iid, src, rows:[[학번,이름,내용,제공문구],…], allow:[학번…]} — 같은 항목·같은 출처(파일)의 옛 명단은 새 것으로 바꿔요
 *  '명단에서 뺀 학생'(명단제외 탭)은 건너뛰어요. 선생님이 "다시 넣기"로 허락한 학번(allow)만 제외 기록을 지우고 다시 넣어요. */
function rosterSave_(p) {
  need_(p);
  var d = JSON.parse(dataStr_(p)), iid = cut_(d.iid, 30), src = cut_(d.src, 80), at = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  if (!iid) throw new Error('항목이 없어요.');
  var allow = {}; (Array.isArray(d.allow) ? d.allow : []).forEach(function (x) { allow[cut_(x, 12)] = 1; });
  var add = (Array.isArray(d.rows) ? d.rows : []).slice(0, 400).map(function (r) { return [iid, cut_(r[0], 12), cut_(r[1], 20), src, cut_(r[2], 160), at, cut_(r[3], 3000), cut_(r[4], 3000)]; }).filter(function (r) { return r[1]; });
  return lock_(function () {
    var ex = rows_('rexc').filter(function (r) { return r[0] && r[1]; }), exSet = {}, skipped = [], freed = {};
    ex.forEach(function (r) { if (r[0] === iid) exSet[r[1]] = 1; });
    add = add.filter(function (r) {
      if (!exSet[r[1]]) return true;
      if (allow[r[1]]) { freed[r[1]] = 1; return true; }
      skipped.push({ sid: r[1], name: r[2] }); return false;
    });
    var keep = rows_('roster').filter(function (r) { return r[0] && (d.append || !(r[0] === iid && r[3] === src)); });   // append: 한 번에 못 보낸 뒷부분은 이어 붙여요
    rosterWrite_(keep.concat(add));
    if (Object.keys(freed).length) rexcWrite_(ex.filter(function (r) { return !(r[0] === iid && freed[r[1]]); }));
    return { ok: true, count: add.length, skipped: skipped };
  });
}
/** data = {iid?, src?} — 출처(파일)나 항목 단위로 지워요 */
function rosterDel_(p) {
  need_(p);
  var d = JSON.parse(p.data || '{}'), iid = String(d.iid || ''), src = String(d.src || '');
  if (!iid && !src) throw new Error('지울 대상이 없어요.');
  return lock_(function () {
    var all = rows_('roster').filter(function (r) { return r[0]; });
    var keep = all.filter(function (r) { return !((!iid || r[0] === iid) && (!src || r[3] === src)); });
    rosterWrite_(keep);
    return { ok: true, removed: all.length - keep.length };
  });
}
/** 명단 대조에서 선생님이 '확인함'으로 표시하거나 메모를 남긴 것 — 명단 파일을 다시 올려도 유지돼요 */
function rchk_() {
  return rows_('rchk').filter(function (r) { return r[0] && r[1]; }).map(function (r) { return { iid: r[0], sid: r[1], chk: String(r[2]) === 'O', memo: r[3] || '', at: r[4] || '' }; });
}
function rchkWrite_(keep) {
  var sh = sh_('rchk'), last = sh.getLastRow(), n = SHEETS.rchk.headers.length;
  if (last >= 2) sh.getRange(2, 1, last - 1, n).clearContent();
  if (keep.length) { ensureRows_(sh, keep.length + 1); sh.getRange(2, 1, keep.length, n).setNumberFormat('@').setValues(keep); }
}
/** data = {iid, src, rows:[[학번, 학생 소감],…]} — 학생이 직접 쓴 소감(소감문·느낀 점)을 그 명단 줄에 붙여요. 교사 제공 문구와는 따로 보관해요 (v20) */
function rosterSv_(p) {
  need_(p);
  var d = JSON.parse(dataStr_(p)), iid = cut_(d.iid, 30), src = cut_(d.src, 80), more = !!d.more, m = {}, n = 0;   // more: 긴 소감은 몇 번에 나눠 와서 뒤에 이어 붙여요
  if (!iid) throw new Error('항목이 없어요.');
  (Array.isArray(d.rows) ? d.rows : []).slice(0, 400).forEach(function (r) { var k = cut_(r[0], 12); if (k) m[k] = String(r[1] === null || r[1] === undefined ? '' : r[1]).replace(/\r\n?/g, '\n').substring(0, 3000); });
  return lock_(function () {
    var all = rows_('roster').filter(function (r) { return r[0]; });
    all.forEach(function (r) { if (r[0] === iid && r[3] === src && m.hasOwnProperty(r[1])) { r[7] = more ? String(r[7] || '') + m[r[1]] : m[r[1]]; r[7] = String(r[7]).substring(0, 3000); n++; } });
    rosterWrite_(all);
    return { ok: true, count: n };
  });
}
/** data = {iid, sid, chk:true/false, memo} — 확인 표시와 메모를 학생·활동별로 저장해요 (둘 다 비면 지워요) */
function rosterChk_(p) {
  need_(p);
  var d = JSON.parse(p.data || '{}'), iid = cut_(d.iid, 30), sid = cut_(d.sid, 12), memo = cut_(d.memo, 300), chk = d.chk ? 'O' : '';
  if (!iid || !sid) throw new Error('대상이 없어요.');
  return lock_(function () {
    var keep = rows_('rchk').filter(function (r) { return r[0] && !(r[0] === iid && r[1] === sid); });
    if (chk || memo) keep.push([iid, sid, chk, memo, Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm')]);
    rchkWrite_(keep);
    return { ok: true };
  });
}
/** 명단 올릴 때 아듬샘이 확인해서 저장한 '이름 → 항목' 연결을 기억해 두었다가 다음 파일에서 자동으로 써요 */
function ralias_() {
  return rows_('ralias').filter(function (r) { return r[0] && r[1]; }).map(function (r) { return { k: r[0], iid: r[1], n: Number(r[2]) || 1 }; });
}
/** data = {pairs:[[키, 항목ID], ...]} — 같은 키가 있으면 항목을 최신으로 바꾸고 횟수를 올려요 (최대 400개, 오래된 것부터 정리) */
function rosterAlias_(p) {
  need_(p);
  var d = JSON.parse(dataStr_(p) || '{}'), pairs = (d.pairs || []).slice(0, 60);
  return lock_(function () {
    var cur = rows_('ralias').filter(function (r) { return r[0] && r[1]; }), now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
    pairs.forEach(function (q) {
      var k = cut_(q[0], 80), iid = cut_(q[1], 30); if (!k || !iid) return;
      var hit = null; cur.forEach(function (r) { if (r[0] === k) hit = r; });
      if (hit) { hit[1] = iid; hit[2] = (Number(hit[2]) || 1) + 1; hit[3] = now; } else cur.push([k, iid, 1, now]);
    });
    if (cur.length > 400) cur = cur.slice(cur.length - 400);
    var sh = sh_('ralias'), last = sh.getLastRow(), n = SHEETS.ralias.headers.length;
    if (last >= 2) sh.getRange(2, 1, last - 1, n).clearContent();
    if (cur.length) { ensureRows_(sh, cur.length + 1); sh.getRange(2, 1, cur.length, n).setNumberFormat('@').setValues(cur); }
    return { ok: true, count: cur.length };
  });
}
/** 명단에서 뺀 학생 — 이유와 함께 '명단제외' 탭에 남겨 둬요 (명단 파일을 다시 올려도 다시 들어오지 않게). 내용·제공 문구도 같이 보관해서 되돌릴 수 있어요 */
function rexc_() {
  return rows_('rexc').filter(function (r) { return r[0] && r[1]; }).map(function (r) { return { iid: r[0], sid: r[1], name: r[2], why: r[3], memo: r[4], at: r[5], src: r[6], txt: r[7], sv: r[9] || '' }; });
}
function rexcWrite_(keep) {
  var sh = sh_('rexc'), last = sh.getLastRow(), n = SHEETS.rexc.headers.length;
  if (last >= 2) sh.getRange(2, 1, last - 1, n).clearContent();
  if (keep.length) { ensureRows_(sh, keep.length + 1); sh.getRange(2, 1, keep.length, n).setNumberFormat('@').setValues(keep); }
}
/** data = {iid, items:[{sid, why, memo}]} — 그 활동의 명단에서 학생을 빼요 (why가 비어도 돼요). 같은 학생이 여러 파일에 있어도 모두 빼요 */
function rosterExc_(p) {
  need_(p);
  var d = JSON.parse(p.data || '{}'), iid = cut_(d.iid, 30), list = Array.isArray(d.items) ? d.items.slice(0, 60) : [];
  if (!iid || !list.length) throw new Error('뺄 학생이 없어요.');
  return lock_(function () {
    var all = rows_('roster').filter(function (r) { return r[0]; }), ex = rows_('rexc').filter(function (r) { return r[0] && r[1]; });
    var at = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'), done = 0, gone = {};
    list.forEach(function (q) {
      var sid = cut_(q.sid, 12); if (!sid) return;
      var hit = all.filter(function (r) { return r[0] === iid && r[1] === sid; });
      if (!hit.length) return;
      var srcs = [], txt = '', giv = '', sv = '';
      hit.forEach(function (r) { if (srcs.indexOf(r[3]) < 0) srcs.push(r[3]); if (!txt) txt = r[4]; if (!giv) giv = r[6]; if (!sv) sv = r[7]; });
      ex = ex.filter(function (r) { return !(r[0] === iid && r[1] === sid); });
      ex.push([iid, sid, hit[0][2], cut_(q.why, 20), cut_(q.memo, 100), at, cut_(srcs.join(', '), 160), txt, giv, sv]);
      gone[sid] = 1; done++;
    });
    if (!done) throw new Error('명단에서 해당 학생을 찾지 못했어요. 화면을 새로고침해 주세요.');
    rosterWrite_(all.filter(function (r) { return !(r[0] === iid && gone[r[1]]); }));
    rexcWrite_(ex);
    return { ok: true, count: done };
  });
}
/** data = {iid, sids:[…]} — 뺀 학생을 명단으로 되돌려요 (보관해 둔 내용·제공 문구까지 그대로) */
function rosterExcBack_(p) {
  need_(p);
  var d = JSON.parse(p.data || '{}'), iid = cut_(d.iid, 30), sids = (Array.isArray(d.sids) ? d.sids : []).slice(0, 60).map(function (x) { return cut_(x, 12); });
  if (!iid || !sids.length) throw new Error('되돌릴 학생이 없어요.');
  return lock_(function () {
    var ex = rows_('rexc').filter(function (r) { return r[0] && r[1]; }), all = rows_('roster').filter(function (r) { return r[0]; });
    var at = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), back = [], left = [];
    ex.forEach(function (r) {
      if (r[0] === iid && sids.indexOf(r[1]) >= 0) { if (!all.some(function (a) { return a[0] === iid && a[1] === r[1]; })) back.push([iid, r[1], r[2], r[6].split(', ')[0] || '', r[7], at, r[8], r[9] || '']); }
      else left.push(r);
    });
    rosterWrite_(all.concat(back));
    rexcWrite_(left);
    return { ok: true, count: back.length };
  });
}
/** data = {iid, sids:[…]} — 제외 기록만 지워요 (명단으로 되돌리지는 않아요. 다음에 명단을 올리면 다시 들어와요) */
function rosterExcDel_(p) {
  need_(p);
  var d = JSON.parse(p.data || '{}'), iid = cut_(d.iid, 30), sids = (Array.isArray(d.sids) ? d.sids : []).slice(0, 60).map(function (x) { return cut_(x, 12); });
  if (!iid || !sids.length) throw new Error('지울 대상이 없어요.');
  return lock_(function () {
    var ex = rows_('rexc').filter(function (r) { return r[0] && r[1]; });
    var left = ex.filter(function (r) { return !(r[0] === iid && sids.indexOf(r[1]) >= 0); });
    rexcWrite_(left);
    return { ok: true, count: ex.length - left.length };
  });
}
/** 마지막으로 항목을 불러오거나 갱신한 기록 — 관리자 화면에 '마지막 불러오기·갱신' 시각으로 보여요 */
function syncGet_(p) { need_(p); return { ok: true, log: getSetting_('항목갱신기록') }; }
function syncSave_(p) {
  need_(p);
  var s = String(p.data || '').substring(0, 400);
  return lock_(function () { setSetting_('항목갱신기록', s); return { ok: true }; });
}
var GUIDE_KEYS = ['공통', '자율', '진로', '행발'];
function guide_() {
  var g = {};
  GUIDE_KEYS.forEach(function (k) { g[k] = getSetting_('기재지침_' + k); });
  return g;
}
/** 영역별 기재 지침 (교사만 봐요) */
function saveGuide_(p) {
  need_(p);
  var k = String(p.key || ''), text = cut_(p.text, 500);
  if (GUIDE_KEYS.indexOf(k) < 0) throw new Error('지침 종류가 올바르지 않아요.');
  return lock_(function () { setSetting_('기재지침_' + k, text); return { ok: true }; });
}
function cleanItem_(it) {
  var cat = String(it.cat || '');
  if (CATS.indexOf(cat) < 0) throw new Error('분류는 자율·진로·교과·동아리 중에서 골라 주세요.');
  var title = cut_(it.title, 60);
  if (!title) throw new Error('항목명이 비어 있어요.');
  var rtype = RTYPES.indexOf(it.rtype) >= 0 ? it.rtype : '없음';
  var url = String(it.url || '').trim();
  if (url && !okUrl_(url)) throw new Error('"' + title + '"의 링크는 https://로 시작하는 300자 이내 주소여야 해요.');
  var term = (it.term === '1학기' || it.term === '2학기') ? it.term : '';
  var due = /^\d{4}-\d{2}-\d{2}$/.test(String(it.due || '')) ? String(it.due) : '';   // 마감일(선택)
  var dest = (it.dest === '자율' || it.dest === '진로' || it.dest === '행발') ? it.dest : '';
  return { cat: cat, title: title, note: cut_(it.note, 300), rtype: rtype, url: url, prov: it.prov ? 'Y' : '', on: it.on === false ? 'N' : '',
    tnote: cut_(it.tnote, 300), give: it.give ? 'Y' : '', term: term, dest: dest, chk: it.chk ? 'Y' : '', due: due };
}
function maxOrder_(data) {
  var m = 0;
  data.forEach(function (r) { m = Math.max(m, Number(r[7]) || 0); });
  return m;
}
function saveItem_(p) {
  need_(p);
  var it = JSON.parse(p.data || '{}'), c = cleanItem_(it);
  return lock_(function () {
    var sh = sh_('items'), data = rows_('items'), idx = -1, id = String(it.id || '');
    if (id) for (var i = 0; i < data.length; i++) if (data[i][0] === id) { idx = i; break; }
    if (id && idx < 0) throw new Error('수정할 항목을 찾지 못했어요.');
    if (idx < 0) id = 'I' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
    var order = idx >= 0 ? (Number(data[idx][7]) || 0) : maxOrder_(data) + 1;
    writeRow_(sh, idx >= 0 ? idx + 2 : sh.getLastRow() + 1, [id, c.cat, c.title, c.note, c.rtype, c.url, c.prov, String(order), c.on, c.tnote, c.give, c.term, c.dest, c.chk, c.due]);
    cdel_('c_items_s');
    return { ok: true, id: id };
  });
}
/** 엑셀·붙여넣기로 한꺼번에 — mode: append(추가) / replace(처음 묶음에서 기존 항목을 모두 지움) / replaceCat(한 분류만 지움) */
function saveItems_(p) {
  need_(p);
  var d = JSON.parse(p.data || '{}'), list = d.items || [];
  if (!Array.isArray(list) || list.length > 20) throw new Error('한 번에 20개까지만 올릴 수 있어요.');
  var cleaned = list.map(cleanItem_);
  return lock_(function () {
    var sh = sh_('items');
    if (d.mode === 'replace') {
      var allr = rows_('items');   // 학생이 직접 추가한 활동(추가한학생 칸이 있는 줄)은 남겨 둬요
      for (var q0 = allr.length - 1; q0 >= 0; q0--) if (!allr[q0][15]) sh.deleteRow(q0 + 2);
    } else if (d.mode === 'replaceCat') {   // 한 분류(예: 동아리)의 항목만 지우고 새로 넣기
      var cc = String(d.cat || '');
      if (CATS.indexOf(cc) < 0) throw new Error('분류가 올바르지 않아요.');
      var all = rows_('items');
      for (var q = all.length - 1; q >= 0; q--) if (all[q][1] === cc && !all[q][15]) sh.deleteRow(q + 2);
    }
    var data = rows_('items'), order = maxOrder_(data), rows = [], ids = [];
    cleaned.forEach(function (c, i) {
      var want = String((list[i] && list[i].id) || ''), idx = -1;
      if (want) for (var k = 0; k < data.length; k++) if (data[k][0] === want) { idx = k; break; }
      if (idx >= 0) {   // 이미 있는 항목은 새 내용으로 고쳐요 (ID·순서·보임 여부 그대로 → 학생 기록이 이어져요)
        writeRow_(sh, idx + 2, [want, c.cat, c.title, c.note, c.rtype, c.url, c.prov, String(Number(data[idx][7]) || 0), data[idx][8] === 'N' ? 'N' : '', c.tnote, c.give, c.term, c.dest, c.chk, c.due]);
        ids.push(want); return;
      }
      var nid = 'I' + Date.now().toString(36) + i + Math.floor(Math.random() * 1296).toString(36);
      ids.push(nid);
      rows.push([nid, c.cat, c.title, c.note, c.rtype, c.url, c.prov, String(++order), c.on, c.tnote, c.give, c.term, c.dest, c.chk, c.due]);
    });
    if (rows.length) {
      ensureRows_(sh, sh.getLastRow() + rows.length);
      sh.getRange(sh.getLastRow() + 1, 1, rows.length, 15).setNumberFormat('@').setValues(rows);
    }
    cdel_('c_items_s');
    return { ok: true, count: ids.length, ids: ids };
  });
}
/** 항목 여러 개를 한 번에 지우기 (불러온 파일 삭제용) */
function deleteItems_(p) {
  need_(p);
  var ids = JSON.parse(p.ids || '[]');
  if (!Array.isArray(ids) || ids.length > 200) throw new Error('한 번에 200개까지만 지울 수 있어요.');
  var set = {}; ids.forEach(function (x) { set[String(x)] = 1; });
  return lock_(function () {
    var sh = sh_('items'), data = rows_('items'), n = 0;
    for (var i = data.length - 1; i >= 0; i--) if (set[data[i][0]]) { sh.deleteRow(i + 2); n++; }
    cdel_('c_items_s');
    return { ok: true, count: n };
  });
}
function deleteItem_(p) {
  need_(p);
  var id = String(p.id || '');
  return lock_(function () {
    var data = rows_('items');
    for (var i = 0; i < data.length; i++) if (data[i][0] === id) { sh_('items').deleteRow(i + 2); cdel_('c_items_s'); return { ok: true }; }
    throw new Error('삭제할 항목을 찾지 못했어요.');
  });
}
/** 학생이 추가한 활동을 정식 항목으로 올리기 — ID가 그대로라 학생이 적어 둔 기록이 이어져요 */
function promoteSItem_(p) {
  need_(p);
  var id = String(p.id || ''), cat = String(p.cat || '');
  if (cat !== '자율' && cat !== '진로' && cat !== '교과') throw new Error('분류는 자율·진로·교과 중에서 골라 주세요.');
  return lock_(function () {
    var sh = sh_('items'), data = rows_('items'), idx = -1;
    for (var i = 0; i < data.length; i++) if (data[i][0] === id && data[i][15]) { idx = i; break; }
    if (idx < 0) throw new Error('학생이 추가한 활동을 찾지 못했어요. 화면을 새로고침해 주세요.');
    var title = cut_(p.title, 60) || data[idx][2];
    writeRow_(sh, idx + 2, [id, cat, title, '', '없음', '', '', String(maxOrder_(data) + 1), '', '', '', '', '', '', '', '']);
    cdel_('c_items_s'); cdel_('c_items_u');
    return { ok: true, id: id };
  });
}
/** 학생이 추가한 활동의 기록을 같은 이름의 정식 항목으로 옮기고 학생 항목은 지우기 */
function mergeSItem_(p) {
  need_(p);
  var id = String(p.id || ''), target = String(p.target || '');
  return lock_(function () {
    var ish = sh_('items'), items = rows_('items'), si = -1, tg = null;
    for (var i = 0; i < items.length; i++) {
      if (items[i][0] === id && items[i][15]) si = i;
      if (items[i][0] === target && !items[i][15]) tg = items[i];
    }
    if (si < 0) throw new Error('학생이 추가한 활동을 찾지 못했어요. 화면을 새로고침해 주세요.');
    if (!tg) throw new Error('합칠 정식 항목을 찾지 못했어요.');
    if (tg[1] === '동아리') throw new Error('동아리 항목에는 합칠 수 없어요.');
    var rsh = sh_('records'), recs = rows_('records'), moved = 0, skipped = 0, multi = tg[1] === '교과';
    for (var k = 0; k < recs.length; k++) {
      if (recs[k][1] !== id) continue;
      var sid = recs[k][0], n = 1;
      if (multi) {
        var used = {}; recs.forEach(function (r) { if (r[0] === sid && r[1] === target) used[Number(r[2]) || 1] = 1; });
        n = 0; for (var q = 1; q <= 9; q++) if (!used[q]) { n = q; break; }
      } else if (findRec_(recs, sid, target, 1) >= 0) n = 0;
      if (!n) { skipped++; continue; }
      rsh.getRange(k + 2, 2, 1, 2).setNumberFormat('@').setValues([[target, String(n)]]);
      recs[k][1] = target; recs[k][2] = String(n); moved++;
    }
    var left = recs.filter(function (r) { return r[1] === id; }).length;
    if (!left) ish.deleteRow(si + 2);   // 못 옮긴 기록이 남아 있으면 학생 항목을 남겨 둬요 (기록이 사라지지 않게)
    cdel_('c_items_u');
    return { ok: true, moved: moved, skipped: skipped, removed: !left };
  });
}
/** 학생이 추가한 활동 지우기 (그 학생의 기록도 함께) */
function delSItem_(p) {
  need_(p);
  var id = String(p.id || '');
  return lock_(function () {
    var sh = sh_('items'), data = rows_('items');
    for (var i = 0; i < data.length; i++) if (data[i][0] === id && data[i][15]) {
      sh.deleteRow(i + 2); var n = delRecsOf_(id); cdel_('c_items_u');
      return { ok: true, records: n };
    }
    throw new Error('학생이 추가한 활동을 찾지 못했어요.');
  });
}
function reorderItems_(p) {
  need_(p);
  var list = JSON.parse(p.data || '[]');
  if (!Array.isArray(list) || list.length > 100) throw new Error('순서 정보가 올바르지 않아요.');
  return lock_(function () {
    var sh = sh_('items'), data = rows_('items');
    list.forEach(function (o) {
      for (var i = 0; i < data.length; i++) if (data[i][0] === String(o.id)) { sh.getRange(i + 2, 8).setNumberFormat('@').setValue(String(parseInt(o.order, 10) || 0)); break; }
    });
    cdel_('c_items_s');
    return { ok: true };
  });
}
/** 명단 저장 — 이미 있는 학생의 PIN·진로희망은 그대로 지켜요 */
function saveStudents_(p) {
  need_(p);
  var list = JSON.parse(p.data || '[]');
  if (!Array.isArray(list) || list.length > 60) throw new Error('명단은 60명까지 저장할 수 있어요.');
  return lock_(function () {
    var sh = sh_('students'), old = {};
    rows_('students').forEach(function (r) { old[r[0]] = r; });
    var vals = list.map(function (s) {
      var sid = cut_(s.sid, 10), o = old[sid] || [];
      return [sid, cut_(s.name, 20), o[2] || '', o[3] || '', o[4] || '', o[5] || ''];
    });
    var last = sh.getLastRow();
    if (last >= 2) sh.getRange(2, 1, last - 1, 6).clearContent();
    if (vals.length) { ensureRows_(sh, vals.length + 1); sh.getRange(2, 1, vals.length, 6).setNumberFormat('@').setValues(vals); }
    cdel_('c_stu');
    return { ok: true, count: vals.length };
  });
}
function resetPin_(p) {
  need_(p);
  var sid = String(p.sid || '').trim();
  return lock_(function () {
    var st = stuRow_(sid, true);
    if (!st) throw new Error('학생을 찾지 못했어요.');
    sh_('students').getRange(st.row, 3, 1, 3).setNumberFormat('@').setValues([['', st.v[3], '']]);
    cdel_('c_stu');
    CacheService.getScriptCache().remove('bad_' + sid);
    return { ok: true };
  });
}
function saveSettings_(p) {
  need_(p);
  var s = JSON.parse(p.data || '{}');
  return lock_(function () {
    if (s.year !== undefined) setSetting_('학년도', cut_(s.year, 4));
    if (s.className !== undefined) setSetting_('학급명', cut_(s.className, 30));
    if (s.grade !== undefined) setSetting_('학년', /^[123]$/.test(String(s.grade)) ? String(s.grade) : '');
    if (s.newPw) {
      if (String(s.newPw) === DEFAULT_PW) throw new Error('초기 비밀번호와 다른 비밀번호로 정해 주세요.');
      if (String(s.newPw).length < 4) throw new Error('비밀번호는 4자 이상으로 정해 주세요.');
      setSetting_('관리자비번', s.newPw);
    }
    return { ok: true };
  });
}
/** 담임 점검: 확인 표시 + 한마디 */
/** 학생: 한마디를 열어 봤어요(seen) / '반영했어요'(ack) / 선생님께 한 줄 질문(q) */
function sAck_(p) {
  var st = stuAuth_(p.sid, p.pin), sid = st.v[0], iid = String(p.iid || ''), n = parseInt(p.n, 10) || 1;
  var q = cut_(p.q, MAX_Q), ack = p.ack === '1', seen = p.seen === '1';
  if (!ack && !q && !seen) throw new Error('보낼 내용이 없어요.');
  return lock_(function () {
    var sh = sh_('records'), idx = recIdx_(sh, sid, iid, n);
    if (idx < 0) throw new Error('기록을 찾지 못했어요. 먼저 저장하거나 화면을 새로고침해 주세요.');
    var row = idx + 2, cur = sh.getRange(row, 1, 1, 25).getValues()[0].map(str_), at = now_(), ch = false;
    if (ack){ if (!cur[11]) throw new Error('선생님 한마디가 아직 없어요.'); cur[17] = cur[11]; cur[18] = at; ch = true; }
    if ((ack || seen) && cur[11] && !cur[23]){ cur[23] = at; ch = true; }   // 처음 열어 본 시각 (새 한마디가 오면 다시 비워져요)
    if (q){ cur[19] = q; cur[20] = at; ch = true; }
    if (ch) sh.getRange(row, 18, 1, 7).setNumberFormat('@').setValues([[cur[17], cur[18], cur[19], cur[20], cur[21], cur[22], cur[23]]]);
    return { ok: true, rec: recObj_(cur) };
  });
}
function tReview_(p) {
  need_(p);
  var sid = String(p.sid || '').trim(), iid = String(p.iid || ''), n = String(parseInt(p.n, 10) || 1);
  var chk = p.chk === '1' ? 'Y' : '', memo = cut_(p.memo, 200), hasPri = p.pri !== undefined, pri = p.pri === '1' ? 'Y' : '';   // pri를 안 보내면 📌은 건드리지 않아요
  if (!stuRow_(sid)) throw new Error('학생을 찾지 못했어요.');
  return lock_(function () {
    var sh = sh_('records'), data = rows_('records'), idx = findRec_(data, sid, iid, n), at = now_();
    if (idx < 0) {
      var nr = [sid, iid, n, '', '', '', '', '', '', at, chk, memo]; while (nr.length < 22) nr.push(''); nr.push(memo ? at : ''); nr.push('');
      writeRow_(sh, sh.getLastRow() + 1, nr);
    } else {
      var prev = str_(sh.getRange(idx + 2, 12).getValue());
      sh.getRange(idx + 2, 11, 1, 2).setNumberFormat('@').setValues([[chk, memo]]);
      if (hasPri) sh.getRange(idx + 2, 25).setNumberFormat('@').setValue(str_(sh.getRange(idx + 2, 4).getValue()) === 'yes' ? pri : '');   // 학생이 참여한 기록에만 📌
      var qa = str_(sh.getRange(idx + 2, 21).getValue());   // 선생님이 저장하면 학생 질문은 '확인함'으로 처리
      if (qa) sh.getRange(idx + 2, 22).setNumberFormat('@').setValue(qa);
      if (memo !== prev) sh.getRange(idx + 2, 23, 1, 2).setNumberFormat('@').setValues([[memo ? at : '', '']]);   // 새 한마디: 보낸 시각 기록, 읽음은 처음부터
    }
    return { ok: true };
  });
}
/** 📌 선생님이 눈여겨본 활동 — 여러 기록에 한 번에 켜거나 꺼요. list = [[학번, 항목ID, 번호, '1'|'']...] (참여한 기록에만, 한마디·확인은 그대로) */
function tPri_(p) {
  need_(p);
  var list; try { list = JSON.parse(String(p.list || '[]')); } catch (e) { throw new Error('요청이 올바르지 않아요.'); }
  if (!list.length) throw new Error('표시할 기록이 없어요.');
  if (list.length > 100) throw new Error('한 번에 100개까지만 바꿀 수 있어요.');
  return lock_(function () {
    var sh = sh_('records'), data = rows_('records'), n = 0;
    list.forEach(function (x) {
      var idx = findRec_(data, String(x[0]), String(x[1]), String(parseInt(x[2], 10) || 1));
      if (idx < 0 || data[idx][3] !== 'yes') return;
      var v = x[3] === '1' ? 'Y' : '';
      if ((data[idx][24] || '') === v) return;
      sh.getRange(idx + 2, 25).setNumberFormat('@').setValue(v); data[idx][24] = v; n++;
    });
    return { ok: true, n: n };
  });
}
/** 학년도 초기화: 학생 기록만 지워요 (항목·명단은 그대로, 지우기 전에 백업 탭을 만들어요) */
function yearReset_(p) {
  need_(p);
  return lock_(function () {
    var sh = sh_('records'), last = sh.getLastRow(), bk = '';
    var rsh = sh_('roster');   // [추가 12-18] 참여명단(부서 교사 문구·학생 소감)도 아래에서 비우니까, 먼저 '명단백업_날짜' 탭으로 통째로 복사해 둬요
    if (rsh.getLastRow() >= 2) rsh.copyTo(SpreadsheetApp.getActiveSpreadsheet()).setName('명단백업_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmm'));
    if (last >= 2) {
      // 지우기 전에 '기록백업_날짜' 탭으로 통째로 복사해 둬요 (되돌릴 때 쓰세요)
      bk = '기록백업_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmm');
      sh.copyTo(SpreadsheetApp.getActiveSpreadsheet()).setName(bk);
      sh.deleteRows(2, last - 1);
    }
    var ssh = sh_('students'), sl = ssh.getLastRow();
    if (sl >= 2) ssh.getRange(2, 6, sl - 1, 1).clearContent();   // 새 학년도엔 동아리를 다시 고르게 해요
    var ish = sh_('items'), idata = rows_('items');   // 학생이 직접 추가했던 활동도 정리해요 (기록과 함께 백업 탭·백업 파일에 남아 있어요)
    for (var qi = idata.length - 1; qi >= 0; qi--) if (idata[qi][15]) ish.deleteRow(qi + 2);
    rchkWrite_([]);
    rosterWrite_([]);   // 참여 명단도 그 해 것이라 새 학년도엔 비워요
    rexcWrite_([]);     // 명단에서 뺀 학생 기록도 함께 비워요
    cdel_('c_items_u'); cdel_('c_items_s');
    cdel_('c_stu');
    return { ok: true, count: Math.max(0, last - 1), backup: bk };
  });
}
