/**
 * ACTIVITY CHECK → 학생 파일 첨부 추가 코드 (구글 드라이브 저장) — Made by Cheon_R
 * 본체(Cheon-R-activity-check-GAS)와 같은 프로젝트에 '첨부' 파일로 넣어요. 이 파일이 없는 시트에서는 첨부 칸이 아예 안 보여요.
 * 처음 한 번: 설정 탭 '첨부폴더ID' 칸에 폴더 ID를 적고, 편집기에서 [첨부권한허용]을 실행해 드라이브 권한을 허용한 뒤 수정 배포해요.
 *   (권한을 허용하기 전에 배포하면 앱 전체가 멈춰요 — 꼭 이 순서대로)
 * 파일은 공유하지 않아요. 폴더 주인(선생님)만 열 수 있어요.
 */
var ATT_SHEET = '첨부파일';
var ATT_HEAD = ['파일ID', '학번', '항목ID', '번호', '파일이름', '크기', '올린시각', '요청ID'];
var ATT_MAX = 10 * 1024 * 1024;   // 파일 하나 최대 크기
var ATT_PER = 10;                 // 활동 하나에 올릴 수 있는 파일 수
var ATT_ALL = 80;                 // 학생 한 명이 올릴 수 있는 전체 파일 수
var ATT_MIME = {
  pdf: 'application/pdf', hwp: 'application/x-hwp', hwpx: 'application/hwp+zip',
  doc: 'application/msword', docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ppt: 'application/vnd.ms-powerpoint', pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  xls: 'application/vnd.ms-excel', xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif', heic: 'image/heic', txt: 'text/plain'
};

/** 편집기에서 한 번 실행: 드라이브 권한 허용 + 폴더 확인 */
function 첨부권한허용() {
  setup_();
  var f = attRoot_();
  if (f.getSharingAccess() !== DriveApp.Access.PRIVATE || f.getEditors().length || f.getViewers().length)
    throw new Error('이 폴더는 다른 사람과 공유돼 있어요. 학생 파일이 보일 수 있으니 공유를 풀거나 다른 폴더 ID를 적어 주세요.');
  attSheet_();
  Logger.log('첨부 폴더 준비됐어요: ' + f.getName());
}

/* ---------- 파일 받기 (파일은 커서 doPost로만 받아요) ---------- */
function doPost(e) {
  var out;
  try {
    setup_();
    var p = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    if (p.action === 'attUp') out = attUp_(p);
    else if (p.action === 'attDel') out = attDel_(p);
    else throw new Error('알 수 없는 요청이에요.');
  } catch (err) {
    var m = String(err && err.message || err);
    out = m === 'BUSY' ? { ok: false, busy: true, error: '지금 접속이 많아서 잠깐 밀렸어요. 다시 시도해 주세요.' } : { ok: false, error: m };
  }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function attSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(ATT_SHEET);
  if (!sh) {
    sh = ss.insertSheet(ATT_SHEET);
    sh.getRange(1, 1, 1, ATT_HEAD.length).setValues([ATT_HEAD]).setFontWeight('bold');
    sh.getRange(1, 1, 1000, ATT_HEAD.length).setNumberFormat('@');
    sh.setFrozenRows(1);
  }
  return sh;
}
function attRows_() {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(ATT_SHEET), last = sh ? sh.getLastRow() : 0;
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, ATT_HEAD.length).getValues().map(function (r) { return r.map(str_); });
}
function attObj_(r) { return { id: r[0], sid: r[1], iid: r[2], n: Number(r[3]) || 1, name: r[4], size: Number(r[5]) || 0, at: r[6] }; }

