/**
 * 수학여행 원정대 GAS (Cheon-R-field-trip-mission.gs)
 *
 * [설치]
 * 1) 구글 시트를 하나 만들고 확장 프로그램 > Apps Script 에 이 코드를 통째로 붙여넣기
 * 2) 함수 목록에서 setup 을 한 번 실행 (권한 허용) -> 탭 4개가 자동으로 생기고
 *    '팀배정' 탭에 숙소팀 명단이 미리 채워져요. 사진 폴더도 자동 생성돼요.
 * 3) 배포 > 새 배포 > 웹 앱 (실행: 나 / 액세스: 모든 사용자)
 *    * 코드를 고친 뒤에는 반드시 [배포 관리 > 수정 > 새 버전]으로 재배포 (새 배포 금지)
 * 4) 학생 링크:  앱주소.html?gas=웹앱주소
 *
 * [시트 탭]
 *  팀배정  : 학년/반/번호/이름/팀명/팀장  (팀장 칸에 O 표시하면 그 학생만 팀 미션 제출, 비우면 팀원 누구나)
 *            숙소팀 명단은 setup 실행 시 자동으로 채워지고, 방장 6명이 팀장(O)으로 들어가 있어요.
 *  담임 입장코드: 처음엔 'trip' 이에요. 앱의 담임 입장에서 들어가면 바로 바꾸라고 안내해요.
 *  제출    : 학생이 제출한 내용 (학년/반/번호 따로 -> 정렬 쉬움), 사진은 링크
 *  플레이어: 캐릭터/별명/코인
 *  상자    : 랜덤 상자 결과
 *  공지확인: 전체 공지를 팀장이 '확인했어요' 누른 기록 (앱이 자동 관리)
 *  쪽지    : 담임 ↔ 팀장 쪽지 (앱의 💌 쪽지함). 직접 지우지 말고 앱의 초기화를 쓰세요
 */
var FOLDER_ID = '';                       // 비워 두면 '수학여행미션_사진' 폴더 자동 생성
var FOLDER_NAME = '수학여행미션_사진';
var SHEET_SUBMIT = '제출';
var SHEET_ROSTER = '팀배정';
var SHEET_PLAYER = '플레이어';
var SHEET_BOX = '상자';
var SHEET_MSG = '쪽지';
var SHEET_ACK = '공지확인';
var SHEET_REVIEW = '앱후기';
// 후기 칩 문구는 HTML과 반드시 똑같아야 해요 (칩마다 열이 생기고 해당하면 O 표시)
var GOOD_CHIPS = ['재미있었어요', '신선했어요', '추억 만들기 좋았어요', '친구와 더 친해졌어요', '미션 깨는 게 즐거웠어요', '게임 같아서 좋았어요', '사진 찍는 게 좋았어요', '코인·순위가 재밌었어요'];
var BAD_CHIPS = ['미션이 어려웠어요', '미션이 너무 많았어요', '입력·사진 올리기가 불편했어요', '느리거나 오류가 있었어요', '디자인이 아쉬워요'];
var IMP_KINDS = ['기능 요청', '오류', '디자인', '기타'];
var REVIEW_ALLOW = ['이름 없이', '쓰지 말아주세요'];
var MAX_ITEMS = 6;
var MAX_PHOTOS = 3;
var TOTAL_MISSIONS = 18;                  // HTML의 '히든 제외' 미션 수와 같아야 해요
var HIDDEN_IDS = ['E2'];                  // 히든 미션: 코인·상자·진행도와 무관 (HTML의 hidden:true 미션 ID)
var DEFAULT_GRADE = 1;
var COIN_PERSONAL = 10, COIN_OPTIONAL = 15, COIN_TEAM = 15;
var DOUBLE_CAP = 40;                      // '코인 2배' 상자의 최대 추가 코인
var DEFAULT_ADMIN_CODE = 'trip';   // 처음 한 번만 쓰고 바로 바꾸게 돼요
var TEACHER_TEAM = '담임 체험';
var CHARS = ['🦊', '🐯', '🐻', '🐼', '🐰', '🐸', '🦁', '🐧', '🐶', '🐱', '🐹', '🐨', '🐵', '🐔', '🦄', '🐙', '🦖', '🐳', '🦋', '🐢'];

// 숙소팀 명단 (setup 실행 시 '팀배정' 탭이 비어 있을 때만 채워져요) [학년,반,번호,이름,팀명,팀장]
var ROSTER_SEED = [
  [1,4,25,'황도현','레드팀','O'],[1,4,10,'신민지','레드팀',''],[1,4,18,'장예서','레드팀',''],[1,4,27,'황현서','레드팀',''],
  [1,4,4,'김지효','블루팀','O'],[1,4,29,'남예원','블루팀',''],[1,4,30,'강윤정','블루팀',''],
  [1,4,24,'함서현','그린팀','O'],[1,4,6,'반수연','그린팀',''],[1,4,7,'반지율','그린팀',''],[1,4,23,'최예린','그린팀',''],
  [1,4,28,'박소영','오렌지팀','O'],[1,4,1,'강예인','오렌지팀',''],[1,4,9,'서한나','오렌지팀',''],
  [1,4,15,'이지민','퍼플팀','O'],[1,4,11,'유한서','퍼플팀',''],[1,4,13,'이유나','퍼플팀',''],[1,4,19,'전소은','퍼플팀',''],
  [1,4,12,'윤라희','스카이팀','O'],[1,4,8,'방세영','스카이팀',''],[1,4,16,'이향서','스카이팀',''],[1,4,22,'조현서','스카이팀',''],
  [1,4,14,'','솔로 원정대','']
];

