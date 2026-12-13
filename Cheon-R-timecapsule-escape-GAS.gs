/**
 * 사라진 타임캡슐 (칠판-태블릿 연결용) — GAS
 * Made by Cheon_R
 *
 * 설치: 새 구글 시트 → 확장 프로그램 → Apps Script → 이 코드 전체 붙여넣기 → 저장
 *       → 배포 → 새 배포 → 유형: 웹 앱, 실행: 나, 액세스: 모든 사용자 → 배포 → 웹 앱 URL 복사
 * 코드 수정 후 재배포는 반드시 "배포 관리 → 수정(연필) → 새 버전 → 배포" (= 수정 배포). 새 배포를 만들면 주소가 바뀜.
 * 시트 탭은 지우지 마세요. 잘못 지웠으면 setup() 을 한 번 실행하면 머리글이 다시 만들어져요.
 *
 * 탭: 설정 / 편지 / 판 / 팀 / 기록
 */
var APP_NAME = '사라진 타임캡슐';
var INIT_PW = '타임캡슐';            // 처음 비밀번호 = 앱 이름. 관리자 화면에서 꼭 바꾸기
var VER = '1.0';
var TZ = 'Asia/Seoul';

var HEAD = {
  '설정': ['항목', '값'],
  '편지': ['번호', '날짜(고정)', '숫자(고정)', '편지 내용', '서명 줄'],
  '판': ['판코드', '만든 시각', '상태', '난이도', '제한(초)', '시작 시각(ms)', '종료 시각(ms)'],
  '팀': ['판코드', '모둠', '팀 이름', '팀원', '캐릭터', '들어온 시각', '기기ID'],
  '기록': ['시각', '판코드', '모둠', '순번', '종류', '방', '내용', '경과(초)']
};
var DEF_LETTERS = [
  ['1', '3월 2일', '2', '너희 자리를 1년 동안 지켜봤지.\n첫날 너희는 서로 이름도 몰라서 교실이 조용했어.\n타임캡슐은 내가 잠깐 맡아 둘게. 찾으러 와 봐.', '— X (오늘도 커피 두 잔째)'],
  ['2', '12월 18일', '6', '실험은 늘 실패에서 시작해.\n기말고사가 끝난 오늘, 다들 정말 고생 많았어.\n계단을 내려가면 조용한 곳이 나올 거야.', '— X (손에 흰 분필 가루가 묻은 채로)'],
  ['3', '7월 15일', '2', '답은 늘 책 속에 있었어.\n여름방학 전날, 교실에서 떠들던 너희 목소리가 아직 들려.', '— X (수학 문제 풀 때가 제일 행복한 사람)'],
  ['4', '5월 8일', '0', '우리 반 노래를 기억해?\n체육대회 날 목이 쉬도록 같이 불렀잖아.\n거울 너머에서 기다릴게.', '— X (출석부를 매일 들고 다님. 5교시엔 "얘들아, 졸지 마!")']
];
var DEF_SET = [
  ['관리자비밀번호', INIT_PW],
  ['X의 정체', '담임 선생님'],
  ['엔딩 편지', '1년 동안 우리 반이어서 정말 고마웠어.\n처음엔 서로 이름도 어색했던 너희가\n이제는 서로의 가장 든든한 편이 되었네.\n2학년이 되어도 오늘처럼 같이 웃자!\n— 너희의 X, 담임 선생님이'],
  ['엔딩 깨달음 대사', '커피 두 잔, 수학, 출석부, "얘들아 졸지 마!", 흰 분필과 초록 칠판… 설마?!'],
  ['설치ID', ''],
  ['관리자기기', '']
];

function setup() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(HEAD).forEach(function (n) {
    var sh = ss.getSheetByName(n) || ss.insertSheet(n);
    if (sh.getLastRow() === 0) sh.appendRow(HEAD[n]);
    else sh.getRange(1, 1, 1, HEAD[n].length).setValues([HEAD[n]]);
    sh.setFrozenRows(1);
  });
  var st = ss.getSheetByName('설정');
  if (st.getLastRow() < 2) DEF_SET.forEach(function (r) { st.appendRow(r); });
  var lt = ss.getSheetByName('편지');
  if (lt.getLastRow() < 2) DEF_LETTERS.forEach(function (r) { lt.appendRow(r); });
  if (!getSet_('설치ID')) setSet_('설치ID', 'tc-' + Utilities.getUuid().slice(0, 8));
}