/** 첨부를 모으는 폴더. 설정 탭 '첨부폴더ID'가 비어 있으면 내 드라이브에 새로 만들고 적어 둬요 */
function attRoot_() {
  var id = getSetting_('첨부폴더ID');
  if (id) return DriveApp.getFolderById(id);
  var f = DriveApp.createFolder('활동점검 첨부');
  setSetting_('첨부폴더ID', f.getId());
  return f;
}
function attSafe_(s, n) { return cut_(s, 200).replace(/[\\\/:*?"<>|\x00-\x1f]/g, ' ').replace(/\s+/g, ' ').trim().substring(0, n); }
/** 학생 폴더 '학번 이름' (없으면 만들어요) */
function attStuFolder_(sid, name) {
  return lock_(function () {
    var root = attRoot_(), nm = sid + ' ' + attSafe_(name, 20), it = root.getFoldersByName(nm);
    return it.hasNext() ? it.next() : root.createFolder(nm);
  });
}
/** 이 학생이 기록할 수 있는 활동인지 (본체 sSave_와 같은 기준) */
function attItem_(st, iid) {
  var byId = function (x) { return x.id === iid; };
  var it = itemsS_().filter(byId)[0] || itemsS_(true).filter(byId)[0];
  if (!it) {
    var ow = ownedS_().filter(byId)[0] || ownedS_(true).filter(byId)[0];
    if (ow && ow.by === st.v[0]) it = ow;
  }
  if (!it) throw new Error('없어진 항목이에요. 화면을 새로고침해 주세요.');
  if (it.cat === '동아리' && st.v[5] !== it.id) throw new Error('내 동아리로 고른 항목에만 올릴 수 있어요.');
  return it;
}
function attCheck_(rows, sid, iid, n) {
  var mine = rows.filter(function (r) { return r[1] === sid; });
  if (mine.length >= ATT_ALL) throw new Error('올릴 수 있는 파일 수(' + ATT_ALL + '개)를 다 썼어요. 안 쓰는 파일을 지워 주세요.');
  if (mine.filter(function (r) { return r[2] === iid && r[3] === String(n); }).length >= ATT_PER) throw new Error('활동 하나에 파일은 ' + ATT_PER + '개까지 올릴 수 있어요.');
}
function attUp_(p) {
  var st = stuAuth_(p.sid, p.pin), sid = st.v[0], iid = String(p.iid || ''), uid = cut_(p.uid, 40);
  var it = attItem_(st, iid);
  var n = (it.cat === '교과' || it.cat === '동아리') ? Math.max(1, Math.min(9, parseInt(p.n, 10) || 1)) : 1;
  var raw = String(p.name || '').normalize('NFC').trim(), dot = (raw.match(/\.([A-Za-z0-9]{1,8})$/) || ['', ''])[1], ext = dot.toLowerCase();
  var name = attSafe_(dot ? raw.slice(0, -dot.length - 1) : raw, 110) + '.' + ext;   // 이름이 길어도 확장자는 남겨요
  if (!ATT_MIME.hasOwnProperty(ext)) throw new Error('올릴 수 없는 파일이에요. PDF·한글·워드·PPT·엑셀·사진만 올려 주세요.');
  var b64 = String(p.data || '');
  if (!b64) throw new Error('파일 내용이 비어 있어요.');
  if (b64.length > Math.ceil(ATT_MAX / 3) * 4) throw new Error('10MB가 넘어 올릴 수 없어요.');
  var same = function (r) { return uid && r[7] === uid && r[1] === sid; };
  var rows = attRows_(), dup = rows.filter(same)[0];
  if (dup) return { ok: true, file: attObj_(dup) };   // 응답만 못 받아 다시 보낸 경우 — 두 번 저장하지 않아요
  attCheck_(rows, sid, iid, n);
  var bytes;
  try { bytes = Utilities.base64Decode(b64); } catch (e) { throw new Error('파일을 읽지 못했어요. 다시 골라 주세요.'); }
  if (bytes.length > ATT_MAX) throw new Error('10MB가 넘어 올릴 수 없어요.');
  var fname = [sid, attSafe_(st.v[1], 20), attSafe_(it.title || '활동', 40) + (n > 1 ? '(' + n + ')' : ''), name].join('_');
  var file = attStuFolder_(sid, st.v[1]).createFile(Utilities.newBlob(bytes, ATT_MIME[ext], fname));
  try {
    return lock_(function () {
      var now = attRows_(), d2 = now.filter(same)[0];
      if (d2) { file.setTrashed(true); return { ok: true, file: attObj_(d2) }; }
      attCheck_(now, sid, iid, n);
      var sh = attSheet_(), row = [file.getId(), sid, iid, String(n), name, String(bytes.length), now_(), uid];
      writeRow_(sh, sh.getLastRow() + 1, row);
      return { ok: true, file: attObj_(row) };
    });
  } catch (err) {   // 목록에 못 적었으면 드라이브에 주인 없는 파일을 남기지 않아요
    try { file.setTrashed(true); } catch (e2) {}
    throw err;
  }
}
function attDel_(p) {
  var st = stuAuth_(p.sid, p.pin), sid = st.v[0], id = String(p.id || '');
  attDrop_(function (r) { return r[0] === id && r[1] === sid; });
  return { ok: true };
}
/** 본체 처리가 끝난 뒤 첨부를 맞추는 잠금. 몰려서 밀리면 한 번 더 기다려요 */
function attLock_(fn) {
  try { return lock_(fn); } catch (e) { if (String(e && e.message) !== 'BUSY') throw e; }
  return lock_(fn);
}
/** 조건에 맞는 첨부를 목록에서 빼고, 파일은 드라이브 휴지통으로 (30일 안에는 되살릴 수 있어요) */
function attDrop_(match) {
  var gone = attLock_(function () {
    var rows = attRows_(), sh = attSheet_(), ids = [];
    for (var i = rows.length - 1; i >= 0; i--) if (match(rows[i])) { ids.push(rows[i][0]); sh.deleteRow(i + 2); }
    return ids;
  });
  gone.forEach(function (id) { try { DriveApp.getFileById(id).setTrashed(true); } catch (e) {} });
  return gone.length;
}

/* ---------- 본체와 잇기 (본체 doGet이 앞뒤로 불러요) ---------- */
/** 학생 활동 합치기 전에 정식 항목의 기록 번호를 기억해 둬요 (첨부를 같은 기록으로 옮기려고) */
function attBefore_(p) {
  if (p.action !== 'mergeSItem') return null;
  var had = {};
  rows_('records').forEach(function (r) { if (r[1] === String(p.target || '')) had[r[0] + '|' + r[2]] = 1; });
  return had;
}
function attAfter_(p, out, had) {
  if (!out || !out.ok) return;
  try {
    var a = p.action;
    if (a === 'sLoad' && out.records) {
      var sid = String(p.sid || '').trim();
      out.att = { max: ATT_MAX, per: ATT_PER, files: attRows_().filter(function (r) { return r[1] === sid; }).map(attObj_) };
    } else if (a === 'adminLoad') {
      out.att = { folder: getSetting_('첨부폴더ID'), files: attRows_().map(attObj_) };
    } else if (a === 'sDelete') {
      var s = String(p.sid || '').trim(), n = String(parseInt(p.n, 10) || 1);
      attDrop_(function (r) { return r[1] === s && r[2] === String(p.iid || '') && r[3] === n; });
    } else if (a === 'sDelItem' || a === 'delSItem') {
      attDrop_(function (r) { return r[2] === String(p.id || ''); });
    } else if (a === 'mergeSItem') attMove_(String(p.id || ''), String(p.target || ''), had || {});
    else if (a === 'yearReset') attReset_();
  } catch (e) { out.attErr = String(e && e.message || e); }   // 첨부가 잘못돼도 본체 기능은 그대로 되게 해요
}
function attMove_(from, to, had) {
  attLock_(function () {
    var rows = attRows_(), left = {}, dest = {}, sh = attSheet_();
    rows_('records').forEach(function (r) {
      if (r[1] === from) left[r[0]] = 1;                                          // 못 옮긴 기록은 첨부도 그대로
      if (r[1] === to && !had[r[0] + '|' + r[2]]) dest[r[0]] = r[2];              // 이번에 새로 옮겨진 기록 번호
    });
    rows.forEach(function (r, i) {
      if (r[2] === from && !left[r[1]]) sh.getRange(i + 2, 3, 1, 2).setNumberFormat('@').setValues([[to, dest[r[1]] || '1']]);
    });
  });
}
/** 새 학년도: 목록은 '첨부백업_날짜' 탭에 복사하고 비워요. 드라이브 파일은 지우지 않아요 */
function attReset_() {
  attLock_(function () {
    var sh = attSheet_(), last = sh.getLastRow();
    if (last < 2) return;
    sh.copyTo(SpreadsheetApp.getActiveSpreadsheet()).setName('첨부백업_' + Utilities.formatDate(new Date(), TZ, 'yyyyMMdd_HHmm'));
    sh.deleteRows(2, last - 1);
  });
}