var ROSTER_H = ['학년', '반', '번호', '이름', '팀명', '팀장'];
var PLAYER_H = ['키', '학년', '반', '번호', '이름', '팀명', '캐릭터', '별명', '코인', '갱신'];
var ACK_H = ['공지ID', '팀', '팀장', '확인시각'];
var MSG_H = ['ID', '시각', '보낸이', '이름', '보낸팀', '받는이', '내용'];
var BOX_H = ['상자ID', '키', '미션ID', '미션', '상자1', '상자2', '상자3', '상자4', '상자5', '선택', '획득코인', '시각'];
function reviewHeaders_() {
  var h = ['시각', '학년', '반', '번호', '이름', '팀명', '별점'];
  GOOD_CHIPS.forEach(function (c) { h.push('좋았던점_' + c); });
  h.push('좋았던점_기타');
  BAD_CHIPS.forEach(function (c) { h.push('아쉬운점_' + c); });
  return h.concat(['한줄후기', '개선종류', '개선내용', '소개자료사용']);
}
function submitHeaders_() {
  var h = ['시각', '학년', '반', '번호', '이름', '팀명', '팀장', '장소', '미션ID', '미션', '구분'];
  for (var i = 1; i <= MAX_ITEMS; i++) { h.push('항목' + i); h.push('답변' + i); }
  for (var j = 1; j <= MAX_PHOTOS; j++) h.push('사진' + j);
  return h;
}
var S_ID = 8, S_SCOPE = 10, S_TEAM = 5, S_PHOTO0 = 11 + MAX_ITEMS * 2;

/* ===== 공통 ===== */
function nowKST_() { return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'); }
function num_(v) { var n = parseInt(String(v).replace(/[^0-9]/g, ''), 10); return isNaN(n) ? 0 : n; }
function key_(g, c, n) { return num_(g) + '-' + num_(c) + '-' + num_(n); }
function sheet_(name, headers) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold').setBackground('#ece8f8');
    sh.setFrozenRows(1);
  }
  return sh;
}
function folder_() {
  if (FOLDER_ID) return DriveApp.getFolderById(FOLDER_ID);
  var props = PropertiesService.getScriptProperties();
  var id = props.getProperty('PHOTO_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder(FOLDER_NAME);
  props.setProperty('PHOTO_FOLDER_ID', f.getId());
  return f;
}
function setup() {
  var r = sheet_(SHEET_ROSTER, ROSTER_H);
  if (r.getLastRow() < 2) r.getRange(2, 1, ROSTER_SEED.length, 6).setValues(ROSTER_SEED);
  sheet_(SHEET_SUBMIT, submitHeaders_());
  sheet_(SHEET_PLAYER, PLAYER_H);
  sheet_(SHEET_BOX, BOX_H);
  sheet_(SHEET_MSG, MSG_H);
  sheet_(SHEET_ACK, ACK_H);
  sheet_(SHEET_REVIEW, reviewHeaders_());
  folder_();
  return 'OK';
}
function jsonp_(cb, obj) {
  var txt = JSON.stringify(obj);
  if (cb && /^[A-Za-z0-9_]+$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + txt + ')').setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.JSON);
}
function withLock_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try { return fn(); } finally { try { lock.releaseLock(); } catch (x) {} }
}

/* ===== 명단·플레이어 ===== */
function roster_() {
  var sh = sheet_(SHEET_ROSTER, ROSTER_H);
  var last = sh.getLastRow(), out = [];
  if (last < 2) return out;
  var v = sh.getRange(2, 1, last - 1, 6).getValues();
  for (var i = 0; i < v.length; i++) {
    if (!v[i][2] && !v[i][4]) continue;
    var g = num_(v[i][0]) || DEFAULT_GRADE, c = num_(v[i][1]), n = num_(v[i][2]);
    out.push({ g: g, c: c, n: n, key: key_(g, c, n), name: String(v[i][3] || ''), team: String(v[i][4] || '').trim(), leader: String(v[i][5] || '').trim() !== '' });
  }
  return out;
}
function players_() {
  var sh = sheet_(SHEET_PLAYER, PLAYER_H);
  var last = sh.getLastRow(), map = {};
  if (last < 2) return { sh: sh, map: map };
  var v = sh.getRange(2, 1, last - 1, PLAYER_H.length).getValues();
  for (var i = 0; i < v.length; i++) {
    map[String(v[i][0])] = { row: i + 2, key: String(v[i][0]), g: v[i][1], c: v[i][2], n: v[i][3], name: v[i][4], team: v[i][5], ch: v[i][6], nick: v[i][7], coins: Number(v[i][8]) || 0 };
  }
  return { sh: sh, map: map };
}
function savePlayer_(sh, p) {
  sh.getRange(p.row, 1, 1, PLAYER_H.length).setValues([[p.key, p.g, p.c, p.n, p.name, p.team, p.ch || '', p.nick || '', p.coins, nowKST_()]]);
}
// 플레이어 행을 보장하고 반환 (없으면 만든다)
function ensurePlayer_(P, info) {
  var p = P.map[info.key];
  if (!p) {
    P.sh.appendRow([info.key, info.g, info.c, info.n, info.name || '', info.team || '', '', '', 0, nowKST_()]);
    p = { row: P.sh.getLastRow(), key: info.key, g: info.g, c: info.c, n: info.n, name: info.name || '', team: info.team || '', ch: '', nick: '', coins: 0 };
    P.map[info.key] = p;
  } else {
    var changed = false;
    if (info.name && p.name !== info.name) { p.name = info.name; changed = true; }
    if (info.team && p.team !== info.team) { p.team = info.team; changed = true; }
    if (changed) savePlayer_(P.sh, p);
  }
  return p;
}
function addCoins_(P, info, amount) {
  var p = ensurePlayer_(P, info);
  p.coins = (Number(p.coins) || 0) + amount;
  savePlayer_(P.sh, p);
  return p;
}
function identify_(ro, g, c, n, name) {
  var key = key_(g, c, n);
  for (var i = 0; i < ro.length; i++) if (ro[i].key === key) return { found: true, e: ro[i], key: key };
  return { found: false, key: key, e: { g: num_(g) || DEFAULT_GRADE, c: num_(c), n: num_(n), key: key, name: String(name || ''), team: '명단외_' + key, leader: false } };
}

