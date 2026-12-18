/**
 * ACTIVITY CHECK → 생기부AI 연동 추가 코드 (아듬샘 시트 전용) — Made by Cheon_R
 *
 * [붙이는 법] 메인 코드(Cheon-R-activity-check-GAS.gs)가 최신인지 먼저 확인 →
 *   Apps Script 왼쪽 [파일 +] → [스크립트] → 이름 '생기부연동' → 이 코드 전체 붙여넣기 → 저장 →
 *   [배포] → [배포 관리] → ✏️ 수정 → 새 버전 → 배포   (새 배포 금지)
 * 이 파일이 없는 시트(다른 선생님)에서는 연동 요청이 와도 "설치되어 있지 않아요"만 나가고 데이터는 나가지 않아요.
 * 읽기 전용이에요. 학생 PIN·교사 메모·학생 질문은 내보내지 않아요. 관리자 비밀번호가 있어야 해요.
 * 학생 기록은 entries, 부서 선생님이 써 준 문구(참여명단 탭 '제공문구')는 givs로 따로 보내요.
 * 학생이 직접 쓴 소감(참여명단 탭 '학생소감', 메인 코드 v20부터)은 svs로 따로 보내요.
 */
var SGB_DESTS = ['자율', '진로', '행발', '안보냄'];   // 항목마다 생기부AI의 어느 탭으로 보낼지 ('안보냄'이면 내보내지 않아요)

/** 기본값: 자율→자율, 진로→진로, 그 밖(교과·동아리)은 보내지 않아요 */
function sgbDefaultDest_(cat) { return cat === '자율' ? '자율' : cat === '진로' ? '진로' : '안보냄'; }

/** 아듬샘이 기본값과 다르게 정한 것만 설정 탭('생기부연동_목적지')에 JSON으로 저장돼 있어요 */
function sgbMap_() {
  try {
    var o = JSON.parse(getSetting_('생기부연동_목적지') || '{}');
    return (o && typeof o === 'object' && !Array.isArray(o)) ? o : {};
  } catch (e) { return {}; }
}

/** 메인 코드의 route_ 가 부르는 입구 */
function sgbRoute_(p) {
  need_(p);
  if (p.action === 'saengibuSaveMap') return sgbSaveMap_(p);
  return sgbExport_(p);
}

/** 정식 항목만 (학생이 직접 추가한 활동은 담임이 정식으로 올리기 전까지 제외) */
function sgbItems_() {
  var map = sgbMap_();
  return sortItems_(rows_('items').filter(function (r) { return r[0] && !r[15]; }).map(itemObj_)).map(function (it) {
    var d = map[it.id];
    return { id: it.id, cat: it.cat, title: it.title, on: it.on, dest: SGB_DESTS.indexOf(d) >= 0 ? d : sgbDefaultDest_(it.cat), custom: SGB_DESTS.indexOf(d) >= 0 };
  });
}

