/**
 * GRADE BOARD (학년부 보드) — 앱 전용 GAS · Made by Cheon_R
 * 파일명 고정: Cheon-R-grade-board-GAS.gs
 *
 * ▶ 배포: 배포 → 새 배포 → 웹 앱 (실행: 나 / 액세스: 모든 사용자)
 *   고칠 땐 반드시 '배포 관리 → 수정 → 새 버전' (새 배포 하면 주소가 바뀌어요)
 * ▶ 학년부 1개 = 이 시트 1개. 설치한 분 드라이브에 폴더가 만들어져요.
 * ▶ 앱 HTML은 ?gas=이 웹앱주소 로 연결 (주소를 코드에 적지 않음)
 *
 * [1단계] 설치·폴더 / 로그인(PIN 4자리·토큰·5번 틀리면 10분 잠금) / 공동 관리자 초대(1회·48시간)
 *         설정·선생님·업무·권한 / 나이스(학교 찾기·학사일정·시간표, 매일 새벽 자동) / 홈 데이터 / D-day
 * [2단계 이후] 반별 확인판·명렬표·제출받기·체크리스트·전달사항·자료함·학년도 마무리 → 탭은 지금 미리 만들어 둠
 *
 * 규칙: 읽기·결과 확인은 JSONP / 한 칸에 값 하나(| 로 합치지 않음) / ID는 String() 비교 / 시각은 KST formatDate
 */

const APP_NAME = 'GRADEBOARD';            // 처음 비밀번호 = 앱 이름 (지침)
const GB_VER = '1.0-stage1';
const TZ = 'Asia/Seoul';
const LOCK_FAILS = 5, LOCK_MIN = 10;      // PIN 5번 틀리면 10분 잠금
const INVITE_HOURS = 48;
const TEMP_TOKEN_MIN = 30;                // 처음 로그인 → PIN 정하기까지

/* ---------- 시트 탭 (없으면 헤더와 함께 자동 생성) ---------- */
const TABS = {
  '설정':        ['키','값'],
  '선생님':      ['선생님ID','이름','담임','부장','기획','부원','기타','반','관리자','PIN해시','PIN소금','처음PIN필요','틀린횟수','잠금까지','상태','등록일','최근접속'],
  '업무목록':    ['순서','업무'],
  '업무배정':    ['선생님ID','업무'],
  '권한':        ['항목','수준'],
  '토큰':        ['토큰해시','선생님ID','종류','만든때','마지막사용'],
  '초대':        ['코드해시','역할','만든사람','만든때','끝나는때','쓴사람','쓴때','상태'],
  '접속일지':    ['날짜','선생님ID'],
  '명렬표':      ['학번','반','번호','이름','올린날'],
  '전입전출':    ['기록ID','날짜','반','구분','학생','메모','기록한사람','기록한때','부장확인일'],
  '항목':        ['항목ID','영역','항목이름','학기분기','처음들어온날'],
  '항목_주제':   ['항목ID','주제번호','주제이름','학기'],
  '파일':        ['파일ID','항목ID','파일이름','드라이브파일ID','들어온길','올린사람','올린때','크기'],
  '명단':        ['항목ID','주제번호','학번','파일ID'],
  '열어봄':      ['선생님ID','항목ID','열어본때'],
  '제출요청':    ['요청ID','제목','보낸곳','마감','줄수','만든사람','만든때','상태'],
  '제출요청_칸': ['요청ID','순서','칸이름','종류'],
  '제출응답':    ['요청ID','반','줄','칸순서','값','제출한때','제출한사람'],
  '체크리스트':  ['체크ID','제목','마감','만든사람','만든때'],
  '체크_반':     ['체크ID','반','낸수','전체','제출한때','제출한사람'],
  '체크_미제출': ['체크ID','반','학번'],
  '전달사항':    ['전달ID','날짜','제목','보낸곳','기한','중요','원문','쓴사람','쓴때'],
  '전달_읽음':   ['전달ID','선생님ID','읽은때'],
  '디데이':      ['날짜','이름','출처'],
  '바로가기':    ['묶음','순서','이름','주소','담당업무'],
  '내학급앱':    ['선생님ID','순서','이름','주소'],
  '메모':        ['메모ID','선생님ID','쓴날','내용','다했어요'],
  '자료':        ['자료ID','분류','파일이름','드라이브파일ID','올린사람','올린때','크기'],
  '회의록':      ['회의ID','날짜','제목','내용','쓴사람'],
  '회의록_첨부': ['회의ID','파일이름','드라이브파일ID'],
  '분류규칙':    ['순서','낱말','폴더'],
  '나이스_학사': ['날짜','행사','1학년','2학년','3학년'],
  '나이스_시간표': ['날짜','반','교시','과목'],
  '작업기록':    ['작업번호','종류','상태','결과','시각'],
};
const ROLE_COLS = ['담임','부장','기획','부원','기타'];
const FOLDER_SUB = ['00_여기에 넣기','01_자율','02_진로','03_자기주도학습','04_주간계획','05_회의록','06_자료','99_처리완료'];
const PERM_KEYS = ['upload','notice','req','files','dday'];
const PERM_DEFAULT = { upload:'duty', notice:'duty', req:'boss', files:'boss', dday:'boss' };
const DUTY_PRESET = {   // 2026 학년부 업무분장 표 기준 기본값
  1:['업무 총괄','체험활동(소규모테마)','학력평가·성적처리','기획(협의록·협의회비)','기타 학년부 업무','진학설명회·교육과정','자기주도학습·얼리버드','디벗','학생증','출석부 관리','또래 멘토링','학년부 프로그램','결석계','특수학급','봉사활동'],
  2:['업무 총괄','교육과정·진학설명회','기획','창의적체험활동 관리','기타 학년부 업무','결석계 확인','출석부 관리','학업성취도 평가','학력평가 운영·성적처리','또래멘토링','꿀박사','학급별 체험학습','학년 프로그램(자율·진로)','기후행동 365','자기주도학습·얼리버드','디벗','특수학급','봉사활동'],
  3:['업무 총괄','생활지도','기획','입시프로그램 관리','학교장 추천','대학설명회','수능업무','자기주도학습·얼리버드','출결','졸업앨범','모의면접·실전반·구술면접','단위학년 봉사활동','수능이후 프로그램','학력평가·성적처리','특색 프로그램','특수학급','봉사활동'] };