function props_() { return PropertiesService.getScriptProperties(); }
function adminCode_() { return props_().getProperty('ADMIN_CODE') || DEFAULT_ADMIN_CODE; }
function checkCode_(c) { return String(c || '') === adminCode_(); }
function deadlines_() {
  var s = props_().getProperty('DEADLINES');
  try { return s ? JSON.parse(s) : {}; } catch (e) { return {}; }
}
function noticeObj_() {
  var s = props_().getProperty('NOTICE');
  try { return s ? JSON.parse(s) : null; } catch (e) { return null; }
}
function ackRows_(nid) {
  var sh = sheet_(SHEET_ACK, ACK_H), last = sh.getLastRow(), out = [];
  if (last >= 2) {
    var v = sh.getRange(2, 1, last - 1, 4).getValues();
    for (var i = 0; i < v.length; i++) if (String(v[i][0]) === String(nid)) out.push({ team: String(v[i][1]), name: String(v[i][2]), t: fmtT_(v[i][3]) });
  }
  return out;
}
function teamNames_() {
  var s = props_().getProperty('TEAM_NAMES');
  try { return s ? JSON.parse(s) : {}; } catch (e) { return {}; }
}
// 학생 신원 또는 담임(체험) 신원. 담임인데 코드가 틀리면 null
function idn_(ro, p) {
  if (String(p.role) === 'teacher') {
    if (!checkCode_(p.code)) return null;
    return { found: true, teacher: true, key: '0-0-0', e: { g: 0, c: 0, n: 0, key: '0-0-0', name: '담임', team: TEACHER_TEAM, leader: false } };
  }
  return identify_(ro, p.grade, p.cls, p.no, p.name);
}

/* ===== 상태 조회 ===== */
function state_(ro, idn) {
  var P = players_();
  var team = idn.e.team, members = [], leaders = [];
  if (idn.found) {
    for (var i = 0; i < ro.length; i++) {
      if (ro[i].team !== team) continue;
      var pl = P.map[ro[i].key];
      members.push({ key: ro[i].key, no: ro[i].n, name: ro[i].name, char: pl ? pl.ch : '', nick: pl ? pl.nick : '', leader: ro[i].leader });
      if (ro[i].leader) leaders.push(ro[i].key);
    }
  }
  var me = P.map[idn.key];
  var done = {}, doneArr = [];
  var ssh = sheet_(SHEET_SUBMIT, submitHeaders_());
  var last = ssh.getLastRow();
  if (last >= 2) {
    var v = ssh.getRange(2, 1, last - 1, 11).getValues();
    for (var j = 0; j < v.length; j++) {
      var id = String(v[j][S_ID]);
      var isTeam = String(v[j][S_SCOPE]) === '팀';
      var mine = isTeam ? String(v[j][S_TEAM]) === team : key_(v[j][1], v[j][2], v[j][3]) === idn.key;
      if (mine && !done[id]) { done[id] = 1; doneArr.push(id); }
    }
  }
  var boxes = [];
  var bsh = sheet_(SHEET_BOX, BOX_H);
  var bl = bsh.getLastRow();
  if (bl >= 2) {
    var bv = bsh.getRange(2, 1, bl - 1, 10).getValues();
    for (var k = 0; k < bv.length; k++) {
      if (String(bv[k][1]) === idn.key && String(bv[k][9]) === '') boxes.push({ id: String(bv[k][0]), missionId: String(bv[k][2]), mission: String(bv[k][3]) });
    }
  }
  return {
    noticeAcked: noticeAcked_(idn, leaders), reviewDone: reviewDone_(idn.key),
    ok: true, found: idn.found, key: idn.key, team: team, teamName: teamNames_()[team] || '', teamHasLeader: leaders.length > 0,
    isLeader: leaders.indexOf(idn.key) > -1, members: members,
    me: { char: me ? me.ch : '', nick: me ? me.nick : '', coins: me ? me.coins : 0 },
    done: doneArr, boxes: boxes, total: TOTAL_MISSIONS, deadlines: deadlines_(), notice: noticeObj_()
  };
}
function reviewKeys_() {
  var sh = sheet_(SHEET_REVIEW, reviewHeaders_()), last = sh.getLastRow(), out = {};
  if (last >= 2) {
    var v = sh.getRange(2, 1, last - 1, 4).getValues();
    for (var i = 0; i < v.length; i++) out[key_(v[i][1], v[i][2], v[i][3])] = i + 2;
  }
  return out;
}
function reviewDone_(key) { return !!reviewKeys_()[key]; }
function clean_(v, n) { return String(v || '').replace(/[<>]/g, '').trim().slice(0, n); }
function review_(d) {
  var ro = roster_(), idn = idn_(ro, d);
  if (!idn || !idn.found) return { ok: false, error: '학생만 후기를 남길 수 있어요' };
  var stars = num_(d.stars);
  if (stars < 1 || stars > 5) return { ok: false, error: '별점을 골라 주세요' };
  var good = (d.good || []).filter(function (c) { return GOOD_CHIPS.indexOf(c) > -1; });
  var goodEtc = clean_(d.goodEtc, 60), line = clean_(d.line, 200);
  if (!good.length && !goodEtc) return { ok: false, error: '좋았던 점을 하나 이상 골라 주세요' };
  if (!line) return { ok: false, error: '한 줄 후기를 적어 주세요' };
  var bad = stars <= 2 ? (d.bad || []) : [];
  var kind = IMP_KINDS.indexOf(String(d.impKind)) > -1 ? String(d.impKind) : '';
  var impText = clean_(d.impText, 200);
  var allow = REVIEW_ALLOW.indexOf(String(d.allow)) > -1 ? String(d.allow) : '쓰지 말아주세요';
  var row = [nowKST_(), idn.e.g, idn.e.c, idn.e.n, idn.e.name || '', idn.e.team, stars];
  GOOD_CHIPS.forEach(function (c) { row.push(good.indexOf(c) > -1 ? 'O' : ''); });
  row.push(goodEtc);
  BAD_CHIPS.forEach(function (c) { row.push(bad.indexOf(c) > -1 ? 'O' : ''); });
  row.push(line, impText ? kind : '', impText, allow);
  var sh = sheet_(SHEET_REVIEW, reviewHeaders_()), at = reviewKeys_()[idn.key];
  if (at) sh.getRange(at, 1, 1, row.length).setValues([row]); else sh.appendRow(row);
  return { ok: true };
}
function noticeAcked_(idn, leaders) {
  var n = noticeObj_();
  if (!n || !idn.found || leaders.indexOf(idn.key) < 0) return false;
  var rows = ackRows_(n.id);
  for (var i = 0; i < rows.length; i++) if (rows[i].team === idn.e.team) return true;
  return false;
}
function login_(p) {
  var ro = roster_();
  var idn = idn_(ro, p);
  if (!idn) return { ok: false, error: '입장코드 오류' };
  if (!idn.teacher && (!num_(p.cls) || !num_(p.no))) return { ok: false, error: '학년·반·번호를 확인해 주세요' };
  return withLock_(function () {
    var P = players_();
    ensurePlayer_(P, { key: idn.key, g: idn.e.g, c: idn.e.c, n: idn.e.n, name: String(p.name || idn.e.name || '').slice(0, 20), team: idn.e.team });
    return state_(ro, idn);
  });
}
function my_(p) {
  var ro = roster_();
  var idn = idn_(ro, p);
  if (!idn) return { ok: false, error: '입장코드 오류' };
  return state_(ro, idn);
}
function setchar_(p) {
  var ro = roster_();
  var idn = idn_(ro, p);
  if (!idn) return { ok: false, error: '입장코드 오류' };
  if (CHARS.indexOf(String(p.char)) < 0) return { ok: false, error: '캐릭터 오류' };
  return withLock_(function () {
    var P = players_();
    var pl = ensurePlayer_(P, { key: idn.key, g: idn.e.g, c: idn.e.c, n: idn.e.n, name: String(p.name || idn.e.name || '').slice(0, 20), team: idn.e.team });
    pl.ch = String(p.char);
    pl.nick = String(p.nick || '').trim().slice(0, 8);
    savePlayer_(P.sh, pl);
    return { ok: true };
  });
}