/** 내보내기: meta=1 이면 항목(보낼 곳 설정)만 가볍게, 아니면 학생별 기록까지 */
function sgbExport_(p) {
  var items = sgbItems_();
  var base = { ok: true, app: 'activity', gasVer: GAS_VER, className: getSetting_('학급명'), year: year_(), exportedAt: now_() };
  if (String(p.meta) === '1') { base.items = items; return base; }
  try { setSetting_('생기부연동_마지막', now_()); } catch (e) {}   // [추가 12-18] 생기부AI가 자료를 가져간 때 — 활동점검 홈 화면 '마지막으로 가져간 때'에 보여요
  var by = {}, order = {};
  items.forEach(function (it, i) { by[it.id] = it; order[it.id] = i; });
  var recsBy = {};
  rows_('records').filter(function (r) { return r[0]; }).forEach(function (r) { (recsBy[r[0]] = recsBy[r[0]] || []).push(recObj_(r)); });
  // 부서 선생님이 써 준 문구 ('참여명단' 탭 7번째 칸 '제공문구') — 학생 기록(entries)과 섞지 않고 givs로 따로 보내요.
  // 학생이 자체점검을 안 했어도 문구가 있으면 보내요. 같은 활동에 파일이 여러 개면 서로 다른 문구만 이어 붙여요.
  var givBy = {};
  rows_('roster').filter(function (r) { return r[0] && r[1] && r[6]; }).forEach(function (r) {
    var it = by[r[0]];
    if (!it || !it.on || (it.dest === '안보냄' && String(p.all) !== '1')) return;
    var m = givBy[r[1]] = givBy[r[1]] || {}, g = m[r[0]];
    if (!g) m[r[0]] = { iid: r[0], cat: it.cat, dest: it.dest, title: it.title, giv: r[6] };
    else if (g.giv.indexOf(r[6]) < 0) g.giv += '\n' + r[6];
  });
  // 학생이 직접 쓴 소감 ('참여명단' 탭 8번째 칸 '학생소감', v20) — 교사 문구(givs)와 섞지 않고 svs로 따로 보내요. 규칙은 givs와 같아요.
  var svBy = {};
  rows_('roster').filter(function (r) { return r[0] && r[1] && r[7]; }).forEach(function (r) {
    var it = by[r[0]];
    if (!it || !it.on || (it.dest === '안보냄' && String(p.all) !== '1')) return;
    var m = svBy[r[1]] = svBy[r[1]] || {}, g = m[r[0]];
    if (!g) m[r[0]] = { iid: r[0], cat: it.cat, dest: it.dest, title: it.title, sv: r[7] };
    else if (g.sv.indexOf(r[7]) < 0) g.sv += '\n\n' + r[7];
  });
  var students = rows_('students').filter(function (r) { return r[0]; }).map(function (r) {
    var sid = r[0], entries = [];
    (recsBy[sid] || []).forEach(function (rc) {
      var it = by[rc.iid];
      if (!it || !it.on || (it.dest === '안보냄' && String(p.all) !== '1')) return;   // 정식 항목이 아니거나 숨김 항목은 제외 · 안보냄은 all=1(생기부AI가 직접 고를 때)이면 포함
      if (rc.part !== 'yes' && !rc.summary) return;       // 참여했거나 요약을 적은 기록만
      entries.push({ iid: rc.iid, cat: it.cat, dest: it.dest, title: it.title, n: rc.n, part: rc.part, report: rc.report, topic: rc.topic,
        career: rc.career, summary: rc.summary, link: rc.link, tchk: rc.tchk, star: rc.star, deep: rc.deep, atype: rc.atype, rterm: rc.rterm, pri: rc.pri ? '1' : '' });
    });
    entries.sort(function (a, b) { return (order[a.iid] - order[b.iid]) || (a.n - b.n); });
    var givs = Object.keys(givBy[sid] || {}).map(function (k) { return givBy[sid][k]; });
    givs.sort(function (a, b) { return order[a.iid] - order[b.iid]; });
    var svs = Object.keys(svBy[sid] || {}).map(function (k) { return svBy[sid][k]; });
    svs.sort(function (a, b) { return order[a.iid] - order[b.iid]; });
    return { sid: sid, num: parseInt(String(sid).slice(-2), 10) || 0, name: r[1], career: r[3], entries: entries, givs: givs, svs: svs };
  });
  base.items = items; base.students = students;
  return base;
}

/** 항목별 보낼 곳 저장 — data = {항목ID: '자율'|'진로'|'행발'|'안보냄'} (기본값과 같은 것은 저장하지 않아요) */
function sgbSaveMap_(p) {
  var d = JSON.parse(p.data || '{}');
  if (!d || typeof d !== 'object' || Array.isArray(d)) throw new Error('설정 형식이 올바르지 않아요.');
  var cat = {};
  sgbItems_().forEach(function (it) { cat[it.id] = it.cat; });
  var out = {}, n = 0;
  Object.keys(d).forEach(function (id) {
    if (!(id in cat)) return;   // 없는 항목은 무시
    if (SGB_DESTS.indexOf(d[id]) < 0) throw new Error('보낼 곳은 자율·진로·행발·안보냄 중에서 골라 주세요.');
    if (d[id] !== sgbDefaultDest_(cat[id])) { out[id] = d[id]; n++; }
  });
  return lock_(function () { setSetting_('생기부연동_목적지', JSON.stringify(out)); return { ok: true, count: n }; });
}