const RULE_DEFAULT = [['회의, 협의회','05_회의록'],['주간계획','04_주간계획'],['야자, 얼리버드, 자기주도','03_자기주도학습']];

/* ================= 입구 ================= */
function doGet(e){
  const p = (e && e.parameter) || {};
  const cb = String(p.callback || '');
  let res;
  try { res = route_(String(p.a || 'ping'), p); }
  catch (err) { res = { ok:false, msg:String(err && err.message || err) }; }
  return out_(res, cb);
}
function doPost(e){   // 2단계부터: 큰 데이터(명단·파일). 결과는 작업기록에 남기고 앱은 JSONP(op.get)로 확인
  let res;
  try {
    const body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    res = route_(String(body.a || ''), body);
    if (body.op) opLog_(body.op, body.a, res.ok ? '완료' : '실패', res);
  } catch (err) { res = { ok:false, msg:String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(res)).setMimeType(ContentService.MimeType.JSON);
}
function out_(obj, cb){
  const json = JSON.stringify(obj);
  if (cb && /^[A-Za-z_$][\w$.]{0,60}$/.test(cb)) return ContentService.createTextOutput(cb + '(' + json + ');').setMimeType(ContentService.MimeType.JAVASCRIPT);
  return ContentService.createTextOutput(json).setMimeType(ContentService.MimeType.JSON);
}

const ROUTES = {
  // 누구나 (로그인 전)
  'ping':          { lv:'pub',   fn:a_ping },
  'neis.school':   { lv:'pub',   fn:a_neisSchool },     // 설치 전에는 key를 같이 보냄, 설치 후엔 관리자만
  'setup':         { lv:'pub',   fn:a_setup, w:true },
  'names':         { lv:'pub',   fn:a_names },
  'login':         { lv:'pub',   fn:a_login, w:true },
  'setPin':        { lv:'pub',   fn:a_setPin, w:true },
  'invite.check':  { lv:'pub',   fn:a_inviteCheck },
  'invite.use':    { lv:'pub',   fn:a_inviteUse, w:true },
  'op.get':        { lv:'pub',   fn:a_opGet },
  // 로그인한 샘
  'logout':        { lv:'user',  fn:a_logout, w:true },
  'home':          { lv:'user',  fn:a_home },
  'me.pin':        { lv:'user',  fn:a_mePin, w:true },
  'myapps.save':   { lv:'user',  fn:a_myappsSave, w:true },
  // 관리자 (설치·공동)
  'set.get':       { lv:'admin', fn:a_setGet },
  'set.save':      { lv:'admin', fn:a_setSave, w:true },
  'teacher.add':   { lv:'admin', fn:a_teacherAdd, w:true },
  'teacher.update':{ lv:'admin', fn:a_teacherUpdate, w:true },
  'teacher.remove':{ lv:'admin', fn:a_teacherRemove, w:true },
  'pin.reset':     { lv:'admin', fn:a_pinReset, w:true },
  'duty.save':     { lv:'admin', fn:a_dutySave, w:true },
  'perm.save':     { lv:'admin', fn:a_permSave, w:true },
  'invite.make':   { lv:'admin', fn:a_inviteMake, w:true },
  'invite.cancel': { lv:'admin', fn:a_inviteCancel, w:true },
  'neis.key':      { lv:'admin', fn:a_neisKey, w:true },
  'neis.sync':     { lv:'admin', fn:a_neisSync, w:true },
  'dday.save':     { lv:'perm:dday', fn:a_ddaySave, w:true },
  'usage':         { lv:'admin', fn:a_usage },
};

function route_(a, p){
  const r = ROUTES[a]; if (!r) return { ok:false, msg:'알 수 없는 요청: ' + a };
  if (r.lv !== 'pub'){
    if (!installed_()) return { ok:false, code:'NOT_INSTALLED', msg:'아직 설치되지 않은 학년부예요' };
    if (cfg_('앱상태') === '마무리') return { ok:false, code:'CLOSED', msg:'마무리된 학년부예요' };
  }
  let me = null;
  if (r.lv !== 'pub'){
    me = auth_(p.t); if (!me) return { ok:false, code:'AUTH', msg:'다시 로그인해 주세요' };
    if (r.lv === 'admin' && !me.admin) return { ok:false, code:'DENY', msg:'부장·기획(관리자)만 할 수 있어요' };
    if (r.lv === 'owner' && me.admin !== '설치') return { ok:false, code:'DENY', msg:'설치한 분만 할 수 있어요' };
    if (r.lv.indexOf('perm:') === 0 && !can_(me, r.lv.slice(5))) return { ok:false, code:'DENY', msg:'권한이 없어요' };
  }
  if (!r.w) return r.fn(p, me);
  const lock = LockService.getScriptLock(); lock.waitLock(20000);
  try { return r.fn(p, me); } finally { lock.releaseLock(); }
}

/* ================= 시트 도우미 ================= */
function ss_(){ return SpreadsheetApp.getActiveSpreadsheet(); }
function sh_(name){
  const s = ss_(); let sh = s.getSheetByName(name);
  if (!sh){ sh = s.insertSheet(name); const h = TABS[name]; sh.getRange(1, 1, 1, h.length).setValues([h]); sh.setFrozenRows(1); }
  else if (sh.getLastRow() === 0){ const h = TABS[name]; sh.getRange(1, 1, 1, h.length).setValues([h]); sh.setFrozenRows(1); }   // 헤더가 지워졌으면 복구
  return sh;
}
function rows_(name){   // [{_r:행번호, 헤더:값...}]
  const sh = sh_(name), n = sh.getLastRow(), h = TABS[name]; if (n < 2) return [];
  return sh.getRange(2, 1, n - 1, h.length).getValues().map((v, i) => { const o = { _r:i + 2 }; h.forEach((k, j) => o[k] = v[j]); return o; });
}
function add_(name, obj){ const h = TABS[name]; sh_(name).appendRow(h.map(k => obj[k] === undefined ? '' : obj[k])); }
function put_(name, row, obj){ const h = TABS[name], sh = sh_(name), cur = sh.getRange(row, 1, 1, h.length).getValues()[0]; sh.getRange(row, 1, 1, h.length).setValues([h.map((k, j) => obj[k] === undefined ? cur[j] : obj[k])]); }
function delRows_(name, pred){ const sh = sh_(name); rows_(name).filter(pred).map(o => o._r).sort((a, b) => b - a).forEach(r => sh.deleteRow(r)); }
function replaceAll_(name, list){   // 탭은 그대로 두고 내용만 바꿔요 (탭 통째 삭제 금지)
  const sh = sh_(name), h = TABS[name], n = sh.getLastRow();
  if (n > 1) sh.getRange(2, 1, n - 1, h.length).clearContent();
  if (list.length) sh.getRange(2, 1, list.length, h.length).setValues(list.map(o => h.map(k => o[k] === undefined ? '' : o[k])));
}
function cfg_(k){ const r = rows_('설정').find(o => String(o['키']) === k); return r ? r['값'] : ''; }
function setCfg_(k, v){ const r = rows_('설정').find(o => String(o['키']) === k); if (r) put_('설정', r._r, { '값':v }); else add_('설정', { '키':k, '값':v }); }
function installed_(){ return String(cfg_('설치됨')) === 'O'; }
function now_(){ return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm:ss'); }
function today_(){ return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
function ymd_(d){ return Utilities.formatDate(d, TZ, 'yyyy-MM-dd'); }
function str_(v){ return v instanceof Date ? ymd_(v) : String(v == null ? '' : v); }
function tms_(v){ if (v instanceof Date) return v.getTime(); const t = Date.parse(String(v).replace(' ', 'T') + '+09:00'); return isNaN(t) ? 0 : t; }   // 시트가 날짜로 바꿔 저장해도 OK
function id_(pre){ return pre + Utilities.getUuid().replace(/-/g, '').slice(0, 10); }
function hash_(s){ return 'h' + Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s), Utilities.Charset.UTF_8)); }
function pepper_(){ const pr = PropertiesService.getScriptProperties(); let v = pr.getProperty('PEPPER'); if (!v){ v = Utilities.getUuid(); pr.setProperty('PEPPER', v); } return v; }
function pinHash_(pin, salt){ return hash_(salt + ':' + pin + ':' + pepper_()); }
function opLog_(op, kind, st, res){ add_('작업기록', { '작업번호':op, '종류':kind, '상태':st, '결과':JSON.stringify(res).slice(0, 40000), '시각':now_() }); }