/* ===== 제출 ===== */
function shuffle_(a) {
  for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
  return a;
}
function submit_(d) {
  var ro = roster_();
  var idn = idn_(ro, d);
  if (!idn) return { ok: false, error: '입장코드 오류' };
  var e = idn.e, key = idn.key, team = e.team;
  var id = String(d.missionId || '');
  var scope = String(d.scope) === '팀' ? '팀' : '개인';
  if (!id || (!idn.teacher && (!num_(d.cls) || !num_(d.no)))) return { ok: false, error: '필수 값 누락' };

  if (scope === '팀' && idn.found) {
    var hasLeader = false, isLeader = false;
    for (var a = 0; a < ro.length; a++) if (ro[a].team === team && ro[a].leader) { hasLeader = true; if (ro[a].key === key) isLeader = true; }
    if (hasLeader && !isLeader) return { ok: false, error: '팀장만 제출할 수 있어요' };
  }

  var sh = sheet_(SHEET_SUBMIT, submitHeaders_());
  var hlen = submitHeaders_().length;
  var last = sh.getLastRow(), row = 0, oldPhotos = ['', '', ''];
  if (last >= 2) {
    var vals = sh.getRange(2, 1, last - 1, hlen).getValues();
    for (var i = 0; i < vals.length; i++) {
      var r = vals[i];
      if (String(r[S_ID]) !== id) continue;
      var same = (scope === '팀') ? (String(r[S_SCOPE]) === '팀' && String(r[S_TEAM]) === team)
                                  : (String(r[S_SCOPE]) !== '팀' && key_(r[1], r[2], r[3]) === key);
      if (same) { row = i + 2; for (var k = 0; k < MAX_PHOTOS; k++) oldPhotos[k] = r[S_PHOTO0 + k]; break; }
    }
  }

  var links = oldPhotos.slice(), photos = d.photos || [], folder = null;
  for (var p = 0; p < photos.length && p < MAX_PHOTOS; p++) {
    if (!photos[p]) continue;
    if (!folder) folder = folder_();
    var b64 = String(photos[p]).replace(/^data:image\/\w+;base64,/, '');
    var fname = [d.stage, key, d.name, id, p + 1].join('_').replace(/[\\\/:*?"<>|]/g, '') + '.jpg';
    links[p] = folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'image/jpeg', fname)).getUrl();
  }

  var line = [nowKST_(), e.g, e.c, e.n, String(d.name || e.name || ''), team, d.leader || '', d.stage || '', id, d.mission || '', scope];
  var items = d.items || [];
  for (var q = 0; q < MAX_ITEMS; q++) { if (items[q]) { line.push(items[q].l); line.push(items[q].v); } else { line.push(''); line.push(''); } }
  for (var z = 0; z < MAX_PHOTOS; z++) line.push(links[z] || '');
  var first = !row;
  if (row) sh.getRange(row, 1, 1, line.length).setValues([line]); else sh.appendRow(line);

  var P = players_();
  var meInfo = { key: key, g: e.g, c: e.c, n: e.n, name: String(d.name || e.name || '').slice(0, 20), team: team };
  var me = ensurePlayer_(P, meInfo);
  if (CHARS.indexOf(String(d.char)) > -1 && !me.ch) { me.ch = String(d.char); me.nick = String(d.nick || '').trim().slice(0, 8); savePlayer_(P.sh, me); }

  var gained = 0, boxId = '';
  var bsh = sheet_(SHEET_BOX, BOX_H);
  var wantBox = key + '_' + id;
  var isHidden = HIDDEN_IDS.indexOf(id) > -1;
  if (first && !isHidden) {
    if (scope === '팀') {
      gained = COIN_TEAM;
      var gotMe = false;
      for (var m = 0; m < ro.length; m++) {
        if (ro[m].team !== team) continue;
        if (ro[m].key === key) gotMe = true;
        addCoins_(P, { key: ro[m].key, g: ro[m].g, c: ro[m].c, n: ro[m].n, name: ro[m].name, team: team }, COIN_TEAM);
      }
      if (!gotMe) addCoins_(P, meInfo, COIN_TEAM);
    } else {
      gained = d.opt ? COIN_OPTIONAL : COIN_PERSONAL;
      addCoins_(P, meInfo, gained);
    }
    var codes = shuffle_(['X', '10', '20', '30', 'D']);
    bsh.appendRow([wantBox, key, id, d.mission || '', codes[0], codes[1], codes[2], codes[3], codes[4], '', '', nowKST_()]);
  }
  // 아직 안 연 상자가 있으면 알려준다 (재전송 대비)
  var bl = bsh.getLastRow();
  if (bl >= 2) {
    var bv = bsh.getRange(2, 1, bl - 1, 10).getValues();
    for (var x = 0; x < bv.length; x++) if (String(bv[x][0]) === wantBox && String(bv[x][9]) === '') { boxId = wantBox; break; }
  }
  var cur = players_().map[key];
  return { ok: true, first: first, gained: gained, coins: cur ? cur.coins : 0, boxId: boxId };
}

