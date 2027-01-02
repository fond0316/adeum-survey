/**
 * 아듬's 수학탐험 — 반 전체 실시간 접속용 서버 (구글 시트 + Apps Script)
 * Made by Cheon_R
 *
 * 설치: 새 구글 시트 → 확장 프로그램 → Apps Script → 이 코드 전체 붙여넣기 → 저장
 *       → setup 한 번 실행(권한 허용) → 배포 → 새 배포 → 웹 앱(실행: 나, 액세스: 모든 사용자) → 웹 앱 URL 복사
 * 코드 수정 후에는 반드시 "배포 관리 → 수정(연필) → 새 버전 → 배포" (새 배포를 만들면 주소가 바뀜)
 *
 * 처음 관리자 비밀번호는 앱 이름(INIT_PW)이고, 처음 로그인할 때 나만의 비밀번호로 바꿔야 해요.
 * 문제 설정은 '설정' 탭에 저장돼요 (지우지 마세요).
 * 속도를 위해 접속 중인 학생 정보는 캐시(CacheService)에 두고, 시트에는 대결 결과만 '기록' 탭에 남겨요.
 */
var VER = '1.2';
var TZ = 'Asia/Seoul';
var ACTIVE_MS = 12000;           // 이 시간 동안 신호가 없으면 접속 종료로 봄
var INVITE_MS = 16000;           // 대결 신청 유효 시간
var MAXP = 60;                   // 한 교실 최대 인원