/* ---------- 공통 ---------- */
function out_(obj, cb) {
  var s = JSON.stringify(obj);
  if (cb && /^[\w$.]+$/.test(cb)) return ContentService.createTextOutput(cb + '(' + s + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}
function sh_(n) {
  var sh = SpreadsheetApp.getActive().getSheetByName(n);
  if (!sh) { setup(); sh = SpreadsheetApp.getActive().getSheetByName(n); }
  return sh;
}
function rows_(n) { var sh = sh_(n), lr = sh.getLastRow(); return lr < 2 ? [] : sh.getRange(2, 1, lr - 1, HEAD[n].length).getValues(); }
function getSet_(k) {
  var c = CacheService.getScriptCache(), v = c.get('set:' + k);
  if (v !== null) return v;
  var r = rows_('설정');
  for (var i = 0; i < r.length; i++) if (String(r[i][0]) === k) { v = String(r[i][1]); c.put('set:' + k, v, 600); return v; }
  return '';
}
function setSet_(k, v) {
  var sh = sh_('설정'), r = rows_('설정');
  for (var i = 0; i < r.length; i++) if (String(r[i][0]) === k) { sh.getRange(i + 2, 2).setValue(v); CacheService.getScriptCache().remove('set:' + k); return; }
  sh.appendRow([k, v]); CacheService.getScriptCache().remove('set:' + k);
}
function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function pwOk_(p) {
  // p: 요청 객체(비번 또는 등록된 관리자 기기) 또는 비번 문자열
  if (p && typeof p === 'object') {
    if (p.pw && String(p.pw) === getSet_('관리자비밀번호')) return true;
    return !!p.dev && devOk_(p.dev);
  }
  return String(p || '') === getSet_('관리자비밀번호');
}
function devOk_(dev) { return ('' + getSet_('관리자기기')).split(',').indexOf(String(dev)) >= 0; }
function addDev_(dev) {
  if (!dev || devOk_(dev)) return;
  var v = getSet_('관리자기기'); setSet_('관리자기기', v ? v + ',' + dev : String(dev));
}
function auth_(p) {
  var c = CacheService.getScriptCache(), fk = 'fail:' + String(p.dev || 'x'), n = +(c.get(fk) || 0);
  if (!p.pw && p.dev && devOk_(p.dev)) return { ok: true, init: getSet_('관리자비밀번호') === INIT_PW, remembered: true };
  if (!p.pw) return { ok: false };
  if (n >= 5) return { ok: false, locked: true, msg: '비밀번호를 5번 틀렸어요. 10분 뒤에 다시 해 주세요' };
  if (String(p.pw) === getSet_('관리자비밀번호')) {
    c.remove(fk);
    if (p.remember === '1') lock_(function () { addDev_(p.dev); return {}; });
    return { ok: true, init: getSet_('관리자비밀번호') === INIT_PW };
  }
  c.put(fk, String(n + 1), 600);
  return { ok: false, msg: '비밀번호가 맞지 않아요 (' + (n + 1) + '/5)' };
}
function lock_(fn) {
  var l = LockService.getScriptLock();
  if (!l.tryLock(5000)) return { ok: false, busy: true, msg: '잠시 후 다시 시도해 주세요' };
  try { return fn(); } finally { l.releaseLock(); }
}

/* ---------- 요청 ---------- */
function doGet(e) {
  var p = (e && e.parameter) || {}, cb = p.callback, r;
  try { r = route_(p); } catch (err) { r = { ok: false, msg: String(err && err.message || err) }; }
  return out_(r, cb);
}
function doPost(e) {
  var p = {};
  try { p = JSON.parse(e.postData.contents); } catch (x) { p = (e && e.parameter) || {}; }
  var r; try { r = route_(p); } catch (err) { r = { ok: false, msg: String(err) }; }
  return out_(r);
}

function route_(p) {
  switch (p.a) {
    case 'ping': return { ok: true, app: 'timecapsule', name: APP_NAME, ver: VER, inited: !!sh_('설정') && getSet_('관리자비밀번호') !== '' };
    case 'auth': return auth_(p);
    case 'setpw':
      if (String(p.pw || '') !== getSet_('관리자비밀번호')) return { ok: false, msg: '지금 비밀번호가 맞지 않아요' };
      if (!p.npw || String(p.npw).length < 4) return { ok: false, msg: '새 비밀번호는 4자 이상' };
      setSet_('관리자비밀번호', String(p.npw)); return { ok: true };
    case 'content': return content_();
    case 'saveContent': return saveContent_(p);
    case 'newGame': return newGame_(p);
    case 'state': return state_(p.g, +p.since || 0);
    case 'join': return join_(p);
    case 'start': return setStatus_(p, 'play');
    case 'reveal': return setStatus_(p, 'reveal');
    case 'ev': return ev_(p);
    default: return { ok: false, msg: '알 수 없는 요청' };
  }
}

/* ---------- 편지·엔딩 ---------- */
function content_() {
  var c = CacheService.getScriptCache(), v = c.get('content');
  if (v) return JSON.parse(v);
  var L = rows_('편지').map(function (r) { return { d: String(r[1]), n: String(r[2]), t: String(r[3]), s: String(r[4]) }; });
  if (L.length < 4) L = DEF_LETTERS.map(function (r) { return { d: r[1], n: r[2], t: r[3], s: r[4] }; });
  var o = { ok: true, letters: L.slice(0, 4), who: getSet_('X의 정체'), final: getSet_('엔딩 편지'), endLine: getSet_('엔딩 깨달음 대사') };
  c.put('content', JSON.stringify(o), 300);
  return o;
}
function saveContent_(p) {
  if (!pwOk_(p)) return { ok: false, msg: '비밀번호가 맞지 않아요' };
  var d; try { d = JSON.parse(p.data); } catch (x) { return { ok: false, msg: '내용을 읽을 수 없어요' }; }
  return lock_(function () {
    var sh = sh_('편지');
    (d.letters || []).slice(0, 4).forEach(function (l, i) {
      // 날짜·숫자는 퍼즐 정답이라 고정: 내용과 서명 줄만 저장
      sh.getRange(i + 2, 4, 1, 2).setValues([[String(l.t || ''), String(l.s || '')]]);
    });
    if (d.who != null) setSet_('X의 정체', String(d.who));
    if (d.final != null) setSet_('엔딩 편지', String(d.final));
    if (d.endLine != null) setSet_('엔딩 깨달음 대사', String(d.endLine));
    CacheService.getScriptCache().remove('content');
    return { ok: true };
  });
}

/* ---------- 판 ---------- */
function findGame_(g) {
  var r = rows_('판');
  for (var i = r.length - 1; i >= 0; i--) if (String(r[i][0]) === String(g)) return { row: i + 2, code: String(r[i][0]), status: String(r[i][2]), lv: +r[i][3], limit: +r[i][4], startAt: +r[i][5] || 0, endAt: +r[i][6] || 0 };
  return null;
}
function newGame_(p) {
  if (!pwOk_(p)) return { ok: false, msg: '비밀번호가 맞지 않아요' };
  var lv = Math.max(0, Math.min(2, +p.lv || 0)), limit = [2100, 1800, 1500][lv];
  return lock_(function () {
    var code; do { code = String(Math.floor(1000 + Math.random() * 9000)); } while (findGame_(code));
    sh_('판').appendRow([code, now_(), 'lobby', lv, limit, '', '']);
    CacheService.getScriptCache().remove('st:' + code);
    return { ok: true, g: code, lv: lv, limit: limit };
  });
}
function setStatus_(p, s) {
  if (!pwOk_(p)) return { ok: false, msg: '비밀번호가 맞지 않아요' };
  return lock_(function () {
    var G = findGame_(p.g); if (!G) return { ok: false, msg: '판을 찾을 수 없어요' };
    var sh = sh_('판'), t = Date.now();
    sh.getRange(G.row, 3).setValue(s);
    if (s === 'play' && !G.startAt) sh.getRange(G.row, 6).setValue(t + 3000);   // 3초 뒤 동시 시작
    if (s === 'reveal') sh.getRange(G.row, 7).setValue(t);
    CacheService.getScriptCache().remove('st:' + p.g);
    return { ok: true, now: t };
  });
}
function teams_(g) {
  return rows_('팀').filter(function (r) { return String(r[0]) === String(g); })
    .map(function (r) { return { t: +r[1], name: String(r[2]), mem: String(r[3]), ch: String(r[4]), dev: String(r[6]) }; });
}
function events_(g) {
  return rows_('기록').filter(function (r) { return String(r[1]) === String(g); })
    .map(function (r, i) { return { i: i + 1, t: +r[2], q: +r[3], k: String(r[4]), room: +r[5], x: String(r[6]), el: +r[7] }; });
}
function state_(g, since) {
  var c = CacheService.getScriptCache(), key = 'st:' + g, v = c.get(key), o;
  if (v) o = JSON.parse(v);
  else {
    var G = findGame_(g); if (!G) return { ok: false, msg: '판을 찾을 수 없어요' };
    o = { ok: true, g: G.code, status: G.status, lv: G.lv, limit: G.limit, startAt: G.startAt, endAt: G.endAt, teams: teams_(g), events: events_(g) };
    c.put(key, JSON.stringify(o), 3);
  }
  o.now = Date.now();
  if (since) o.events = o.events.filter(function (e) { return e.i > since; });
  return o;
}
function join_(p) {
  var team = +p.t; if (!(team >= 1 && team <= 15)) return { ok: false, msg: '모둠 번호를 골라 주세요' };
  return lock_(function () {
    var G = findGame_(p.g); if (!G) return { ok: false, msg: '판을 찾을 수 없어요. 칠판의 QR을 다시 찍어 주세요' };
    var T = teams_(p.g), mine = T.filter(function (x) { return x.t === team; })[0];
    if (mine && mine.dev !== String(p.dev)) return { ok: false, taken: true, msg: team + '모둠은 이미 들어왔어요' };
    var row = [p.g, team, String(p.name || (team + '모둠')).slice(0, 20), String(p.mem || '').slice(0, 80), String(p.ch || 'girl'), now_(), String(p.dev || '')];
    if (mine) {
      var r = rows_('팀');
      for (var i = 0; i < r.length; i++) if (String(r[i][0]) === String(p.g) && +r[i][1] === team) { sh_('팀').getRange(i + 2, 1, 1, row.length).setValues([row]); break; }
    } else sh_('팀').appendRow(row);
    CacheService.getScriptCache().remove('st:' + p.g);
    return { ok: true, status: G.status, lv: G.lv, limit: G.limit, startAt: G.startAt, now: Date.now() };
  });
}
function ev_(p) {
  // 태블릿 → 마일스톤만 (입장/방 통과/편지/힌트/탈출). 같은 팀·같은 순번은 한 번만 기록.
  return lock_(function () {
    var G = findGame_(p.g); if (!G) return { ok: false, msg: '판 없음' };
    var E = events_(p.g), team = +p.t, q = +p.q;
    var dup = E.filter(function (e) { return e.t === team && e.q === q; })[0];
    if (!dup) sh_('기록').appendRow([now_(), p.g, team, q, String(p.k), +p.room || 0, String(p.x || '').slice(0, 60), +p.el || 0]);
    var rank = 0;
    if (String(p.k) === 'escape') {
      var done = E.filter(function (e) { return e.k === 'escape'; }).map(function (e) { return e.t; });
      if (done.indexOf(team) < 0) done.push(team);
      rank = done.indexOf(team) + 1;
    }
    CacheService.getScriptCache().remove('st:' + p.g);
    return { ok: true, rank: rank, status: G.status };
  });
}