/* ================= 선생님 · 로그인 ================= */
function teachers_(){ return rows_('선생님').map(t => ({ _r:t._r, id:String(t['선생님ID']), n:String(t['이름']), roles:ROLE_COLS.filter(c => String(t[c]) === 'O'), c:Number(t['반']) || 0, admin:String(t['관리자'] || ''), first:String(t['처음PIN필요']) === 'O', st:String(t['상태'] || '사용'), raw:t })); }
function pubT_(t, duties){ return { id:t.id, n:t.n, roles:t.roles, c:t.c, admin:t.admin, st:t.st, first:t.first, duties:duties ? duties.filter(d => String(d['선생님ID']) === t.id).map(d => String(d['업무'])) : undefined, last:str_(t.raw['최근접속']) }; }
function logVisit_(tid){ const d = today_(); if (!rows_('접속일지').some(o => str_(o['날짜']) === d && String(o['선생님ID']) === tid)) add_('접속일지', { '날짜':d, '선생님ID':tid }); }   // 1인 1일 1줄
function issueToken_(tid, kind){ if ((kind || '로그인') === '로그인') logVisit_(tid); const tok = Utilities.getUuid() + Utilities.getUuid(); add_('토큰', { '토큰해시':hash_(tok), '선생님ID':tid, '종류':kind || '로그인', '만든때':now_(), '마지막사용':now_() }); return tok; }
function findToken_(tok){ if (!tok) return null; const h = hash_(tok); return rows_('토큰').find(r => String(r['토큰해시']) === h) || null; }
function auth_(tok){
  const r = findToken_(tok); if (!r || String(r['종류']) !== '로그인') return null;
  const t = teachers_().find(x => x.id === String(r['선생님ID'])); if (!t || t.st !== '사용') return null;
  if (!(Date.now() - tms_(r['마지막사용']) < 3600e3)){   // 한 시간에 한 번만 기록
    put_('토큰', r._r, { '마지막사용':now_() }); put_('선생님', t._r, { '최근접속':now_() });
    logVisit_(t.id);
  }
  return t;
}
function can_(me, k){
  if (me.admin) return true;
  const lv = (rows_('권한').find(o => String(o['항목']) === k) || {})['수준'] || PERM_DEFAULT[k];
  if (lv === 'all') return true;
  if (lv === 'duty') return rows_('업무배정').some(d => String(d['선생님ID']) === me.id);
  return false;
}
function setTeacherRoles_(row, roles){ const o = {}; ROLE_COLS.forEach(c => o[c] = roles.indexOf(c) >= 0 ? 'O' : ''); put_('선생님', row, o); }
function parseRoles_(s){ return String(s || '').split(',').map(x => x.trim()).filter(x => ROLE_COLS.indexOf(x) >= 0); }
function okPin_(pin){ return /^\d{4}$/.test(String(pin || '')); }

