/**
 * 오답 노트 GAS 백엔드 — Made by Cheon_R
 * 모든 요청은 doPost(JSON)로 받아요. 학생 PIN과 사진이 주소에 남지 않게 하려고요.
 * 사진은 구글 드라이브 폴더에 저장하고 공유하지 않아요. 앱은 이 코드를 거쳐서만 사진을 봐요.
 * 처음 한 번: 편집기에서 [처음설정]을 실행해 권한을 허용한 뒤 배포해요.
 * 재배포는 반드시 [배포 관리] → [수정] → 새 버전 (새 배포 금지)
 */
var GAS_VER = 1;
var TZ = 'Asia/Seoul';
var DEFAULT_PW = 'wrongnote';          // 초기 비밀번호. 첫 로그인 때 바꿔야만 쓸 수 있어요
var MAX_FAIL = 5, MAX_ADMIN_FAIL = 8;  // 틀리면 10분 동안 막는 횟수 (학생 / 선생님)
var IMG_MAX = 6 * 1024 * 1024;         // 사진 한 장 최대 크기
var IMG_ALL = 1500;                    // 학생 한 명이 올릴 수 있는 전체 사진 수
var NOTE_ALL = 500;                    // 학생 한 명이 담을 수 있는 오답 수
var GAP = [3, 7, 21];                  // 맞힌 뒤 다시 보여 주는 간격(일). 세 번 다 맞히면 졸업

var SHEETS = {
  settings: { name: '설정', headers: ['항목', '값'] },
  students: { name: '학생명단', headers: ['학번', '이름', '반', 'PIN', 'PIN설정시각'] },
  hw: { name: '숙제', headers: ['숙제ID', '과목', '단원', '문항수', '마감일', '대상반', '안내', '사용', '만든시각'] },
  notes: { name: '노트', headers: ['노트ID', '학번', '숙제ID', '과목', '단원', '소단원', '출처', '문제사진', '개념부족', '계산실수', '문제해석', '시간부족', '틀린이유', '개념글', '개념손글씨', '개념사진', '풀이글', '풀이손글씨', '풀이사진', '결과', '만든시각', '수정시각', '완료시각', '도장', '한마디', '확인시각', '다시풀날', '다시푼단계'] },
  imgs: { name: '사진', headers: ['파일ID', '학번', '노트ID', '크기', '올린시각'] },
  log: { name: '다시풀기기록', headers: ['노트ID', '학번', '단계', '결과', '시각'] }
};
// 노트 탭의 열 이름 (headers와 같은 순서)
var NK = ['id', 'sid', 'hid', 'subj', 'unit', 'sec', 'src', 'img', 'c1', 'c2', 'c3', 'c4', 'why', 'ct', 'ci', 'cp', 'rt', 'ri', 'rp', 'res', 'at0', 'at', 'doneAt', 'stamp', 'say', 'sayAt', 'rvDue', 'rvN'];
var IMG_KEYS = ['img', 'ci', 'cp', 'ri', 'rp'];
var LIMIT = { subj: 30, unit: 40, sec: 60, src: 80, why: 1000, ct: 3000, rt: 3000 };

/** 편집기에서 한 번 실행: 시트·드라이브 권한 허용 + 탭과 사진 폴더 만들기 */
function 처음설정() {
  setupSheets_();
  installId_();
  var f = root_();
  if (f.getSharingAccess() !== DriveApp.Access.PRIVATE || f.getEditors().length || f.getViewers().length)
    throw new Error('사진 폴더가 다른 사람과 공유돼 있어요. 학생 사진이 보일 수 있으니 공유를 풀어 주세요.');
  Logger.log('준비됐어요. 사진 폴더: ' + f.getName());
}

