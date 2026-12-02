/**
 * 아듬's 생기부 AI — ☁️ 기기 동기화 GAS
 * ─────────────────────────────────────────────
 * 짝 HTML: Cheon-R-saengibu-ai-2026.html
 * 하는 일: 생기부 AI의 학생 데이터(교과·담임·동아리·설정)를 이 시트에 통째로 보관해서
 *          PC·노트북 등 다른 기기에서 PIN(숫자 4~6자리)으로 불러올 수 있게 해요.
 *          API 키는 앱에서 아예 보내지 않아요(기기마다 따로 입력).
 *
 * 설치
 *  1) 새 구글 스프레드시트 만들기 → 확장 프로그램 → Apps Script
 *  2) 이 파일 내용을 통째로 붙여넣고 저장
 *  3) 배포 → 새 배포 → 유형: 웹 앱 / 실행: 나 / 액세스: 모든 사용자 → 배포 → 권한 허용
 *  4) 나온 웹 앱 주소(…/exec)를 생기부 AI의 [☁️ 기기 동기화] 창에 붙여넣기
 *  ※ 코드를 고친 뒤에는 반드시 "배포 관리 → 수정 → 새 버전"(수정 배포). 새 배포를 만들면 주소가 바뀌어요.
 *
 * PIN을 잊었을 때: 이 편집기에서 함수 목록의 resetPin 을 한 번 실행 → 앱에서 새 PIN을 만들면 돼요.
 *                 (저장된 데이터는 그대로 남아요)
 *
 * 시트 탭
 *  - 동기화데이터 : 앱 데이터(JSON)를 4만 자씩 잘라서 A열에 한 줄씩 저장 (직접 수정 금지)
 *  - 동기화기록   : 언제 어느 기기가 올렸는지/받았는지 기록
 */

var SHEET_DATA = '동기화데이터';
var SHEET_LOG = '동기화기록';
var CHUNK = 40000;          // 셀 하나 최대 5만 자 → 여유 있게 4만 자
var CELL_PREFIX = '|';      // '='·숫자로 시작하는 조각이 수식/숫자로 바뀌지 않게 앞에 붙이는 글자
var MAX_FAIL = 10;          // PIN 연속 실패 허용 횟수
var LOCK_MIN = 10;          // 초과 시 잠금(분)

function doGet(e) {
  return out_({ ok: true, app: 'saengibu-sync', hasPin: !!props_().getProperty('PIN_HASH') });
}

function doPost(e) {
  var b = {};
  try { b = JSON.parse((e && e.postData && e.postData.contents) || '{}'); }
  catch (x) { return out_({ ok: false, error: '요청 형식이 올바르지 않아요.' }); }
  try { return out_(handle_(b)); }
  catch (err) { return out_({ ok: false, error: String((err && err.message) || err) }); }
}

function handle_(b) {
  var a = String(b.action || '');
  var p = props_();

  if (a === 'ping') return { ok: true, hasPin: !!p.getProperty('PIN_HASH') };

  if (a === 'setPin') {
    if (p.getProperty('PIN_HASH')) return { ok: false, error: '이미 PIN이 있어요. 기존 PIN으로 들어가 주세요.' };
    if (!validPin_(b.pin)) return { ok: false, error: 'PIN은 숫자 4~6자리예요.' };
    p.setProperty('PIN_HASH', hash_(b.pin));
    log_(b.device, 'PIN 만들기', '');
    return { ok: true };
  }

  var chk = checkPin_(b.pin);
  if (!chk.ok) return chk;

  if (a === 'meta') {
    var m = meta_();
    return { ok: true, rev: m.rev, updatedAt: m.updatedAt, device: m.device };
  }

  if (a === 'download') {
    var md = meta_();
    log_(b.device, '받기', 'rev ' + md.rev);
    return { ok: true, rev: md.rev, updatedAt: md.updatedAt, device: md.device, data: readData_() };
  }

  if (a === 'upload') {
    var lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      var mu = meta_();
      if (!b.force && Number(b.baseRev || 0) !== mu.rev) {
        return { ok: false, conflict: true, rev: mu.rev, updatedAt: mu.updatedAt, device: mu.device };
      }
      var data = String(b.data || '');
      if (!data) return { ok: false, error: '보낼 데이터가 비어 있어요.' };
      var rows = writeData_(data);
      var rev = mu.rev + 1;
      var now = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss');
      p.setProperties({ REV: String(rev), UPDATED_AT: now, DEVICE: String(b.device || ''), ROWS: String(rows) });
      log_(b.device, b.force ? '올리기(덮어쓰기)' : '올리기', 'rev ' + rev + ' · ' + data.length + '자');
      return { ok: true, rev: rev, updatedAt: now, device: String(b.device || '') };
    } finally {
      lock.releaseLock();
    }
  }

  if (a === 'changePin') {
    if (!validPin_(b.newPin)) return { ok: false, error: '새 PIN은 숫자 4~6자리예요.' };
    p.setProperty('PIN_HASH', hash_(b.newPin));
    log_(b.device, 'PIN 변경', '');
    return { ok: true };
  }

  return { ok: false, error: '알 수 없는 요청이에요: ' + a };
}

