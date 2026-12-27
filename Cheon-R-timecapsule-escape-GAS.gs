/**
 * 사라진 타임캡슐 (칠판-태블릿 연결용) — GAS
 * Made by Cheon_R
 *
 * 설치: 새 구글 시트 → 확장 프로그램 → Apps Script → 이 코드 전체 붙여넣기 → 저장
 *       → 배포 → 새 배포 → 유형: 웹 앱, 실행: 나, 액세스: 모든 사용자 → 배포 → 웹 앱 URL 복사
 * 코드 수정 후 재배포는 반드시 "배포 관리 → 수정(연필) → 새 버전 → 배포" (= 수정 배포). 새 배포를 만들면 주소가 바뀜.
 * 시트 탭은 지우지 마세요. 잘못 지웠으면 setup() 을 한 번 실행하면 머리글이 다시 만들어져요.
 *
 * 탭: 설정 / 편지 / 판 / 팀 / 기록 / 추억(연말판: 모둠별 1년 기억 적기)
 */
var APP_NAME = '사라진 타임캡슐';
var INIT_PW = 'timecapsule';         // 처음 비밀번호 (영어: 비밀번호 칸은 한글 입력이 안 됨). 관리자 화면에서 꼭 바꾸기
var OLD_INIT_PW = '타임캡슐';         // 예전 처음 비번(한글이라 입력 불가) → 읽을 때 자동으로 INIT_PW로 바꿈
var VER = '1.1';
var TZ = 'Asia/Seoul';

var HEAD = {
  '설정': ['항목', '값'],
  '편지': ['번호', '날짜(고정)', '숫자(고정)', '편지 내용', '서명 줄'],
  '판': ['판코드', '만든 시각', '상태', '난이도', '제한(초)', '시작 시각(ms)', '종료 시각(ms)'],
  '팀': ['판코드', '모둠', '팀 이름', '팀원', '캐릭터', '들어온 시각', '기기ID'],
  '기록': ['시각', '판코드', '모둠', '순번', '종류', '방', '내용', '경과(초)', '순위 기록(초)'],
  '추억': ['시각', '판코드', '모둠', '팀 이름', '누가', '1년 한마디', '제일 재밌었던 일', '제일 기억에 남는 순간', '고마운 친구', '숨김']
};
var DEF_LETTERS = [
  ['1', '3월 2일', '2', '첫날 우리 너무 어색했잖아, 그치?\n첫날부터 열심히 달려온 지금.\n우리의 타임캡슐? 내가 데려갔어~ 찾으러 가 보자!', '— X (오늘도 커피 두 잔째. 아직 안 졸림)'],
  ['2', '12월 18일', '6', '실험은 원래 실패부터야. 기말도… 뭐 그렇지? ㅋㅋ\n그래도 끝까지 버틴 너희, 정말 수고 많았어. 대견해\n계단을 내려가면 조용한 곳이 나올 거야. 쉿.', '— X (손에 흰 분필 가루 묻은 채로 채점 중)'],
  ['3', '7월 15일', '2', '답은 늘 책 속에 있었어. 너희가 안 펴서 그렇지 ㅋㅋㅋㅋ\n첫 방학을 기다리던 너희들, 아직 눈에 선해.\n그 더위에 다들 버티느라 고생했다', '— X (수학 문제 풀 때가 제일 행복한 사람. 진심임)'],
  ['4', '5월 8일', '0', '체육대회 날 우리 응원 기억하지?\n목 터져라 응원해서 다음 날 다들 쉰 목소리였잖아 ㅋㅋ\n그날 우리 진짜 한 팀이었어.\n거울 너머에서 기다릴게.', '— X (출석부를 매일 들고 다님. 5교시엔 "얘들아, 졸지 마!")']
];
var DEF_SET = [
  ['관리자비밀번호', INIT_PW],
  ['X의 정체', '담임 선생님'],
  ['엔딩 편지', '얘들아, 1년 동안 우리 반이어서 진짜 고마웠어.\n3월엔 이름도 어색해서 다들 조용하더니\n이제는 시끄러워서 샘이 "조용!"을 외치게 됐네 ㅋㅋ\n체육대회, 시험 기간, 방학 전날… 다 너희라서 좋았어.\n너희 모두 샘의 자랑스러운 제자야.\n2학년 때도 끝까지 파이팅! 💪\n— 너희의 X, 아듬샘이 💛'],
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
  if (v !== null && !(k === '관리자비밀번호' && v === OLD_INIT_PW)) return v;
  var r = rows_('설정');
  for (var i = 0; i < r.length; i++) if (String(r[i][0]) === k) { v = String(r[i][1]); if (k === '관리자비밀번호' && v === OLD_INIT_PW) { setSet_(k, INIT_PW); v = INIT_PW; } c.put('set:' + k, v, 600); return v; }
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
    case 'memo': return memo_(p);
    case 'memos': return memos_(p);
    case 'memoHide': return memoHide_(p);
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
    .map(function (r, i) { return { i: i + 1, t: +r[2], q: +r[3], k: String(r[4]), room: +r[5], x: String(r[6]), el: +r[7], ef: (r[8] === '' || r[8] == null) ? +r[7] : +r[8] }; });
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
    var row = [p.g, team, memoCut_(p.name || (team + '모둠'), 20), memoCut_(p.mem, 80), String(p.ch || 'girl'), now_(), String(p.dev || '')];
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
    if (!dup) sh_('기록').appendRow([now_(), p.g, team, q, memoCut_(p.k, 20), +p.room || 0, memoCut_(p.x, 60), +p.el || 0, p.ef == null || p.ef === '' ? +p.el || 0 : +p.ef]);
    var rank = 0;
    if (String(p.k) === 'escape') {
      // 연말판: 순위 기록(ef = 기억 적는 동안 멈춘 시간 빼고, 힌트 벌점 더한 초)이 짧은 순서. 같으면 먼저 도착한 팀.
      var seen = {}, esc = E.filter(function (e) { if (e.k !== 'escape' || seen[e.t]) return false; seen[e.t] = 1; return true; });
      if (!seen[team]) esc.push({ t: team, ef: p.ef == null || p.ef === '' ? +p.el || 0 : +p.ef, i: 1e9 });
      esc.sort(function (a, b) { return (a.ef - b.ef) || (a.i - b.i); });
      var done = esc.map(function (e) { return e.t; });
      rank = done.indexOf(team) + 1;
    }
    CacheService.getScriptCache().remove('st:' + p.g);
    return { ok: true, rank: rank, status: G.status };
  });
}