/* ---------- 진입점 ---------- */
function doGet() { return out_({ ok: true, app: '오답 노트', gasVer: GAS_VER }); }
function doPost(e) {
  var o;
  try {
    var p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    setup_();
    o = route_(p);
  } catch (err) {
    var m = String(err && err.message || err);
    o = m === 'BUSY' ? { ok: false, busy: true, error: '지금 접속이 많아서 잠깐 밀렸어요. 잠시 뒤에 다시 해 주세요.' } : { ok: false, error: m };
  }
  return out_(o);
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function route_(p) {
  switch (p.action) {
    case 'ping': return { ok: true, gasVer: GAS_VER };
    case 'sCheck': return sCheck_(p);
    case 'sSetPin': return sSetPin_(p);
    case 'sLoad': return sLoad_(p);
    case 'sImg': return sImg_(p);
    case 'sSave': return sSave_(p);
    case 'sDel': return sDel_(p);
    case 'sReview': return sReview_(p);
    case 'img': return img_(p);
    case 'tLogin': return tLogin_(p);
    case 'tPw': return tPw_(p);
    case 'tLoad': return tLoad_(p);
    case 'tNotes': return tNotes_(p);
    case 'tMark': return tMark_(p);
    case 'tHwSave': return tHwSave_(p);
    case 'tHwDel': return tHwDel_(p);
    case 'tRoster': return tRoster_(p);
    case 'tPin': return tPin_(p);
    case 'tStuDel': return tStuDel_(p);
  }
  throw new Error('알 수 없는 요청이에요.');
}

/* ---------- 준비 · 공통 ---------- */
function setup_() {
  var c = CacheService.getScriptCache(), k = 'setup:' + GAS_VER;
  if (c.get(k)) return;
  setupSheets_();
  c.put(k, '1', 21600);
}
function setupSheets_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(SHEETS).forEach(function (k) {
    var d = SHEETS[k], sh = ss.getSheetByName(d.name), w = d.headers.length;
    if (sh && sh.getLastRow() > 0) return;   // 만들다 멈춘 빈 탭은 이어서 채워요
    if (!sh) sh = ss.insertSheet(d.name);
    if (sh.getMaxColumns() < w) sh.insertColumnsAfter(sh.getMaxColumns(), w - sh.getMaxColumns());   // 새 탭은 26칸뿐이라 노트 탭은 늘려야 해요
    sh.getRange(1, 1, sh.getMaxRows(), w).setNumberFormat('@');   // 학번·날짜가 저절로 바뀌지 않게
    sh.getRange(1, 1, 1, d.headers.length).setValues([d.headers]).setFontWeight('bold');
    sh.setFrozenRows(1);
    if (k === 'settings') sh.getRange(2, 1, 1, 2).setValues([['관리자비번', DEFAULT_PW]]);
  });
}
/** 탭 머리글이 지워졌을 때 편집기에서 실행 */
function 헤더복구() {
  setupSheets_();
  Object.keys(SHEETS).forEach(function (k) { var d = SHEETS[k]; sh_(k).getRange(1, 1, 1, d.headers.length).setValues([d.headers]).setFontWeight('bold'); });
}
function sh_(k) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SHEETS[k].name); }
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function day_(n) { return Utilities.formatDate(new Date(Date.now() + (n || 0) * 86400000), TZ, 'yyyy-MM-dd'); }
function str_(v) {
  if (Object.prototype.toString.call(v) === '[object Date]') return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return v === null || v === undefined ? '' : String(v).replace(/^'(?==)/, '');   // txt_가 붙인 ' 떼기
}
/** = 로 시작하는 글이 수식이 되지 않게 앞에 ' 붙이기 */
function txt_(v) { v = str_(v); return v.charAt(0) === '=' ? "'" + v : v; }
function cut_(v, n) { return str_(v).replace(/\r\n?/g, '\n').trim().substring(0, n); }
function rows_(k) {
  var sh = sh_(k), last = sh.getLastRow();
  return last < 2 ? [] : sh.getRange(2, 1, last - 1, SHEETS[k].headers.length).getValues().map(function (r) { return r.map(str_); });
}
/** 글자 형식으로 고정해서 쓰기. =, - 로 시작해도 수식이 되지 않아요 */
function write_(sh, n, row) {
  var max = sh.getMaxRows();
  if (n > max) sh.insertRowsAfter(max, n - max + 200);
  sh.getRange(n, 1, 1, row.length).setNumberFormat('@').setValues([row.map(txt_)]);
}
function add_(k, row) { var sh = sh_(k); write_(sh, sh.getLastRow() + 1, row); }
function lock_(fn) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(9000)) throw new Error('BUSY');
  try { var r = fn(); SpreadsheetApp.flush(); return r; } finally { l.releaseLock(); }
}
function getSet_(key) { var r = rows_('settings').filter(function (x) { return x[0] === key; })[0]; return r ? r[1] : ''; }
function putSet_(key, v) {
  var d = rows_('settings');
  for (var i = 0; i < d.length; i++) if (d[i][0] === key) { sh_('settings').getRange(i + 2, 2).setNumberFormat('@').setValue(txt_(v)); return; }
  add_('settings', [key, v]);
}
function installId_() {
  var v = getSet_('설치ID');
  if (!v) { v = Utilities.getUuid(); putSet_('설치ID', v); }
  return v;
}
function hash_(sid, pin) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, installId_() + ':' + sid + ':' + pin)
    .map(function (b) { return ('0' + (b < 0 ? b + 256 : b).toString(16)).slice(-2); }).join('');
}