function a_ping(){ return { ok:true, app:'GRADE BOARD', ver:GB_VER, installed:installed_(), closed:cfg_('앱상태') === '마무리', schoolNm:str_(cfg_('학교명')), year:str_(cfg_('학년도')), grade:str_(cfg_('학년')) }; }

function a_names(){
  if (!installed_()) return { ok:false, code:'NOT_INSTALLED', msg:'아직 설치되지 않은 학년부예요' };
  return { ok:true, schoolNm:str_(cfg_('학교명')), year:str_(cfg_('학년도')), grade:str_(cfg_('학년')), closed:cfg_('앱상태') === '마무리',
    list:teachers_().filter(t => t.st === '사용').map(t => ({ id:t.id, n:t.n, c:t.roles.indexOf('담임') >= 0 ? t.c : 0 })) };
}

function a_login(p){
  const t = teachers_().find(x => x.id === String(p.tid)); if (!t || t.st !== '사용') return { ok:false, msg:'이름을 다시 골라 주세요' };
  const raw = t.raw, until = Number(raw['잠금까지']) || 0;
  if (until > Date.now()) return { ok:false, code:'LOCKED', msg:`비밀번호를 여러 번 틀려서 잠겼어요. ${Math.ceil((until - Date.now()) / 60000)}분 뒤에 다시 해 주세요 (급하면 부장·기획샘께 PIN 초기화 요청)` };
  const pin = String(p.pin || '');
  let good = false, first = false;
  if (t.first){ good = pin.toUpperCase() === APP_NAME; first = good; }
  else good = okPin_(pin) && pinHash_(pin, raw['PIN소금']) === String(raw['PIN해시']);
  if (!good){
    const n = (Number(raw['틀린횟수']) || 0) + 1;
    if (n >= LOCK_FAILS){ put_('선생님', t._r, { '틀린횟수':0, '잠금까지':Date.now() + LOCK_MIN * 60000 }); return { ok:false, code:'LOCKED', msg:`${LOCK_FAILS}번 틀려서 ${LOCK_MIN}분 동안 잠겼어요` }; }
    put_('선생님', t._r, { '틀린횟수':n });
    return { ok:false, msg:`비밀번호가 맞지 않아요 (${n}/${LOCK_FAILS})` + (t.first ? ` · 처음이면 ${APP_NAME}` : '') };
  }
  put_('선생님', t._r, { '틀린횟수':0, '잠금까지':'' });
  if (first) return { ok:true, needPin:true, tmp:issueToken_(t.id, '임시') };
  return { ok:true, t:issueToken_(t.id, '로그인'), me:pubT_(t, rows_('업무배정')) };
}
function a_setPin(p){   // 처음 PIN 정하기 (임시 토큰)
  const r = findToken_(p.tmp); if (!r || String(r['종류']) !== '임시') return { ok:false, msg:'시간이 지났어요. 처음부터 다시 로그인해 주세요' };
  if (Date.now() - tms_(r['만든때']) > TEMP_TOKEN_MIN * 60000) return { ok:false, msg:'시간이 지났어요. 처음부터 다시 로그인해 주세요' };
  if (!okPin_(p.pin)) return { ok:false, msg:'PIN은 숫자 4자리예요' };
  const t = teachers_().find(x => x.id === String(r['선생님ID'])); if (!t) return { ok:false, msg:'선생님을 찾지 못했어요' };
  const salt = Utilities.getUuid();
  put_('선생님', t._r, { 'PIN해시':pinHash_(p.pin, salt), 'PIN소금':salt, '처음PIN필요':'' });
  sh_('토큰').deleteRow(r._r);
  return { ok:true, t:issueToken_(t.id, '로그인'), me:pubT_(teachers_().find(x => x.id === t.id), rows_('업무배정')) };
}
function a_mePin(p, me){
  const raw = me.raw; if (!(okPin_(p.old) && pinHash_(p.old, raw['PIN소금']) === String(raw['PIN해시']))) return { ok:false, msg:'지금 PIN이 맞지 않아요' };
  if (!okPin_(p.pin)) return { ok:false, msg:'PIN은 숫자 4자리예요' };
  const salt = Utilities.getUuid(); put_('선생님', me._r, { 'PIN해시':pinHash_(p.pin, salt), 'PIN소금':salt });
  return { ok:true };
}
function a_logout(p, me){ const r = findToken_(p.t); if (r) sh_('토큰').deleteRow(r._r); return { ok:true }; }

