/**
 * Cheon_R 런처 - GAS 서버
 * 시트 탭 '앱목록'에 앱 목록 저장 (값마다 별도 셀)
 * [변경] 조회(list)도 관리자 비밀번호 필요 (비번 없이는 목록이 내려가지 않아요). ping은 연결 확인용(비번 불필요)
 * 등록/수정/삭제/순서변경은 관리자 비밀번호 필요
 * [추가] 연결주소(앱의 GAS 웹 앱 주소) + 추가 링크 최대 4개(이름/주소 각각 별도 셀, 13열~21열). 기존 12열 시트는 데이터 그대로 열만 뒤에 붙어요
 * 비밀번호는 스크립트 속성(ADMIN_PW)에만 저장 (코드에는 비밀번호를 적지 않아요)
 *   → 프로젝트 설정(⚙️) > 스크립트 속성 > 속성 추가: 이름 ADMIN_PW / 값 = 쓸 비밀번호
 * 틀린 비밀번호 5번 → 10분 잠금 (자동 해제). 급하면 잠금해제() 수동 실행
 * [추가] 22열 상태(운영중/개발중/보관) + 23~28열 배포 전 점검표(항목마다 별도 셀, 1/0)
 * [추가] 시트 탭 '할일': 앱별 할 일 메모 (ID/앱ID/내용/완료/만든일시/완료일시 각각 별도 셀). 앱을 삭제하면 그 앱의 할 일 행도 같이 지워요
 */
var SHEET_NAME = '앱목록';
var HEAD = ['ID', '이름', '링크', '구분', '아이콘', '메모', '순서', '시트링크', '저장소링크', 'GAS링크', '고정', '저장일시',
  '연결주소', '링크1이름', '링크1주소', '링크2이름', '링크2주소', '링크3이름', '링크3주소', '링크4이름', '링크4주소',
  '상태', '점검_등록부', '점검_동의', '점검_문의메일', '점검_후기', '점검_비번', '점검_GAS구조'];
var STATUS_COL = 22; // 상태 열 번호 (다음 23~28열은 점검표)
var STATUSES = ['운영중', '개발중', '보관'];
var CHECKS = ['reg', 'agree', 'mail', 'review', 'pw', 'gas']; // 점검표 항목 (HEAD의 점검_ 열 순서와 같아요)
var TODO_SHEET = '할일';
var TODO_HEAD = ['ID', '앱ID', '내용', '완료', '만든일시', '완료일시'];
var STAMP_COL = 12; // 저장일시 열 번호 (열을 뒤에 추가해도 고정)
var LINK_MAX = 4;
var MAX_FAILS = 5;
var LOCK_MIN = 10;
var TYPES = ['개인용', '배포용'];
var SETTINGS_SHEET = '설정';
var DEFAULT_SETTINGS = { title: 'Cheon_R 런처', subtitle: '내가 만든 앱을 한곳에서' };

/* ===== 처음 한 번만 실행 (시트 탭 + 비밀번호 속성 생성) ===== */
function 초기설정() {
  getSheet_();
  var props = PropertiesService.getScriptProperties();
  if (!props.getProperty('ADMIN_PW')) {
    Logger.log('⚠️ 비밀번호가 아직 없어요. 프로젝트 설정(⚙️) > 스크립트 속성 > 속성 추가에서 이름 ADMIN_PW, 값에 비밀번호를 넣어 주세요.');
    return;
  }
  Logger.log('초기설정 완료. 비밀번호를 바꾸려면 프로젝트 설정 > 스크립트 속성의 ADMIN_PW를 수정하세요.');
}