/* ---------- 추억 (연말판: 1년 기억 적기 → 칠판 추억 벽) ---------- */
// 한 줄 = (판, 모둠, 누가). 누가 = '(모둠)'이면 모둠이 같이 쓴 칸(재밌었던 일·기억에 남는 순간), 이름이면 그 친구 칸(1년 한마디·고마운 친구).
// 학생 답은 이 선생님 시트에만 저장돼요 (등록부로 보내지 않음). 같은 판·모둠·누가는 마지막 답으로 덮어써요.
function memoCut_(v, n) { return String(v == null ? '' : v).replace(/^[=+\-@]/, "'$&").slice(0, n); }
function memo_(p) {
  return lock_(function () {
    var G = findGame_(p.g); if (!G) return { ok: false, msg: '판 없음' };
    var team = +p.t; if (!(team >= 1 && team <= 15)) return { ok: false, msg: '모둠 번호가 이상해요' };
    var who = memoCut_(p.who || '(모둠)', 20);
    var tm = teams_(p.g).filter(function (x) { return x.t === team; })[0];
    var row = [now_(), String(p.g), team, memoCut_(tm ? tm.name : '', 20), who, memoCut_(p.a1, 80), memoCut_(p.a2, 80), memoCut_(p.a3, 80), memoCut_(p.a4, 100), ''];
    var sh = sh_('추억'), r = rows_('추억');
    for (var i = 0; i < r.length; i++) if (String(r[i][1]) === String(p.g) && +r[i][2] === team && String(r[i][4]) === who) {
      row[9] = String(r[i][9] || ''); sh.getRange(i + 2, 1, 1, row.length).setValues([row]); return { ok: true, updated: true };
    }
    sh.appendRow(row);
    return { ok: true };
  });
}
function memos_(p) {
  if (!pwOk_(p)) return { ok: false, msg: '비밀번호가 맞지 않아요' };
  if (getSet_('관리자비밀번호') === INIT_PW) return { ok: false, msg: '처음 비밀번호를 바꿔야 추억 벽을 볼 수 있어요 (학생 글 보호)' };
  var list = rows_('추억').filter(function (r) { return String(r[1]) === String(p.g); })
    .map(function (r) { return { t: +r[2], name: String(r[3]), who: String(r[4]), a1: String(r[5]), a2: String(r[6]), a3: String(r[7]), a4: String(r[8]), hide: String(r[9]) === 'O' }; });
  return { ok: true, memos: list };
}
function memoHide_(p) {
  if (!pwOk_(p)) return { ok: false, msg: '비밀번호가 맞지 않아요' };
  return lock_(function () {
    var sh = sh_('추억'), r = rows_('추억'), n = 0, who = p.who == null ? null : String(p.who);
    for (var i = 0; i < r.length; i++) if (String(r[i][1]) === String(p.g) && +r[i][2] === +p.t && (who === null || String(r[i][4]) === who)) { sh.getRange(i + 2, 10).setValue(p.hide === '1' ? 'O' : ''); n++; }
    return n ? { ok: true, n: n } : { ok: false, msg: '그 답이 없어요' };
  });
}