/* ===== 랜덤 상자 ===== */
function openbox_(p) {
  var id = String(p.id || '');
  var pick = parseInt(p.pick, 10);
  if (!id || !(pick >= 1 && pick <= 5)) return { ok: false, error: '상자 선택 오류' };
  return withLock_(function () {
    var bsh = sheet_(SHEET_BOX, BOX_H);
    var bl = bsh.getLastRow();
    if (bl < 2) return { ok: false, error: '상자를 찾을 수 없어요' };
    var bv = bsh.getRange(2, 1, bl - 1, BOX_H.length).getValues();
    for (var i = 0; i < bv.length; i++) {
      if (String(bv[i][0]) !== id) continue;
      var codes = [bv[i][4], bv[i][5], bv[i][6], bv[i][7], bv[i][8]].map(String);
      var key = String(bv[i][1]);
      var P = players_();
      var me = P.map[key];
      if (String(bv[i][9]) !== '') {
        return { ok: true, already: true, codes: codes, pick: Number(bv[i][9]), gained: Number(bv[i][10]) || 0, coins: me ? me.coins : 0 };
      }
      var code = codes[pick - 1], gained = 0;
      if (code === 'D') gained = Math.min(DOUBLE_CAP, me ? me.coins : 0);
      else if (code !== 'X') gained = parseInt(code, 10) || 0;
      if (me && gained) { me.coins += gained; savePlayer_(P.sh, me); }
      var row = bv[i].slice();
      row[9] = pick; row[10] = gained; row[11] = nowKST_();
      bsh.getRange(i + 2, 1, 1, BOX_H.length).setValues([row]);
      return { ok: true, already: false, codes: codes, pick: pick, gained: gained, coins: me ? me.coins : 0 };
    }
    return { ok: false, error: '상자를 찾을 수 없어요' };
  });
}