/* ===== 잠금 걸렸을 때 수동으로 풀기 ===== */
function 잠금해제() {
  var props = PropertiesService.getScriptProperties();
  props.deleteProperty('LOCK_UNTIL');
  props.deleteProperty('FAILS');
  Logger.log('잠금을 해제했어요.');
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) sh = ss.insertSheet(SHEET_NAME);
  // [추가] 새 시트는 기본 26열이라 28열까지 쓰려면 열을 늘려 둬요 (기존 데이터는 그대로)
  if (sh.getMaxColumns() < HEAD.length) sh.insertColumnsAfter(sh.getMaxColumns(), HEAD.length - sh.getMaxColumns());
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
    sh.setFrozenRows(1);
  } else if (sh.getLastColumn() < HEAD.length) {
    // 예전 시트(7열)를 새 열 구조로 이어 붙임: 기존 데이터는 그대로
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]);
  }
  return sh;
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = p.callback || '';
  var out;
  try {
    out = handle_(p);
  } catch (err) {
    out = { ok: false, error: '서버 오류: ' + err.message };
  }
  var txt = JSON.stringify(out);
  if (cb && /^[A-Za-z0-9_.]+$/.test(cb)) {
    return ContentService.createTextOutput(cb + '(' + txt + ');')
      .setMimeType(ContentService.MimeType.JAVASCRIPT);
  }
  return ContentService.createTextOutput(txt).setMimeType(ContentService.MimeType.JSON);
}

function handle_(p) {
  var action = String(p.action || 'list');
  if (action === 'ping') return { ok: true };
  if (action === 'list') {
    var la = auth_(p.pw);
    if (!la.ok) return la;
    return { ok: true, apps: readApps_(), settings: readSettings_(), todos: readTodos_() };
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var auth = auth_(p.pw);
    if (!auth.ok) return auth;
    if (action === 'check') return { ok: true };
    if (action === 'add') return add_(p);
    if (action === 'update') return update_(p);
    if (action === 'delete') return delete_(p);
    if (action === 'reorder') return reorder_(p);
    if (action === 'settings') return saveSettings_(p);
    if (action === 'setpw') return setPw_(p);
    if (action === 'todoadd') return todoAdd_(p);
    if (action === 'todoset') return todoSet_(p);
    if (action === 'tododel') return todoDel_(p);
    return { ok: false, error: '알 수 없는 요청이에요.' };
  } finally {
    lock.releaseLock();
  }
}

/* ===== 앱별 저장 일시 (KST) =====
 * 앱을 추가하거나 ✏️ 수정으로 저장할 때, 그 앱의 행(저장일시 열)에만 기록해요.
 * 시트가 날짜로 바꿔 버리지 않도록 '글자' 서식으로 넣어요. */
function now_() {
  return Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss');
}

function stampRow_(sh, row) {
  sh.getRange(row, STAMP_COL).setNumberFormat('@').setValue(now_());
}

function savedText_(v) {
  // 혹시 시트가 날짜로 바꿨어도 글자로 돌려줘요
  if (v instanceof Date) {
    return Utilities.formatDate(v, SpreadsheetApp.getActiveSpreadsheet().getSpreadsheetTimeZone(), 'yyyy-MM-dd HH:mm:ss');
  }
  return String(v || '');
}

/* ===== 비밀번호 확인 + 시도 제한 ===== */
function auth_(pw) {
  var props = PropertiesService.getScriptProperties();
  var now = Date.now();
  var until = Number(props.getProperty('LOCK_UNTIL') || 0);
  if (now < until) {
    var left = Math.ceil((until - now) / 60000);
    return { ok: false, code: 'locked', error: '잠금 중이에요. ' + left + '분 뒤에 다시 시도해 주세요.' };
  }
  var real = props.getProperty('ADMIN_PW') || '';
  if (!real) return { ok: false, code: 'pw', error: '비밀번호가 아직 설정되지 않았어요. GAS 프로젝트 설정 > 스크립트 속성에 ADMIN_PW를 넣어 주세요.' };
  if (String(pw || '') === String(real)) {
    props.deleteProperty('FAILS');
    props.deleteProperty('LOCK_UNTIL');
    return { ok: true };
  }
  var fails = Number(props.getProperty('FAILS') || 0) + 1;
  if (fails >= MAX_FAILS) {
    props.setProperty('LOCK_UNTIL', String(now + LOCK_MIN * 60000));
    props.deleteProperty('FAILS');
    return { ok: false, code: 'locked', error: '비밀번호를 ' + MAX_FAILS + '번 틀려서 ' + LOCK_MIN + '분간 잠겼어요.' };
  }
  props.setProperty('FAILS', String(fails));
  return { ok: false, code: 'pw', error: '비밀번호가 달라요. (' + (MAX_FAILS - fails) + '번 남음)' };
}