/* ---------- 로그인 ---------- */
function nm_(s) { return str_(s).replace(/\s+/g, ''); }
function stu_(sid) {
  sid = str_(sid).trim();
  var d = rows_('students');
  for (var i = 0; i < d.length; i++) if (d[i][0] === sid) return { row: i + 2, sid: sid, name: d[i][1], cls: d[i][2], pin: d[i][3] };
  return null;
}
/** 틀린 횟수 세기. 잠금 안에서 세어서 한꺼번에 여러 번 시도해도 빠지지 않아요 */
var MAX_LONG = 20;   // 학생 한 명에게 6시간 동안 허용하는 전체 틀린 횟수
function bad_(k) { var c = CacheService.getScriptCache(); return { n: Number(c.get(k)) || 0, all: Number(c.get(k + '_6h')) || 0 }; }
function miss_(k, inLock) {
  var f = function () { var c = CacheService.getScriptCache(), b = bad_(k); c.put(k, String(b.n + 1), 600); c.put(k + '_6h', String(b.all + 1), 21600); };
  if (inLock) f(); else lock_(f);
}
function clear_(k) { CacheService.getScriptCache().removeAll([k, k + '_6h']); }
/** 학번+이름이 맞는지. 여러 번 틀리면 잠깐 막아서 이름을 알아맞히지 못하게 해요 */
function who_(p, inLock) {
  var k = 'who_' + str_(p.sid).trim().substring(0, 20), b = bad_(k);
  if (b.all >= MAX_LONG) throw new Error('너무 여러 번 틀려서 막아 두었어요. 선생님께 PIN 초기화를 부탁해 주세요.');
  if (b.n >= MAX_FAIL) throw new Error('여러 번 틀려서 10분 동안 잠시 막았어요. 10분 뒤에 다시 해 주세요.');
  var s = stu_(p.sid);
  if (!s || nm_(s.name) !== nm_(p.name)) { if (s) miss_(k, inLock); throw new Error('학번과 이름이 맞지 않아요. 선생님께 확인해 주세요.'); }
  return s;
}
function sCheck_(p) { var s = who_(p); return { ok: true, name: s.name, needPin: !s.pin }; }
function sSetPin_(p) {
  var pin = str_(p.pin);
  if (!/^\d{4}$/.test(pin)) throw new Error('PIN은 숫자 4자리로 만들어 주세요.');
  return lock_(function () {
    var s = who_(p, true);
    if (s.pin) throw new Error('이미 PIN이 있어요. 잊어버렸으면 선생님께 초기화를 부탁해 주세요.');
    sh_('students').getRange(s.row, 4, 1, 2).setNumberFormat('@').setValues([[hash_(s.sid, pin), now_()]]);
    return { ok: true };
  });
}
function sAuth_(p) {
  var sid = str_(p.sid).trim(), k = 'bad_' + sid.substring(0, 20), b = bad_(k);
  if (b.all >= MAX_LONG) throw new Error('PIN을 너무 여러 번 틀려서 막아 두었어요. 선생님께 초기화를 부탁해 주세요.');
  if (b.n >= MAX_FAIL) throw new Error('PIN을 여러 번 틀려서 10분 동안 잠시 막았어요. 10분 뒤에 다시 하거나 선생님께 초기화를 부탁해 주세요.');
  var s = stu_(sid);
  if (!s || !s.pin || s.pin !== hash_(sid, str_(p.pin))) {
    if (s) miss_(k);
    throw new Error('PIN이 맞지 않아요.');
  }
  if (b.all) clear_(k);
  return s;
}
function tAuth_(p, first) {
  var b = bad_('bad_admin'), pw = str_(p.pw);
  if (b.n >= MAX_ADMIN_FAIL) throw new Error('비밀번호를 여러 번 틀려서 10분 동안 잠시 막았어요.');
  if (!pw || pw !== getSet_('관리자비번')) { miss_('bad_admin'); throw new Error('비밀번호가 맞지 않아요.'); }
  if (b.all) clear_('bad_admin');
  if (pw === DEFAULT_PW && !first) throw new Error('먼저 내 비밀번호로 바꿔 주세요.');
}
function tLogin_(p) { tAuth_(p, true); return { ok: true, mustChange: str_(p.pw) === DEFAULT_PW, gasVer: GAS_VER }; }
function tPw_(p) {
  tAuth_(p, true);
  var n = str_(p.next).trim();
  if (n.length < 6 || n === DEFAULT_PW) throw new Error('새 비밀번호는 6자 이상, 처음 비밀번호와 다르게 정해 주세요.');
  return lock_(function () { putSet_('관리자비번', n); return { ok: true }; });
}