/* ================= 설치 ================= */
function a_setup(p){
  if (installed_()) return { ok:false, code:'INSTALLED', msg:'이미 설치된 학년부예요. 선생님 링크로 들어와 주세요' };
  const name = String(p.name || '').trim(), roles = parseRoles_(p.roles), grade = Number(p.grade), ncls = Number(p.ncls), year = Number(p.year);
  if (!name) return { ok:false, msg:'이름을 적어 주세요' };
  if (!roles.some(r => r === '부장' || r === '기획')) return { ok:false, msg:'설치하는 분은 부장 또는 기획이어야 해요' };
  if (!okPin_(p.pin)) return { ok:false, msg:'PIN은 숫자 4자리예요' };
  if (!(grade >= 1 && grade <= 3) || !(ncls >= 1 && ncls <= 30) || !(year >= 2024)) return { ok:false, msg:'학년도·학년·반 수를 확인해 주세요' };
  Object.keys(TABS).forEach(sh_);   // 탭 전부 만들기
  const inst = 'GB-' + Utilities.getUuid().replace(/-/g, '').slice(0, 8).toUpperCase();
  [['설치ID', inst], ['학년도', year], ['학년', grade], ['반수', ncls], ['학교명', String(p.schoolNm || '')], ['교육청코드', String(p.atpt || '')], ['학교코드', String(p.code || '')], ['앱상태', '사용'], ['등록번호', String(p.preId || '')], ['설치한때', now_()], ['GB버전', GB_VER]].forEach(x => setCfg_(x[0], x[1]));
  if (p.key) PropertiesService.getScriptProperties().setProperty('NEIS_KEY', String(p.key).trim());
  replaceAll_('업무목록', DUTY_PRESET[grade].map((d, i) => ({ '순서':i + 1, '업무':d })));
  replaceAll_('권한', PERM_KEYS.map(k => ({ '항목':k, '수준':PERM_DEFAULT[k] })));
  replaceAll_('분류규칙', RULE_DEFAULT.map((r, i) => ({ '순서':i + 1, '낱말':r[0], '폴더':r[1] })));
  const tid = id_('T'), salt = Utilities.getUuid();
  add_('선생님', { '선생님ID':tid, '이름':name, '반':roles.indexOf('담임') >= 0 ? Number(p.c) || 1 : '', '관리자':'설치', 'PIN해시':pinHash_(p.pin, salt), 'PIN소금':salt, '상태':'사용', '등록일':today_(), '최근접속':now_() });
  setTeacherRoles_(rows_('선생님').find(o => String(o['선생님ID']) === tid)._r, roles);
  setCfg_('설치한분ID', tid);
  let folder = null; try { folder = makeFolders_(year, grade); } catch (err) { folder = { err:String(err) }; }
  try { installTriggers_(); } catch (err) {}
  if (PropertiesService.getScriptProperties().getProperty('NEIS_KEY') && p.code){ try { neisSync_(); } catch (err) {} }
  setCfg_('설치됨', 'O');
  const me = teachers_().find(x => x.id === tid);
  return { ok:true, inst, t:issueToken_(tid, '로그인'), me:pubT_(me, rows_('업무배정')), folder };
}
function makeFolders_(year, grade){
  const name = `GRADE BOARD_${year}_${grade}학년부`;
  const it = DriveApp.getFoldersByName(name);
  const root = it.hasNext() ? it.next() : DriveApp.createFolder(name);   // 같은 이름이 있으면 그대로 써요
  setCfg_('폴더_루트', root.getId());
  FOLDER_SUB.forEach(n => { const s = root.getFoldersByName(n); const f = s.hasNext() ? s.next() : root.createFolder(n); setCfg_('폴더_' + n, f.getId()); });
  return { name, url:root.getUrl() };
}
function installTriggers_(){
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'nightly').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('nightly').timeBased().everyDays(1).atHour(5).create();
}
function nightly(){   // 매일 새벽: 나이스 새로 받기 · 오래된 토큰·초대 정리
  try { neisSync_(); } catch (err) {}
  const cut = Date.now() - 180 * 86400e3;
  delRows_('토큰', r => { const t = tms_(r['마지막사용']); return String(r['종류']) === '임시' ? Date.now() - t > 86400e3 : t < cut; });
  rows_('초대').filter(r => String(r['상태']) === '대기' && Number(r['끝나는때']) < Date.now()).forEach(r => put_('초대', r._r, { '상태':'끝남' }));
}

/* ================= 관리자 초대 (1회 · 48시간) ================= */
function a_inviteMake(p, me){
  const role = ['부장','기획'].indexOf(String(p.role)) >= 0 ? String(p.role) : '부장';
  rows_('초대').filter(r => String(r['상태']) === '대기').forEach(r => put_('초대', r._r, { '상태':'끝남' }));   // 이전 초대는 끝
  const code = Utilities.getUuid().replace(/-/g, '').slice(0, 16), until = Date.now() + INVITE_HOURS * 3600e3;
  add_('초대', { '코드해시':hash_(code), '역할':role, '만든사람':me.id, '만든때':now_(), '끝나는때':until, '상태':'대기' });
  return { ok:true, code, role, until:Utilities.formatDate(new Date(until), TZ, 'M/d HH:mm') };
}
function a_inviteCancel(){ rows_('초대').filter(r => String(r['상태']) === '대기').forEach(r => put_('초대', r._r, { '상태':'취소' })); return { ok:true }; }
function invRow_(code){ const h = hash_(String(code || '')); return rows_('초대').find(r => String(r['코드해시']) === h) || null; }
function a_inviteCheck(p){
  if (!installed_()) return { ok:false, msg:'아직 설치되지 않은 학년부예요' };
  const r = invRow_(p.code); if (!r) return { ok:false, msg:'초대 링크가 맞지 않아요' };
  if (String(r['상태']) !== '대기' || Number(r['끝나는때']) < Date.now()) return { ok:false, code:'EXPIRED', msg:'이미 쓰였거나 끝난 초대 링크예요. 설치한 분께 새 초대 링크를 받아 주세요' };
  const by = teachers_().find(t => t.id === String(r['만든사람']));
  return { ok:true, role:String(r['역할']), by:by ? by.n : '', until:Utilities.formatDate(new Date(Number(r['끝나는때'])), TZ, 'M/d HH:mm'), schoolNm:str_(cfg_('학교명')), year:str_(cfg_('학년도')), grade:str_(cfg_('학년')), owner:(teachers_().find(t => t.admin === '설치') || {}).n || '' };
}
function a_inviteUse(p){
  const chk = a_inviteCheck(p); if (!chk.ok) return chk;
  const name = String(p.name || '').trim(), roles = parseRoles_(p.roles);
  if (!name) return { ok:false, msg:'이름을 적어 주세요' };
  if (!roles.some(r => r === '부장' || r === '기획')) return { ok:false, msg:'부장 또는 기획을 골라 주세요' };
  if (!okPin_(p.pin)) return { ok:false, msg:'PIN은 숫자 4자리예요' };
  const r = invRow_(p.code), salt = Utilities.getUuid();
  let t = teachers_().find(x => x.n === name && x.st === '사용' && !x.admin), tid;
  if (t){ tid = t.id; put_('선생님', t._r, { '관리자':'공동', 'PIN해시':pinHash_(p.pin, salt), 'PIN소금':salt, '처음PIN필요':'' }); }   // 이미 목록에 있던 이름이면 그 줄을 관리자로
  else { tid = id_('T'); add_('선생님', { '선생님ID':tid, '이름':name, '반':roles.indexOf('담임') >= 0 ? Number(p.c) || 1 : '', '관리자':'공동', 'PIN해시':pinHash_(p.pin, salt), 'PIN소금':salt, '상태':'사용', '등록일':today_() }); }
  setTeacherRoles_(rows_('선생님').find(o => String(o['선생님ID']) === tid)._r, roles);
  put_('초대', r._r, { '상태':'사용됨', '쓴사람':tid, '쓴때':now_() });
  return { ok:true, t:issueToken_(tid, '로그인'), me:pubT_(teachers_().find(x => x.id === tid), rows_('업무배정')) };
}