/* ===== 순위판 · 관리자 ===== */
function calc_() {
  var ro = roster_();
  var P = players_();
  var done = {}, teamDone = {};
  var ssh = sheet_(SHEET_SUBMIT, submitHeaders_());
  var last = ssh.getLastRow();
  if (last >= 2) {
    var v = ssh.getRange(2, 1, last - 1, 11).getValues();
    for (var j = 0; j < v.length; j++) {
      var id = String(v[j][S_ID]);
      if (String(v[j][S_SCOPE]) === '팀') { var t = String(v[j][S_TEAM]); teamDone[t] = teamDone[t] || {}; teamDone[t][id] = 1; }
      else { var k = key_(v[j][1], v[j][2], v[j][3]); done[k] = done[k] || {}; done[k][id] = 1; }
    }
  }
  var names = teamNames_();
  var teams = {}, order = [];
  for (var i = 0; i < ro.length; i++) {
    var r = ro[i];
    if (!teams[r.team]) { teams[r.team] = { team: r.team, label: names[r.team] || r.team, members: [], sumCoins: 0, sumProg: 0 }; order.push(r.team); }
    var pl = P.map[r.key];
    var notHid = function (k) { return HIDDEN_IDS.indexOf(k) < 0; };
    var cnt = Math.min(TOTAL_MISSIONS, Object.keys(done[r.key] || {}).filter(notHid).length + Object.keys(teamDone[r.team] || {}).filter(notHid).length);
    var T = teams[r.team];
    T.members.push({ n: r.n, name: r.name, leader: r.leader, char: pl ? pl.ch : '', nick: (pl && pl.nick) || (pl && pl.name) || r.name || (r.n + '번'), coins: pl ? pl.coins : 0, started: !!pl, done: cnt });
    T.sumCoins += pl ? pl.coins : 0;
    T.sumProg += cnt / TOTAL_MISSIONS;
  }
  var list = order.map(function (nm) {
    var T = teams[nm], n = T.members.length || 1;
    return { team: nm, label: T.label, avg: Math.round(T.sumCoins / n * 10) / 10, progress: Math.round(T.sumProg / n * 100), members: T.members };
  });
  list.sort(function (a, b) { return b.avg - a.avg || b.progress - a.progress; });
  return { ok: true, teams: list, updated: Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm:ss') };
}
function board_() {
  var cache = CacheService.getScriptCache();
  var hit = cache.get('board');
  if (hit) return JSON.parse(hit);
  var out = calc_();
  // 학생 화면에는 이름 대신 별명(없으면 이름)만 내려가요
  try { cache.put('board', JSON.stringify(out), 15); } catch (e) {}
  return out;
}
function roster_action_() {
  var ro = roster_();
  return { ok: true, roster: ro.map(function (r) { return { g: r.g, c: r.c, n: r.n, name: r.name, team: r.team, leader: r.leader }; }), teamNames: teamNames_() };
}
function setteamname_(p) {
  var ro = roster_();
  var idn = idn_(ro, p);
  if (!idn || !idn.found || idn.teacher) return { ok: false, error: '팀 이름을 바꿀 수 없어요' };
  var team = idn.e.team, hasLeader = false, isLeader = false;
  for (var i = 0; i < ro.length; i++) if (ro[i].team === team && ro[i].leader) { hasLeader = true; if (ro[i].key === idn.key) isLeader = true; }
  if (hasLeader && !isLeader) return { ok: false, error: '팀장만 팀 이름을 정할 수 있어요' };
  var nm = String(p.teamname || '').replace(/[<>]/g, '').trim().slice(0, 10);
  return withLock_(function () {
    var names = teamNames_();
    if (nm) names[team] = nm; else delete names[team];
    props_().setProperty('TEAM_NAMES', JSON.stringify(names));
    try { CacheService.getScriptCache().remove('board'); } catch (e) {}
    return { ok: true, teamName: nm };
  });
}
function adminlogin_(p) {
  if (!checkCode_(p.code)) return { ok: false, error: '입장코드가 달라요' };
  return { ok: true, mustChange: !props_().getProperty('ADMIN_CODE') };
}
function setadmincode_(p) {
  if (!checkCode_(p.code)) return { ok: false, error: '입장코드가 달라요' };
  var nc = String(p.newcode || '').trim();
  if (nc.length < 4) return { ok: false, error: '새 코드는 4글자 이상으로 해 주세요' };
  if (nc === DEFAULT_ADMIN_CODE) return { ok: false, error: '처음 코드와 다르게 정해 주세요' };
  props_().setProperty('ADMIN_CODE', nc);
  return { ok: true };
}
/* ===== 담임 ↔ 팀장 쪽지 ===== */
function msgWho_(p, ro) {
  if (String(p.role) === 'teacher') return checkCode_(p.code) ? { teacher: true } : null;
  var idn = identify_(ro, p.grade, p.cls, p.no, p.name);
  if (!idn.found || !idn.e.leader || idn.e.team === '솔로 원정대') return null;
  return { leader: true, team: idn.e.team, name: idn.e.name || (idn.e.n + '번'), key: idn.key };
}
function fmtT_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Seoul', 'HH:mm');
  var t = String(v); return t.length >= 16 ? t.substring(11, 16) : t;
}
function msgs_(p) {
  var ro = roster_(), who = msgWho_(p, ro);
  if (!who) return { ok: false, error: '쪽지함을 쓸 수 없어요' };
  var sh = sheet_(SHEET_MSG, MSG_H), last = sh.getLastRow(), since = num_(p.since), out = [];
  if (last >= 2) {
    var v = sh.getRange(2, 1, last - 1, 7).getValues();
    for (var i = 0; i < v.length; i++) {
      var id = num_(v[i][0]);
      if (!id || id <= since) continue;
      var m = { id: id, t: fmtT_(v[i][1]), from: String(v[i][2]), name: String(v[i][3]), team: String(v[i][4]), to: String(v[i][5]), text: String(v[i][6]) };
      var vis = who.teacher || m.to === '전체' || (m.from === '담임' ? m.to === who.team : m.team === who.team);
      if (vis) out.push(m);
    }
  }
  return { ok: true, msgs: out, teamNames: teamNames_() };
}
function msgsend_(d) {
  var ro = roster_(), who = msgWho_(d, ro);
  if (!who) return { ok: false, error: '쪽지를 보낼 수 없어요' };
  var text = String(d.text || '').replace(/[<>]/g, '').trim().slice(0, 300);
  if (!text) return { ok: false, error: '쪽지 내용이 비었어요' };
  var to = '담임';
  if (who.teacher) {
    to = String(d.to || '전체');
    if (to !== '전체') {
      var okTeam = false;
      for (var i = 0; i < ro.length; i++) if (ro[i].team === to && ro[i].leader) okTeam = true;
      if (!okTeam) return { ok: false, error: '받는 팀을 찾을 수 없어요' };
    }
  }
  var sh = sheet_(SHEET_MSG, MSG_H), last = sh.getLastRow(), id = 1;
  if (last >= 2) id = num_(sh.getRange(last, 1, 1, 1).getValues()[0][0]) + 1;
  sh.appendRow([id, nowKST_(), who.teacher ? '담임' : '팀장', who.teacher ? '담임' : who.name, who.teacher ? '' : who.team, to, text]);
  return { ok: true, id: id };
}
function adminsetconfig_(d) {
  if (!checkCode_(d.code)) return { ok: false, error: '입장코드가 달라요' };
  if (d.deadlines !== undefined) {
    var src = d.deadlines || {}, out = {};
    Object.keys(src).forEach(function (k) {
      if (!/^[A-Za-z0-9_]{1,20}$/.test(k)) return;
      out[k] = String(src[k] || '').replace(/[<>]/g, '').trim().slice(0, 60);
    });
    props_().setProperty('DEADLINES', JSON.stringify(out));
  }
  if (d.notice !== undefined) {
    var nt = String(d.notice || '').replace(/[<>]/g, '').trim().slice(0, 120);
    if (nt) props_().setProperty('NOTICE', JSON.stringify({ id: String(new Date().getTime()), text: nt }));
    else props_().deleteProperty('NOTICE');
  }
  return { ok: true };
}
function adminstatus_(p) {
  if (!checkCode_(p.code)) return { ok: false, error: '입장코드가 달라요' };
  var out = calc_();
  var sh = sheet_(SHEET_SUBMIT, submitHeaders_());
  out.submissions = Math.max(0, sh.getLastRow() - 1);
  out.total = TOTAL_MISSIONS;
  return out;
}

