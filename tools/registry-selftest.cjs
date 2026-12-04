// 등록부 자체점검: 예전 코드 vs 새 코드를 같은 가짜 시트에서 돌려 비교
const { load, Spreadsheet, setClock, FIXED } = require('./gasmock.cjs');
const OLD = process.argv[2], NEW = process.argv[3];
let fails = 0, passes = 0;
const ok = (c, msg) => { if (c) { passes++; console.log('  ✅ ' + msg); } else { fails++; console.log('  ❌ ' + msg); } };
const tryCall = (g, p) => { try { return g.__call(p); } catch (e) { return { thrown: e.message }; } };

// 1) 예전 코드로 '지금 운영 중인 시트'와 비슷한 상태 만들기 (어제 날짜에 여러 앱 사용자 등록·후기)
setClock(FIXED - 86400e3);
const base = new Spreadsheet('Cheon_R_등록부');
const g0 = load(OLD, base);
g0.__call({ action: 'check', id: 'owner1' });
g0.setConf_('관리자설치ID', 'owner1, owner2');
const seed = [
  { action: 'register', id: 'b1', name: '보드샘', school: '해성여고', cls: '1-4', agree: '1' },
  { action: 'register', app: 'consult', id: 'c1', name: '상담샘', school: '어느고', cls: '2-1', agree: '1' },
  { action: 'register', app: 'grade', id: 'g1', name: '등급샘', school: '어느중', cls: '', agree: '1' },
  { action: 'register', app: 'activity', id: 'a1', name: '활동샘', kind: '교사', region: '서울', level: '고등학교', purpose: '학생 활동 기록 모으기', agree: '1' },
  { action: 'register', app: 'kcsat', id: 'k1', name: '수능샘', kind: '교사', region: '부산', level: '고등학교', purpose: '수능·모의평가 감독 호출', agree: '1' },
  { action: 'review', id: 'b1', rate: 5, c: '0,2', one: '좋아요', ok: 'anon' },
  { action: 'review', app: 'kcsat', id: 'k1', rate: 2, lc: '1', imp: '알림 개선', ik: '기능 요청' },
];
seed.forEach(p => { const r = tryCall(g0, p); if (!r.ok) console.log('seed fail', p.action, p.app, r); });
const awOld = tryCall(g0, { action: 'register', app: 'awards', id: 'aw_old', name: '옛상장샘', kind: '교사', region: '서울', level: '고등학교', purpose: '개근상 상장 만들기', agree: '1' });
console.log('\n[참고] 지금 운영 중인 등록부에 상장메이커가 등록을 보내면: ' + JSON.stringify(awOld));