/* ================= 설정 (관리자) ================= */
function a_setGet(p, me){
  const duties = rows_('업무배정'), inv = rows_('초대').filter(r => String(r['상태']) === '대기' && Number(r['끝나는때']) > Date.now()).pop();
  const pr = PropertiesService.getScriptProperties();
  return { ok:true,
    set:{ inst:str_(cfg_('설치ID')), year:Number(cfg_('학년도')), grade:Number(cfg_('학년')), ncls:Number(cfg_('반수')), schoolNm:str_(cfg_('학교명')), atpt:str_(cfg_('교육청코드')), code:str_(cfg_('학교코드')),
      neisKey:!!pr.getProperty('NEIS_KEY'), neisAt:str_(cfg_('나이스_마지막')), folderUrl:cfg_('폴더_루트') ? 'https://drive.google.com/drive/folders/' + cfg_('폴더_루트') : '', folderName:`GRADE BOARD_${cfg_('학년도')}_${cfg_('학년')}학년부` },
    teachers:teachers_().filter(t => t.st === '사용').map(t => pubT_(t, duties)),
    dutyList:rows_('업무목록').map(o => String(o['업무'])),
    perm:permMap_(),
    invite:inv ? { role:String(inv['역할']), until:Utilities.formatDate(new Date(Number(inv['끝나는때'])), TZ, 'M/d HH:mm') } : null,
    rules:rows_('분류규칙').map(o => ({ k:String(o['낱말']), f:String(o['폴더']) })),
    usage:usage_() };
}
function permMap_(){ const m = Object.assign({}, PERM_DEFAULT); rows_('권한').forEach(o => { if (PERM_KEYS.indexOf(String(o['항목'])) >= 0) m[String(o['항목'])] = String(o['수준']); }); return m; }
function a_setSave(p, me){   // 학교·학년도·학년·반 수 (설치 관리자만: 학년도·학년 — 폴더와 연결돼서)
  const allow = { schoolNm:'학교명', atpt:'교육청코드', code:'학교코드', ncls:'반수' }, owner = { year:'학년도', grade:'학년' };
  Object.keys(allow).forEach(k => { if (p[k] !== undefined) setCfg_(allow[k], k === 'ncls' ? Math.max(1, Math.min(30, Number(p[k]) || 1)) : String(p[k])); });
  Object.keys(owner).forEach(k => { if (p[k] !== undefined){ if (me.admin !== '설치') throw new Error('학년도·학년은 설치한 분만 바꿀 수 있어요'); setCfg_(owner[k], Number(p[k])); } });
  return { ok:true };
}
function a_teacherAdd(p){
  const name = String(p.name || '').trim(); if (!name) return { ok:false, msg:'이름을 적어 주세요' };
  if (teachers_().some(t => t.n === name && t.st === '사용')) return { ok:false, msg:'같은 이름이 이미 있어요 (구분되게 적어 주세요, 예: 김○○(수학))' };
  const roles = parseRoles_(p.roles || '담임'), tid = id_('T');
  add_('선생님', { '선생님ID':tid, '이름':name, '반':roles.indexOf('담임') >= 0 ? Number(p.c) || '' : '', '처음PIN필요':'O', '상태':'사용', '등록일':today_() });
  setTeacherRoles_(rows_('선생님').find(o => String(o['선생님ID']) === tid)._r, roles);
  return { ok:true, id:tid };
}
function a_teacherUpdate(p, me){
  const t = teachers_().find(x => x.id === String(p.id)); if (!t) return { ok:false, msg:'선생님을 찾지 못했어요' };
  if (p.name !== undefined && String(p.name).trim()) put_('선생님', t._r, { '이름':String(p.name).trim() });
  if (p.roles !== undefined) setTeacherRoles_(t._r, parseRoles_(p.roles));
  if (p.c !== undefined) put_('선생님', t._r, { '반':Number(p.c) || '' });
  if (p.admin !== undefined){   // 관리자 지정·해제는 설치한 분만, 설치 관리자 자신은 못 바꿈
    if (me.admin !== '설치') return { ok:false, msg:'관리자 지정은 설치한 분만 할 수 있어요' };
    if (t.admin === '설치') return { ok:false, msg:'설치한 분은 바꿀 수 없어요' };
    put_('선생님', t._r, { '관리자':p.admin === '공동' ? '공동' : '' });
  }
  if (p.duties !== undefined){
    const list = String(p.duties).split('\n').map(x => x.trim()).filter(Boolean);   // 업무는 줄바꿈으로 받아서 한 줄에 하나씩 저장
    delRows_('업무배정', d => String(d['선생님ID']) === t.id);
    list.forEach(d => add_('업무배정', { '선생님ID':t.id, '업무':d }));
  }
  return { ok:true };
}
function a_teacherRemove(p, me){
  const t = teachers_().find(x => x.id === String(p.id)); if (!t) return { ok:false, msg:'선생님을 찾지 못했어요' };
  if (t.admin === '설치') return { ok:false, msg:'설치한 분은 뺄 수 없어요' };
  put_('선생님', t._r, { '상태':'중지' }); delRows_('토큰', r => String(r['선생님ID']) === t.id);
  return { ok:true };
}
function a_pinReset(p){
  const t = teachers_().find(x => x.id === String(p.id)); if (!t) return { ok:false, msg:'선생님을 찾지 못했어요' };
  put_('선생님', t._r, { 'PIN해시':'', 'PIN소금':'', '처음PIN필요':'O', '틀린횟수':0, '잠금까지':'' });
  delRows_('토큰', r => String(r['선생님ID']) === t.id);
  return { ok:true, msg:`${t.n} PIN을 처음(${APP_NAME})으로 되돌렸어요` };
}
function a_dutySave(p){
  const list = String(p.list || '').split('\n').map(x => x.trim()).filter(Boolean);
  replaceAll_('업무목록', list.map((d, i) => ({ '순서':i + 1, '업무':d })));
  delRows_('업무배정', d => list.indexOf(String(d['업무'])) < 0);   // 목록에서 뺀 업무는 선생님 업무에서도 빠져요
  return { ok:true };
}
function a_permSave(p){
  const k = String(p.k), v = String(p.v);
  if (PERM_KEYS.indexOf(k) < 0 || ['all','duty','boss'].indexOf(v) < 0) return { ok:false, msg:'잘못된 권한 값' };
  const r = rows_('권한').find(o => String(o['항목']) === k); if (r) put_('권한', r._r, { '수준':v }); else add_('권한', { '항목':k, '수준':v });
  return { ok:true };
}
function usage_(){
  const log = rows_('접속일지'), out = [], d0 = new Date();
  for (let i = 13; i >= 0; i--){ const d = ymd_(new Date(d0.getTime() - i * 86400e3)); out.push({ d, n:log.filter(o => str_(o['날짜']) === d).length }); }
  return { days:out, total:new Set(log.map(o => String(o['선생님ID']))).size, visits:log.length };
}
function a_usage(){ return { ok:true, usage:usage_() }; }