/* ===== 관리자: 제출 현황판 · 사진 모아보기 ===== */
function noticeack_(d) {
  var ro = roster_(), who = msgWho_(d, ro);
  if (!who || !who.leader) return { ok: false, error: '팀장만 확인할 수 있어요' };
  var n = noticeObj_();
  if (!n || String(d.nid) !== String(n.id)) return { ok: false, error: '공지가 바뀌었어요. 새 공지를 확인해 주세요' };
  var rows = ackRows_(n.id);
  for (var i = 0; i < rows.length; i++) if (rows[i].team === who.team) return { ok: true, already: true };
  sheet_(SHEET_ACK, ACK_H).appendRow([n.id, who.team, who.name, nowKST_()]);
  return { ok: true };
}
function noticestatus_(p) {
  if (!checkCode_(p.code)) return { ok: false, error: '입장코드가 달라요' };
  var n = noticeObj_();
  if (!n) return { ok: true, notice: null, teams: [] };
  var ro = roster_(), acks = ackRows_(n.id), names = teamNames_(), seen = {}, teams = [];
  for (var i = 0; i < ro.length; i++) {
    var r = ro[i];
    if (!r.leader || r.team === '솔로 원정대' || seen[r.team]) continue;
    seen[r.team] = 1;
    var a = null;
    for (var k = 0; k < acks.length; k++) if (acks[k].team === r.team) a = acks[k];
    teams.push({ team: r.team, label: names[r.team] || r.team, leader: r.name || (r.n + '번'), acked: !!a, t: a ? a.t : '' });
  }
  return { ok: true, notice: n, teams: teams };
}
function adminsubs_(p) {
  if (!checkCode_(p.code)) return { ok: false, error: '입장코드가 달라요' };
  var ro = roster_(), P = players_();
  var sh = sheet_(SHEET_SUBMIT, submitHeaders_()), last = sh.getLastRow();
  var pers = {}, tm = {};
  if (last >= 2) {
    var v = sh.getRange(2, 1, last - 1, 11).getValues();
    for (var j = 0; j < v.length; j++) {
      var id = String(v[j][S_ID]);
      if (String(v[j][S_SCOPE]) === '팀') { var t = String(v[j][S_TEAM]); tm[t] = tm[t] || {}; tm[t][id] = 1; }
      else { var k = key_(v[j][1], v[j][2], v[j][3]); pers[k] = pers[k] || {}; pers[k][id] = 1; }
    }
  }
  var rk = reviewKeys_();
  var students = ro.map(function (r) {
    return { key: r.key, c: r.c, n: r.n, name: r.name, team: r.team, leader: r.leader, started: !!P.map[r.key], done: Object.keys(pers[r.key] || {}), review: !!rk[r.key] };
  });
  var teamDone = {};
  Object.keys(tm).forEach(function (t) { teamDone[t] = Object.keys(tm[t]); });
  return { ok: true, students: students, teamDone: teamDone, teamNames: teamNames_(), updated: Utilities.formatDate(new Date(), 'Asia/Seoul', 'HH:mm:ss') };
}
function fileIdOf_(url) {
  var m = String(url || '').match(/\/d\/([-\w]{10,})/);
  return m ? m[1] : '';
}
function admingallery_(p) {
  if (!checkCode_(p.code)) return { ok: false, error: '입장코드가 달라요' };
  var want = String(p.mission || ''), off = num_(p.offset), lim = Math.min(30, num_(p.limit) || 12);
  var sh = sheet_(SHEET_SUBMIT, submitHeaders_()), hlen = submitHeaders_().length, last = sh.getLastRow(), items = [];
  if (last >= 2) {
    var v = sh.getRange(2, 1, last - 1, hlen).getValues();
    for (var i = v.length - 1; i >= 0; i--) {
      var r = v[i];
      if (want && String(r[S_ID]) !== want) continue;
      var ph = [];
      for (var k = 0; k < MAX_PHOTOS; k++) { var u = String(r[S_PHOTO0 + k] || ''); if (u) ph.push({ fid: fileIdOf_(u), url: u }); }
      if (!ph.length) continue;
      items.push({ mid: String(r[S_ID]), mission: String(r[9]), stage: String(r[7]), c: r[2], n: r[3], name: String(r[4]), team: String(r[S_TEAM]), scope: String(r[S_SCOPE]), t: fmtT_(r[0]), photos: ph });
    }
  }
  return { ok: true, total: items.length, off: off, items: items.slice(off, off + lim) };
}
function adminthumbs_(p) {
  if (!checkCode_(p.code)) return { ok: false, error: '입장코드가 달라요' };
  var ids = String(p.ids || '').split(',').slice(0, 6), out = {};
  ids.forEach(function (fid) {
    if (!/^[-\w]{10,}$/.test(fid)) return;
    try {
      var b = DriveApp.getFileById(fid).getThumbnail();
      if (b) out[fid] = 'data:image/jpeg;base64,' + Utilities.base64Encode(b.getBytes());
    } catch (e) {}
  });
  return { ok: true, thumbs: out };
}
function adminsetteams_(d) {
  if (!checkCode_(d.code)) return { ok: false, error: '입장코드가 달라요' };
  var rows = d.rows || [];
  var sh = sheet_(SHEET_ROSTER, ROSTER_H);
  var last = sh.getLastRow();
  var vals = last >= 2 ? sh.getRange(2, 1, last - 1, 6).getValues() : [];
  var idx = {};
  for (var i = 0; i < vals.length; i++) idx[key_(vals[i][0] || DEFAULT_GRADE, vals[i][1], vals[i][2])] = i + 2;
  var updated = 0, added = 0;
  for (var j = 0; j < rows.length; j++) {
    var r = rows[j];
    var g = num_(r.g) || DEFAULT_GRADE, c = num_(r.c), n = num_(r.n);
    var team = String(r.team || '').replace(/[<>]/g, '').trim().slice(0, 12);
    if (!c || !n || !team) continue;
    var line = [g, c, n, String(r.name || '').replace(/[<>]/g, '').trim().slice(0, 20), team, r.leader ? 'O' : ''];
    var k = key_(g, c, n);
    if (idx[k]) { sh.getRange(idx[k], 1, 1, 6).setValues([line]); updated++; }
    else { sh.appendRow(line); added++; }
  }
  try { CacheService.getScriptCache().remove('board'); } catch (e) {}
  return { ok: true, updated: updated, added: added };
}
function clearRows_(name, headers) {
  var sh = sheet_(name, headers);
  var last = sh.getLastRow();
  if (last >= 2) sh.getRange(2, 1, last - 1, headers.length).clearContent();
}
// mode 'game' : 제출·플레이어·상자 기록과 팀 이름을 비워요 (팀 배정은 그대로, 헤더 유지, 드라이브 사진은 그대로)
// mode 'teams': 팀 배정(명단)과 팀 이름을 비워요
function adminreset_(d) {
  if (!checkCode_(d.code)) return { ok: false, error: '입장코드가 달라요' };
  if (d.mode === 'game') {
    clearRows_(SHEET_SUBMIT, submitHeaders_());
    clearRows_(SHEET_PLAYER, PLAYER_H);
    clearRows_(SHEET_BOX, BOX_H);
    clearRows_(SHEET_MSG, MSG_H);
    clearRows_(SHEET_ACK, ACK_H);
    clearRows_(SHEET_REVIEW, reviewHeaders_());
    props_().deleteProperty('TEAM_NAMES');
  } else if (d.mode === 'teams') {
    clearRows_(SHEET_ROSTER, ROSTER_H);
    props_().deleteProperty('TEAM_NAMES');
  } else return { ok: false, error: '초기화 종류 오류' };
  try { CacheService.getScriptCache().remove('board'); } catch (e) {}
  return { ok: true, mode: d.mode };
}