/* ── PIN ── */
function validPin_(pin) { return /^\d{4,6}$/.test(String(pin || '')); }

function hash_(pin) {
  var salt = props_().getProperty('SALT');
  if (!salt) { salt = Utilities.getUuid(); props_().setProperty('SALT', salt); }
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + String(pin), Utilities.Charset.UTF_8);
  return Utilities.base64Encode(bytes);
}

function checkPin_(pin) {
  var p = props_();
  var h = p.getProperty('PIN_HASH');
  if (!h) return { ok: false, needPin: true, error: '아직 PIN이 없어요. 먼저 PIN을 만들어 주세요.' };
  var lockUntil = Number(p.getProperty('LOCK_UNTIL') || 0);
  if (lockUntil > Date.now()) {
    var min = Math.ceil((lockUntil - Date.now()) / 60000);
    return { ok: false, locked: true, error: 'PIN을 여러 번 틀려서 ' + min + '분 동안 잠겼어요. 잠시 후 다시 해 주세요.' };
  }
  if (hash_(pin) !== h) {
    var fail = Number(p.getProperty('FAIL') || 0) + 1;
    if (fail >= MAX_FAIL) {
      p.setProperties({ FAIL: '0', LOCK_UNTIL: String(Date.now() + LOCK_MIN * 60000) });
      return { ok: false, locked: true, error: 'PIN을 ' + MAX_FAIL + '번 틀려서 ' + LOCK_MIN + '분 동안 잠겼어요.' };
    }
    p.setProperty('FAIL', String(fail));
    return { ok: false, badPin: true, error: 'PIN이 맞지 않아요. (' + fail + '/' + MAX_FAIL + ')' };
  }
  if (p.getProperty('FAIL') !== '0') p.setProperty('FAIL', '0');
  return { ok: true };
}

/** 편집기에서 직접 실행: PIN 지우기 (데이터는 그대로) */
function resetPin() {
  props_().deleteProperty('PIN_HASH');
  props_().setProperties({ FAIL: '0', LOCK_UNTIL: '0' });
  log_('편집기', 'PIN 초기화', '');
}

/* ── 데이터 ── */
function meta_() {
  var p = props_();
  return {
    rev: Number(p.getProperty('REV') || 0),
    updatedAt: p.getProperty('UPDATED_AT') || '',
    device: p.getProperty('DEVICE') || '',
    rows: Number(p.getProperty('ROWS') || 0)
  };
}

function sheet_(name, header) {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    if (header) sh.appendRow(header);
  }
  return sh;
}

function writeData_(data) {
  var sh = sheet_(SHEET_DATA);
  var rows = [];
  for (var i = 0; i < data.length; i += CHUNK) rows.push([CELL_PREFIX + data.substring(i, i + CHUNK)]);
  sh.clearContents();
  var rng = sh.getRange(1, 1, rows.length, 1);
  rng.setNumberFormat('@');
  rng.setValues(rows);
  SpreadsheetApp.flush();
  return rows.length;
}

function readData_() {
  var n = meta_().rows;
  if (!n) return '';
  var sh = sheet_(SHEET_DATA);
  var vals = sh.getRange(1, 1, n, 1).getValues();
  var s = '';
  for (var i = 0; i < vals.length; i++) {
    var v = String(vals[i][0]);
    if (v.charAt(0) === CELL_PREFIX) v = v.substring(1);
    s += v;
  }
  return s;
}

function log_(device, what, memo) {
  try {
    var sh = sheet_(SHEET_LOG, ['시각', '기기', '작업', '메모']);
    sh.appendRow([Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd HH:mm:ss'), String(device || ''), what, memo || '']);
  } catch (e) {}
}

function props_() { return PropertiesService.getScriptProperties(); }

function out_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