function setup() {
  var ss = SpreadsheetApp.getActive();
  if (!ss.getSheetByName('기록')) {
    var sh = ss.insertSheet('기록');
    sh.appendRow(['시각', '교실코드', '이긴 학생', '진 학생', '점수', '비고']);
    sh.setFrozenRows(1);
  }
  if (!ss.getSheetByName('설정')) {
    var st = ss.insertSheet('설정');
    st.appendRow(['교실코드', '설정(JSON)', '수정시각']);
    st.setFrozenRows(1);
  }
  return 'ok';
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var out;
  try { out = route(p); } catch (err) { out = { ok: false, err: String(err && err.message || err) }; }
  try { tmAdd_(p, out); } catch (err) { }
  try { lkAdd_(p, out); } catch (err) { }
  var s = JSON.stringify(out), cb = p.callback;
  if (cb && /^[\w.$]+$/.test(cb))
    return ContentService.createTextOutput(cb + '(' + s + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(s).setMimeType(ContentService.MimeType.JSON);
}

// 설정 저장처럼 긴 내용은 POST(폼 전송)로 받아요. 결과는 브라우저가 따로 확인해요.
function doPost(e) {
  var p = (e && e.parameter) || {}, out;
  try { out = route(p); } catch (err) { out = { ok: false, err: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function route(p) {
  if (p.a === 'ping') return { ok: true, ver: VER, app: "아듬's 수학탐험" };
  var room = String(p.room || '').replace(/[^0-9A-Za-z가-힣]/g, '').slice(0, 12);
  if (!room) return { ok: false, err: '교실 코드가 없어요' };
  // 읽기만 하는 요청(위치 맞추기·칠판·상태)은 잠그지 않아요 → 여러 태블릿이 동시에 접속해도 빨라요
  if (p.a === 'sync') { var fast = sync_(load_(room), p, Date.now(), room, false); if (fast) return fast; }
  else if (p.a === 'board') return board_(load_(room), Date.now(), room);
  else if (p.a === 'adm' && p.sub === 'state') return adm_(null, p, Date.now(), room);
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) return { ok: false, busy: 1, err: '잠시 붐벼요' };   // 앱이 알아서 다시 보내요
  try {
    var R = load_(room), now = Date.now(), out;
    switch (p.a) {
      case 'join': out = join_(R, p, now, room); break;
      case 'sync': out = sync_(R, p, now, room, true); break;
      case 'adm': out = adm_(R, p, now, room); break;
      case 'board': out = board_(R, now, room); break;
      case 'challenge': out = challenge_(R, p, now); break;
      case 'reply': out = reply_(R, p, now); break;
      case 'cancel': out = cancel_(R, p, now); break;
      case 'ans': out = ans_(R, p, now, room); break;
      case 'leave': out = leave_(R, p); break;
      case 'drop': out = drop_(R, p, now, room); break;
      case 'rename': out = rename_(R, p, now); break;
      case 'info': out = { ok: true, players: act_(R, now).map(function (x) { return { n: R.players[x].n, lv: R.players[x].lv, w: R.players[x].w, l: R.players[x].l }; }) }; break;
      default: return { ok: false, err: '알 수 없는 요청' };
    }
    save_(room, R);
    return out;
  } finally { lock.releaseLock(); }
}

/* ---------- 게임 제한 시간 (선생님이 시작·지금 종료) ---------- */
function tmKey_(room) { return 'beartm_' + room; }
function tmGet_(room) { var s = CacheService.getScriptCache().get(tmKey_(room)); try { return s ? JSON.parse(s) : null; } catch (e) { return null; } }
function tmPut_(room, t) { CacheService.getScriptCache().put(tmKey_(room), JSON.stringify(t), 21600); }
function tmStart_(R, room, now, min) {
  min = Math.max(1, Math.min(60, num_(min, 10) | 0));
  R.duels = {}; R.inv = {}; R.ev = []; for (var k in R.players) R.players[k].did = null;
  tmPut_(room, { g: now, end: now + min * 60000, rank: null });
  return { ok: true, g: now, left: min * 60000 };
}
function tmStop_(room, now) { var t = tmGet_(room); if (t && t.end > now) { t.end = now; tmPut_(room, t); } return { ok: true }; }
// 접속·칠판 응답에 남은 시간이나 최종 순위를 붙여요. 시작을 누르지 않았으면 아무것도 안 해요.
function tmAdd_(p, out) {
  if (!out || !out.ok || !(p.a === 'sync' || p.a === 'board')) return;
  var room = String(p.room || '').replace(/[^0-9A-Za-z가-힣]/g, '').slice(0, 12), t = tmGet_(room), now = Date.now();
  if (!t || now - t.end > 300000) return;   // 끝나고 5분이 지나면 다시 자유 놀이
  if (t.end > now) { out.game = { g: t.g, left: t.end - now }; return; }
  if (!t.rank) {
    var R = load_(room);
    t.rank = Object.keys(R.players).filter(function (k) { return t.end - R.players[k].t < 30000; }).map(function (k) { var q = R.players[k]; return { n: q.n, pi: q.pi, lv: q.lv, w: q.w, l: q.l }; })
      .sort(function (a, b) { return b.w - a.w || b.lv - a.lv || a.l - b.l; }).slice(0, 40);
    tmPut_(room, t);
  }
  out.game = { g: t.g, over: 1, rank: t.rank };
}

/* ---------- 입장 잠금: ▶ 시작을 누른 동안만 놀 수 있어요 (칠판에서 끌 수 있어요) ---------- */
function lkOn_(room) {
  var c = CacheService.getScriptCache(), v = c.get('bearlk_' + room);
  if (v === null) { v = PropertiesService.getScriptProperties().getProperty('bearlk_' + room) === '0' ? '0' : '1'; c.put('bearlk_' + room, v, 21600); }
  return v === '1';
}
function lkSet_(room, v) {
  v = String(v) === '0' ? '0' : '1';
  PropertiesService.getScriptProperties().setProperty('bearlk_' + room, v);
  CacheService.getScriptCache().put('bearlk_' + room, v, 21600);
  return { ok: true, lock: v === '1' ? 1 : 0 };
}
function lkAdd_(p, out) {
  if (!out || !out.ok || !(p.a === 'sync' || p.a === 'board')) return;
  var room = String(p.room || '').replace(/[^0-9A-Za-z가-힣]/g, '').slice(0, 12), on = lkOn_(room), t = tmGet_(room);
  if (p.a === 'board') out.lock = on ? 1 : 0;
  if (on && !(t && t.end > Date.now())) out.closed = 1;
}

/* ---------- 게임 중 이름 바꾸기 ---------- */
function rename_(R, p, now) {
  var me = R.players[p.id];
  if (!me) return { ok: false, err: '다시 입장해 주세요' };
  var base = String(p.name || '').replace(/^[=+\-@\s]+/, '').slice(0, 6), name = base, c = 1, dup = true, k;
  if (!base) return { ok: false, err: '이름을 적어 주세요' };
  while (dup) {
    dup = false;
    for (k in R.players) if (k !== p.id && R.players[k].n === name && now - R.players[k].t < 60000) { dup = true; c++; name = base.slice(0, 5) + c; break; }
  }
  me.n = name;
  return { ok: true, name: name };
}

/* ---------- 사목: 선공 문제 → 한 수씩 번갈아 (7×6, 칸 0은 왼쪽 아래) ---------- */
var C4_MOVE_MS = 13000;   // 화면에서는 7초. 7초가 지나면 화면이 알아서 놓고, 끊긴 경우에만 서버가 대신 놓아요
function c4new_() { return { ph: 'quiz', b: new Array(43).join('0'), turn: '', n: 0, col: -1, line: [] }; }
function c4view_(R, d) {
  var a = R.players[d.a] || {}, b = R.players[d.b] || {}, c = d.c4 || c4new_();
  return { did: d.id, a: d.a, b: d.b, an: a.n || '', bn: b.n || '', seed: d.seed, round: d.round, sc: d.sc, st: d.st, last: d.last, winner: d.winner, ra: d.ra || {}, win: 1, cv: d.cv,
    g: 'c4', ph: c.ph, b4: c.b, turn: c.turn, n: c.n, col: c.col, line: c.line };
}
function c4begin_(d, who, now) { d.c4.ph = 'move'; d.c4.turn = who; d.rt = now; }
function c4late_(d, now) { return now - (d.rt || d.t) > (d.c4 && d.c4.ph === 'move' ? C4_MOVE_MS : ((d.tm || 20) + 12) * 1000); }
function c4ans_(R, d, p, now, room) {
  if (d.st === 'play' && d.c4 && d.c4.ph === 'quiz') {
    d.ra = d.ra || {};
    if (d.ra[p.id] === undefined) d.ra[p.id] = p.ok === '1' ? 1 : 0;
    var other = p.id === d.a ? d.b : d.a;
    if (d.ra[p.id] === 1) c4begin_(d, p.id, now);
    else if (d.ra[other] !== undefined) c4begin_(d, Math.random() < 0.5 ? d.a : d.b, now);
  }
  return { ok: true, duel: view_(R, d) };
}
function c4line_(b, i) {   // i에 놓은 돌로 4개 이상 이어졌으면 그 칸들
  var r = Math.floor(i / 7), c = i % 7, m = b.charAt(i), D = [[0, 1], [1, 0], [1, 1], [1, -1]];
  for (var k = 0; k < 4; k++) {
    var cells = [i];
    for (var s = -1; s <= 1; s += 2)
      for (var t = 1; t < 7; t++) {
        var y = r + D[k][0] * t * s, x = c + D[k][1] * t * s;
        if (y < 0 || y > 5 || x < 0 || x > 6 || b.charAt(y * 7 + x) !== m) break;
        cells.push(y * 7 + x);
      }
    if (cells.length >= 4) return cells;
  }
  return null;
}
function c4put_(R, d, col, now, room) {
  var c = d.c4, i = -1;
  for (var r = 0; r < 6; r++) if (c.b.charAt(r * 7 + col) === '0') { i = r * 7 + col; break; }
  if (i < 0) return false;
  c.b = c.b.slice(0, i) + (c.turn === d.a ? '1' : '2') + c.b.slice(i + 1);
  c.n++; c.col = col;
  var line = c4line_(c.b, i);
  if (line || c.n >= 42) {
    c.line = line || [];
    d.st = 'done'; d.winner = line ? c.turn : null;
    d.sc = line ? (c.turn === d.a ? [1, 0] : [0, 1]) : [0, 0];
    log_(R, d, room);
    var an = (R.players[d.a] || {}).n || '', bn = (R.players[d.b] || {}).n || '';
    ev_(R, now, 'duel', d.winner ? (d.winner === d.a ? an : bn) : an, d.winner ? (d.winner === d.a ? bn : an) : bn, d.winner ? '사목 네 개 잇기' : '사목', d.winner ? 1 : 0);
  } else { c.turn = c.turn === d.a ? d.b : d.a; d.rt = now; }
  return true;
}
function c4tick_(R, d, now, room) {
  if (!c4late_(d, now)) return;
  if (d.c4.ph !== 'move') { c4begin_(d, Math.random() < 0.5 ? d.a : d.b, now); return; }
  var free = [];
  for (var col = 0; col < 7; col++) if (d.c4.b.charAt(35 + col) === '0') free.push(col);
  if (free.length) c4put_(R, d, free[Math.floor(Math.random() * free.length)], now, room);
}
function drop_(R, p, now, room) {
  var me = R.players[p.id], d = me && R.duels[me.did];
  if (!d || d.g !== 'c4' || String(d.id) !== String(p.did)) return { ok: false, err: '대결이 없어요' };
  var col = parseInt(p.col, 10);
  if (d.st === 'play' && d.c4.ph === 'move' && d.c4.turn === p.id && d.c4.n === parseInt(p.n, 10) && col >= 0 && col < 7) c4put_(R, d, col, now, room);
  return { ok: true, duel: view_(R, d) };
}

/* ---------- 저장 ---------- */
function fresh_() { return { n: 0, players: {}, inv: {}, duels: {}, dn: 0, ev: [] }; }
function load_(room) {
  var c = CacheService.getScriptCache(), s = c.get('bear_' + room), R;
  if (!s) return fresh_();
  try { R = JSON.parse(s); } catch (e) { return fresh_(); }
  // 학생마다 따로 저장해 둔 최신 위치를 합쳐요 (sync가 잠금 없이 저장한 것)
  var ids = Object.keys(R.players);
  if (ids.length) {
    var m = c.getAll(ids.map(function (k) { return posKey_(room, k); })) || {};
    ids.forEach(function (k) {
      var v = m[posKey_(room, k)], o;
      if (!v) return;
      try { o = JSON.parse(v); } catch (e) { return; }
      if (o.t >= R.players[k].t && o.dev === R.players[k].dev) for (var f in o) R.players[k][f] = o[f];
    });
  }
  return R;
}
function posKey_(room, id) { return 'bearpos_' + room + '_' + id; }
function posPut_(room, id, q) {
  CacheService.getScriptCache().put(posKey_(room, id), JSON.stringify({ dev: q.dev, x: q.x, z: q.z, yaw: q.yaw, lv: q.lv, w: q.w, l: q.l, zn: q.zn, eq: q.eq, b: q.b, t: q.t }), 300);
}
function save_(room, R) { CacheService.getScriptCache().put('bear_' + room, JSON.stringify(R), 21600); }
function act_(R, now) { return Object.keys(R.players).filter(function (k) { return now - R.players[k].t < ACTIVE_MS; }); }
function num_(v, d) { v = parseFloat(v); return isFinite(v) ? v : d; }

/* ---------- 입장 / 동기화 ---------- */
function join_(R, p, now, room) {
  var dev = String(p.dev || '').slice(0, 24), name = String(p.name || '곰곰이').replace(/^[=+\-@\s]+/, '').slice(0, 6) || '곰곰이', id = null, k;
  for (k in R.players) if (R.players[k].dev === dev) { id = k; break; }
  if (!id) {
    if (Object.keys(R.players).length >= MAXP) {   // 오래된 사람부터 정리
      for (k in R.players) if (now - R.players[k].t > 60000) delete R.players[k];
      if (Object.keys(R.players).length >= MAXP) return { ok: false, err: '교실이 가득 찼어요' };
    }
    R.n++; id = 'p' + (1000 + R.n);
  }
  var base = name, c = 1, dup = true;
  while (dup) {
    dup = false;
    for (k in R.players) if (k !== id && R.players[k].n === name && now - R.players[k].t < 60000) { dup = true; c++; name = base.slice(0, 5) + c; break; }
  }
  var o = R.players[id] || {}, od = o.did && R.duels[o.did];
  if (od && (od.st === 'play' || od.st === 'wait')) od.st = 'abort';   // 새로고침으로 다시 들어오면 하던 대결은 취소 (상대가 멈추지 않게)
  for (k in R.players) if (k !== id && now - R.players[k].t > 90000) delete R.players[k];
  for (k in R.inv) if (now - R.inv[k].ts > INVITE_MS) delete R.inv[k];
  for (k in R.duels) if (now - R.duels[k].t > 1800000) delete R.duels[k];
  R.players[id] = { dev: dev, n: name, pi: num_(p.pi, 0) | 0, x: num_(p.x, 0), z: num_(p.z, 7), yaw: 0, lv: num_(p.lv, 0) | 0, w: num_(p.w, 0) | 0, l: num_(p.l, 0) | 0, zn: 'island', eq: '', t: now, did: null };
  cvInit_(R, room);
  ev_(R, now, 'join', name);
  return { ok: true, id: id, name: name, n: act_(R, now).length, cfg: cfgGet_(room) };
}

// locked=false: 잠금 없이 읽기만. 교실 기록(R)을 바꿔야 할 일이 있으면 null을 돌려주고, 잠근 뒤 다시 불러요.
function sync_(R, p, now, room, locked) {
  var me = R.players[p.id];
  if (!me) return { ok: false, rejoin: 1 };
  var nz = p.zn === 'exile' ? 'exile' : 'island', d0 = me.did ? R.duels[me.did] : null;
  if (!locked && (nz !== me.zn || R.cv === undefined || (me.did && !d0) || (d0 && dueDuel_(R, d0, now)))) return null;
  me.x = num_(p.x, me.x); me.z = num_(p.z, me.z); me.yaw = num_(p.yaw, me.yaw);
  me.lv = num_(p.lv, me.lv) | 0; me.w = num_(p.w, me.w) | 0; me.l = num_(p.l, me.l) | 0;
  if (nz !== me.zn) ev_(R, now, nz === 'exile' ? 'exile' : 'escape', me.n);
  me.zn = nz; me.eq = String(p.eq || '').slice(0, 12); me.b = p.b === '1' ? 1 : 0;
  me.t = now;
  posPut_(room, p.id, me);
  var k, list = [];
  for (k in R.players) {
    var q = R.players[k];
    if (k === p.id || now - q.t >= ACTIVE_MS) continue;
    list.push({ id: k, n: q.n, pi: q.pi, x: q.x, z: q.z, yaw: q.yaw, lv: q.lv, w: q.w, l: q.l, zn: q.zn, eq: q.eq, b: q.b || 0 });
  }
  var out = { ok: true, now: now, players: list, total: list.length + 1 };
  cvInit_(R, room);
  if (String(p.cv) !== String(R.cv)) out.cfg = cfgGet_(room);
  var iv = R.inv[p.id];
  if (iv && now - iv.ts <= INVITE_MS) { var f = R.players[iv.from]; out.inv = { did: iv.did, from: iv.from, name: f ? f.n : '', pi: f ? f.pi : 0, lv: f ? f.lv : 0, w: f ? f.w : 0 }; }
  if (out.inv && R.duels[iv.did] && R.duels[iv.did].g) out.inv.g = R.duels[iv.did].g;
  if (me.did) {
    var d = R.duels[me.did];
    if (!d) me.did = null;
    else {
      if (locked) checkDuel_(R, d, now, room);
      out.duel = view_(R, d);
    }
  }
  return out;
}

/* ---------- 대결 ---------- */
function view_(R, d) {
  var a = R.players[d.a] || {}, b = R.players[d.b] || {};
  if (d.g === 'c4') return c4view_(R, d);
  return { did: d.id, a: d.a, b: d.b, an: a.n || '', bn: b.n || '', seed: d.seed, round: d.round, sc: d.sc, st: d.st, last: d.last, winner: d.winner, ra: d.ra || {}, win: d.win || 2, cv: d.cv };
}
// 두 사람 중 한 명이 이미 다른 대결로 갔거나 나간 대결 (세 명이 엇갈려 신청하면 생겨요 → 남은 학생이 '생각 중'에서 멈춤)
function orphan_(R, d) { var A = R.players[d.a], B = R.players[d.b]; return !A || !B || A.did !== d.id || B.did !== d.id; }
// 시간이 지나 상태를 바꿔야 하는 대결인지 (신청 만료·연결 끊김·라운드 시간 초과)
function dueDuel_(R, d, now) {
  if (d.st === 'wait') return now - d.t > INVITE_MS;
  if (d.st !== 'play') return false;
  if (orphan_(R, d)) return true;
  if (d.g === 'c4' && R.players[d.a] && R.players[d.b] && (now - R.players[d.a].t > 15000 || now - R.players[d.b].t > 15000 || c4late_(d, now))) return true;
  if (d.g === 'c4') return false;
  var A = R.players[d.a], B = R.players[d.b];
  return !A || !B || now - A.t > 15000 || now - B.t > 15000 || late_(R, d, now);
}
function late_(R, d, now) { return now - (d.rt || d.t) > ((d.tm || 20) + 12) * 1000; }   // 제한시간 + 여유 12초 (해설 보는 시간·느린 인터넷)
function checkDuel_(R, d, now, room) {
  if (d.st === 'wait' && now - d.t > INVITE_MS) d.st = 'cancel';
  if (d.st === 'play' && orphan_(R, d)) { d.st = 'abort'; return; }
  if (d.st === 'play') {
    var A = R.players[d.a], B = R.players[d.b];
    if (!A || !B || now - A.t > 15000 || now - B.t > 15000) d.st = 'abort';
    else if (d.g === 'c4') c4tick_(R, d, now, room);
    else if (late_(R, d, now)) {   // 답이 안 온 학생은 오답으로 보고 라운드를 끝내요 (대결이 멈추지 않게)
      d.ra = d.ra || {};
      endRound_(R, d, d.ra[d.a] === 1 ? d.a : (d.ra[d.b] === 1 ? d.b : null), now, room);
    }
  }
}
function challenge_(R, p, now) {
  var me = R.players[p.id], to = R.players[p.to];
  if (!me || !to) return { ok: false, err: '상대를 찾지 못했어요' };
  if (me.did) return { ok: false, err: '이미 대결 중이에요' };
  var iv = R.inv[p.id];       // 서로 동시에 신청한 경우: 자동 수락
  if (iv && iv.from === p.to && p.c4 !== '1' && R.duels[iv.did]) R.duels[iv.did].g = '';
  if (iv && iv.from === p.to && now - iv.ts <= INVITE_MS) return accept_(R, p.id, iv, now);
  if (iv && now - iv.ts <= INVITE_MS && R.duels[iv.did] && R.duels[iv.did].st === 'wait') return { ok: false, err: '먼저 받은 신청이 있어요' };
  if (to.did || now - to.t > ACTIVE_MS) return { ok: false, err: '상대는 지금 대결할 수 없어요' };
  var pv = R.inv[p.to];
  if (pv && now - pv.ts <= INVITE_MS && R.duels[pv.did] && R.duels[pv.did].st === 'wait') return { ok: false, err: '상대가 다른 신청을 받는 중이에요' };
  R.dn++;
  var did = 'd' + R.dn;
  R.duels[did] = { id: did, a: p.id, b: p.to, seed: 1 + Math.floor(Math.random() * 900000), round: 1, sc: [0, 0], st: 'wait', ra: {}, last: null, winner: null, t: now, win: R.win || 2, tm: R.tm || 20, cv: R.cv };
  if (p.g === 'c4' && p.c4 === '1') R.duels[did].g = 'c4';
  R.inv[p.to] = { from: p.id, did: did, ts: now };
  me.did = did;
  return { ok: true, did: did };
}
function accept_(R, meId, iv, now) {
  var d = R.duels[iv.did];
  if (!d) return { ok: false, err: '신청이 사라졌어요' };
  var from = R.players[d.a];
  if (d.st !== 'wait' || !from || from.did !== d.id) { delete R.inv[meId]; return { ok: false, err: '상대가 다른 대결을 시작했어요' }; }
  d.st = 'play'; d.t = now; d.rt = now; R.players[meId].did = d.id; delete R.inv[meId];
  if (d.g === 'c4') d.c4 = c4new_();
  return { ok: true, did: d.id };
}
function reply_(R, p, now) {
  var me = R.players[p.id], iv = R.inv[p.id];
  if (!me || !iv) return { ok: false, err: '신청이 없어요' };
  var d = R.duels[iv.did];
  if (d && d.g === 'c4' && p.c4 !== '1') d.g = '';   // 예전 화면이 받으면 수학 대결로
  if (p.yes === '1' && d && d.st === 'wait' && now - iv.ts <= INVITE_MS && !me.did) return accept_(R, p.id, iv, now);
  if (d && d.st === 'wait') d.st = 'declined';
  delete R.inv[p.id];
  return { ok: true, declined: 1 };
}
function cancel_(R, p, now) {
  var me = R.players[p.id];
  if (!me) return { ok: false };
  var d = R.duels[me.did];
  if (d && d.st === 'wait') { d.st = 'cancel'; delete R.inv[d.b]; }
  return { ok: true };
}
function ans_(R, p, now, room) {
  var me = R.players[p.id], d = me && R.duels[me.did];
  if (!d || (p.did && String(d.id) !== String(p.did))) return { ok: false, err: '대결이 없어요' };
  checkDuel_(R, d, now, room);
  if (d.g === 'c4') return c4ans_(R, d, p, now, room);
  if (d.st !== 'play' || d.round !== (parseInt(p.round, 10) || 0)) return { ok: true, duel: view_(R, d) };
  d.ra = d.ra || {};
  if (d.ra[p.id] === undefined) d.ra[p.id] = p.ok === '1' ? 1 : 0;
  var other = p.id === d.a ? d.b : d.a, w = null, decided = false;
  if (p.ok === '1') { w = p.id; decided = true; }
  else if (d.ra[other] !== undefined) { decided = true; if (d.ra[other] === 1) w = other; }
  if (decided) endRound_(R, d, w, now, room);
  return { ok: true, duel: view_(R, d) };
}
function endRound_(R, d, w, now, room) {
  if (w === d.a) d.sc[0]++; else if (w === d.b) d.sc[1]++;
  d.last = { r: d.round, w: w };
  var W = d.win || 2;
  if (d.sc[0] >= W || d.sc[1] >= W || d.round >= 2 * W - 1) {
    d.st = 'done';
    d.winner = d.sc[0] > d.sc[1] ? d.a : (d.sc[1] > d.sc[0] ? d.b : null);
    log_(R, d, room);
    var an = (R.players[d.a] || {}).n || '', bn = (R.players[d.b] || {}).n || '';
    ev_(R, now, 'duel', d.winner ? (d.winner === d.a ? an : bn) : an, d.winner ? (d.winner === d.a ? bn : an) : bn, d.winner ? Math.max(d.sc[0], d.sc[1]) + ':' + Math.min(d.sc[0], d.sc[1]) : d.sc[0] + ':' + d.sc[1], d.winner ? 1 : 0);
  } else { d.round++; d.ra = {}; d.rt = now; }
}
function leave_(R, p) {
  var me = R.players[p.id];
  if (me && (!p.did || String(me.did) === String(p.did))) {   // 늦게 온 '나가기'가 새 대결을 끊지 않게
    var d = R.duels[me.did];
    me.did = null;
    if (d && d.st === 'wait' && d.a === p.id) { d.st = 'cancel'; if (R.inv[d.b] && R.inv[d.b].did === d.id) delete R.inv[d.b]; }
    if (d && R.players[d.a] && R.players[d.b] && !R.players[d.a].did && !R.players[d.b].did) delete R.duels[d.id];
  }
  return { ok: true };
}
function log_(R, d, room) {
  try {
    var sh = SpreadsheetApp.getActive().getSheetByName('기록');
    if (!sh) return;
    var a = R.players[d.a] || {}, b = R.players[d.b] || {};
    var win = d.winner === d.a ? a.n : (d.winner === d.b ? b.n : '무승부');
    var lose = d.winner === d.a ? b.n : (d.winner === d.b ? a.n : '');
    sh.appendRow([Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'), room, win, lose, d.sc[0] + ':' + d.sc[1], '']);
  } catch (e) { }
}

/* ---------- 최근 소식 / 칠판 ---------- */
function ev_(R, now, k, a, b, sc, w) {
  R.ev = R.ev || [];
  R.ev.push({ t: now, k: k, a: a || '', b: b || '', sc: sc || '', w: w || 0 });
  if (R.ev.length > 40) R.ev = R.ev.slice(-40);
}
function board_(R, now, room) {
  var k, list = [], duels = [];
  for (k in R.players) {
    var q = R.players[k];
    if (now - q.t >= ACTIVE_MS) continue;
    list.push({ id: k, n: q.n, pi: q.pi, x: q.x, z: q.z, yaw: q.yaw, lv: q.lv, w: q.w, l: q.l, zn: q.zn, eq: q.eq, b: q.b || 0, did: q.did || '' });
  }
  for (k in R.duels) {
    var d = R.duels[k];
    if (d.st !== 'play') continue;
    var A = R.players[d.a] || {}, B = R.players[d.b] || {};
    duels.push({ a: d.a, b: d.b, an: A.n || '', bn: B.n || '', sc: d.sc, round: d.round, win: d.win || 2 });
  }
  cvInit_(R, room);
  return { ok: true, now: now, players: list, duels: duels, ev: (R.ev || []).slice(-25), cv: R.cv };
}

/* ---------- 교사 설정 (비밀번호 + 문제 설정) ---------- */
function cvInit_(R, room) {
  if (R.cv === undefined) { var c = cfgGet_(room); R.cv = c.cv || 0; R.win = c.win || 2; R.tm = Number(c.time) || 20; }
}
function pwGet_(room) { return PropertiesService.getScriptProperties().getProperty('pw_' + room) || ''; }
function cfgGet_(room) {
  var cache = CacheService.getScriptCache(), s = cache.get('bearcfg_' + room), cfg = { cv: 0 };
  if (s) { try { return JSON.parse(s); } catch (e) { } }
  try {
    var sh = SpreadsheetApp.getActive().getSheetByName('설정');
    if (sh) {
      var v = sh.getDataRange().getValues();
      for (var i = 1; i < v.length; i++) if (String(v[i][0]) === room) { cfg = JSON.parse(v[i][1]); break; }
    }
  } catch (e) { cfg = { cv: 0 }; }
  try { cache.put('bearcfg_' + room, JSON.stringify(cfg), 21600); } catch (e) { }
  return cfg;
}
function cfgPut_(room, cfg) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName('설정');
  if (!sh) { sh = ss.insertSheet('설정'); sh.appendRow(['교실코드', '설정(JSON)', '수정시각']); sh.setFrozenRows(1); }
  var js = JSON.stringify(cfg), v = sh.getDataRange().getValues(), row = 0, now = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss');
  for (var i = 1; i < v.length; i++) if (String(v[i][0]) === room) { row = i + 1; break; }
  if (row) { sh.getRange(row, 2).setValue(js); sh.getRange(row, 3).setValue(now); } else sh.appendRow([room, js, now]);
  CacheService.getScriptCache().put('bearcfg_' + room, js, 21600);
}
var INIT_PW = '수학탐험';   // 처음 비밀번호 = 앱 이름 (첫 로그인 때 반드시 바꿔요)
function adm_(R, p, now, room) {
  var pw = pwGet_(room), sub = p.sub, given = String(p.pw || ''), must = pw ? 0 : 1, cur = pw || INIT_PW;
  if (sub === 'state') return { ok: true, haspw: 1, must: must, cfg: cfgGet_(room), ver: VER };
  // 틀린 비밀번호는 기기당 10분에 5번까지
  var cache = CacheService.getScriptCache(), bk = 'bad_' + room + '_' + String(p.dv || '').replace(/[^\w-]/g, '').slice(0, 30), bad = Number(cache.get(bk) || 0);
  if (bad >= 5) return { ok: false, err: '비밀번호를 여러 번 틀려서 10분 동안 잠겼어요. 잠시 후 다시 해 주세요', lock: 1 };
  if (given !== cur) { try { cache.put(bk, String(bad + 1), 600); } catch (e) { } return { ok: false, err: '비밀번호가 달라요', bad: 1 }; }
  if (bad) { try { cache.remove(bk); } catch (e) { } }
  if (sub === 'login') return { ok: true, must: must };
  if (sub === 'chpw') {
    var np = String(p.npw || '');
    if (np.length < 4) return { ok: false, err: '새 비밀번호는 4자리 이상이어야 해요' };
    if (np === INIT_PW) return { ok: false, err: '처음 비밀번호와 다른 것으로 정해 주세요' };
    PropertiesService.getScriptProperties().setProperty('pw_' + room, np);
    return { ok: true };
  }
  if (must) return { ok: false, err: '먼저 비밀번호를 바꿔 주세요', must: 1 };
  if (sub === 'save') {
    var cfg;
    try { cfg = JSON.parse(String(p.cfg || '{}')); } catch (e) { return { ok: false, err: '설정 형식이 올바르지 않아요' }; }
    var js = JSON.stringify(cfg);
    if (js.length > 45000) return { ok: false, err: '설정이 너무 커요 (직접 넣은 문제를 줄여 주세요)' };
    cvInit_(R, room);
    cfg.cv = (R.cv || 0) + 1;
    cfgPut_(room, cfg);
    R.cv = cfg.cv; R.win = cfg.win || 2; R.tm = Number(cfg.time) || 20;
    return { ok: true, cv: cfg.cv };
  }
  if (sub === 'start') return tmStart_(R, room, now, p.min);
  if (sub === 'stop') return tmStop_(room, now);
  if (sub === 'lock') return lkSet_(room, p.v);
  if (sub === 'clear') { var cv = R.cv, w = R.win; var n = fresh_(); n.cv = cv; n.win = w; n.tm = R.tm; n.n = R.n; n.dn = R.dn; for (var k in R) delete R[k]; for (var k2 in n) R[k2] = n[k2]; return { ok: true, cleared: 1 }; }
  return { ok: false, err: '알 수 없는 요청' };
}