/* ===== 읽기 ===== */
function readApps_() {
  var sh = getSheet_();
  var last = sh.getLastRow();
  if (last < 2) return [];
  var rows = sh.getRange(2, 1, last - 1, HEAD.length).getValues();
  var apps = rows.filter(function (r) { return String(r[0]) !== ''; }).map(function (r) {
    return {
      id: String(r[0]), name: String(r[1]), url: String(r[2]), type: String(r[3]),
      icon: String(r[4]), memo: String(r[5]), order: Number(r[6]) || 0,
      sheet: String(r[7] || ''), repo: String(r[8] || ''), gas: String(r[9] || ''), pin: String(r[10]) === '1',
      saved: savedText_(r[11]), exec: String(r[12] || ''), links: links_(r),
      status: status_(r[STATUS_COL - 1]), checks: checks_(r)
    };
  });
  apps.sort(function (a, b) { return a.order - b.order; });
  return apps;
}

/* 추가 링크: 이름/주소가 각각 별도 셀 (이름 13+2i열 다음 주소) */
function links_(r) {
  var out = [];
  for (var i = 0; i < LINK_MAX; i++) {
    var u = String(r[14 + 2 * i] || '');
    if (u) out.push({ name: String(r[13 + 2 * i] || '링크' + (i + 1)), url: u });
  }
  return out;
}

/* 상태: 비어 있으면(예전 행) 운영중 */
function status_(v) {
  v = String(v || '').trim();
  return STATUSES.indexOf(v) >= 0 ? v : '운영중';
}

/* 배포 전 점검표: 항목마다 별도 셀(1/0) → { reg: true, ... } */
function checks_(r) {
  var out = {};
  for (var i = 0; i < CHECKS.length; i++) out[CHECKS[i]] = String(r[STATUS_COL + i]) === '1';
  return out;
}

/* ===== 런처 제목/소개 문구 (시트 탭 '설정', 항목/값을 각각 별도 셀에) ===== */
function readSettings_() {
  var out = { title: DEFAULT_SETTINGS.title, subtitle: DEFAULT_SETTINGS.subtitle };
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SETTINGS_SHEET);
  if (!sh || sh.getLastRow() < 2) return out;
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues();
  rows.forEach(function (r) {
    if (r[0] === 'title' && String(r[1]).trim()) out.title = String(r[1]);
    if (r[0] === 'subtitle') out.subtitle = String(r[1]);
  });
  return out;
}

function saveSettings_(p) {
  var title = String(p.title || '').trim().slice(0, 20);
  var subtitle = String(p.subtitle || '').trim().slice(0, 40);
  if (!title) return { ok: false, error: '제목을 입력해 주세요.' };
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SETTINGS_SHEET);
  if (!sh) sh = ss.insertSheet(SETTINGS_SHEET);
  sh.clear();
  sh.getRange(1, 1, 3, 2).setValues([['항목', '값'], ['title', title], ['subtitle', subtitle]]);
  sh.setFrozenRows(1);
  return { ok: true, apps: readApps_(), settings: readSettings_() };
}