/* ================= 나이스 ================= */
function neisKey_(p){ return String((p && p.key) || PropertiesService.getScriptProperties().getProperty('NEIS_KEY') || ''); }
function neisGet_(svc, q){   // 페이지 넘기며 전부 받기
  const key = neisKey_(); if (!key) throw new Error('나이스 API 키가 없어요 (설정에서 넣어 주세요)');
  let all = [], page = 1;
  while (page < 20){
    const qs = Object.keys(q).map(k => k + '=' + encodeURIComponent(q[k])).join('&');
    const res = UrlFetchApp.fetch(`https://open.neis.go.kr/hub/${svc}?KEY=${encodeURIComponent(key)}&Type=json&pIndex=${page}&pSize=1000&${qs}`, { muteHttpExceptions:true });
    const j = JSON.parse(res.getContentText() || '{}');
    if (!j[svc]){ const code = j.RESULT && j.RESULT.CODE; if (code === 'INFO-200') break; throw new Error('나이스: ' + ((j.RESULT && j.RESULT.MESSAGE) || '응답 오류')); }
    const head = j[svc][0].head, total = Number(head[0].list_total_count) || 0, rows = (j[svc][1] && j[svc][1].row) || [];
    all = all.concat(rows); if (all.length >= total || !rows.length) break; page++;
  }
  return all;
}
function a_neisSchool(p, me){
  const q = String(p.q || '').trim(); if (q.length < 2) return { ok:false, msg:'학교 이름을 두 글자 이상 적어 주세요' };
  if (installed_()){ const m = auth_(p.t); if (!m || !m.admin) return { ok:false, code:'DENY', msg:'관리자만 찾을 수 있어요' }; }
  const key = neisKey_(p); if (!key) return { ok:false, msg:'나이스 API 키를 먼저 넣어 주세요' };
  const pr = PropertiesService.getScriptProperties(), old = pr.getProperty('NEIS_KEY');
  if (p.key && !installed_()) pr.setProperty('NEIS_KEY', String(p.key).trim());   // 설치 중: 받은 키로 바로 찾기
  try {
    const rows = neisGet_('schoolInfo', { SCHUL_NM:q });
    return { ok:true, list:rows.slice(0, 30).map(r => ({ atpt:r.ATPT_OFCDC_SC_CODE, code:r.SD_SCHUL_CODE, name:r.SCHUL_NM, kind:r.SCHUL_KND_SC_NM, addr:r.ORG_RDNMA, edu:r.ATPT_OFCDC_SC_NM })) };
  } catch (err) { if (p.key && !installed_()){ if (old) pr.setProperty('NEIS_KEY', old); else pr.deleteProperty('NEIS_KEY'); } return { ok:false, msg:String(err.message || err) }; }
}
function a_neisKey(p){ const k = String(p.key || '').trim(); const pr = PropertiesService.getScriptProperties(); if (k) pr.setProperty('NEIS_KEY', k); else pr.deleteProperty('NEIS_KEY'); return { ok:true, set:!!k }; }
function a_neisSync(){ const r = neisSync_(); return { ok:true, haksa:r.haksa, tt:r.tt }; }
function neisSync_(){
  const atpt = str_(cfg_('교육청코드')), code = str_(cfg_('학교코드')), year = Number(cfg_('학년도')), grade = Number(cfg_('학년'));
  if (!atpt || !code) throw new Error('학교를 먼저 골라 주세요');
  const base = { ATPT_OFCDC_SC_CODE:atpt, SD_SCHUL_CODE:code };
  const hs = neisGet_('SchoolSchedule', Object.assign({ AA_FROM_YMD:year + '0301', AA_TO_YMD:(year + 1) + '0228' }, base))
    .filter(r => r.EVENT_NM && r.EVENT_NM !== '토요휴업일')
    .map(r => ({ '날짜':fmtYmd_(r.AA_YMD), '행사':r.EVENT_NM, '1학년':r.ONE_GRADE_EVENT_YN === 'Y' ? 'O' : '', '2학년':r.TW_GRADE_EVENT_YN === 'Y' ? 'O' : '', '3학년':r.THREE_GRADE_EVENT_YN === 'Y' ? 'O' : '' }));
  replaceAll_('나이스_학사', hs);
  const mon = new Date(); mon.setTime(mon.getTime() - ((Number(Utilities.formatDate(mon, TZ, 'u')) - 1) * 86400e3));   // 이번 주 월요일 (KST 요일)
  const fri2 = new Date(mon.getTime() + 11 * 86400e3);
  const tt = neisGet_('hisTimetable', Object.assign({ GRADE:grade, TI_FROM_YMD:Utilities.formatDate(mon, TZ, 'yyyyMMdd'), TI_TO_YMD:Utilities.formatDate(fri2, TZ, 'yyyyMMdd') }, base))
    .map(r => ({ '날짜':fmtYmd_(r.ALL_TI_YMD), '반':Number(r.CLASS_NM) || r.CLASS_NM, '교시':Number(r.PERIO), '과목':String(r.ITRT_CNTNT || '').replace(/^-/, '') }));
  replaceAll_('나이스_시간표', tt);
  setCfg_('나이스_마지막', now_());
  return { haksa:hs.length, tt:tt.length };
}
function fmtYmd_(s){ s = String(s); return s.length === 8 ? `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}` : s; }