/* ===== 진입점 ===== */
function doGet(e) {
  var p = (e && e.parameter) || {};
  var out;
  try {
    if (p.action === 'login') out = login_(p);
    else if (p.action === 'my') out = my_(p);
    else if (p.action === 'setchar') out = setchar_(p);
    else if (p.action === 'openbox') out = openbox_(p);
    else if (p.action === 'board') out = board_();
    else if (p.action === 'roster') out = roster_action_();
    else if (p.action === 'setteamname') out = setteamname_(p);
    else if (p.action === 'adminlogin') out = adminlogin_(p);
    else if (p.action === 'setadmincode') out = setadmincode_(p);
    else if (p.action === 'adminstatus') out = adminstatus_(p);
    else if (p.action === 'msgs') out = msgs_(p);
    else if (p.action === 'config') out = { ok: true, deadlines: deadlines_(), notice: noticeObj_() };
    else if (p.action === 'adminsubs') out = adminsubs_(p);
    else if (p.action === 'noticestatus') out = noticestatus_(p);
    else if (p.action === 'admingallery') out = admingallery_(p);
    else if (p.action === 'adminthumbs') out = adminthumbs_(p);
    else out = { ok: true, ping: 1 };
  } catch (err) {
    out = { ok: false, error: String(err) };
  }
  return jsonp_(p.callback, out);
}
function doPost(e) {
  var out;
  try {
    var d = JSON.parse(e.postData.contents);
    if (d.action === 'submit') out = withLock_(function () { return submit_(d); });
    else if (d.action === 'adminsetteams') out = withLock_(function () { return adminsetteams_(d); });
    else if (d.action === 'msgsend') out = withLock_(function () { return msgsend_(d); });
    else if (d.action === 'adminsetconfig') out = withLock_(function () { return adminsetconfig_(d); });
    else if (d.action === 'review') out = withLock_(function () { return review_(d); });
    else if (d.action === 'noticeack') out = withLock_(function () { return noticeack_(d); });
    else if (d.action === 'adminreset') out = withLock_(function () { return adminreset_(d); });
    else out = { ok: false, error: 'unknown action' };
  } catch (err) {
    out = { ok: false, error: String(err) };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}