/* ===== 입력 검증 ===== */
function clean_(p) {
  var name = String(p.name || '').trim().slice(0, 40);
  var url = String(p.url || '').trim().slice(0, 500);
  var type = String(p.type || '').trim();
  var icon = String(p.icon || '').trim().slice(0, 8) || '📱';
  var memo = String(p.memo || '').trim().slice(0, 100);
  var sheet = optUrl_(p.sheet), repo = optUrl_(p.repo), gas = optUrl_(p.gas);
  var pin = String(p.pin) === '1' ? '1' : '0';
  var exec = optExec_(p.exec);
  var linkCells = [];
  for (var i = 1; i <= LINK_MAX; i++) {
    var lu = optUrl_(p['l' + i + 'u']);
    var ln = String(p['l' + i + 'n'] || '').trim().slice(0, 10);
    if (lu === null) return { error: '추가 링크는 http:// 또는 https:// 로 시작해야 해요.' };
    if (!lu) linkCells.push('', ''); else linkCells.push(ln || ('링크' + i), lu);
  }
  if (exec === null) return { error: '앱의 GAS 주소는 https://script.google.com/…/exec 형태여야 해요.' };
  if (!name) return { error: '앱 이름을 입력해 주세요.' };
  if (!/^https?:\/\/\S+$/i.test(url)) return { error: '링크는 http:// 또는 https:// 로 시작해야 해요.' };
  if (TYPES.indexOf(type) < 0) return { error: '구분은 개인용 또는 배포용이에요.' };
  if (sheet === null || repo === null || gas === null) return { error: '시트·저장소·GAS 링크는 http:// 또는 https:// 로 시작해야 해요.' };
  var status = status_(p.status);
  var checkCells = CHECKS.map(function (k) { return String(p['k_' + k]) === '1' ? '1' : '0'; });
  return { name: name, url: url, type: type, icon: icon, memo: memo, sheet: sheet, repo: repo, gas: gas, pin: pin, exec: exec, linkCells: linkCells,
    status: status, checkCells: checkCells };
}

/* 선택 입력 링크: 비어 있으면 '', 형식이 틀리면 null */
function optUrl_(v) {
  v = String(v || '').trim().slice(0, 500);
  if (!v) return '';
  return /^https?:\/\/\S+$/i.test(v) ? v : null;
}

/* 앱의 GAS 웹 앱 주소: 비어 있으면 '', 형식이 틀리면 null */
function optExec_(v) {
  v = String(v || '').trim().slice(0, 500);
  if (!v) return '';
  return /^https:\/\/script\.google\.com\/.+\/exec$/.test(v) ? v : null;
}

function findRow_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0]) === String(id)) return i + 2;
  }
  return -1;
}

function add_(p) {
  var c = clean_(p);
  if (c.error) return { ok: false, error: c.error };
  var sh = getSheet_();
  var apps = readApps_();
  var maxOrder = 0;
  apps.forEach(function (a) { if (a.order > maxOrder) maxOrder = a.order; });
  var id = 'a' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  sh.appendRow([id, c.name, c.url, c.type, c.icon, c.memo, maxOrder + 1, c.sheet, c.repo, c.gas, c.pin, '', c.exec].concat(c.linkCells).concat([c.status]).concat(c.checkCells));
  stampRow_(sh, sh.getLastRow());
  return { ok: true, apps: readApps_() };
}

function update_(p) {
  var c = clean_(p);
  if (c.error) return { ok: false, error: c.error };
  var sh = getSheet_();
  var row = findRow_(sh, p.id);
  if (row < 0) return { ok: false, error: '해당 앱을 찾을 수 없어요.' };
  sh.getRange(row, 2, 1, 5).setValues([[c.name, c.url, c.type, c.icon, c.memo]]);
  sh.getRange(row, 8, 1, 4).setValues([[c.sheet, c.repo, c.gas, c.pin]]);
  sh.getRange(row, 13, 1, 1 + 2 * LINK_MAX).setValues([[c.exec].concat(c.linkCells)]);
  sh.getRange(row, STATUS_COL, 1, 1 + CHECKS.length).setValues([[c.status].concat(c.checkCells)]);
  stampRow_(sh, row);
  return { ok: true, apps: readApps_() };
}