// 2) 같은 시트 사본 두 개 → 하나는 예전 코드, 하나는 새 코드로 '오늘' 같은 요청을 보내기
setClock(FIXED);
const ssOld = base.clone(), ssNew = base.clone();
const gOld = load(OLD, ssOld), gNew = load(NEW, ssNew);
const steps = [
  { action: 'check', id: 'b1' }, { action: 'check', app: 'consult', id: 'c1' }, { action: 'check', app: 'grade', id: 'g1' },
  { action: 'check', app: 'activity', id: 'a1' }, { action: 'check', app: 'kcsat', id: 'k1' }, { action: 'check', id: 'nobody' },
  { action: 'register', id: 'b2', name: '새보드샘', school: '새고', cls: '3-1', agree: '1' },
  { action: 'register', app: 'kcsat', id: 'k2', name: '새수능샘', kind: '기타', purpose: '행사·기타 호출', agree: '1' },
  { action: 'register', app: 'activity', id: 'a2', name: '새활동샘', kind: '학생', region: '경기', level: '중학교', purpose: '내 활동 정리하기', agree: '1' },
  { action: 'review', app: 'consult', id: 'c1', rate: 4, c: '1', ok: 'name' },
  { action: 'review', app: 'grade', id: 'g1', rate: 3, lc: '0', lo: '기타의견', imp: '열 인식', ik: '오류' },
  { action: 'kcsatStat', app: 'kcsat', id: 'k1', calls: 12, rooms: 3 },
  { action: 'ownerList', id: 'owner1' }, { action: 'ownerList', app: 'kcsat', id: 'owner1' }, { action: 'ownerList', app: 'activity', id: 'owner1' },
  { action: 'ownerReviews', id: 'owner1' }, { action: 'ownerReviews', app: 'kcsat', id: 'owner1', mark: '1' },
  { action: 'ownerReview', app: 'consult', id: 'owner1', on: '0' }, { action: 'review', app: 'consult', id: 'c1', rate: 5 },
  { action: 'ownerUser', id: 'owner1', target: 'b2', field: 'block', value: '1' }, { action: 'check', id: 'b2' },
  { action: 'ownerList', id: 'b1' }, { action: 'ownerGrowth', id: 'owner1' }, { action: 'ping', id: 'b1' },
];
console.log('\n① 기존 앱(클래스보드·상담·등급·활동·KCSAT) — 예전 코드와 새 코드 응답 비교 (' + steps.length + '개 요청)');
const strip = o => JSON.parse(JSON.stringify(o), (k, v) => v);
steps.forEach(p => {
  const a = tryCall(gOld, p), b = tryCall(gNew, p);
  const same = JSON.stringify(strip(a)) === JSON.stringify(strip(b));
  ok(same, `${p.action}${p.app ? ' (' + p.app + ')' : ''}${p.id ? ' · ' + p.id : ''} → ${a.ok ? 'ok' : (a.error || a.thrown)}${same ? '' : '\n      예전: ' + JSON.stringify(a).slice(0, 300) + '\n      새것: ' + JSON.stringify(b).slice(0, 300)}`);
});

console.log('\n② 시트 내용 비교 (기존 탭은 한 칸도 다르면 안 돼요)');
const dO = ssOld.dump(), dN = ssNew.dump();
Object.keys(dO).forEach(t => {
  if (t === '설정') return;
  ok(JSON.stringify(dO[t]) === JSON.stringify(dN[t]), `'${t}' 탭 동일 (${(dO[t] || []).length}줄)`);
});
const newTabs = Object.keys(dN).filter(t => !(t in dO));
ok(JSON.stringify(newTabs.sort()) === JSON.stringify(['일별_상장메이커', '후기_상장메이커']), '새로 생긴 탭은 2개뿐: ' + newTabs.join(', '));
const confO = dO['설정'], confN = dN['설정'];
const mO = new Map(confO.map(r => [r[0], JSON.stringify(r)])), mN = new Map(confN.map(r => [r[0], JSON.stringify(r)]));
const diffKeys = [...mO.keys()].filter(k => mO.get(k) !== mN.get(k));
ok(diffKeys.length === 0, "'설정' 탭 기존 항목 값은 전부 그대로" + (diffKeys.length ? ' (다른 것: ' + diffKeys.join(',') + ')' : ` (${mO.size}개)`));
console.log('     설정 탭에 새로 생긴 항목: ' + [...mN.keys()].filter(k => !mO.has(k)).map(k => k + '=' + JSON.parse(mN.get(k))[1]).join(' | '));

console.log('\n③ 자동 백업');
ok(ssNew.copies.length === 1, '새 코드 첫 실행 때 사본 1개 생성 (' + (ssNew.copies[0] || {}).name + ')');
ok(ssNew.copies[0] && JSON.stringify(ssNew.copies[0].snapshot) === JSON.stringify(base.dump()), '사본은 시트를 고치기 전 상태 그대로 (새 탭 없음)');
ok(ssOld.copies.length === 0, '예전 코드는 사본을 안 만듦');
gNew.__cache.clear(); tryCall(gNew, { action: 'check', id: 'b1' });
ok(ssNew.copies.length === 1, '캐시가 지워져 다시 실행돼도 같은 태그면 또 만들지 않음');
const bi = tryCall(gNew, { action: 'backupInfo' });
ok(bi.ok && bi.tag === bi.want && !bi.err && !('url' in bi), 'backupInfo: 태그·시각만 알려줌 ' + JSON.stringify(bi));
// 실패해도 앱이 멈추지 않는지
const ssF = base.clone(); ssF.failCopy = true; const gF = load(NEW, ssF);
const rf = tryCall(gF, { action: 'check', id: 'b1' });
ok(rf.ok === true, '사본 만들기가 실패해도 check는 정상 응답');
const bf = tryCall(gF, { action: 'backupInfo' });
ok(bf.err && bf.tag !== bf.want, '실패 이유가 백업오류 칸에 남음: ' + bf.err);