/* ================= 내 학급 앱 (나만 보임) ================= */
function a_myappsSave(p, me){   // list = "이름\t주소" 줄바꿈
  const list = String(p.list || '').split('\n').map(l => l.split('\t')).filter(x => x[0] && /^https?:\/\//.test(x[1] || '')).slice(0, 20);
  delRows_('내학급앱', r => String(r['선생님ID']) === me.id);
  list.forEach((x, i) => add_('내학급앱', { '선생님ID':me.id, '순서':i + 1, '이름':x[0], '주소':x[1] }));
  return { ok:true, n:list.length };
}

/* ================= D-day ================= */
function a_ddaySave(p){   // list = "날짜\t이름\t출처" 줄바꿈
  const list = String(p.list || '').split('\n').map(l => l.split('\t')).filter(x => /^\d{4}-\d{2}-\d{2}$/.test(x[0]) && x[1]);
  replaceAll_('디데이', list.map(x => ({ '날짜':x[0], '이름':x[1], '출처':x[2] === '학사' ? '학사' : '직접' })));
  return { ok:true, n:list.length };
}

/* ================= 홈 (한 번에) ================= */
function a_home(p, me){
  const grade = Number(cfg_('학년')), ncls = Number(cfg_('반수')) || 1, gcol = grade + '학년';
  const roster = rows_('명렬표'), cls = Array.from({ length:ncls }, (_, i) => roster.filter(r => Number(r['반']) === i + 1).length);
  const moves = rows_('전입전출'), rosterAt = roster.length ? roster.map(r => str_(r['올린날'])).sort().pop() : '';
  moves.filter(m => !rosterAt || str_(m['날짜']) > rosterAt).forEach(m => { const c = Number(m['반']) - 1; if (c >= 0 && c < ncls) cls[c] += String(m['구분']) === '전입' ? 1 : -1; });
  const mon = new Date(); mon.setTime(mon.getTime() - ((Number(Utilities.formatDate(mon, TZ, 'u')) - 1) * 86400e3));
  const wk0 = ymd_(mon), wk1 = ymd_(new Date(mon.getTime() + 11 * 86400e3));
  return { ok:true, today:today_(),
    me:pubT_(me, rows_('업무배정')), perm:permMap_(), can:PERM_KEYS.reduce((o, k) => (o[k] = can_(me, k), o), {}),
    set:{ inst:str_(cfg_('설치ID')), year:Number(cfg_('학년도')), grade, ncls, schoolNm:str_(cfg_('학교명')), owner:(teachers_().find(t => t.admin === '설치') || {}).n || '', neisAt:str_(cfg_('나이스_마지막')) },
    cls, moveN:{ in:moves.filter(m => String(m['구분']) === '전입').length, out:moves.filter(m => String(m['구분']) === '전출').length },
    haksa:rows_('나이스_학사').filter(r => (!r['1학년'] && !r['2학년'] && !r['3학년']) || String(r[gcol]) === 'O').map(r => ({ d:str_(r['날짜']), t:String(r['행사']) })),
    tt:rows_('나이스_시간표').filter(r => { const d = str_(r['날짜']); return d >= wk0 && d <= wk1; }).map(r => ({ d:str_(r['날짜']), c:Number(r['반']), p:Number(r['교시']), s:String(r['과목']) })),
    dday:rows_('디데이').map(r => ({ d:str_(r['날짜']), t:String(r['이름']), src:String(r['출처']) })),
    links:rows_('바로가기').map(r => ({ g:String(r['묶음']), o:Number(r['순서']), n:String(r['이름']), u:String(r['주소']), duty:String(r['담당업무']) })),
    myapps:rows_('내학급앱').filter(r => String(r['선생님ID']) === me.id).map(r => ({ n:String(r['이름']), u:String(r['주소']) })),
    teachersN:teachers_().filter(t => t.st === '사용').length };
}

function a_opGet(p){ const r = rows_('작업기록').find(o => String(o['작업번호']) === String(p.op)); return r ? { ok:true, st:String(r['상태']), res:JSON.parse(String(r['결과']) || '{}') } : { ok:true, st:'대기' }; }

/* 시트 메뉴: 설치한 분이 시트에서 직접 쓸 때 */
function onOpen(){ SpreadsheetApp.getUi().createMenu('GRADE BOARD').addItem('나이스 지금 새로 받기', 'nightly').addItem('빠진 탭·헤더 다시 만들기', 'repairTabs').addToUi(); }
function repairTabs(){ Object.keys(TABS).forEach(sh_); }