function delete_(p) {
  var sh = getSheet_();
  var row = findRow_(sh, p.id);
  if (row < 0) return { ok: false, error: '해당 앱을 찾을 수 없어요.' };
  sh.deleteRow(row); // 행만 삭제 (탭은 유지)
  todoClean_(p.id);
  return { ok: true, apps: readApps_(), todos: readTodos_() };
}

/* 비밀번호 변경 (현재 비밀번호는 handle_에서 이미 확인됨) */
function setPw_(p) {
  var np = String(p.newpw || '').trim();
  if (np.length < 4 || np.length > 30 || /\s/.test(np)) return { ok: false, error: '새 비밀번호는 공백 없이 4~30자로 입력해 주세요.' };
  PropertiesService.getScriptProperties().setProperty('ADMIN_PW', np);
  return { ok: true, apps: readApps_() };
}

/* ===== [추가] 할 일 메모 (시트 탭 '할일') ===== */
function todoSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(TODO_SHEET);
  if (!sh) sh = ss.insertSheet(TODO_SHEET);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, TODO_HEAD.length).setValues([TODO_HEAD]);
    sh.setFrozenRows(1);
  }
  return sh;
}

function readTodos_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TODO_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  var rows = sh.getRange(2, 1, sh.getLastRow() - 1, TODO_HEAD.length).getValues();
  return rows.filter(function (r) { return String(r[0]) !== ''; }).map(function (r) {
    return { id: String(r[0]), app: String(r[1]), text: String(r[2]), done: String(r[3]) === '1',
      created: savedText_(r[4]), doneAt: savedText_(r[5]) };
  });
}

function todoAdd_(p) {
  var text = String(p.text || '').trim().slice(0, 100);
  if (!text) return { ok: false, error: '할 일 내용을 입력해 주세요.' };
  if (findRow_(getSheet_(), p.app) < 0) return { ok: false, error: '해당 앱을 찾을 수 없어요.' };
  var sh = todoSheet_();
  var id = 't' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
  sh.appendRow([id, String(p.app), text, '0', '', '']);
  sh.getRange(sh.getLastRow(), 5).setNumberFormat('@').setValue(now_());
  return { ok: true, todos: readTodos_() };
}

function todoSet_(p) {
  var sh = todoSheet_();
  var row = findRow_(sh, p.id);
  if (row < 0) return { ok: false, error: '해당 할 일을 찾을 수 없어요.' };
  var done = String(p.done) === '1';
  sh.getRange(row, 4).setValue(done ? '1' : '0');
  sh.getRange(row, 6).setNumberFormat('@').setValue(done ? now_() : '');
  return { ok: true, todos: readTodos_() };
}

function todoDel_(p) {
  var sh = todoSheet_();
  var row = findRow_(sh, p.id);
  if (row < 0) return { ok: false, error: '해당 할 일을 찾을 수 없어요.' };
  sh.deleteRow(row); // 행만 삭제 (탭은 유지)
  return { ok: true, todos: readTodos_() };
}

/* 앱을 지우면 그 앱의 할 일 행도 정리 (아래 행부터 지워야 번호가 안 밀려요) */
function todoClean_(appId) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(TODO_SHEET);
  if (!sh || sh.getLastRow() < 2) return;
  var ids = sh.getRange(2, 2, sh.getLastRow() - 1, 1).getValues();
  for (var i = ids.length - 1; i >= 0; i--) {
    if (String(ids[i][0]) === String(appId)) sh.deleteRow(i + 2);
  }
}

function reorder_(p) {
  var ids = String(p.ids || '').split(',').filter(function (s) { return s; });
  var sh = getSheet_();
  ids.forEach(function (id, i) {
    var row = findRow_(sh, id);
    if (row > 0) sh.getRange(row, 7).setValue(i + 1);
  });
  return { ok: true, apps: readApps_() };
}