/* ---------- 노트 ---------- */
function note_(r) { var o = {}; NK.forEach(function (k, i) { o[k] = r[i] || ''; }); return o; }
function row_(o) { return NK.map(function (k) { return str_(o[k]); }); }
/** 다섯 단계 중 끝낸 것. 앱의 stepsOf와 같은 기준이에요 */
function steps_(n) {
  return [!!n.unit, !!n.img, !!((n.c1 || n.c2 || n.c3 || n.c4) && n.why), !!(n.ct || n.ci || n.cp), !!((n.rt || n.ri || n.rp) && n.res)];
}
function done_(n) { return steps_(n).every(function (x) { return x; }); }
/** 노트 한 줄의 위치. 앞 두 칸만 읽어서 빨라요 */
function find_(id) {
  var sh = sh_('notes'), last = sh.getLastRow();
  if (last < 2 || !id) return null;
  var d = sh.getRange(2, 1, last - 1, 2).getValues();
  for (var i = 0; i < d.length; i++) if (str_(d[i][0]) === id)
    return { row: i + 2, n: note_(sh.getRange(i + 2, 1, 1, NK.length).getValues()[0].map(str_)) };
  return null;
}
function hwObj_(r) { return { id: r[0], subj: r[1], unit: r[2], n: Number(r[3]) || 1, due: r[4], cls: r[5], memo: r[6], on: r[7] !== 'N', at: r[8] }; }
function sLoad_(p) {
  var s = sAuth_(p);
  return { ok: true, name: s.name, cls: s.cls, today: day_(0), gasVer: GAS_VER,
    hw: rows_('hw').map(hwObj_).filter(function (h) { return h.on && (!h.cls || h.cls === s.cls); }),
    notes: rows_('notes').filter(function (r) { return r[1] === s.sid; }).map(note_) };
}
function idOk_(v) { return /^[A-Za-z0-9_-]{6,60}$/.test(v); }