console.log('\n④ 상장메이커(awards) 새 기능');
let r = tryCall(gNew, { action: 'check', app: 'awards', id: 'aw1' });
ok(r.ok && r.status === 'unregistered', '처음 check → unregistered');
r = tryCall(gNew, { action: 'register', app: 'awards', id: 'aw1', name: '수학샘', kind: '교사', region: '서울', level: '고등학교', purpose: '교과우수상 상장 만들기, 개근상 상장 만들기', agree: '1', from: 'abc' });
ok(r.ok, '여러 목적으로 등록 성공');
const row = ssNew.getSheetByName('사용자').d.find(x => x[0] === 'aw1');
ok(row[15] === '학년부 기획 상장 메이커', '앱이름 칸 = 학년부 기획 상장 메이커 (CLASS BOARD 아님)');
ok(row[19] === '교과우수상 상장 만들기, 개근상 상장 만들기', '사용목적 칸 = ' + row[19]);
ok(row[16] === '교사' && row[17] === '서울' && row[18] === '고등학교' && row[20] === 'abc', '구분·지역·학교급·소개자 칸 채움');
r = tryCall(gNew, { action: 'register', app: 'awards', id: 'aw2', name: 'x', kind: '교사', region: '서울', level: '고등학교', purpose: '이상한값', agree: '1' });
ok(!r.ok, '목록에 없는 목적은 거절: ' + (r.error || r.thrown));
r = tryCall(gNew, { action: 'register', app: 'awards', id: 'aw3', name: '기타분', kind: '기타', purpose: '그 밖의 학년부 상장', agree: '1' });
ok(r.ok, '기타 구분은 지역 없이 등록');
r = tryCall(gNew, { action: 'check', app: 'awards', id: 'aw1' });
ok(r.ok && r.status === 'ok', '등록 후 check → ok');
r = tryCall(gNew, { action: 'review', app: 'awards', id: 'aw1', rate: 2, c: '0,3', lc: '1,2', one: '좋아요', ik: '기능 요청', imp: '양식 추가', ok: 'anon' });
ok(r.ok, '후기 보내기 성공');
const rv = ssNew.getSheetByName('후기_상장메이커').d;
ok(rv.length === 2 && rv[1][1] === '학년부 기획 상장 메이커', "후기는 '후기_상장메이커' 탭에 저장 (클래스보드 후기 탭 아님)");
ok(dN['후기'].length === ssNew.dump()['후기'].length, '클래스보드 후기 탭에는 안 들어감');
r = tryCall(gNew, { action: 'ownerList', app: 'awards', id: 'owner1' });
ok(r.ok && r.users.length === 2 && r.users.every(u => 'purpose' in u && 'refs' in u), '👑 운영자 목록에 상장메이커 사용자만 2명 (목적·소개 포함)');
r = tryCall(gNew, { action: 'ownerList', app: 'awards', id: 'aw1' });
ok(!r.ok, '운영자 아닌 사람은 목록 못 봄');
r = tryCall(gNew, { action: 'ownerList', id: 'owner1' });
ok(r.ok && !r.users.some(u => String(u.id).indexOf('aw') === 0 && u.id !== 'aw_old'), '클래스보드 목록에 새 상장메이커 사용자 안 섞임');
r = tryCall(gNew, { action: 'ownerReview', app: 'awards', id: 'owner1', on: '0' });
r = tryCall(gNew, { action: 'review', app: 'awards', id: 'aw1', rate: 5 });
ok(!r.ok, '후기 받기 끄면 서버도 거절');
r = tryCall(gNew, { action: 'check', id: 'b1' });
ok(r.ok && r.review === true, '상장메이커 후기 끄기가 클래스보드 후기에는 영향 없음');

console.log(`\n결과: 통과 ${passes} · 실패 ${fails}`);
process.exit(fails ? 1 : 0);