function root_() {
  var id = getSet_('사진폴더ID');
  if (id) return DriveApp.getFolderById(id);
  var f = DriveApp.createFolder('오답 노트 사진');
  putSet_('사진폴더ID', f.getId());
  return f;
}
function folder_(s) {
  var nm = (s.sid + ' ' + s.name).replace(/[\\\/:*?"<>|]/g, ' ').substring(0, 60);
  if (getSet_('사진폴더ID')) { var had = root_().getFoldersByName(nm); if (had.hasNext()) return had.next(); }   // 이미 있으면 기다리지 않게 잠금 없이
  return lock_(function () {
    var r = root_(), it = r.getFoldersByName(nm);
    return it.hasNext() ? it.next() : r.createFolder(nm);
  });
}
/** 사진 한 장 받기 (jpg·png만). 노트를 저장할 때 이 파일ID를 적어요 */
function sImg_(p) {
  var s = sAuth_(p), nid = str_(p.nid), png = p.type === 'image/png', b64 = str_(p.data);
  if (!idOk_(nid)) throw new Error('노트 번호가 이상해요. 새로고침해 주세요.');
  if (!b64 || b64.length > Math.ceil(IMG_MAX / 3) * 4) throw new Error('사진이 비어 있거나 너무 커요.');
  var had = find_(nid);
  if (had && had.n.sid !== s.sid) throw new Error('내 노트가 아니에요.');
  if (rows_('imgs').filter(function (r) { return r[1] === s.sid; }).length >= IMG_ALL) throw new Error('올릴 수 있는 사진 수를 다 썼어요. 안 쓰는 오답을 지워 주세요.');
  var by = Utilities.base64Decode(b64), h = by.slice(0, 4).map(function (b) { return b < 0 ? b + 256 : b; });
  if (!(png ? h[0] === 137 && h[1] === 80 && h[2] === 78 : h[0] === 255 && h[1] === 216)) throw new Error('사진 파일이 아니에요.');
  var f = folder_(s).createFile(Utilities.newBlob(by, png ? 'image/png' : 'image/jpeg', s.sid + '_' + now_().replace(/[: ]/g, '') + (png ? '.png' : '.jpg')));
  try { lock_(function () { add_('imgs', [f.getId(), s.sid, nid, String(by.length), now_()]); }); }
  catch (e) { try { f.setTrashed(true); } catch (x) {} throw e; }
  return { ok: true, id: f.getId() };
}
/** 사진 보기: 그 사진의 주인 학생이나 선생님만 */
function img_(p) {
  var sid = null;
  if (p.pw) tAuth_(p); else sid = sAuth_(p).sid;
  var id = str_(p.id), r = rows_('imgs').filter(function (x) { return x[0] === id; })[0];
  if (!r || (sid !== null && r[1] !== sid)) throw new Error('사진을 찾지 못했어요.');
  var b = DriveApp.getFileById(id).getBlob();
  return { ok: true, type: b.getContentType(), data: Utilities.base64Encode(b.getBytes()) };
}
function trash_(ids) { ids.forEach(function (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} }); }
/** 조건에 맞는 사진을 목록에서 빼고 파일ID를 돌려줘요 (잠금 안에서 부르기) */
function dropImgs_(match) {
  var d = rows_('imgs'), sh = sh_('imgs'), ids = [];
  for (var i = d.length - 1; i >= 0; i--) if (match(d[i])) { ids.push(d[i][0]); sh.deleteRow(i + 2); }
  return ids;
}
function sSave_(p) {
  var s = sAuth_(p), q = p.note || {}, id = str_(q.id), old = [];
  if (!idOk_(id)) throw new Error('노트 번호가 이상해요. 새로고침해 주세요.');
  var res = lock_(function () {
    var c = CacheService.getScriptCache(), last = c.get('rq_' + id) || '', req = str_(p.req).substring(0, 40), prev = str_(p.prev).substring(0, 40);
    var f = find_(id), n = f ? f.n : { id: id, sid: s.sid, at0: now_() };
    if (n.sid !== s.sid) throw new Error('내 노트가 아니에요.');
    if (f && req && last === req) return { ok: true, note: n };   // 저장은 됐는데 답만 못 받고 다시 보낸 경우
    if (f && !p.force && str_(q.at) !== n.at && !(prev && last === prev)) return { ok: false, conflict: true, note: n, error: '다른 기기에서 고친 내용이 있어요.' };
    if (!f && rows_('notes').filter(function (r) { return r[1] === s.sid; }).length >= NOTE_ALL) throw new Error('담을 수 있는 오답 수를 다 썼어요.');
    if (!f) { var hid = str_(q.hid), h = rows_('hw').filter(function (r) { return r[0] === hid; })[0]; n.hid = h && (!h[5] || h[5] === s.cls) ? hid : ''; }
    Object.keys(LIMIT).forEach(function (k) { n[k] = cut_(q[k], LIMIT[k]); });
    ['c1', 'c2', 'c3', 'c4'].forEach(function (k) { n[k] = q[k] ? 'O' : ''; });
    n.res = q.res === 'ok' || q.res === 'no' ? q.res : '';
    var mine = {};
    rows_('imgs').forEach(function (r) { if (r[1] === s.sid && r[2] === id) mine[r[0]] = 1; });
    var lost = IMG_KEYS.filter(function (k) { return str_(q[k]) && !mine[str_(q[k])]; });
    if (lost.length) return { ok: false, lost: lost, error: '사진이 제대로 올라가지 않았어요. 다시 저장해 주세요.' };
    IMG_KEYS.forEach(function (k) { n[k] = str_(q[k]); });
    n.at = now_() + '.' + Math.floor(Math.random() * 900 + 100);   // 같은 초에 저장해도 구별되게
    var fin = done_(n);
    if (fin && !n.doneAt) n.doneAt = now_();
    if (fin && n.res === 'ok') { if (n.rvN === '' || n.rvN === undefined) { n.rvN = '0'; n.rvDue = day_(GAP[0]); } }
    else if (n.res === 'no') { n.rvN = ''; n.rvDue = ''; }   // 잠깐 빈칸이 된 것만으로는 맞힌 횟수를 지우지 않아요
    write_(sh_('notes'), f ? f.row : sh_('notes').getLastRow() + 1, row_(n));
    if (req) c.put('rq_' + id, req, 21600);
    var use = {}; IMG_KEYS.forEach(function (k) { use[n[k]] = 1; });
    var lim = Utilities.formatDate(new Date(Date.now() - 600000), TZ, 'yyyy-MM-dd HH:mm:ss');
    old = dropImgs_(function (r) { return r[2] === id && r[1] === s.sid && !use[r[0]] && r[4] < lim; });   // 바꾼 사진 정리 (방금 올린 건 남겨요)
    return { ok: true, note: note_(row_(n)) };
  });
  trash_(old);
  return res;
}
function sDel_(p) {
  var s = sAuth_(p), id = str_(p.id), ids = lock_(function () {
    var f = find_(id);
    if (!f) return [];
    if (f.n.sid !== s.sid) throw new Error('내 노트가 아니에요.');
    sh_('notes').deleteRow(f.row);
    return dropImgs_(function (r) { return r[2] === id && r[1] === s.sid; });
  });
  trash_(ids);
  return { ok: true };
}
/** 며칠 뒤 다시 풀기 결과. 맞히면 다음 간격으로, 틀리면 맞힌 횟수는 그대로 두고 3일 뒤에 다시 */
function sReview_(p) {
  var s = sAuth_(p), ok = p.res === 'ok';
  return lock_(function () {
    var f = find_(str_(p.id));
    if (!f || f.n.sid !== s.sid) throw new Error('노트를 찾지 못했어요.');
    var n = f.n;
    if (!n.rvDue || n.rvDue > day_(0)) return { ok: true, note: n };   // 두 번 눌러도 한 번만
    var k = Number(n.rvN) || 0;
    add_('log', [n.id, s.sid, String(k + 1), ok ? '맞힘' : '틀림', now_()]);
    if (ok) k++;   // 틀려도 지금까지 맞힌 횟수는 그대로 두고 3일 뒤에 다시
    n.rvN = String(k); n.rvDue = k >= GAP.length ? '' : day_(ok ? GAP[k] : GAP[0]);
    write_(sh_('notes'), f.row, row_(n));
    return { ok: true, note: note_(row_(n)) };
  });
}

/* ---------- 선생님 ---------- */
function light_(n) {   // 표에 필요한 것만
  return { id: n.id, sid: n.sid, hid: n.hid, subj: n.subj, unit: n.unit, c: [n.c1, n.c2, n.c3, n.c4].map(function (x) { return x ? 1 : 0; }),
    st: steps_(n).map(function (x) { return x ? 1 : 0; }), res: n.res, at: n.at, doneAt: n.doneAt, stamp: n.stamp ? 1 : 0, sayAt: n.sayAt, rvN: n.rvN };
}
function tLoad_(p) {
  tAuth_(p);
  return { ok: true, today: day_(0), gasVer: GAS_VER,
    students: rows_('students').filter(function (r) { return r[0]; }).map(function (r) { return { sid: r[0], name: r[1], cls: r[2], pin: r[3] ? 1 : 0 }; }),
    hw: rows_('hw').map(hwObj_), notes: rows_('notes').map(function (r) { return light_(note_(r)); }) };
}
function tNotes_(p) {
  tAuth_(p);
  var sid = str_(p.sid), all = p.hid === undefined || p.hid === null;
  return { ok: true, notes: rows_('notes').filter(function (r) { return r[1] === sid && (all || r[2] === str_(p.hid)); }).map(note_) };
}
function tMark_(p) {
  tAuth_(p);
  return lock_(function () {
    var f = find_(str_(p.id));
    if (!f) throw new Error('학생이 지운 노트예요.');
    if (p.stamp && p.at !== undefined && str_(p.at) !== f.n.at) return { ok: true, changed: true, note: f.n };   // 못 본 내용에 도장이 찍히지 않게
    f.n.stamp = p.stamp ? 'O' : ''; f.n.say = cut_(p.say, 300); f.n.sayAt = f.n.stamp || f.n.say ? now_() : '';
    write_(sh_('notes'), f.row, row_(f.n));
    return { ok: true, note: note_(row_(f.n)) };
  });
}
function tHwSave_(p) {
  tAuth_(p);
  var h = p.hw || {}, n = Math.max(1, Math.min(20, parseInt(h.n, 10) || 1)), due = str_(h.due);
  if (!cut_(h.subj, 30) || !cut_(h.unit, 40)) throw new Error('과목과 단원을 골라 주세요.');
  if (due && !/^\d{4}-\d{2}-\d{2}$/.test(due)) throw new Error('마감일을 다시 골라 주세요.');
  return lock_(function () {
    var id = str_(h.id), d = rows_('hw'), at = -1;
    for (var i = 0; i < d.length; i++) if (id && d[i][0] === id) at = i;
    if (id && at < 0) throw new Error('없어진 숙제예요. 새로고침해 주세요.');
    var row = [id || 'h' + Utilities.getUuid().replace(/-/g, '').substring(0, 12), cut_(h.subj, 30), cut_(h.unit, 40), String(n), due, cut_(h.cls, 20), cut_(h.memo, 200), h.on === false ? 'N' : 'Y', at < 0 ? now_() : d[at][8]];
    write_(sh_('hw'), at < 0 ? sh_('hw').getLastRow() + 1 : at + 2, row);
    return { ok: true, hw: hwObj_(row) };
  });
}
function tHwDel_(p) {
  tAuth_(p);
  return lock_(function () {
    var id = str_(p.id), d = rows_('hw');
    if (rows_('notes').some(function (r) { return r[2] === id; })) throw new Error('이 숙제로 낸 노트가 있어서 지울 수 없어요. 대신 마감으로 바꿔 주세요.');
    for (var i = d.length - 1; i >= 0; i--) if (d[i][0] === id) sh_('hw').deleteRow(i + 2);
    return { ok: true };
  });
}
/** 학번 하나에 묶인 노트·사진·기록을 다른 이름표로 옮겨요. 학번~이름 = 명단에서 빠진 학생의 보관용 */
function moveSid_(from, to) {
  var n = 0;
  ['notes', 'imgs', 'log'].forEach(function (k) {
    var sh = sh_(k), last = sh.getLastRow(); if (last < 2) return;
    var g = sh.getRange(2, 2, last - 1, 1), hit = 0, v = g.getValues().map(function (r) { if (str_(r[0]) !== from) return [str_(r[0])]; hit++; return [to]; });
    if (hit) { g.setNumberFormat('@').setValues(v); n += hit; }
  });
  return n;
}
function oldSid_(sid, name) { return sid + '~' + nm_(name); }
/** 명단 넣기: 있는 학번은 이름·반만 고치고, 없는 학번은 더해요. 이름이 달라진 학번은 새 학생인지 먼저 물어봐요 (p.same: 'new' 새 학생 / 'fix' 이름만 고침) */
function tRoster_(p) {
  tAuth_(p);
  var list = (p.list || []).slice(0, 600).map(function (x) { return [cut_(x.sid, 20), cut_(x.name, 20), cut_(x.cls, 20)]; }).filter(function (x) { return /^[A-Za-z0-9-]+$/.test(x[0]) && x[1]; });
  if (!list.length) throw new Error('넣을 학생이 없어요.');
  return lock_(function () {
    var d = rows_('students'), at = {}, add = 0, fix = 0;
    d.forEach(function (r, i) { at[r[0]] = i; });
    var diff = list.filter(function (x) { return at.hasOwnProperty(x[0]) && nm_(d[at[x[0]]][1]) !== nm_(x[1]); });
    if (diff.length && p.same !== 'new' && p.same !== 'fix') return { ok: true, ask: diff.map(function (x) { return { sid: x[0], old: d[at[x[0]]][1], name: x[1] }; }) };
    if (p.same === 'new') diff.forEach(function (x) {
      var r = d[at[x[0]]]; moveSid_(x[0], oldSid_(x[0], r[1])); r[3] = ''; r[4] = ''; clear_('bad_' + x[0]); clear_('who_' + x[0]);
      moveSid_(oldSid_(x[0], x[1]), x[0]);
    });
    list.forEach(function (x) {
      if (at.hasOwnProperty(x[0])) { var r = d[at[x[0]]]; if (r[1] !== x[1] || r[2] !== x[2]) fix++; r[1] = x[1]; r[2] = x[2]; }
      else { at[x[0]] = d.length; d.push([x[0], x[1], x[2], '', '']); add++; moveSid_(oldSid_(x[0], x[1]), x[0]); }
    });
    var sh = sh_('students'), max = sh.getMaxRows();
    if (d.length + 1 > max) sh.insertRowsAfter(max, d.length + 1 - max + 50);
    sh.getRange(2, 1, d.length, 5).setNumberFormat('@').setValues(d);
    return { ok: true, add: add, fix: fix };
  });
}
function tPin_(p) {
  tAuth_(p);
  return lock_(function () {
    var s = stu_(p.sid);
    if (!s) throw new Error('명단에 없는 학생이에요.');
    sh_('students').getRange(s.row, 4, 1, 2).setValues([['', '']]);
    clear_('bad_' + s.sid); clear_('who_' + s.sid);
    return { ok: true };
  });
}
/** 명단에서 빼기. 노트와 사진은 보관되고, 같은 학번·이름으로 다시 넣으면 돌아와요 */
function tStuDel_(p) {
  tAuth_(p);
  return lock_(function () { var s = stu_(p.sid); if (s) { moveSid_(s.sid, oldSid_(s.sid, s.name)); sh_('students').deleteRow(s.row); } return { ok: true }; });
}
