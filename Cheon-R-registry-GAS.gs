/**
 * ╔══════════════════════════════════════════════════════════════════╗
 * ║  ★ 아듬샘 앱 공용 '사용자 등록부' GAS  (원본은 이 파일 하나뿐!)   ║
 * ║  클래스보드 전용이 아니에요. 여러 앱이 같은 등록부를 같이 써요.   ║
 * ║  이 코드를 앱 하나만 보고 고쳐서 덮어쓰면 다른 앱 기능이 사라져요. ║
 * ╚══════════════════════════════════════════════════════════════════╝
 *
 * 파일명: Cheon-R-registry-GAS.gs  (예전 이름 Cheon-R-class-board-registry-GAS.gs 는 이 파일로 대체됐어요)
 *
 * ■ 지금 이 등록부를 쓰는 앱 (앱이 추가될 때마다 여기에도 한 줄 추가!)
 *   1) CLASS BOARD      — app 값: board   (앱이 app 값을 안 보내면 이걸로 봐요) · 후기 탭 '후기' · 일별 탭 '일별'
 *   2) 학부모상담예약    — app 값: consult · 후기 탭 '후기_상담예약' · 일별 탭 '일별_상담예약'
 *   3) 등급계산기        — app 값: grade   · 후기 탭 '후기_등급계산기' · 일별 탭 '일별_등급계산기'
 *   4) ACTIVITY CHECK    — app 값: activity · 후기 탭 '후기_활동점검' · 일별 탭 '일별_활동점검' (학생 자체점검 · 학생 접속 수는 '학급 코드 + 1'로, 학생 후기는 이름·학번 없이 동의 후 받아요 · 학생 탭 '학생접속_활동점검' · 등록 때 구분(교사/학생/기타)·지역·학교급·사용목적 칸도 받아요 · 한줄후기 300자)
 *   6) 학년부 기획 상장 메이커(상장메이커) — app 값: awards · 후기 탭 '후기_상장메이커' · 일별 탭 '일별_상장메이커' (엑셀·학생 정보는 오지 않아요 · 사용자 탭 끝에 구분·지역·학교급·사용목적(여러 개면 쉼표로)·소개자 칸)
 *   5) KCSAT 감독 호출 보드 — app 값: kcsat · 후기 탭 '후기_KCSAT' · 일별 탭 '일별_KCSAT' · 사용 규모 탭 '사용규모_KCSAT' (호출 건수·대기실 수 '숫자'만 · 사용자 탭 끝에 구분·지역·학교급·사용목적·소개자 칸)
 *   7) 섬탈출원정대      — app 값: island · 후기 탭 '후기_섬탈출' · 학생 후기 탭 '학생후기_섬탈출' · 일별 탭 '일별_섬탈출' (선생님만 등록: 구분 교사/기타 · 학생은 이름·학번 없이 별점·칩·한줄만 · 앱이 보내는 칸 이름이 달라서 아래 '섬탈출원정대' 전용 함수로 받아요)
 *   9) 예비고1 수학 오개념 OX — app 값: prehigh-ox · 후기 탭 '후기_오개념OX' · 일별 탭 '일별_오개념OX' (등록은 개념 지도 것을 같이 써요: 개념 지도에 등록된 'ph-…' 기기만 접속·후기를 받아요 · 사용자 탭은 건드리지 않아요)
 *  10) 예비고1 수학 연산 드릴 — app 값: prehigh-drill · 후기 탭 '후기_연산드릴' · 일별 탭 '일별_연산드릴' (오개념 OX와 같은 방식)
 *   8) 예비고1 수학 개념 지도 — app 값: prehigh · 후기 탭 '후기_개념지도' · 일별 탭 '일별_개념지도' (학생·교사·기타 모두 등록: 아이디(별명)·구분·지역·학교급·사용목적 · 시트 연결 없는 앱이라 기기 ID 'ph-…'로 바로 등록 · 접속 폭주 대비로 아래 '개념지도' 전용 함수가 짧은 잠금·캐시로 받아요)
 *  11) 고1 수학 개념 지도 — app 값: h1map · 후기 탭 '후기_고1개념지도' · 일별 탭 '일별_고1개념지도' (예비고1 개념 지도와 같은 방식 · 기기 번호 'h1-…')
 *  12) 고1 수학 오개념 OX — app 값: h1-ox · 후기 탭 '후기_고1오개념OX' · 일별 탭 '일별_고1오개념OX' (등록은 고1 개념 지도 것을 같이 써요)
 *  13) 고1 수학 연산 드릴 — app 값: h1-drill · 후기 탭 '후기_고1연산드릴' · 일별 탭 '일별_고1연산드릴' (오개념 OX와 같은 방식)
 *  14) 아듬's 수학탐험 — app 값: mathisland · 후기 탭 '후기_수학탐험' · 일별 탭 '일별_수학탐험' (선생님·기타만 등록: 기기 번호 'ms-…' · 학생 이름·학번은 오지 않아요 · 학생은 등록 없이 선생님 시트에만 기록)
 *  15) 생기부 문장 사전 — app 값: sgbdict · 후기 탭 '후기_문장사전' · 일별 탭 '일별_문장사전' (선생님·기타만 등록: 기기 번호 'sd-…' · 사용목적 여러 개(쉼표로) · 시트 연결 없는 앱 · 학생 정보는 오지 않아요 · 2026-12-19 추가)
 *  16) 발문 번역 지도 — app 값: balmun · 후기 탭 '후기_발문번역' · 일별 탭 '일별_발문번역' (고1 개념 지도와 같은 방식 · 기기 번호 'bm-…' · 혼자 쓰는 앱이라 OX·드릴 짝은 없어요)
 *
 * ■ 새 앱을 추가할 때 체크리스트
 *   ① 아래 APPS에 앱 항목 추가 (이름·후기 칩·후기 탭·일별 탭·후기받기 설정 칸)
 *   ② 새 앱 HTML이 등록부로 보내는 요청에 app 값을 넣기
 *   ③ 이 목록(■ 지금 이 등록부를 쓰는 앱)에 한 줄 추가
 *   ④ 배포 관리 → 수정 → 새 버전 (새 배포 금지)
 *
 * ■ 이 등록부 코드를 고칠 때
 *   - 클래스보드 작업 중이어도 '등록부 코드'를 고칠 땐 반드시 이 파일(최신본)에서 시작해요.
 *   - 덮어쓰기 전에 등록부 스프레드시트를 파일 → 사본 만들기로 백업해 두면 안전해요.
 *
 * 다른 선생님들의 앱이 처음 로그인할 때 여기로 등록·확인 요청을 보내요.
 * 재배포 시 반드시 [배포 관리] → [수정] → 새 버전 (새 배포 금지)
 *
 * [시트 사용법]
 *  - '사용자' 탭: 승인 ☑ 체크 = 사용 허가 (승인제 ON일 때만 의미 있음)
 *                차단 ☑ 체크 = 사용 중지 (승인제와 상관없이 항상 적용)
 *  - '시트연결' 칸: 미연결 = 이름·학교만 등록하고 아직 구글 시트를 연결하지 않은 선생님 / 연결됨 = 시트 연결까지 끝낸 선생님 (자동 기록)
 *  - '학생접속' 탭: 학생 앱이 열릴 때(기기당 하루 1번) 쌓이는 '임시' 기록이에요. 하루가 지나면 자동으로 '일별' 탭에 합산되고 지워져요. 직접 만지지 마세요.
 *  - '학생기기' 탭: (예전 기록 보관용) 기기 번호 방식일 때 모은 목록이에요. 지금 학생 집계는 기기 번호 없이 '하루 한 번 +1'만 받아서 더 쌓이지 않아요. '일별' 탭의 학생 열이 하루 학생 접속(기기 기준 근사)이에요.
 *  - '주간'·'월간' 탭: 기간별 신규 선생님·활성 선생님(그 기간에 한 번이라도 접속한 서로 다른 선생님)·신규 학생 기기가 쌓여요. 성장 분석 그래프의 재료예요. (선생님이 하루 첫 접속할 때 숫자만 더해요)
 *  - '집계메모' 탭: 아듬샘이 앱 👑 화면에서 적은 '집계가 이상했던 기간' 메모(시작일·끝일·대상·종류·내용·추정값)가 쌓여요. 포트폴리오 근거용이라 지우지 마세요.
 *  - '일별' 탭: 날짜별 접속자 수(교사/학생)가 한 줄씩 쌓여요. 이용 현황 그래프는 이 탭과 '사용자' 탭만 읽어서 가벼워요.
 *  - '접속일지' 탭: 선생님이 하루에 처음 들어올 때 한 줄씩 남는 상세 기록(포트폴리오 근거용). 앱 속도와는 상관없어요. (관리자 본인 접속도 하루 1번 쌓여요)
 *  - '사용자' 탭 '반코드'(학생 앱과 연결하는 암호 같은 짧은 코드)·'학생익명전송'(OFF로 적으면 그 선생님 반의 학생 후기·접속 집계 중단. 학교가 초·중학교·특수·기타로 등록된 반은 칸과 상관없이 항상 중단)는 자동으로 채워져요.
 *  - '사용자' 탭 '접속일수'(들어온 날 수)·'동의일'(개인정보 수집 동의 시각)은 자동으로 채워져요.
 *  - '학생후기' 탭: 학생이 앱에서 이름 없이 남긴 후기·개선점이 쌓여요. (학교·학급은 해당 선생님이 등록한 값, 반코드로 어느 반인지 구분)
 *  - '후기' 탭: 선생님들이 앱에서 남긴 후기·개선점이 한 줄씩 쌓여요. (칩은 칩별 열에 O 표시 → COUNTIF로 집계)
 *               '소개자료사용' 칸 = 포트폴리오·소개자료에 써도 된다고 직접 눌러 준 값 ('사용 불가'는 쓰지 않기)
 *  - '설정' 탭: 후기받기 → ON / OFF  (앱 👑 탭의 스위치로 바꿔도 돼요. 칸이 없으면 ON으로 봐요)
 *               후기확인 → 앱 👑 탭 '받은 후기'를 열면 자동으로 적혀요 (예: 교사5 학생3 = 여기까지 확인함). 직접 만지지 마세요.
 *               승인제 → ON / OFF
 *               관리자설치ID → 아듬샘 앱 ⚙️ 탭에 보이는 '설치 ID'를 붙여넣기
 *                              (앱이 여러 개면 쉼표로 이어 적어요. 예: 클래스보드ID,상담예약ID)
 *               후기받기_consult → 학부모 상담 예약 앱의 후기 받기 ON / OFF (칸이 없으면 ON)
 *               후기받기_grade → 등급계산기 앱의 후기 받기 ON / OFF (칸이 없으면 ON)
 *               후기받기_activity → ACTIVITY CHECK 앱의 후기 받기 ON / OFF (칸이 없으면 ON)
 *               후기받기_kcsat → KCSAT 감독 호출 보드 앱의 후기 받기 ON / OFF (칸이 없으면 ON)
 *               후기받기_island → 섬탈출원정대 앱의 후기 받기 ON / OFF (칸이 없으면 ON · 끄면 선생님·학생 후기와 개선점 모두 거절)
 *               후기받기_prehigh → 예비고1 수학 개념 지도 앱의 후기 받기 ON / OFF (칸이 없으면 ON · 끄면 후기·개선점 모두 거절)
 *               후기받기_prehigh-ox / 후기받기_prehigh-drill → 오개념 OX · 연산 드릴 앱의 후기 받기 ON / OFF (칸이 없으면 ON)
 *               (접속기록_prehigh 긴급 스위치는 개념 지도·오개념 OX·연산 드릴 세 앱에 같이 적용돼요)
 *               접속기록_prehigh → 예비고1 수학 개념 지도 앱의 등록·접속 기록 ON / OFF (긴급 스위치 · 끄면 서버가 기록하지 않고, 앱은 그대로 쓸 수 있어요)
 *               후기받기_h1map / 후기받기_h1-ox / 후기받기_h1-drill → 고1 개념 지도 · 오개념 OX · 연산 드릴 앱의 후기 받기 ON / OFF (칸이 없으면 ON)
 *               접속기록_h1map → 고1 세 앱 공용 등록·접속 기록 긴급 스위치 · 관리자비번_h1map → 고1 세 앱 👑 관리자 모드 비밀번호
 *               후기받기_sgbdict · 접속기록_sgbdict · 관리자비번_sgbdict → 생기부 문장 사전 후기 받기 / 등록·접속 기록 긴급 스위치 / 👑 관리자 모드 비밀번호
 *               후기받기_balmun → 발문 번역 지도 후기 받기 ON / OFF · 접속기록_balmun → 등록·접속 기록 긴급 스위치 · 관리자비번_balmun → 👑 관리자 모드 비밀번호
 *
 * [여러 앱 공용 등록부 — 앱이름 열]
 *  - '사용자' 탭 맨 끝 '앱이름' 칸: CLASS BOARD / 학부모상담예약. 예전에 등록한 줄(칸이 비어 있음)은 CLASS BOARD로 봐요.
 *  - 등급계산기 앱은 앱이름 칸에 '등급계산기'로 적혀요 (후기 탭 '후기_등급계산기' · 일별 탭 '일별_등급계산기').
 *  - 앱마다 후기 탭이 따로예요: CLASS BOARD = '후기', 학부모상담예약 = '후기_상담예약'. 접속 일별 탭도 '일별'(CLASS BOARD) / '일별_상담예약'.
 *  - 앱이 보내는 app 값이 없으면 CLASS BOARD로 처리해요 (예전 클래스보드 앱은 고치지 않아도 그대로 작동해요).
 */

var TZ = 'Asia/Seoul';
var USERS = { name: '사용자', headers: ['설치ID', '등록일', '이름', '학교', '학급', '마지막사용', '승인', '차단', '메모', '시트연결', '마지막접속일', '접속일수', '동의일', '반코드', '학생익명전송', '앱이름', '구분', '지역', '학교급', '사용목적', '소개자'] };
var CONF = { name: '설정', headers: ['항목', '값'] };
/* ----- 후기·개선점 (CLASS BOARD 교사용) ----- */
var REVIEW = {
  name: '후기', app: 'CLASS BOARD',
  chips: ['공지 올리기가 편해요', '학생 확인·호출이 유용해요', '확인현황을 한눈에 볼 수 있어요', '교실 화면 모드가 좋아요', '설치·연결이 쉬웠어요', '학생 화면이 보기 좋아요'],  // 앱 화면의 칩 순서와 같아야 해요
  lows: ['사용법이 어려웠어요', '설치·연결이 어려웠어요', '기능이 부족해요', '오류가 있었어요', '학생들이 잘 안 봐요'],   // 별점 3점 이하일 때만 받아요 (앱 화면과 순서 동일)
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
function mkHead_(spec) {
  return ['일시', '앱', '이름', '구분', '학교', '학급', '별점'].concat(spec.chips).concat(['기타(직접입력)'])
    .concat(spec.lows.map(function (t) { return '아쉬움:' + t; }))
    .concat(['아쉬움 기타(직접입력)', '한줄후기', '개선종류', '개선점', '소개자료사용', '설치ID']);
}
var REVIEW_HEAD = mkHead_(REVIEW);
var RV_IMP = REVIEW_HEAD.indexOf('개선점') + 1;   // '개선점' 열 번호
/* ----- 앱 목록 (앱이 보내는 app 값 → 앱 이름·후기 탭·일별 탭) ----- */
var REVIEW_CONSULT = {
  name: '후기_상담예약', app: '학부모상담예약',
  chips: ['예약 받기가 편해요', '시간표로 공강 시간을 만들 수 있어 좋아요', '학부모가 쓰기 쉬워요', '예약 현황을 한눈에 볼 수 있어요', '설치·연결이 쉬웠어요', 'QR·링크로 공유하기 편해요'],   // 앱 화면의 RV_CHIPS와 순서 동일
  lows: ['사용법이 어려웠어요', '설치·연결이 어려웠어요', '기능이 부족해요', '오류가 있었어요', '학부모님이 헷갈려해요'],   // 별점 3점 이하일 때만 (앱 화면의 RV_LOWS와 순서 동일)
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
var REVIEW_GRADE = {
  name: '후기_등급계산기', app: '등급계산기',
  chips: ['엑셀만 올리면 바로 계산돼요', '나이스 일람표를 그대로 쓸 수 있어요', '반별 등급 분포를 한눈에 볼 수 있어요', '학기말 종합 계산이 편해요', '결과를 엑셀로 바로 받을 수 있어요', '열 이름·학번을 자동으로 알아봐요'],   // 앱 화면의 RV_CHIPS와 순서 동일
  lows: ['사용법이 어려웠어요', '엑셀 인식이 잘 안 됐어요', '기능이 부족해요', '오류가 있었어요', '계산 결과가 달라요'],   // 별점 3점 이하일 때만 (앱 화면의 RV_LOWS와 순서 동일)
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
var REVIEW_ACTIVITY = {
  name: '후기_활동점검', app: 'ACTIVITY CHECK',
  chips: ['학생 활동을 한곳에 모아 볼 수 있어요', '생기부 쓸 때 찾아보기 편해요', '엑셀로 항목을 한 번에 불러올 수 있어요', '학생 점검 현황을 한눈에 볼 수 있어요', '설치·연결이 쉬웠어요', '학생 화면이 쓰기 편해요'],   // 앱 화면의 RV_CHIPS와 순서 동일
  lows: ['사용법이 어려웠어요', '설치·연결이 어려웠어요', '기능이 부족해요', '오류가 있었어요', '학생들이 잘 안 써요'],   // 별점 3점 이하일 때만 (앱 화면의 RV_LOWS와 순서 동일)
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
var SREVIEW_ACTIVITY = {   // ACTIVITY CHECK 학생 후기 (이름·학번 없이 · 학생이 동의 체크 후 전송)
  name: '학생후기_활동점검', app: 'ACTIVITY CHECK',
  chips: ['내가 한 활동을 한곳에 정리할 수 있어요', '참여 여부 체크가 쉬워요', '요약을 쓰니 도움이 돼요', '선생님 확인·한마디가 좋아요', '폰·디벗에서 잘 열려요', '화면이 보기 좋아요'],   // 학생 앱 화면의 칩 순서와 같아야 해요
  lows: ['쓸 게 너무 많아요', '어떻게 쓰는지 헷갈려요', '열리는 게 느리거나 잘 안 열려요', '요약 쓰기가 어려워요', '내 기록을 찾기 어려워요'],   // 별점 3점 이하일 때만
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
var SREVIEW_ACTIVITY_HEAD = ['일시', '앱', '학교', '학급', '별점'].concat(SREVIEW_ACTIVITY.chips).concat(['기타(직접입력)'])
  .concat(SREVIEW_ACTIVITY.lows.map(function (t) { return '아쉬움:' + t; }))
  .concat(['아쉬움 기타(직접입력)', '한줄후기', '개선종류', '개선점', '소개자료사용', '반코드', '기기']);
var REVIEW_KCSAT = {
  name: '후기_KCSAT', app: 'KCSAT 감독 호출 보드',
  chips: ['본부에서 바로 호출할 수 있어요', '대기실에서 알림이 잘 보이고 들려요', '지참물·메모를 같이 보낼 수 있어요', '연결이 끊기면 알려 줘서 안심돼요', '설치·연결이 쉬웠어요', '연습 모드로 미리 해 볼 수 있어요'],   // 앱 화면의 RV_CHIPS와 순서 동일
  lows: ['사용법이 어려웠어요', '설치·연결이 어려웠어요', '기능이 부족해요', '오류가 있었어요', '알림이 늦거나 안 왔어요'],   // 별점 3점 이하일 때만 (앱 화면의 RV_LOWS와 순서 동일)
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
var KC_USE = { name: '사용규모_KCSAT', head: ['날짜', '설치ID', '호출건수', '대기실수'] };   // KCSAT: 하루·설치ID별 '숫자'만 (호출 내용·이름·메모는 오지 않아요)
var KC_KINDS = ['교사', '기타'];
var KC_REGIONS = ['서울', '부산', '대구', '인천', '광주', '대전', '울산', '세종', '경기', '강원', '충북', '충남', '전북', '전남', '경북', '경남', '제주'];
var KC_LEVELS = ['초등학교', '중학교', '고등학교', '기타'];
var KC_PURPOSES = ['수능·모의평가 감독 호출', '학교 시험(중간·기말) 감독 호출', '행사·기타 호출'];   // 앱 화면의 사용목적 칩과 같아야 해요
var ACT_KINDS = ['교사', '학생', '기타'];   // ACTIVITY CHECK 등록: 구분 (교사·학생은 지역·학교급 필수, 기타는 아이디·사용목적만)
var ACT_PURPOSES = {   // 앱 화면의 사용목적 칩과 같아야 해요
  '교사': ['학생 활동 기록 모으기', '생기부 쓸 때 참고 자료', '학급 점검·관리', '기타'],
  '학생': ['내 활동 정리하기', '선생님께 제출하기', '기타'],
  '기타': ['앱 구경·체험', '개발·연구 참고', '기타']
};
var STU_ACT = { name: '학생접속_활동점검', head: ['일자', '반코드', '기기'] };   // ACTIVITY CHECK 학생 앱이 하루 한 번 보내는 '+1' 임시 기록 (하루 지나면 '일별_활동점검' 학생 열로 합산 후 삭제)
var REVIEW_AWARDS = {
  name: '후기_상장메이커', app: '학년부 기획 상장 메이커',
  chips: ['명단 엑셀만 올리면 상장이 바로 나와요', '교과우수상·개근상을 한 곳에서 만들 수 있어요', '엑셀과 비교해 점검할 수 있어요', '협의록도 같이 만들어져요', '인쇄 위치·양식이 잘 맞아요', '설치 없이 바로 쓸 수 있어요'],   // 앱 화면의 RG_CHIPS와 순서 동일
  lows: ['사용법이 어려웠어요', '엑셀 양식이 안 맞아요', '인쇄 위치가 안 맞아요', '기능이 부족해요', '오류가 있었어요'],   // 별점 3점 이하일 때만 (앱 화면의 RG_LOWS와 순서 동일)
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
var AW_PURPOSES = ['교과우수상 상장 만들기', '개근상 상장 만들기', '그 밖의 학년부 상장'];   // 앱 화면의 RG_PURPOSES와 같아야 해요 (여러 개 고를 수 있어요)
var APPS = {
  board:   { name: 'CLASS BOARD',   review: REVIEW,         head: REVIEW_HEAD,          daily: '일별',          confKey: '후기받기',         seenKey: '후기확인' },
  consult: { name: '학부모상담예약', review: REVIEW_CONSULT, head: mkHead_(REVIEW_CONSULT), daily: '일별_상담예약', confKey: '후기받기_consult', seenKey: '후기확인_consult' },
  grade:   { name: '등급계산기',     review: REVIEW_GRADE,   head: mkHead_(REVIEW_GRADE),   daily: '일별_등급계산기', confKey: '후기받기_grade',   seenKey: '후기확인_grade' },
  activity: { name: 'ACTIVITY CHECK', review: REVIEW_ACTIVITY, head: mkHead_(REVIEW_ACTIVITY), daily: '일별_활동점검', confKey: '후기받기_activity', seenKey: '후기확인_activity' },
  kcsat:   { name: 'KCSAT 감독 호출 보드', review: REVIEW_KCSAT, head: mkHead_(REVIEW_KCSAT), daily: '일별_KCSAT', confKey: '후기받기_kcsat', seenKey: '후기확인_kcsat' },
  awards:  { name: '학년부 기획 상장 메이커', review: REVIEW_AWARDS, head: mkHead_(REVIEW_AWARDS), daily: '일별_상장메이커', confKey: '후기받기_awards', seenKey: '후기확인_awards' }
};
/* ----- 섬탈출원정대(island) · 칩 문구·순서는 앱 화면의 GOOD / BAD 와 같아야 해요 ----- */
var REVIEW_ISLAND = {
  name: '후기_섬탈출', app: '섬탈출원정대',
  chips: ['수업이 재미있어졌어요', '학생 참여가 늘었어요', '설치가 쉬웠어요', '문항 만들기가 편해요', '현황판이 도움 돼요'],
  lows: ['설치가 어려워요', '문항 입력이 불편해요', '느려요', '기능이 부족해요', '설명이 부족해요'],
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
var SREVIEW_ISLAND = {   // 학생 후기 (이름·학번 없이 · 선생님 설치ID로 어느 반인지만 구분)
  name: '학생후기_섬탈출', app: '섬탈출원정대',
  chips: ['재미있었어요', '친구와 협력했어요', '난이도가 적당했어요', '힌트가 도움 됐어요', '섬 화면이 예뻐요'],
  lows: ['시간이 부족했어요', '문제가 어려웠어요', '느리고 답답했어요', '조원 도움이 부족했어요', '조작이 불편했어요'],
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
var SREVIEW_ISLAND_HEAD = ['일시', '앱', '학교', '학급', '별점'].concat(SREVIEW_ISLAND.chips).concat(['기타(직접입력)'])
  .concat(SREVIEW_ISLAND.lows.map(function (t) { return '아쉬움:' + t; }))
  .concat(['아쉬움 기타(직접입력)', '한줄후기', '개선종류', '개선점', '소개자료사용', '설치ID']);
var ISL_KINDS = ['교사', '기타'];   // 등록은 선생님만 해요 (학생은 등록 없이 선생님 링크로 들어와요)
var ISL_PURPOSES = { '교사': ['형성평가', '복습·게임 수업', '연수·공개수업', '학급 활동', '기타'], '기타': ['연수·행사', '체험해보기', '기타'] };   // 앱 화면의 REG_PURPOSE 와 같아야 해요
var ISL_USE = {   // 소개자료 허락 (앱 화면 USE_OPTS 와 같아야 해요) · 값이 없거나 모르는 값이면 화면 기본값과 같은 값으로 저장
  teacher: { opts: ['아이디 공개해도 돼요', '아이디 없이 써도 돼요', '쓰지 말아주세요'], def: '아이디 없이 써도 돼요' },
  student: { opts: ['이름 없이 써도 돼요', '쓰지 말아주세요'], def: '이름 없이 써도 돼요' }
};
APPS.island = { name: '섬탈출원정대', review: REVIEW_ISLAND, head: mkHead_(REVIEW_ISLAND), daily: '일별_섬탈출', confKey: '후기받기_island', seenKey: '후기확인_island' };
/* ----- 예비고1 수학 개념 지도(prehigh) · 칩 문구·순서는 앱 화면의 RV_GOOD / RV_BAD 와 같아야 해요 ----- */
var REVIEW_PREHIGH = {
  name: '후기_개념지도', app: '예비고1 수학 개념 지도',
  chips: ['계통도로 개념 연결이 보여요', '점검 테스트가 도움 돼요', '백지 쓰기로 정리가 돼요', '아듬샘 Tip이 이해에 도움 돼요', '다시 볼 개념을 알 수 있어요', '폰·태블릿에서 쓰기 편해요'],
  lows: ['사용법이 헷갈려요', '문제가 너무 쉽거나 어려워요', '단원이 더 있으면 좋겠어요', '오류가 있었어요', '화면이 보기 불편해요'],
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
var PH_KINDS = ['학생', '교사', '기타'];   // 앱 화면의 REG_KINDS 와 같아야 해요 (학생·교사는 지역·학교급 필수, 기타는 아이디·사용목적만)
var PH_LEVELS = ['중학교', '고등학교', '기타'];
var PH_PURPOSES = {   // 앱 화면의 REG_PURPOSE 와 같아야 해요
  '학생': ['고1 수학 미리 준비', '중학 개념 복습', '선생님이 내 준 과제', '기타'],
  '교사': ['수업·보충 자료', '학생 과제·점검', '상담·진단 참고', '기타'],
  '기타': ['자녀 공부 확인(학부모)', '앱 구경·체험', '기타']
};
var PH_USE = {   // 소개자료 허락 (앱 화면 USE_OPTS 와 같아야 해요) · 학생은 student, 교사·기타는 teacher
  teacher: { opts: ['아이디 공개해도 돼요', '아이디 없이 써도 돼요', '쓰지 말아주세요'], def: '아이디 없이 써도 돼요' },
  student: { opts: ['이름 없이 써도 돼요', '쓰지 말아주세요'], def: '이름 없이 써도 돼요' }
};
APPS.prehigh = { name: '예비고1 수학 개념 지도', review: REVIEW_PREHIGH, head: mkHead_(REVIEW_PREHIGH), daily: '일별_개념지도', confKey: '후기받기_prehigh', seenKey: '후기확인_prehigh' };
/* ----- 예비고1 오개념 OX(prehigh-ox) · 연산 드릴(prehigh-drill) · 칩 문구·순서는 각 앱 화면의 RV_GOOD / RV_BAD 와 같아야 해요 ----- */
var REVIEW_PHOX = {
  name: '후기_오개념OX', app: '예비고1 수학 오개념 OX',
  chips: ['헷갈리던 개념이 정리돼요', '해설이 이해하기 쉬워요', '개념 지도와 이어져서 좋아요', '틀린 개념만 골라 볼 수 있어요', '폰·태블릿에서 쓰기 편해요'],
  lows: REVIEW_PREHIGH.lows, kinds: REVIEW_PREHIGH.kinds
};
var REVIEW_PHDR = {
  name: '후기_연산드릴', app: '예비고1 수학 연산 드릴',
  chips: ['숫자가 바뀌어서 계속 연습할 수 있어요', '풀이가 바로 나와서 좋아요', '학습지 인쇄가 편해요', '개념 지도와 이어져서 좋아요', '폰·태블릿에서 쓰기 편해요'],
  lows: REVIEW_PREHIGH.lows, kinds: REVIEW_PREHIGH.kinds
};
APPS['prehigh-ox'] = { name: '예비고1 수학 오개념 OX', review: REVIEW_PHOX, head: mkHead_(REVIEW_PHOX), daily: '일별_오개념OX', confKey: '후기받기_prehigh-ox', seenKey: '후기확인_prehigh-ox' };
APPS['prehigh-drill'] = { name: '예비고1 수학 연산 드릴', review: REVIEW_PHDR, head: mkHead_(REVIEW_PHDR), daily: '일별_연산드릴', confKey: '후기받기_prehigh-drill', seenKey: '후기확인_prehigh-drill' };
/* ----- 고1 수학 개념 지도(h1map) · 오개념 OX(h1-ox) · 연산 드릴(h1-drill) · 칩 문구·순서는 각 앱 화면의 RV_GOOD / RV_BAD 와 같아야 해요 ----- */
var REVIEW_H1MAP = { name: '후기_고1개념지도', app: '고1 수학 개념 지도', chips: REVIEW_PREHIGH.chips, lows: REVIEW_PREHIGH.lows, kinds: REVIEW_PREHIGH.kinds };
var REVIEW_H1OX = { name: '후기_고1오개념OX', app: '고1 수학 오개념 OX', chips: REVIEW_PHOX.chips, lows: REVIEW_PREHIGH.lows, kinds: REVIEW_PREHIGH.kinds };
var REVIEW_H1DR = { name: '후기_고1연산드릴', app: '고1 수학 연산 드릴', chips: REVIEW_PHDR.chips, lows: REVIEW_PREHIGH.lows, kinds: REVIEW_PREHIGH.kinds };
APPS.h1map = { name: '고1 수학 개념 지도', review: REVIEW_H1MAP, head: mkHead_(REVIEW_H1MAP), daily: '일별_고1개념지도', confKey: '후기받기_h1map', seenKey: '후기확인_h1map' };
APPS['h1-ox'] = { name: '고1 수학 오개념 OX', review: REVIEW_H1OX, head: mkHead_(REVIEW_H1OX), daily: '일별_고1오개념OX', confKey: '후기받기_h1-ox', seenKey: '후기확인_h1-ox' };
APPS['h1-drill'] = { name: '고1 수학 연산 드릴', review: REVIEW_H1DR, head: mkHead_(REVIEW_H1DR), daily: '일별_고1연산드릴', confKey: '후기받기_h1-drill', seenKey: '후기확인_h1-drill' };
/* ----- 아듬's 수학탐험(mathisland) · 칩 문구·순서는 앱 화면(reg.js)의 GOOD / BAD 와 같아야 해요 ----- */
var REVIEW_MS = {
  name: '후기_수학탐험', app: "아듬's 수학탐험",
  chips: ['학생들이 재미있어해요', '문제를 직접 설정할 수 있어요', '전자칠판이 좋아요', '설치가 쉬웠어요', '태블릿에서 잘 돼요'],
  lows: ['설치가 어려워요', '문제가 수업에 안 맞아요', '느리거나 끊겨요', '기능이 부족해요', '설명이 부족해요'],
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
APPS.mathisland = { name: "아듬's 수학탐험", review: REVIEW_MS, head: mkHead_(REVIEW_MS), daily: '일별_수학탐험', confKey: '후기받기_mathisland', seenKey: '후기확인_mathisland' };
/* ----- 생기부 문장 사전(sgbdict) · 칩 문구·순서는 앱 화면의 RV_GOOD / RV_BAD 와 같아야 해요 (2026-12-19 추가) ----- */
var REVIEW_SD = {
  name: '후기_문장사전', app: '생기부 문장 사전',
  chips: ['예시 문단이 기록에 도움 돼요', '표현 바꾸기가 쓸모 있어요', '기재요령 근거가 있어 믿을 만해요', '문장 점검이 편해요', '약한→강한 비교가 좋아요', '폰에서도 보기 편해요'],
  lows: ['찾는 표현이 없어요', '사용법이 헷갈려요', '예시가 더 있으면 좋겠어요', '오류가 있었어요', '화면이 보기 불편해요'],
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
APPS.sgbdict = { name: '생기부 문장 사전', review: REVIEW_SD, head: mkHead_(REVIEW_SD), daily: '일별_문장사전', confKey: '후기받기_sgbdict', seenKey: '후기확인_sgbdict' };
/* ----- 발문 번역 지도(balmun) · 칩 문구·순서는 앱 화면의 RV_GOOD / RV_BAD 와 같아야 해요 (2026-12-21 추가) ----- */
var REVIEW_BALMUN = {
  name: '후기_발문번역', app: '발문 번역 지도',
  chips: ['발문을 식으로 바꾸는 법이 정리돼요', '발문 연습이 도움 돼요', '함정·O/X로 실수를 줄여요', '카드·식 고르기 연습이 편해요', '헷갈린 것만 다시 볼 수 있어요', '폰·태블릿에서 쓰기 편해요'],
  lows: ['사용법이 헷갈려요', '문제가 너무 쉽거나 어려워요', 'Day(단원)가 더 있으면 좋겠어요', '오류가 있었어요', '화면이 보기 불편해요'],
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
APPS.balmun = { name: '발문 번역 지도', review: REVIEW_BALMUN, head: mkHead_(REVIEW_BALMUN), daily: '일별_발문번역', confKey: '후기받기_balmun', seenKey: '후기확인_balmun' };
/** 요청의 app 값 → 'board' | 'consult' | 'grade' (없거나 모르는 값이면 board = 예전 클래스보드 앱과 똑같이 동작) */
function appKey_(p) { var k = String((p && p.app) || '').trim(); return APPS[k] ? k : 'board'; }
/** '사용자' 탭의 앱이름 칸 → 앱 키 (비어 있으면 board) */
function appOfCell_(v) {
  var n = String(v || '').trim();
  for (var k in APPS) if (APPS[k].name === n) return k;
  return 'board';
}
/* ----- 학생 후기 (학생 앱 → 등록부로 바로 전송, 이름·학번 없음) ----- */
var SREVIEW = {
  name: '학생후기', app: 'CLASS BOARD',
  chips: ['공지를 한눈에 볼 수 있어요', '확인 버튼이 편해요', '호출 알림이 도움돼요', '지난 공지를 찾기 쉬워요', '디벗·폰에서 잘 열려요', '화면이 보기 좋아요'],   // 학생 앱 화면의 칩 순서와 같아야 해요
  lows: ['공지가 눈에 잘 안 띄어요', '글자·화면이 보기 불편해요', '열리는 게 느리거나 잘 안 열려요', '확인·호출 기능이 어려워요', '필요한 공지를 찾기 힘들어요'],   // 별점 3점 이하일 때만
  kinds: ['기능 요청', '오류', '디자인', '기타']
};
var SREVIEW_HEAD = ['일시', '앱', '학교', '학급', '별점'].concat(SREVIEW.chips).concat(['기타(직접입력)'])
  .concat(SREVIEW.lows.map(function (t) { return '아쉬움:' + t; }))
  .concat(['아쉬움 기타(직접입력)', '한줄후기', '개선종류', '개선점', '소개자료사용', '반코드', '기기']);
var SR_IMP = SREVIEW_HEAD.indexOf('개선점') + 1, SR_CB = SREVIEW_HEAD.indexOf('반코드') + 1, SR_DV = SREVIEW_HEAD.indexOf('기기') + 1;
var SCONSENT = { yes: '익명 인용 가능' };   // 그 외 값은 모두 '사용 불가'
var LOG = { name: '접속일지', head: ['날짜', '앱', '설치ID', '이름', '학교'] };
var STU = { name: '학생접속', head: ['일자', '반코드', '기기'] };       // 학생 앱이 열릴 때마다(기기당 하루 1번) '+1' 한 줄 · 기기 번호는 비워 둬요 · 하루 지나면 합산 후 삭제
var STUDEV = { name: '학생기기', head: ['기기', '반코드', '첫접속일'] };   // (예전 기록 보관용) 기기 번호 방식일 때 모은 목록이에요. 지금은 번호를 받지 않아서 더 쌓이지 않아요
var GROW_W = { name: '주간', head: ['기간(월요일)', '신규교사', '활성교사', '신규학생기기'] };   // 신규=처음 접속한 선생님 · 활성=그 기간에 접속한 서로 다른 선생님
var GROW_M = { name: '월간', head: ['기간', '신규교사', '활성교사', '신규학생기기'] };
var DAILY = { name: '일별', head: ['날짜', '교사', '학생'] };   // 날짜별 접속자 수 (그래프용 · 학생 열은 학생 앱 연동 때 채워져요)
var CONSENT = { name: '이름 공개 가능', anon: '이름 없이 가능' };   // 그 외 값은 모두 '사용 불가'
var COL = { id: 1, reg: 2, name: 3, school: 4, cls: 5, last: 6, ok: 7, block: 8, conn: 10, day: 11, days: 12, agree: 13, cb: 14, sr: 15, app: 16, kind: 17, region: 18, level: 19, purpose: 20, from: 21 };

function doGet(e) {
  var p = (e && e.parameter) || {};
  var cb = p.callback || 'callback';
  var out;
  try {
    setup_();
    if (appKey_(p) === 'island' && ISL_ACT.hasOwnProperty(p.action)) out = ISL_ACT[p.action](p);   // 섬탈출원정대 전용 (다른 앱 요청은 아래 그대로)
    else if (appKey_(p) === 'prehigh' && PH_ACT.hasOwnProperty(p.action)) out = PH_ACT[p.action](p);   // 예비고1 수학 개념 지도 전용 (ownerReviews 등 나머지는 아래 공용 그대로)
    else if ((appKey_(p) === 'prehigh-ox' || appKey_(p) === 'prehigh-drill') && PS_ACT.hasOwnProperty(p.action)) out = PS_ACT[p.action](p);   // 예비고1 오개념 OX · 연산 드릴 전용 (개념 지도 등록을 같이 써요)
    else if (appKey_(p) === 'h1map' && H1.map.hasOwnProperty(p.action)) out = H1.map[p.action](p);   // 고1 수학 개념 지도 전용
    else if ((appKey_(p) === 'h1-ox' || appKey_(p) === 'h1-drill') && H1.sub.hasOwnProperty(p.action)) out = H1.sub[p.action](p);   // 고1 오개념 OX · 연산 드릴 전용
    else if (appKey_(p) === 'mathisland' && MS.map.hasOwnProperty(p.action)) out = MS.map[p.action](p);   // 아듬's 수학탐험 전용 (선생님·기타 등록만)
    else if (appKey_(p) === 'sgbdict' && SD.map.hasOwnProperty(p.action)) out = SD.map[p.action](p);   // 생기부 문장 사전 전용 (선생님·기타 등록만)
    else if (appKey_(p) === 'balmun' && BM.map.hasOwnProperty(p.action)) out = BM.map[p.action](p);   // 발문 번역 지도 전용
    else if (p.action === 'check') out = check_(p);
    else if (p.action === 'register') out = (appKey_(p) === 'kcsat') ? registerKcsat_(p) : (appKey_(p) === 'awards') ? registerAwards_(p) : (appKey_(p) === 'activity') ? registerActivity_(p) : register_(p);
    else if (p.action === 'ownerList') out = (appKey_(p) === 'kcsat') ? ownerListKcsat_(p) : (appKey_(p) === 'awards') ? ownerListAwards_(p) : ownerList_(p);
    else if (p.action === 'backupInfo') out = backupInfo_();
    else if (p.action === 'kcsatStat') out = kcsatStat_(p);
    else if (p.action === 'ownerApproval') out = ownerApproval_(p);
    else if (p.action === 'ownerUser') out = ownerUser_(p);
    else if (p.action === 'review') out = review_(p);
    else if (p.action === 'ownerReview') out = ownerReview_(p);
    else if (p.action === 'ownerReviews') out = ownerReviews_(p);
    else if (p.action === 'reviewConf') out = reviewConf_(p);
    else if (p.action === 'sreview') out = sreview_(p);
    else if (p.action === 'srSwitch') out = srSwitch_(p);
    else if (p.action === 'actConf') out = actConf_(p);
    else if (p.action === 'actPing') out = actPing_(p);
    else if (p.action === 'actRvConf') out = actRvConf_(p);
    else if (p.action === 'actReview') out = actReview_(p);
    else if (p.action === 'ownerStu') out = ownerStu_(p);
    else if (p.action === 'ping') out = ping_(p);
    else if (p.action === 'ownerGrowth') out = ownerGrowth_(p);
    else if (p.action === 'ownerMemoList') out = ownerMemoList_(p);
    else if (p.action === 'ownerMemoSave') out = ownerMemoSave_(p);
    else if (p.action === 'ownerMemoDelete') out = ownerMemoDelete_(p);
    else if (p.action === 'ownerMemoEst') out = ownerMemoEst_(p);
    else out = { ok: false, error: '알 수 없는 요청이에요.' };
  } catch (err) {
    out = { ok: false, error: String(err && err.message || err) };
  }
  return ContentService.createTextOutput(cb + '(' + JSON.stringify(out) + ')')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

var BACKUP_TAG = '2026-12-25-balmun-chip';   // 이 값이 바뀐 코드가 처음 실행될 때, 시트를 바꾸기 전에 등록부 스프레드시트를 통째로 사본 백업해요 (Claude가 배포할 때마다 바꿔요)
var SETUP_VER = 15;   // 시트 구조(새 탭·새 칸)가 바뀌는 새 코드를 배포할 때 올려요 (제가 알아서 올려 드려요)
/** 요청마다 탭·머리글을 확인하면 느려서, 한 번 확인한 뒤에는 6시간 동안 건너뛰어요 */
function setup_() {
  var cache = cache_(), key = 'setup:' + SETUP_VER + ':' + BACKUP_TAG;
  if (cache && cache.get(key)) return;
  autoBackup_();
  setupSheets_();
  if (cache) cache.put(key, '1', 21600);
}
function setupSheets_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var u = ss.getSheetByName(USERS.name);
  if (!u) {
    u = ss.insertSheet(USERS.name);
    u.getRange(1, 1, 1, USERS.headers.length).setValues([USERS.headers]).setFontWeight('bold');
    u.setFrozenRows(1);
  }
  var c = ss.getSheetByName(CONF.name);
  if (!c) {
    c = ss.insertSheet(CONF.name);
    c.getRange(1, 1, 1, 2).setValues([CONF.headers]).setFontWeight('bold');
    c.getRange(2, 1, 3, 2).setValues([['승인제', 'OFF'], ['관리자설치ID', ''], ['후기받기', 'ON']]);
    c.setFrozenRows(1);
  }
  ensureSheet_(ss, REVIEW.name, REVIEW_HEAD);
  ensureSheet_(ss, REVIEW_CONSULT.name, APPS.consult.head);
  ensureSheet_(ss, APPS.consult.daily, DAILY.head);
  if (conf_(APPS.consult.confKey) === '') setConf_(APPS.consult.confKey, 'ON');
  ensureSheet_(ss, REVIEW_GRADE.name, APPS.grade.head);
  ensureSheet_(ss, APPS.grade.daily, DAILY.head);
  if (conf_(APPS.grade.confKey) === '') setConf_(APPS.grade.confKey, 'ON');
  ensureSheet_(ss, REVIEW_ACTIVITY.name, APPS.activity.head);
  ensureSheet_(ss, APPS.activity.daily, DAILY.head);
  ensureSheet_(ss, STU_ACT.name, STU_ACT.head);
  ensureSheet_(ss, SREVIEW_ACTIVITY.name, SREVIEW_ACTIVITY_HEAD);
  if (conf_(APPS.activity.confKey) === '') setConf_(APPS.activity.confKey, 'ON');
  ensureSheet_(ss, REVIEW_KCSAT.name, APPS.kcsat.head);
  ensureSheet_(ss, APPS.kcsat.daily, DAILY.head);
  ensureSheet_(ss, KC_USE.name, KC_USE.head);
  if (conf_(APPS.kcsat.confKey) === '') setConf_(APPS.kcsat.confKey, 'ON');
  ensureSheet_(ss, REVIEW_AWARDS.name, APPS.awards.head);
  ensureSheet_(ss, APPS.awards.daily, DAILY.head);
  if (conf_(APPS.awards.confKey) === '') setConf_(APPS.awards.confKey, 'ON');
  ensureSheet_(ss, REVIEW_ISLAND.name, APPS.island.head);
  ensureSheet_(ss, SREVIEW_ISLAND.name, SREVIEW_ISLAND_HEAD);
  ensureSheet_(ss, APPS.island.daily, DAILY.head);
  if (conf_(APPS.island.confKey) === '') setConf_(APPS.island.confKey, 'ON');
  ensureSheet_(ss, REVIEW_PREHIGH.name, APPS.prehigh.head);
  ensureSheet_(ss, APPS.prehigh.daily, DAILY.head);
  if (conf_(APPS.prehigh.confKey) === '') setConf_(APPS.prehigh.confKey, 'ON');
  if (conf_('접속기록_prehigh') === '') setConf_('접속기록_prehigh', 'ON');
  ['prehigh-ox', 'prehigh-drill'].forEach(function (k) {
    ensureSheet_(ss, APPS[k].review.name, APPS[k].head);
    ensureSheet_(ss, APPS[k].daily, DAILY.head);
    if (conf_(APPS[k].confKey) === '') setConf_(APPS[k].confKey, 'ON');
  });
  H1.setup(ss);   // 고1 세 앱 후기·일별 탭과 설정 칸
  MS.setup(ss);   // 아듬's 수학탐험 후기·일별 탭과 설정 칸
  SD.setup(ss);   // 생기부 문장 사전 후기·일별 탭과 설정 칸
  BM.setup(ss);   // 발문 번역 지도 후기·일별 탭과 설정 칸
  ensureSheet_(ss, SREVIEW.name, SREVIEW_HEAD);
  ensureSheet_(ss, STU.name, STU.head);
  ensureSheet_(ss, STUDEV.name, STUDEV.head);
  ensureSheet_(ss, MEMO.name, MEMO.head);
  var lg = ss.getSheetByName(LOG.name);
  if (!lg) {
    lg = ss.insertSheet(LOG.name);
    lg.getRange(1, 1, 1, LOG.head.length).setValues([LOG.head]).setFontWeight('bold');
    lg.setFrozenRows(1);
  }
  // 예전에 만든 시트에도 새 머리글을 자동으로 추가 (기존 데이터는 그대로)
  [[COL.conn, '시트연결'], [COL.day, '마지막접속일'], [COL.days, '접속일수'], [COL.agree, '동의일'], [COL.cb, '반코드'], [COL.sr, '학생익명전송'], [COL.app, '앱이름'], [COL.kind, '구분'], [COL.region, '지역'], [COL.level, '학교급'], [COL.purpose, '사용목적'], [COL.from, '소개자']].forEach(function (h) {
    if (h[0] > u.getMaxColumns()) u.insertColumnsAfter(u.getMaxColumns(), h[0] - u.getMaxColumns());   // 칸이 모자라면 먼저 늘려요
    if (String(u.getRange(1, h[0]).getValue()).trim() !== h[1]) {
      u.getRange(1, h[0]).setValue(h[1]).setFontWeight('bold');
      if (h[0] === COL.app && u.getLastRow() >= 2) {   // 예전에 등록한 줄은 모두 CLASS BOARD 사용자 (한 번만)
        var nOld = u.getLastRow() - 1;
        u.getRange(2, COL.app, nOld, 1).setValues(u.getRange(2, COL.id, nOld, 1).getValues().map(function () { return [APPS.board.name]; }));
      }
    }
  });
  if (!ss.getSheetByName(DAILY.name)) {
    var dl = ss.insertSheet(DAILY.name);
    dl.getRange(1, 1, 1, DAILY.head.length).setValues([DAILY.head]).setFontWeight('bold');
    dl.setFrozenRows(1);
    migrateStats_(ss, dl, u, lg);   // 이전 버전에서 쌓인 접속일지가 있으면 한 번만 옮겨 담음
  }
  if (!ss.getSheetByName(GROW_W.name)) {
    var gw = ss.insertSheet(GROW_W.name); gw.getRange(1, 1, 1, GROW_W.head.length).setValues([GROW_W.head]).setFontWeight('bold'); gw.setFrozenRows(1);
    var gm = ss.insertSheet(GROW_M.name); gm.getRange(1, 1, 1, GROW_M.head.length).setValues([GROW_M.head]).setFontWeight('bold'); gm.setFrozenRows(1);
    migrateGrowth_(ss, gw, gm, u, lg);   // 지금까지의 기록으로 한 번만 채움
  }
}

/** (1회) 사용자 탭·접속일지·학생기기 탭으로 주간/월간 탭 채우기.
 *  첫 접속일은 '등록일'과 '접속일지의 가장 이른 날' 중 빠른 날로 봐요 (접속 집계 시작 전 사용자는 등록일로 복원). */
function migrateGrowth_(ss, gw, gm, u, lg) {
  var newW = {}, newM = {}, actW = {}, actM = {}, devW = {}, devM = {}, firstLog = {}, firstOf = {};
  var addAct = function (id, d) { if (!d) return; var w = weekKey_(d), m = monthKey_(d); (actW[w] = actW[w] || {})[id] = 1; (actM[m] = actM[m] || {})[id] = 1; };
  var n = lg ? lg.getLastRow() - 1 : 0;
  if (n > 0) lg.getRange(2, 1, n, 3).getValues().forEach(function (r) {
    var d = dayStr_(r[0]), id = String(r[2]).trim(); if (!d || !id) return;
    addAct(id, d); if (!firstLog[id] || d < firstLog[id]) firstLog[id] = d;
  });
  var m = u.getLastRow() - 1;
  if (m > 0) u.getRange(2, 1, m, COL.day).getValues().forEach(function (r) {
    var id = String(r[COL.id - 1]).trim(), last = dayStr_(r[COL.day - 1]); if (!id || !last) return;   // 한 번도 접속하지 않은 분은 제외
    var reg = dayStr_(r[COL.reg - 1]), first = reg && reg < last ? reg : last;
    if (firstLog[id] && firstLog[id] < first) first = firstLog[id];
    addAct(id, first); addAct(id, last);
    var w = weekKey_(first), mo = monthKey_(first); newW[w] = (newW[w] || 0) + 1; newM[mo] = (newM[mo] || 0) + 1;
  });
  var dsh = ss.getSheetByName(STUDEV.name), dl = dsh ? dsh.getLastRow() : 0;
  if (dl >= 2) dsh.getRange(2, 3, dl - 1, 1).getValues().forEach(function (r) {
    var d = dayStr_(r[0]); if (!d) return; var w = weekKey_(d), mo = monthKey_(d); devW[w] = (devW[w] || 0) + 1; devM[mo] = (devM[mo] || 0) + 1;
  });
  var put = function (sh, nw, ac, dv) {
    var keys = Object.keys(nw).concat(Object.keys(ac), Object.keys(dv)).filter(function (k, i, a) { return a.indexOf(k) === i; }).sort();
    if (!keys.length) return;
    sh.getRange(2, 1, keys.length, 1).setNumberFormat('@');
    sh.getRange(2, 1, keys.length, 4).setValues(keys.map(function (k) { return [k, nw[k] || 0, ac[k] ? Object.keys(ac[k]).length : 0, dv[k] || 0]; }));
  };
  put(gw, newW, actW, devW); put(gm, newM, actM, devM);
}

/** 탭이 없으면 만들고, 머리글이 달라졌으면 안전하게 맞춰요.
 *  - 데이터가 아직 없으면: 새 머리글로 통째로 교체
 *  - 데이터가 있어도 '뒤에 칸만 늘어난' 경우: 모자란 머리글만 뒤에 채움 (기존 데이터는 그대로)
 *  - 그 밖(앞쪽 칸이 바뀐 경우)은 데이터 보호를 위해 건드리지 않아요 */
function ensureSheet_(ss, name, head) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    sh.setFrozenRows(1);
    return sh;
  }
  var n = Math.max(sh.getLastColumn(), head.length), cur = sh.getRange(1, 1, 1, n).getValues()[0].map(function (x) { return String(x); });
  var same = cur.slice(0, head.length).join('|') === head.join('|') && cur.slice(head.length).join('') === '';
  if (same) return sh;
  if (sh.getLastRow() <= 1) {
    sh.getRange(1, 1, 1, n).clearContent();
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold');
    return sh;
  }
  var k = 0; while (k < cur.length && cur[k] !== '') k++;   // 지금 머리글 칸 수
  if (k < head.length && cur.slice(0, k).join('|') === head.slice(0, k).join('|') && cur.slice(k).join('') === '') {
    sh.getRange(1, k + 1, 1, head.length - k).setValues([head.slice(k)]).setFontWeight('bold');
  }
  return sh;
}

/** (1회) 접속일지 → 일별 탭 · 사용자별 접속일수로 옮겨 담기 */
function migrateStats_(ss, dl, u, lg) {
  var n = lg ? lg.getLastRow() - 1 : 0;
  if (n < 1) return;
  var byDay = {}, perId = {};
  lg.getRange(2, 1, n, 3).getValues().forEach(function (r) {
    var d = dayStr_(r[0]); if (!d) return;
    byDay[d] = (byDay[d] || 0) + 1; var id = String(r[2]).trim(); perId[id] = (perId[id] || 0) + 1;
  });
  var days = Object.keys(byDay).sort();
  if (days.length) {
    dl.getRange(2, 1, days.length, 1).setNumberFormat('@');
    dl.getRange(2, 1, days.length, 3).setValues(days.map(function (d) { return [d, byDay[d], 0]; }));
  }
  var m = u.getLastRow() - 1;
  if (m > 0) {
    var ids = u.getRange(2, COL.id, m, 1).getValues();
    u.getRange(2, COL.days, m, 1).setValues(ids.map(function (r) { return [perId[String(r[0]).trim()] || '']; }));
  }
}

function now_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'); }
function conf_(key) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONF.name);
  var v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (String(v[i][0]).trim() === key) return String(v[i][1]).trim();
  return '';
}
function reviewOn_(key) { return conf_(APPS[key || 'board'].confKey).toUpperCase() !== 'OFF'; }   // 칸이 없으면 ON
/** 관리자설치ID 칸에는 앱마다의 설치 ID를 쉼표로 이어 적을 수 있어요 */
function ownerIds_() { return conf_('관리자설치ID').split(/[,\s]+/).filter(function (x) { return x; }); }
function isOwnerId_(id) { id = String(id || '').trim(); return !!id && ownerIds_().indexOf(id) >= 0; }
function usersSheet_() { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(USERS.name); }
function findRow_(id) {
  var sh = usersSheet_();
  var last = sh.getLastRow();
  if (last < 2) return -1;
  var ids = sh.getRange(2, COL.id, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).trim() === id) return i + 2;
  return -1;
}
function isTrue_(v) { return v === true || String(v).toUpperCase() === 'TRUE' || v === 'Y' || v === 'O'; }

/* ---------- 📊 성장 분석 도우미 ---------- */
function pad2_(n) { return (n < 10 ? '0' : '') + n; }
function isoToUtc_(iso) { var p = String(iso).split('-'); return Date.UTC(Number(p[0]), Number(p[1]) - 1, Number(p[2])); }
function utcToIso_(t) { var d = new Date(t); return d.getUTCFullYear() + '-' + pad2_(d.getUTCMonth() + 1) + '-' + pad2_(d.getUTCDate()); }
function weekKey_(iso) { var t = isoToUtc_(iso), dow = (new Date(t).getUTCDay() + 6) % 7; return utcToIso_(t - dow * 86400000); }   // 그 주의 월요일
function monthKey_(iso) { return String(iso).substring(0, 7); }
function nextMonth_(k) { var y = Number(k.substring(0, 4)), m = Number(k.substring(5, 7)) + 1; if (m > 12) { m = 1; y++; } return y + '-' + pad2_(m); }
function keyStr_(v, len) { return (v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v || '').trim()).substring(0, len); }

/** 주간/월간 탭에서 기간 줄 찾기(최근 8줄만 읽어요). 없으면 맨 아래에 새로 만들어요. */
function periodRow_(sh, key, len) {
  var last = sh.getLastRow();
  if (last >= 2) {
    var from = Math.max(2, last - 7), v = sh.getRange(from, 1, last - from + 1, 1).getValues();
    for (var i = v.length - 1; i >= 0; i--) if (keyStr_(v[i][0], len) === key) return from + i;
  }
  sh.appendRow([key, 0, 0, 0]);
  var rowNo = sh.getLastRow();
  sh.getRange(rowNo, 1).setNumberFormat('@').setValue(key);
  return rowNo;
}
function bumpPeriod_(name, key, col, n) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(name), rowNo = periodRow_(sh, key, key.length);
  var c = sh.getRange(rowNo, col);
  c.setValue((Number(c.getValue()) || 0) + (n || 1));
}

function dayStr_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return String(v || '').trim().substring(0, 10);
}

/** 일별 탭에서 날짜 줄 찾기 (최근 45줄만 읽어요). 없으면 create=true일 때 맨 아래에 새로 만들어요. */
function dailyRow_(sh, day, create) {
  var last = sh.getLastRow();
  if (last >= 2) {
    var from = Math.max(2, last - 44), v = sh.getRange(from, 1, last - from + 1, 1).getValues();
    for (var i = v.length - 1; i >= 0; i--) if (dayStr_(v[i][0]) === day) return from + i;
  }
  if (!create) return -1;
  sh.appendRow([day, 0, 0]);
  var rowNo = sh.getLastRow();
  sh.getRange(rowNo, 1).setNumberFormat('@').setValue(day);
  return rowNo;
}
/** 일별 탭의 해당 날짜 줄에 +1 (col: 2=교사, 3=학생) */
function bumpDaily_(day, col, key) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(APPS[key || 'board'].daily), rowNo = dailyRow_(sh, day, true);
  var c = sh.getRange(rowNo, col);
  c.setValue((Number(c.getValue()) || 0) + 1);
}

/** 하루에 한 번만 기록: 사용자 탭(마지막접속일·접속일수) + 일별 탭 +1 + 접속일지 한 줄 (이미 오늘 기록했으면 잠금 없이 바로 끝) */
function logVisit_(row, r, id) {
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  if (dayStr_(r[COL.day - 1]) === today) return;
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = usersSheet_(), cell = sh.getRange(row, COL.day), prev = dayStr_(cell.getValue());
    if (prev === today) return;   // 동시에 들어온 요청이 먼저 기록했으면 건너뜀
    var dcell = sh.getRange(row, COL.days);
    var days = (Number(dcell.getValue()) || (prev ? 1 : 0)) + 1;
    cell.setNumberFormat('@'); cell.setValue(today); dcell.setValue(days);
    var key = appOfCell_(r[COL.app - 1]);
    bumpDaily_(today, 2, key);
    var tw = weekKey_(today), tm = monthKey_(today);                 // 성장 분석용(CLASS BOARD만): 이 선생님의 첫 접속이면 '신규', 이번 주·달 첫 접속이면 '활성'
    if (key === 'board') {
      if (!prev) { bumpPeriod_(GROW_W.name, tw, 2); bumpPeriod_(GROW_M.name, tm, 2); }
      if (!prev || weekKey_(prev) !== tw) bumpPeriod_(GROW_W.name, tw, 3);
      if (!prev || monthKey_(prev) !== tm) bumpPeriod_(GROW_M.name, tm, 3);
    }
    var lg = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(LOG.name);
    lg.appendRow([today, APPS[key].name, id, String(r[COL.name - 1]), String(r[COL.school - 1])]);
    lg.getRange(lg.getLastRow(), 1).setNumberFormat('@').setValue(today);   // 날짜를 글자로 고정(COUNTIF용)
  } finally { lock.releaseLock(); }
}

/** 상태 판단: owner / ok / pending / blocked / unregistered */
function status_(id) {
  var isOwner = isOwnerId_(id);   // 관리자(아듬샘)도 실제 사용자라서 접속·성장 집계에 포함해요 (하루 1번만 세므로 테스트로 여러 번 들어가도 부풀지 않아요)
  var row = findRow_(id);
  if (row < 0) return isOwner ? 'owner' : 'unregistered';
  var sh = usersSheet_();
  var r = sh.getRange(row, 1, 1, USERS.headers.length).getValues()[0];
  sh.getRange(row, COL.last).setValue(now_());
  var st = 'ok';
  if (isOwner) st = 'owner';
  else if (isTrue_(r[COL.block - 1])) st = 'blocked';
  else if (conf_('승인제').toUpperCase() === 'ON' && !isTrue_(r[COL.ok - 1])) st = 'pending';
  if (id.indexOf('pre-') !== 0) {
    if (String(r[COL.conn - 1]).trim() !== '연결됨') sh.getRange(row, COL.conn).setValue('연결됨');
    if (st === 'ok' || st === 'owner') logVisit_(row, r, id);
  }
  return st;
}

/** 시트 연결 전 임시 ID('pre-…')로 등록해 둔 줄을 진짜 설치 ID로 바꿔 끼움 (승인·차단 상태 유지) */
function migrate_(id, old) {
  old = String(old || '').trim();
  if (!old || old === id || old.indexOf('pre-') !== 0 || id.indexOf('pre-') === 0) return;
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var oldRow = findRow_(old);
    if (oldRow < 0) return;
    if (findRow_(id) < 0) usersSheet_().getRange(oldRow, COL.id).setValue(id);
    else usersSheet_().deleteRow(oldRow);   // 이미 진짜 ID 줄이 있으면 임시 줄만 정리
  } finally { lock.releaseLock(); }
}

function check_(p) {
  var id = String(p.id || '').trim();
  if (!id) throw new Error('설치 ID가 없어요.');
  migrate_(id, p.old);
  if (p.cb) saveCb_(id, p.cb);
  var key = appKey_(p);
  var res = { ok: true, status: status_(id), review: reviewOn_(key) };
  res.pub = pubStats_(key);
  var row = findRow_(id);
  if (row > 0) {   // 다른 기기에서도 문의 메일 제목에 쓸 수 있게 등록 정보 반환
    var r = usersSheet_().getRange(row, 1, 1, USERS.headers.length).getValues()[0];
    res.name = String(r[COL.name - 1]); res.school = String(r[COL.school - 1]); res.cls = String(r[COL.cls - 1]);
    res.sr = String(r[COL.sr - 1]).trim().toUpperCase() !== 'OFF' && !lowSchool_(res.school);
  }
  return res;
}

/* ---------- 👑 아듬샘 전용 (관리자설치ID로만 가능) ---------- */
function owner_(p) {
  if (!isOwnerId_(p.id)) throw new Error('관리자만 할 수 있어요.');
}
function setConf_(key, val) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(CONF.name);
  var v = sh.getDataRange().getValues();
  for (var i = 1; i < v.length; i++) if (String(v[i][0]).trim() === key) { sh.getRange(i + 1, 2).setValue(val); return; }
  sh.appendRow([key, val]);
}
function ownerList_(p) {
  owner_(p);
  var key = appKey_(p), app = APPS[key];   // app 값이 없으면 CLASS BOARD 사용자만 보내요 (예전 클래스보드 앱과 똑같이)
  if (key === 'board') compactStudent_();   // 어제까지의 학생 임시 기록을 일별 탭으로 합산 (하루에 한 번만 실제로 일해요)
  var sh = usersSheet_(), last = sh.getLastRow(), users = [];
  if (last >= 2) {
    users = sh.getRange(2, 1, last - 1, USERS.headers.length).getValues()
      .filter(function (r) { return String(r[0]).trim() && !isOwnerId_(r[0]) && appOfCell_(r[COL.app - 1]) === key; })
      .map(function (r) {
        var f = function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm') : String(v); };
        return { id: String(r[0]).trim(), reg: f(r[1]), name: String(r[2]), school: String(r[3]), cls: String(r[4]),
          last: f(r[5]), ok: isTrue_(r[6]), block: isTrue_(r[7]), conn: String(r[COL.conn - 1]).trim() !== '미연결' };
      });
  }
  var rvSh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(app.review.name), reviews = 0, improves = 0, impCol = app.head.indexOf('개선점') + 1;
  if (rvSh && rvSh.getLastRow() >= 2) {
    reviews = rvSh.getLastRow() - 1;
    rvSh.getRange(2, impCol, reviews, 1).getValues().forEach(function (r) { if (String(r[0]).trim()) improves++; });
  }
  var srSh = key === 'board' ? SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SREVIEW.name) : null, sreviews = 0, simproves = 0;
  if (srSh && srSh.getLastRow() >= 2) {
    sreviews = srSh.getLastRow() - 1;
    srSh.getRange(2, SR_IMP, sreviews, 1).getValues().forEach(function (r) { if (String(r[0]).trim()) simproves++; });
  }
  if (key === 'activity') {   // ACTIVITY CHECK 학생 후기·개선점 건수
    var ssh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SREVIEW_ACTIVITY.name);
    if (ssh && ssh.getLastRow() >= 2) {
      sreviews = ssh.getLastRow() - 1; var sic = SREVIEW_ACTIVITY_HEAD.indexOf('개선점') + 1;
      ssh.getRange(2, sic, sreviews, 1).getValues().forEach(function (r) { if (String(r[0]).trim()) simproves++; });
    }
  }
  var seen = rvSeen_(key);
  return { ok: true, approval: conf_('승인제').toUpperCase() === 'ON', users: users,
    review: { on: reviewOn_(key), reviews: reviews, improves: improves, sreviews: sreviews, simproves: simproves, seenT: seen.t, seenS: seen.s }, stats: stats_(false, key) };
}
function ownerApproval_(p) {
  owner_(p);
  setConf_('승인제', p.on === '1' ? 'ON' : 'OFF');
  return { ok: true };
}
function ownerUser_(p) {
  owner_(p);
  var row = findRow_(String(p.target || '').trim());
  if (row < 0) throw new Error('선생님을 찾지 못했어요.');
  var col = p.field === 'block' ? COL.block : p.field === 'ok' ? COL.ok : 0;
  if (!col) throw new Error('잘못된 요청이에요.');
  usersSheet_().getRange(row, col).setValue(p.value === '1');
  return { ok: true };
}

/** 오늘 접속자 · 오늘 처음 온 분 · 누적 사용자 · 누적 접속 · 이번 주(월~오늘) · 최근 14일 + 학생(오늘·누적 기기·누적 접속)
 *  사용자 탭(사용자 수만큼)과 일별 탭만 읽어서, 접속 기록이 아무리 쌓여도 속도가 일정해요.
 *  light=true 이면 학생 집계(임시 기록 읽기)는 건너뛰어요 (모든 선생님 화면용 숫자는 가볍게) */
function stats_(light, key) {
  key = key || 'board';
  var ss = SpreadsheetApp.getActiveSpreadsheet(), u = usersSheet_(), m = u.getLastRow() - 1;
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  var dow = (new Date(Date.now() + 9 * 3600e3).getUTCDay() + 6) % 7;   // 월요일=0
  var monday = Utilities.formatDate(new Date(Date.now() - dow * 86400000), TZ, 'yyyy-MM-dd');
  var todayN = 0, newToday = 0, weekN = 0, usersN = 0, visits = 0;
  if (m > 0) u.getRange(2, COL.day, m, COL.app - COL.day + 1).getValues().forEach(function (r) {
    var d = dayStr_(r[0]); if (!d) return;
    if (appOfCell_(r[COL.app - COL.day]) !== key) return;   // 이 앱의 사용자만 셈
    var n = Number(r[1]) || 1;
    usersN++; visits += n;
    if (d === today) { todayN++; if (n === 1) newToday++; }
    if (d >= monday && d <= today) weekN++;
  });
  var byT = {}, byS = {}, stuVisits = 0, dl = ss.getSheetByName(APPS[key].daily), last = dl ? dl.getLastRow() : 0;
  if (last >= 2) {
    var from = light ? Math.max(2, last - 44) : 2;
    dl.getRange(from, 1, last - from + 1, 3).getValues().forEach(function (r) {
      var d = dayStr_(r[0]); byT[d] = (byT[d] || 0) + (Number(r[1]) || 0); byS[d] = (byS[d] || 0) + (Number(r[2]) || 0); stuVisits += Number(r[2]) || 0;
    });
  }
  var out = { today: todayN, newToday: newToday, users: usersN, visits: visits, week: weekN };
  if (!light && key === 'board') {   // 오늘 학생 기기(임시 기록에서 중복 없이 세기) + 누적 학생 기기
    var rs = ss.getSheetByName(STU.name), rl = rs ? rs.getLastRow() : 0, todayNum = Number(today.replace(/-/g, '')), tn = 0;
    if (rl >= 2) rs.getRange(2, 1, rl - 1, 1).getValues().forEach(function (r) { if (Number(r[0]) === todayNum) tn++; });   // 한 줄 = 기기 한 대의 '오늘 열었어요'
    var ds = ss.getSheetByName(STUDEV.name);
    byS[today] = Math.max(byS[today] || 0, tn);
    out.stu = { today: tn, devices: (ds ? Math.max(0, ds.getLastRow() - 1) : 0), visits: stuVisits + tn };   // 오늘 줄은 아직 일별 탭에 합산 전이라 더해요
  }
  if (!light) { out.stuToday = out.stu ? out.stu.today : (byS[today] || 0); out.stuVisits = out.stu ? out.stu.visits : stuVisits; }   // 선생님 화면 한 줄용 (학생 오늘·누적 접속)
  var days = [];
  for (var i = 13; i >= 0; i--) {
    var d2 = Utilities.formatDate(new Date(Date.now() - i * 86400000), TZ, 'yyyy-MM-dd');
    days.push({ d: d2.substring(5), n: byT[d2] || 0, s: byS[d2] || 0 });
  }
  out.days = days;
  return out;
}
/** 모든 선생님 화면에 보여 줄 숫자 두 개 (5분 캐시, 이름·개인정보 없음) */
function pubStats_(key) {
  key = key || 'board';
  var cache = (typeof CacheService !== 'undefined') ? CacheService.getScriptCache() : null, ck = key === 'board' ? 'pubstats' : 'pubstats:' + key;
  if (cache) { var c = cache.get(ck); if (c) return JSON.parse(c); }
  var st = stats_(false, key), out = { today: st.today, users: st.users, stuToday: st.stuToday, stuVisits: st.stuVisits };
  if (cache) cache.put(ck, JSON.stringify(out), 300);
  return out;
}

/* ---------- 🧑‍🎓 학생 후기 ---------- */
function cbOk_(cb) { cb = String(cb || '').trim(); return /^[a-z0-9]{6,16}$/.test(cb) ? cb : ''; }
function findByCb_(cb) {
  cb = cbOk_(cb); if (!cb) return -1;
  var sh = usersSheet_(), last = sh.getLastRow(); if (last < 2) return -1;
  var v = sh.getRange(2, COL.cb, last - 1, 1).getValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).trim() === cb) return i + 2;
  return -1;
}
function saveCb_(id, cb) {   // 선생님 앱이 로그인할 때마다 알려 주는 반코드를 그 선생님 줄에 저장 (바뀐 때만 씀)
  cb = cbOk_(cb); if (!cb || id.indexOf('pre-') === 0) return;
  var row = findRow_(id);
  if (row < 0) {
    if (!isOwnerId_(id)) return;
    // 관리자(아듬샘)는 사용자 등록 없이 쓰기 때문에 줄이 없어요. 아듬샘 반 학생의 접속·후기도 받도록 '관리자 본인 학급' 줄을 한 번만 만들어 둬요.
    // (👑 선생님 목록에는 안 나오지만 접속·성장 통계에는 포함돼요. 학교 이름은 시트에서 직접 고쳐도 돼요)
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      row = findRow_(id);
      if (row < 0) {
        var sh = usersSheet_();
        sh.appendRow([id, now_(), '관리자(본인)', '(관리자 학급)', '', '', false, false, '관리자 본인 학급용으로 자동 생성된 줄이에요. 지우지 마세요.', '연결됨', '', '', '', cb, '', APPS.board.name]);
        sh.getRange(sh.getLastRow(), COL.ok, 1, 2).insertCheckboxes();
        var c0 = cache_(); if (c0) c0.remove('cb:' + cb);   // 방금까지 '모르는 학급'으로 기억해 둔 것을 지워서 학생 접속이 바로 인정되게
        return;
      }
    } finally { lock.releaseLock(); }
  }
  var cell = usersSheet_().getRange(row, COL.cb);
  if (String(cell.getValue()).trim() !== cb) {
    cell.setValue(cb);
    var c1 = cache_(); if (c1) c1.remove('cb:' + cb);   // 새 반 코드가 저장되면 바로 인정되게
  }
}
/** 초·중학교(특수·기타 포함)로 등록된 학급은 학생 후기·이용 수를 받지 않아요 (만 14세 미만 학생 보호) */
function lowSchool_(school) {
  var s = String(school || '');
  return /초등학교|중학교|특수/.test(s) || /[초중]\s*$/.test(s);
}
function srOn_(row) {   // 칸이 비어 있으면 ON, 단 초·중학교 학급은 항상 OFF
  var sh = usersSheet_();
  if (lowSchool_(sh.getRange(row, COL.school).getValue())) return false;
  return String(sh.getRange(row, COL.sr).getValue()).trim().toUpperCase() !== 'OFF';
}

function reviewConf_(p) {   // 학생 앱이 후기 창을 열 때 '지금 받는 중인지' 확인
  var row = findByCb_(p.cb), on = false;
  if (row > 0) {
    var blocked = isTrue_(usersSheet_().getRange(row, COL.block).getValue());
    on = reviewOn_() && !blocked && srOn_(row);
  }
  return { ok: true, on: on };
}

function sreview_(p) {
  if (!reviewOn_()) throw new Error('후기 받기가 마감되었어요. 참여해 주셔서 감사합니다 🙏');
  var cb = cbOk_(p.cb), row = findByCb_(cb);
  if (row < 0) throw new Error('아직 후기를 받을 수 없는 학급이에요. 선생님께 알려 주세요.');
  var r = usersSheet_().getRange(row, 1, 1, USERS.headers.length).getValues()[0];
  if (isTrue_(r[COL.block - 1]) || !srOn_(row)) throw new Error('이 학급은 지금 후기를 받지 않아요.');
  var dv = String(p.dv || '').replace(/[^a-zA-Z0-9]/g, '').substring(0, 16);
  if (dv.length < 6) throw new Error('이 기기를 확인하지 못했어요. 새로고침한 뒤 다시 시도해 주세요.');
  var rate = Math.round(Number(p.rate) || 0); if (rate < 1 || rate > 5) rate = 0;
  var imp = cut_(p.imp, 200), one = cut_(p.one, 80), other = cut_(p.other, 30);
  if (!rate && !imp) throw new Error('별점을 누르거나 개선점을 적어 주세요.');
  var kind = SREVIEW.kinds.indexOf(String(p.ik || '')) >= 0 ? String(p.ik) : '';
  var picked = String(p.c || '').split(','), low = rate >= 1 && rate <= 3;
  var lowPicked = String(p.lc || '').split(','), lowOther = low ? cut_(p.lo, 30) : '';
  var consent = SCONSENT[String(p.ok || '')] || '사용 불가';
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SREVIEW.name);
  // 같은 기기가 하루에 여러 번, 한 반에서 하루에 너무 많이 보내는 것을 막아요 (최근 300줄만 확인)
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), last = sh.getLastRow();
  if (last >= 2) {
    var from = Math.max(2, last - 299), n = last - from + 1;
    var days = sh.getRange(from, 1, n, 1).getValues(), cbs = sh.getRange(from, SR_CB, n, 1).getValues(), dvs = sh.getRange(from, SR_DV, n, 1).getValues(), same = 0;
    for (var i = 0; i < n; i++) {
      if (dayStr_(days[i][0]) !== today) continue;
      if (String(dvs[i][0]) === dv) throw new Error('오늘은 이미 후기를 남겼어요. 내일 또 남겨 주세요 😊');
      if (String(cbs[i][0]) === cb) same++;
    }
    if (same >= 100) throw new Error('오늘 접수가 많아서 잠시 후에 다시 시도해 주세요.');
  }
  var vals = [now_(), SREVIEW.app, String(r[COL.school - 1]), String(r[COL.cls - 1]), rate || ''];
  for (var a = 0; a < SREVIEW.chips.length; a++) vals.push(picked.indexOf(String(a)) >= 0 ? 'O' : '');
  vals.push(other);
  for (var b = 0; b < SREVIEW.lows.length; b++) vals.push(low && lowPicked.indexOf(String(b)) >= 0 ? 'O' : '');
  vals = vals.concat([lowOther, one, kind, imp, consent, cb, dv]);
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { sh.appendRow(vals); } finally { lock.releaseLock(); }
  return { ok: true };
}

function srSwitch_(p) {   // 선생님이 '우리 반 학생 후기 받기'를 켜고 끔
  var id = String(p.id || '').trim(), row = id.indexOf('pre-') === 0 ? -1 : findRow_(id);
  if (row < 0) throw new Error('등록된 선생님만 바꿀 수 있어요.');
  var sh = usersSheet_(); sh.getRange(row, COL.sr).setValue(p.on === '1' ? 'ON' : 'OFF');
  var cache = cache_(), cb = String(sh.getRange(row, COL.cb).getValue()).trim();
  if (cache && cb) cache.remove('cb:' + cb);   // 학생 접속 집계도 바로 따르게 기억해 둔 상태를 지움
  return { ok: true };
}

/* ---------- 📈 학생 접속 집계 ---------- */
function cache_() { return (typeof CacheService !== 'undefined') ? CacheService.getScriptCache() : null; }

/** 학생 앱이 기기당 하루에 한 번 보내는 '열었어요 +1' 신호. 기기 번호는 받지도 저장하지도 않아요 (보내와도 무시).
 *  가볍게: 잠금 없이 한 줄만 붙이고, 앱 화면에는 아무 영향 없이 조용히 끝내요. */
function ping_(p) {
  var cb = cbOk_(p.cb);
  if (!cb) return { ok: true };
  var cache = cache_(), day = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd');
  var st = cache ? cache.get('cb:' + cb) : null;   // 등록된 학급인지·학생 전송이 켜져 있는지 (10분 기억)
  if (st === null) {
    var row = findByCb_(cb);
    st = (row > 0 && !isTrue_(usersSheet_().getRange(row, COL.block).getValue()) && srOn_(row)) ? 'on' : 'off';
    if (cache) cache.put('cb:' + cb, st, 600);
  }
  if (st !== 'on') return { ok: true, on: false };
  if (cache) {
    var n = Number(cache.get('pc:' + cb + ':' + day)) || 0;
    if (n >= 300) return { ok: true };                                          // 한 반 하루 300건이 넘으면 조용히 무시
    cache.put('pc:' + cb + ':' + day, String(n + 1), 21600);
  }
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(STU.name), last = sh.getLastRow();
  if (last >= 2 && Number(sh.getRange(2, 1).getValue()) < Number(day)) compactStudent_();   // 맨 위(가장 오래된) 줄이 어제 이전이면 합산
  sh.appendRow([Number(day), cb, '']);
  return { ok: true };
}

/** 오늘 이전의 학생 임시 기록(날짜·반코드, '+1' 한 줄씩)을 일별 탭의 날짜별 학생 수로 합산하고 지워요.
 *  맨 앞에서부터 이어진 '오늘 이전' 줄만 처리해서, 동시에 붙는 오늘 줄과 부딪히지 않아요. */
function compactStudent_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return;   // 다른 요청이 하고 있으면 건너뜀 (다음에 다시 시도)
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(STU.name), last = sh.getLastRow();
    if (last < 2) return;
    var todayNum = Number(Utilities.formatDate(new Date(), TZ, 'yyyyMMdd'));
    var vals = sh.getRange(2, 1, last - 1, 3).getValues(), k = 0;
    while (k < vals.length && Number(vals[k][0]) < todayNum) k++;
    if (!k) return;
    var perDay = {};
    var iso = function (n) { var t = String(n); return t.substring(0, 4) + '-' + t.substring(4, 6) + '-' + t.substring(6, 8); };
    for (var i = 0; i < k; i++) { var d = iso(vals[i][0]); perDay[d] = (perDay[d] || 0) + 1; }
    var daily = ss.getSheetByName(DAILY.name);
    Object.keys(perDay).sort().forEach(function (d) {
      var rowNo = dailyRow_(daily, d, true), c = daily.getRange(rowNo, 3);
      c.setValue((Number(c.getValue()) || 0) + perDay[d]);
    });
    deleteRowsSafe_(sh, 2, k);
  } finally { lock.releaseLock(); }
}
/** 줄 지우기 — 구글 시트는 '고정 줄(머리글)만 남기고 나머지를 전부' 지우는 걸 막아요(오류: 고정되지 않은 행을 모두 삭제할 수는 없습니다).
 *  지울 줄이 탭의 마지막 줄까지 닿으면 빈 줄 하나를 먼저 붙여서 그 오류를 피해요. */
function deleteRowsSafe_(sh, start, count) {
  if (count < 1) return;
  if (start + count - 1 >= sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 1);
  sh.deleteRows(start, count);
}
/** (1회 수동 실행) 위 오류 때문에 합산만 되풀이돼 부풀려진 '일별' 탭 학생 수를 바로잡고 임시 기록을 정리해요.
 *  남아 있는 '오늘 이전' 임시 기록은 아직 한 번도 정상 합산된 적이 없으므로, 날짜별 줄 수로 학생 수를 '덮어써요'(더하지 않아요).
 *  GAS 편집기에서 이 함수를 선택해 ▶ 실행 → 실행 로그에 날짜별 '이전값 → 바로잡은 값'이 나와요. (CLASS BOARD·ACTIVITY CHECK 둘 다) */
function 학생집계바로잡기() {
  var lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet(), log = [];
    var todayNum = Number(Utilities.formatDate(new Date(), TZ, 'yyyyMMdd'));
    var iso = function (n) { var t = String(n); return t.substring(0, 4) + '-' + t.substring(4, 6) + '-' + t.substring(6, 8); };
    [[STU.name, DAILY.name], [STU_ACT.name, APPS.activity.daily]].forEach(function (pair) {
      var sh = ss.getSheetByName(pair[0]), daily = ss.getSheetByName(pair[1]), last = sh ? sh.getLastRow() : 0;
      if (!sh || !daily || last < 2) { log.push('[' + pair[0] + '] 정리할 기록 없음'); return; }
      var vals = sh.getRange(2, 1, last - 1, 3).getValues(), k = 0, perDay = {};
      while (k < vals.length && Number(vals[k][0]) < todayNum) k++;
      if (!k) { log.push('[' + pair[0] + '] 오늘 이전 기록 없음'); return; }
      for (var i = 0; i < k; i++) { var d = iso(vals[i][0]); perDay[d] = (perDay[d] || 0) + 1; }
      Object.keys(perDay).sort().forEach(function (d) {
        var rowNo = dailyRow_(daily, d, true), c = daily.getRange(rowNo, 3);
        log.push('[' + pair[1] + '] ' + d + ' 학생 ' + (Number(c.getValue()) || 0) + ' → ' + perDay[d]);
        c.setValue(perDay[d]);
      });
      deleteRowsSafe_(sh, 2, k);
      log.push('[' + pair[0] + '] 임시 기록 ' + k + '줄 정리');
    });
    Logger.log(log.join('\n'));
  } finally { lock.releaseLock(); }
}

/* ---------- 📝 집계 메모 (아듬샘 전용 · '집계메모' 탭) ----------
 * 집계가 빠졌거나 평소와 달랐던 기간을 적어 두고, 그 기간의 실제 집계와 추정치를 같이 보여줘요. (앱별로 따로 저장 · app 값이 없으면 CLASS BOARD) */
var MEMO = { name: '집계메모', head: ['ID', '앱', '시작일', '끝일', '대상', '종류', '내용', '추정값', '작성일', '수정일'] };
var MEMO_KINDS = ['집계 오류', '행사·방학', '기타'];
var MEMO_TARGETS = ['학생', '선생님', '전체'];
var MEMO_MAX = 100;
function isoOk_(s) { s = String(s || ''); return /^\d{4}-\d{2}-\d{2}$/.test(s) && utcToIso_(isoToUtc_(s)) === s; }   // 2026-13-01 같은 없는 날짜는 거절
function spanDays_(a, b) { return Math.round((isoToUtc_(b) - isoToUtc_(a)) / 86400000) + 1; }
function dailyMap_(key) {   // { 'yyyy-MM-dd': [교사, 학생] }
  var dl = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(APPS[key].daily), m = {}, last = dl ? dl.getLastRow() : 0;
  if (last >= 2) dl.getRange(2, 1, last - 1, 3).getValues().forEach(function (r) {
    var d = dayStr_(r[0]); if (!d) return;
    m[d] = m[d] || [0, 0]; m[d][0] += Number(r[1]) || 0; m[d][1] += Number(r[2]) || 0;
  });
  return m;
}
function memoRows_(key) {
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(MEMO.name), last = sh ? sh.getLastRow() : 0, out = [];
  if (last >= 2) sh.getRange(2, 1, last - 1, MEMO.head.length).getValues().forEach(function (r, i) {
    if (String(r[0]).trim() && (String(r[1]).trim() || 'board') === key) out.push({ row: i + 2, r: r });
  });
  return out;
}
function memoLoop_(from, to, fn) {   // from~to 날짜를 하루씩 (yyyy-MM-dd, 요일 1=월…7=일)
  for (var t = isoToUtc_(from), end = isoToUtc_(to); t <= end; t += 86400000) { var dw = new Date(t).getUTCDay() || 7; fn(utcToIso_(t), dw); }
}
function ownerMemoList_(p) {
  owner_(p);
  var key = appKey_(p), dm = dailyMap_(key), f = function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm') : String(v); };
  var list = memoRows_(key).map(function (x) {
    var r = x.r, from = dayStr_(r[2]), to = dayStr_(r[3]), t = 0, s = 0, days = 0;
    if (isoOk_(from) && isoOk_(to) && from <= to) memoLoop_(from, to, function (d) { days++; if (dm[d]) { t += dm[d][0]; s += dm[d][1]; } });
    var est = String(r[7]).trim();
    return { id: String(r[0]).trim(), from: from, to: to, target: String(r[4]), kind: String(r[5]), text: String(r[6]), est: est === '' ? '' : (Number(est) || 0),
      at: f(r[8]), upd: f(r[9]), days: days, actT: t, actS: s };
  });
  list.sort(function (a, b) { return a.from < b.from ? 1 : a.from > b.from ? -1 : 0; });
  return { ok: true, list: list };
}
function ownerMemoSave_(p) {
  owner_(p);
  var key = appKey_(p), from = String(p.from || '').trim(), to = String(p.to || '').trim();
  if (!isoOk_(from) || !isoOk_(to)) throw new Error('날짜를 확인해 주세요.');
  if (to < from) throw new Error('끝 날짜가 시작 날짜보다 빨라요.');
  if (spanDays_(from, to) > 366) throw new Error('기간은 최대 366일까지예요.');
  var target = kcPick_(p.target, MEMO_TARGETS) || '학생', kind = kcPick_(p.kind, MEMO_KINDS) || '집계 오류';
  var text = cut_(p.text, 300); if (!text) throw new Error('내용을 적어 주세요.');
  var est = String(p.est || '').trim();
  if (est !== '') { var n = Math.round(Number(est)); if (isNaN(n) || n < 0 || n > 9999999) throw new Error('추정 횟수는 0 이상의 숫자로 적어 주세요.'); est = String(n); }
  var mid = String(p.mid || '').replace(/[^A-Za-z0-9_-]/g, '').substring(0, 30);
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(MEMO.name), rows = memoRows_(key), hit = null;
    if (mid) { for (var i = 0; i < rows.length; i++) if (String(rows[i].r[0]).trim() === mid) { hit = rows[i]; break; } if (!hit) throw new Error('수정할 메모를 찾지 못했어요.'); }
    else if (rows.length >= MEMO_MAX) throw new Error('메모는 최대 ' + MEMO_MAX + '개까지예요. 오래된 메모를 지워 주세요.');
    var id = hit ? mid : 'M' + Date.now().toString(36);
    var row = [id, key, from, to, target, kind, text, est, hit ? hit.r[8] : now_(), hit ? now_() : ''];
    var rowNo = hit ? hit.row : sh.getLastRow() + 1;
    if (rowNo > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), rowNo - sh.getMaxRows());
    sh.getRange(rowNo, 1, 1, row.length).setNumberFormat('@').setValues([row]);
    return { ok: true, id: id };
  } finally { lock.releaseLock(); }
}
function ownerMemoDelete_(p) {
  owner_(p);
  var key = appKey_(p), mid = String(p.mid || '').trim();
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var rows = memoRows_(key);
    for (var i = 0; i < rows.length; i++) if (String(rows[i].r[0]).trim() === mid) { deleteRowsSafe_(SpreadsheetApp.getActiveSpreadsheet().getSheetByName(MEMO.name), rows[i].row, 1); return { ok: true }; }
    return { ok: true, already: true };
  } finally { lock.releaseLock(); }
}
/** 정상이던 기간의 하루 평균 × 메모 기간의 일수로 '참고용' 추정치를 계산해요.
 *  학생 = 시작일 전 14일 중 평일(월~금)에 접속이 있던 날의 평균 × 메모 기간의 평일 수 / 선생님 = 시작일 전 14일 중 접속이 있던 날의 평균 × 메모 기간의 일수 / 전체 = 둘의 합 */
function ownerMemoEst_(p) {
  owner_(p);
  var key = appKey_(p), from = String(p.from || '').trim(), to = String(p.to || '').trim();
  if (!isoOk_(from) || !isoOk_(to) || to < from) throw new Error('기간을 확인해 주세요.');
  if (spanDays_(from, to) > 366) throw new Error('기간은 최대 366일까지예요.');
  var target = kcPick_(p.target, MEMO_TARGETS) || '학생', dm = dailyMap_(key);
  var bFrom = utcToIso_(isoToUtc_(from) - 14 * 86400000), bTo = utcToIso_(isoToUtc_(from) - 86400000);
  var one = function (col, weekdayOnly) {
    var sum = 0, cnt = 0, days = 0;
    memoLoop_(bFrom, bTo, function (d, dw) { var v = dm[d] ? dm[d][col] : 0; if (v > 0 && (!weekdayOnly || dw <= 5)) { sum += v; cnt++; } });
    if (!cnt) return null;
    memoLoop_(from, to, function (d, dw) { if (!weekdayOnly || dw <= 5) days++; });
    return { avg: sum / cnt, cnt: cnt, days: days, est: Math.round(sum / cnt * days) };
  };
  var s = target !== '선생님' ? one(1, true) : null, t = target !== '학생' ? one(0, false) : null;
  if ((target !== '선생님' && !s) || (target !== '학생' && !t)) throw new Error('메모 시작일 전 14일에 기준이 될 정상 기록이 없어요. 추정값을 직접 적어 주세요.');
  var est = (s ? s.est : 0) + (t ? t.est : 0), parts = [];
  if (s) parts.push('학생: 평일 하루 평균 ' + Math.round(s.avg * 10) / 10 + '회(' + s.cnt + '일 기준) × 평일 ' + s.days + '일 = 약 ' + s.est + '회');
  if (t) parts.push('선생님: 하루 평균 ' + Math.round(t.avg * 10) / 10 + '회(' + t.cnt + '일 기준) × ' + t.days + '일 = 약 ' + t.est + '회');
  return { ok: true, est: est, note: '기준 ' + bFrom + ' ~ ' + bTo + ' · ' + parts.join(' / ') + ' · 방학·행사는 반영하지 않은 참고값이에요.' };
}

/** 👑 성장 분석: 주간 16칸·월간 12칸의 기간별 숫자와 누적, 재방문 비율·최근 7일 활성 비율. (아듬샘이 카드를 열 때만 계산해요) */
function growthSeries_(ss, type) {
  var isW = type === 'w', sh = ss.getSheetByName(isW ? GROW_W.name : GROW_M.name), len = isW ? 10 : 7, keyOf = isW ? weekKey_ : monthKey_;
  var rows = {}, vis = {}, svis = {}, keys = [];
  var last = sh ? sh.getLastRow() : 0;
  if (last >= 2) sh.getRange(2, 1, last - 1, 4).getValues().forEach(function (r) {
    var k = keyStr_(r[0], len); if (!k) return; rows[k] = { nt: Number(r[1]) || 0, at: Number(r[2]) || 0, ns: Number(r[3]) || 0 }; keys.push(k);
  });
  var dl = ss.getSheetByName(DAILY.name), dn = dl ? dl.getLastRow() : 0;
  if (dn >= 2) dl.getRange(2, 1, dn - 1, 3).getValues().forEach(function (r) {
    var d = dayStr_(r[0]); if (!d) return; var k = keyOf(d); vis[k] = (vis[k] || 0) + (Number(r[1]) || 0); svis[k] = (svis[k] || 0) + (Number(r[2]) || 0); keys.push(k);
  });
  if (!keys.length) return [];
  keys.sort();
  var todayIso = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), curKey = keyOf(todayIso), k = keys[0], out = [], cumT = 0, cumS = 0, guard = 0;
  while (k <= curKey && guard++ < 1000) {
    var x = rows[k] || { nt: 0, at: 0, ns: 0 }; cumT += x.nt; cumS += x.ns;
    out.push({ k: k, nt: x.nt, at: x.at, ns: x.ns, v: vis[k] || 0, sv: svis[k] || 0, cumT: cumT, cumS: cumS, cur: k === curKey });
    k = isW ? utcToIso_(isoToUtc_(k) + 7 * 86400000) : nextMonth_(k);
  }
  return out.slice(isW ? -16 : -12);
}
function ownerGrowth_(p) {
  owner_(p);
  var ss = SpreadsheetApp.getActiveSpreadsheet(), u = usersSheet_(), m = u.getLastRow() - 1;
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), since = utcToIso_(isoToUtc_(today) - 6 * 86400000), usersN = 0, returning = 0, active7 = 0;
  if (m > 0) u.getRange(2, COL.day, m, COL.app - COL.day + 1).getValues().forEach(function (r) {
    var d = dayStr_(r[0]); if (!d) return;
    if (appOfCell_(r[COL.app - COL.day]) !== 'board') return;   // 성장 분석은 CLASS BOARD 사용자만
    usersN++;
    if ((Number(r[1]) || 1) >= 2) returning++;
    if (d >= since) active7++;
  });
  var ds = ss.getSheetByName(STUDEV.name);
  return { ok: true, weeks: growthSeries_(ss, 'w'), months: growthSeries_(ss, 'm'),
    now: { users: usersN, returning: returning, active7: active7, devices: ds ? Math.max(0, ds.getLastRow() - 1) : 0 } };
}

function ownerReview_(p) {
  owner_(p);
  setConf_(APPS[appKey_(p)].confKey, p.on === '1' ? 'ON' : 'OFF');
  return { ok: true };
}

/* ---------- 💬 받은 후기 보기 (아듬샘 전용 · 앱 👑 탭의 '받은 후기') ---------- */
var RV_SHOW = 60;   // 목록에는 최근 60건씩만 보내요 (더 오래된 건 시트에서 봐요)
/** 아듬샘이 마지막으로 확인한 후기 건수 ('설정' 탭의 '후기확인' 칸 · 예: 교사5 학생3) */
function rvSeen_(key) {
  var v = conf_(APPS[key || 'board'].seenKey);
  var t = /교사\s*(\d+)/.exec(v), s = /학생\s*(\d+)/.exec(v);
  return { t: t ? Number(t[1]) : 0, s: s ? Number(s[1]) : 0 };
}
/** 후기 탭에서 최근 RV_SHOW건을 읽어 목록으로 만들어요 (설치ID·반코드·기기 번호는 보내지 않아요) */
function rvList_(sh, spec, head, base, teacher, seen) {
  var total = sh && sh.getLastRow() >= 2 ? sh.getLastRow() - 1 : 0, items = [];
  if (!total) return { total: 0, items: items };
  var n = Math.min(total, RV_SHOW), from = total - n + 2, nc = spec.chips.length, nl = spec.lows.length;
  var o0 = base + nc, l0 = o0 + 1, lo0 = l0 + nl;
  var f = function (v) { return v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd HH:mm') : String(v); };
  sh.getRange(from, 1, n, head.length).getValues().forEach(function (r, k) {
    var pick = function (off, len, list) { var o = []; for (var i = 0; i < len; i++) if (String(r[off + i]).trim() === 'O') o.push(list[i]); return o; };
    items.push({
      n: from - 1 + k,                                   // 몇 번째 후기인지 (1부터)
      nw: from - 1 + k > seen,                           // 아듬샘이 아직 안 본 후기
      t: f(r[0]), rate: Number(r[base - 1]) || 0,
      name: teacher ? String(r[2]) : '', school: String(r[teacher ? 4 : 2]), cls: String(r[teacher ? 5 : 3]),
      chips: pick(base, nc, spec.chips), other: String(r[o0]),
      lows: pick(l0, nl, spec.lows), lowOther: String(r[lo0]),
      one: String(r[lo0 + 1]), kind: String(r[lo0 + 2]), imp: String(r[lo0 + 3]), consent: String(r[lo0 + 4])
    });
  });
  items.reverse();   // 최신 후기가 위로
  return { total: total, items: items };
}
/** peek=1 → 건수만(앱을 열 때 '새 후기' 배지용) · mark=1 → 목록을 보내고 '여기까지 확인함'으로 기록 */
function ownerReviews_(p) {
  owner_(p);
  var key = appKey_(p), app = APPS[key];
  var ss = SpreadsheetApp.getActiveSpreadsheet(), seen = rvSeen_(key);
  var tSh = ss.getSheetByName(app.review.name), sSh = key === 'board' ? ss.getSheetByName(SREVIEW.name) : null;
  if (key === 'activity') sSh = ss.getSheetByName(SREVIEW_ACTIVITY.name);   // ACTIVITY CHECK 학생 후기 탭
  if (p.peek === '1') {
    return { ok: true, tTotal: tSh && tSh.getLastRow() >= 2 ? tSh.getLastRow() - 1 : 0, sTotal: sSh && sSh.getLastRow() >= 2 ? sSh.getLastRow() - 1 : 0, seenT: seen.t, seenS: seen.s };
  }
  var t = rvList_(tSh, app.review, app.head, 7, true, seen.t), s = rvList_(sSh, SREVIEW, SREVIEW_HEAD, 5, false, seen.s);
  if (key === 'activity') s = rvList_(sSh, SREVIEW_ACTIVITY, SREVIEW_ACTIVITY_HEAD, 5, false, seen.s);
  if (p.mark === '1') setConf_(app.seenKey, '교사' + t.total + ' 학생' + s.total);
  return { ok: true, t: t.items, s: s.items, tTotal: t.total, sTotal: s.total, seenT: seen.t, seenS: seen.s, shown: RV_SHOW };
}

/* ---------- 💬 후기·개선점 받기 ---------- */
function cut_(v, n) {
  var t = String(v || '').replace(/[\r\n]+/g, ' ').trim().substring(0, n);
  return /^[=+\-@]/.test(t) ? "'" + t : t;   // 시트에서 수식으로 실행되지 않게
}
function review_(p) {
  var key = appKey_(p), app = APPS[key], spec = app.review;
  if (!reviewOn_(key)) throw new Error('후기 받기가 마감되었어요. 참여해 주셔서 감사합니다 🙏');
  var id = String(p.id || '').trim();
  if (!id) throw new Error('설치 ID가 없어요.');
  var rate = Math.round(Number(p.rate) || 0); if (rate < 1 || rate > 5) rate = 0;
  var imp = cut_(p.imp, 400), one = cut_(p.one, key === 'activity' ? 300 : 200), other = cut_(p.other, 30);   // ACTIVITY CHECK만 한줄후기 300자
  if (!rate && !imp) throw new Error('별점을 누르거나 개선점을 적어 주세요.');
  var kind = spec.kinds.indexOf(String(p.ik || '')) >= 0 ? String(p.ik) : '';
  var picked = String(p.c || '').split(',');
  var low = rate >= 1 && rate <= 3;   // 아쉬웠던 점은 별점 3점 이하일 때만 받아요
  var lowPicked = String(p.lc || '').split(','), lowOther = low ? cut_(p.lo, 30) : '';
  var consent = CONSENT[String(p.ok || '')] || '사용 불가';
  var name, school, cls, row = findRow_(id);
  if (row > 0) {   // 이름·학교·학급은 앱이 보낸 값이 아니라 등록부에 있는 값을 써요
    var r = usersSheet_().getRange(row, 1, 1, USERS.headers.length).getValues()[0];
    name = String(r[COL.name - 1]); school = String(r[COL.school - 1]); cls = String(r[COL.cls - 1]);
  } else if (isOwnerId_(id)) { name = '관리자'; school = ''; cls = ''; }
  else throw new Error('등록된 선생님만 후기를 남길 수 있어요.');
  var vals = [now_(), app.name, name, '교사', school, cls, rate || ''];
  for (var i = 0; i < spec.chips.length; i++) vals.push(picked.indexOf(String(i)) >= 0 ? 'O' : '');
  vals.push(other);
  for (var j = 0; j < spec.lows.length; j++) vals.push(low && lowPicked.indexOf(String(j)) >= 0 ? 'O' : '');
  vals = vals.concat([lowOther, one, kind, imp, consent, id]);
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { SpreadsheetApp.getActiveSpreadsheet().getSheetByName(spec.name).appendRow(vals); }
  finally { lock.releaseLock(); }
  return { ok: true };
}

function register_(p) {
  var id = String(p.id || '').trim().substring(0, 80), appName = APPS[appKey_(p)].name;
  var name = cut_(p.name, 20), school = cut_(p.school, 30), cls = cut_(p.cls, 20);   // 길이 제한 + 시트 수식 방지
  if (!id || !name || !school) throw new Error('이름과 학교를 입력해 주세요.');
  var isPre = id.indexOf('pre-') === 0;   // 시트 연결 전 사전 등록
  var agreed = String(p.agree || '') === '1';
  if (!isPre) migrate_(id, p.old);
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = usersSheet_();
    var row = findRow_(id);
    if (row < 0) {
      if (!agreed) throw new Error('개인정보 수집·이용에 동의해 주세요.');
      sh.appendRow([id, now_(), name, school, cls, now_(), false, false, '', isPre ? '미연결' : '연결됨', '', '', now_(), '', '', appName]);
      row = sh.getLastRow();
      sh.getRange(row, COL.ok, 1, 2).insertCheckboxes();
    } else {
      sh.getRange(row, COL.name, 1, 3).setValues([[name, school, cls]]);
      if (agreed && !String(sh.getRange(row, COL.agree).getValue()).trim()) sh.getRange(row, COL.agree).setValue(now_());
    }
  } finally { lock.releaseLock(); }
  if (p.cb) saveCb_(id, p.cb);
  return { ok: true, status: isPre ? 'pre' : status_(id) };
}

/* ---------- 📊 ACTIVITY CHECK 학생 이용 수 (이름·학번·기록 없이 '학급 코드 + 1'만) ---------- */
/** 이 반(코드)이 학생 집계를 받는 반인지: ACTIVITY CHECK 사용자 · 차단 아님 · 초·중학교 아님 · 학생익명전송 OFF 아님 */
function actEligible_(cb) {
  cb = cbOk_(cb); if (!cb) return false;
  var cache = cache_(), ck = 'acb:' + cb, st = cache ? cache.get(ck) : null;
  if (st === null) {
    var row = findByCb_(cb), ok = false;
    if (row > 0) {
      var sh = usersSheet_();
      ok = appOfCell_(sh.getRange(row, COL.app).getValue()) === 'activity' && !isTrue_(sh.getRange(row, COL.block).getValue()) && srOn_(row);
    }
    st = ok ? 'on' : 'off';
    if (cache) cache.put(ck, st, 600);
  }
  return st === 'on';
}
function actConf_(p) { return { ok: true, on: actEligible_(p.cb) }; }
/** 학생 앱이 후기 창을 열 때 '지금 받는 중인지' 확인 (학생 집계 대상 반 + 후기 받기 ON) */
function actRvConf_(p) { return { ok: true, on: reviewOn_('activity') && actEligible_(p.cb) }; }
/** 학생 후기 (이름·학번 없이, 학생이 동의 체크한 뒤 전송) */
function actReview_(p) {
  if (!reviewOn_('activity')) throw new Error('후기 받기가 마감되었어요. 참여해 주셔서 감사합니다 🙏');
  var cb = cbOk_(p.cb);
  if (!cb || !actEligible_(cb)) throw new Error('이 학급은 지금 후기를 받지 않아요.');
  var row = findByCb_(cb), r = usersSheet_().getRange(row, 1, 1, USERS.headers.length).getValues()[0];
  var dv = String(p.dv || '').replace(/[^a-zA-Z0-9]/g, '').substring(0, 16);
  if (dv.length < 6) throw new Error('이 기기를 확인하지 못했어요. 새로고침한 뒤 다시 시도해 주세요.');
  var rate = Math.round(Number(p.rate) || 0); if (rate < 1 || rate > 5) rate = 0;
  var imp = cut_(p.imp, 300), one = cut_(p.one, 300), other = cut_(p.other, 30);
  if (!rate && !imp) throw new Error('별점을 누르거나 개선점을 적어 주세요.');
  var spec = SREVIEW_ACTIVITY, head = SREVIEW_ACTIVITY_HEAD;
  var kind = spec.kinds.indexOf(String(p.ik || '')) >= 0 ? String(p.ik) : '';
  var picked = String(p.c || '').split(','), low = rate >= 1 && rate <= 3;
  var lowPicked = String(p.lc || '').split(','), lowOther = low ? cut_(p.lo, 30) : '';
  var consent = SCONSENT[String(p.ok || '')] || '사용 불가';
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(spec.name);
  var cbCol = head.indexOf('반코드') + 1, dvCol = head.indexOf('기기') + 1;
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'), last = sh.getLastRow();
  if (last >= 2) {   // 같은 기기가 하루에 여러 번, 한 반에서 하루에 너무 많이 보내는 것을 막아요 (최근 300줄만 확인)
    var from = Math.max(2, last - 299), n = last - from + 1;
    var days = sh.getRange(from, 1, n, 1).getValues(), cbs = sh.getRange(from, cbCol, n, 1).getValues(), dvs = sh.getRange(from, dvCol, n, 1).getValues(), same = 0;
    for (var i = 0; i < n; i++) {
      if (dayStr_(days[i][0]) !== today) continue;
      if (String(dvs[i][0]) === dv) throw new Error('오늘은 이미 후기를 남겼어요. 내일 또 남겨 주세요 😊');
      if (String(cbs[i][0]) === cb) same++;
    }
    if (same >= 100) throw new Error('오늘 접수가 많아서 잠시 후에 다시 시도해 주세요.');
  }
  var vals = [now_(), spec.app, String(r[COL.school - 1]), String(r[COL.cls - 1]), rate || ''];
  for (var a = 0; a < spec.chips.length; a++) vals.push(picked.indexOf(String(a)) >= 0 ? 'O' : '');
  vals.push(other);
  for (var b = 0; b < spec.lows.length; b++) vals.push(low && lowPicked.indexOf(String(b)) >= 0 ? 'O' : '');
  vals = vals.concat([lowOther, one, kind, imp, consent, cb, dv]);
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { sh.appendRow(vals); } finally { lock.releaseLock(); }
  return { ok: true };
}
/** 학생 앱이 기기당 하루 한 번 보내는 '열었어요 +1'. 기기 번호는 받지도 저장하지도 않아요. */
function actPing_(p) {
  var cb = cbOk_(p.cb);
  if (!cb) return { ok: true };
  if (!actEligible_(cb)) return { ok: true, on: false };
  var cache = cache_(), day = Utilities.formatDate(new Date(), TZ, 'yyyyMMdd');
  if (cache) {
    var n = Number(cache.get('apc:' + cb + ':' + day)) || 0;
    if (n >= 300) return { ok: true };   // 한 반 하루 300건이 넘으면 조용히 무시
    cache.put('apc:' + cb + ':' + day, String(n + 1), 21600);
  }
  var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(STU_ACT.name), last = sh.getLastRow();
  if (last >= 2 && Number(sh.getRange(2, 1).getValue()) < Number(day)) actCompact_();
  sh.appendRow([Number(day), cb, '']);
  return { ok: true };
}
/** 어제까지의 학생 임시 기록을 '일별_활동점검' 탭 학생 열(3열)로 합산하고 지워요 */
function actCompact_() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(3000)) return;
  try {
    var ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(STU_ACT.name), last = sh.getLastRow();
    if (last < 2) return;
    var todayNum = Number(Utilities.formatDate(new Date(), TZ, 'yyyyMMdd'));
    var vals = sh.getRange(2, 1, last - 1, 3).getValues(), k = 0;
    while (k < vals.length && Number(vals[k][0]) < todayNum) k++;
    if (!k) return;
    var perDay = {};
    var iso = function (n) { var t = String(n); return t.substring(0, 4) + '-' + t.substring(4, 6) + '-' + t.substring(6, 8); };
    for (var i = 0; i < k; i++) { var d = iso(vals[i][0]); perDay[d] = (perDay[d] || 0) + 1; }
    var daily = ss.getSheetByName(APPS.activity.daily);
    Object.keys(perDay).sort().forEach(function (d) {
      var rowNo = dailyRow_(daily, d, true), c = daily.getRange(rowNo, 3);
      c.setValue((Number(c.getValue()) || 0) + perDay[d]);
    });
    deleteRowsSafe_(sh, 2, k);
  } finally { lock.releaseLock(); }
}
/** 👑 아듬샘 전용: ACTIVITY CHECK 학생 접속 (오늘 · 누적 · 최근 14일) */
function ownerStu_(p) {
  owner_(p);
  actCompact_();
  var ss = SpreadsheetApp.getActiveSpreadsheet(), daily = ss.getSheetByName(APPS.activity.daily), tmp = ss.getSheetByName(STU_ACT.name);
  var byD = {}, total = 0;
  var dl = daily ? daily.getLastRow() : 0;
  if (dl >= 2) daily.getRange(2, 1, dl - 1, 3).getValues().forEach(function (r) { var d = dayStr_(r[0]), n = Number(r[2]) || 0; if (d) { byD[d] = (byD[d] || 0) + n; total += n; } });
  var todayNum = Number(Utilities.formatDate(new Date(), TZ, 'yyyyMMdd')), tn = 0, tl = tmp ? tmp.getLastRow() : 0;
  if (tl >= 2) tmp.getRange(2, 1, tl - 1, 1).getValues().forEach(function (r) { if (Number(r[0]) === todayNum) tn++; });
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  byD[today] = (byD[today] || 0) + tn; total += tn;
  var days = [];
  for (var i = 13; i >= 0; i--) {
    var d2 = Utilities.formatDate(new Date(Date.now() - i * 86400000), TZ, 'yyyy-MM-dd');
    days.push({ d: d2.substring(5), s: byD[d2] || 0 });
  }
  return { ok: true, today: tn, visits: total, days: days };
}

/* ---------- 🚨 KCSAT 감독 호출 보드 (사용자 등록 추가 칸 · 사용 규모) ----------
 * 기존 앱의 register/ownerList는 그대로 두고, app=kcsat 일 때만 아래 함수로 와요. */
function kcPick_(v, list) { v = String(v || '').trim(); return list.indexOf(v) >= 0 ? v : ''; }
/* ---------- ACTIVITY CHECK 사용자 등록 (구분·지역·학교급·사용목적 칸) ----------
 * 기존 register_ 는 그대로 두고, app=activity 일 때만 이 함수로 와서 register_ 를 부른 뒤 추가 칸을 채워요. */
function registerActivity_(p) {
  var kind = kcPick_(p.kind, ACT_KINDS) || '교사';   // 예전 앱(구분 없이 보냄)은 교사로 봐요
  var purpose = kcPick_(p.purpose, ACT_PURPOSES[kind]);
  var region = kcPick_(p.region, KC_REGIONS), level = kcPick_(p.level, KC_LEVELS);
  var oldClient = !p.kind && !p.purpose;   // 구분·목적을 안 보내는 예전 관리자 화면도 등록은 되게 해요
  if (!oldClient) {
    if (!purpose) throw new Error('사용 목적을 선택해 주세요.');
    if (kind !== '기타' && (!region || !level)) throw new Error('지역과 학교급을 선택해 주세요.');
  }
  var q = {}; for (var k in p) q[k] = p[k];
  if (!oldClient) q.school = (kind === '기타') ? '(기타)' : (region + ' · ' + level);   // 기존 '학교' 칸 형식('서울 · 고등학교')과 같게
  q.cls = '';
  var res = register_(q);
  var id = String(p.id || '').trim().substring(0, 80), row = findRow_(id);
  if (row > 0 && !oldClient) {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try { usersSheet_().getRange(row, COL.kind, 1, 4).setValues([[kind, region, level, purpose]]); }
    finally { lock.releaseLock(); }
  }
  return res;
}
function registerKcsat_(p) {
  var kind = kcPick_(p.kind, KC_KINDS), region = kcPick_(p.region, KC_REGIONS), level = kcPick_(p.level, KC_LEVELS), purpose = kcPick_(p.purpose, KC_PURPOSES);
  if (!kind) throw new Error('구분을 선택해 주세요.');
  if (!purpose) throw new Error('사용 목적을 선택해 주세요.');
  if (kind === '교사' && (!region || !level)) throw new Error('지역과 학교급을 선택해 주세요.');
  var q = {}; for (var k in p) q[k] = p[k];
  q.school = (region || level) ? ((region + ' ' + level).replace(/^\s+|\s+$/g, '')) : '(기타)';   // 기존 '학교' 칸에는 '서울 고등학교' 처럼 적어요
  q.cls = '';
  var res = register_(q);
  var id = String(p.id || '').trim().substring(0, 80), row = findRow_(id);
  if (row > 0) {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sh = usersSheet_();
      sh.getRange(row, COL.kind, 1, 4).setValues([[kind, region, level, purpose]]);
      var from = String(p.from || '').replace(/[^A-Za-z0-9_-]/g, '').substring(0, 12);
      if (from && !String(sh.getRange(row, COL.from).getValue()).trim()) sh.getRange(row, COL.from).setValue(from);   // 처음 들어온 경로만 기록
    } finally { lock.releaseLock(); }
  }
  return res;
}
/** 앱이 하루 한 번쯤 보내는 '숫자' (오늘 호출 건수·대기실 수). 같은 날·같은 설치ID는 한 줄에 덮어써요. */
function kcsatStat_(p) {
  var id = String(p.id || '').trim();
  if (!id || (findRow_(id) < 0 && !isOwnerId_(id))) return { ok: true };   // 등록 안 된 곳의 숫자는 조용히 무시
  var calls = Math.max(0, Math.min(9999, Math.round(Number(p.calls) || 0))), rooms = Math.max(0, Math.min(99, Math.round(Number(p.rooms) || 0)));
  if (!calls && !rooms) return { ok: true };
  var today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(KC_USE.name), last = sh.getLastRow(), hit = -1;
    if (last >= 2) {
      var from = Math.max(2, last - 299), v = sh.getRange(from, 1, last - from + 1, 2).getValues();
      for (var i = v.length - 1; i >= 0; i--) if (dayStr_(v[i][0]) === today && String(v[i][1]).trim() === id) { hit = from + i; break; }
    }
    if (hit < 0) {
      sh.appendRow([today, id, calls, rooms]);
      sh.getRange(sh.getLastRow(), 1).setNumberFormat('@').setValue(today);
    } else {
      var cur = sh.getRange(hit, 3, 1, 2).getValues()[0];
      sh.getRange(hit, 3, 1, 2).setValues([[Math.max(Number(cur[0]) || 0, calls), Math.max(Number(cur[1]) || 0, rooms)]]);   // 줄어드는 쪽으로는 안 바꿔요
    }
  } finally { lock.releaseLock(); }
  return { ok: true };
}
/** 👑 KCSAT 사용자 목록: 기존 ownerList_ 결과에 구분·지역·학교급·사용목적·소개자 + 사용 규모를 덧붙여요 */
function ownerListKcsat_(p) {
  var res = ownerList_(p), sh = usersSheet_(), last = sh.getLastRow(), ex = {}, byPrefix = {};
  if (last >= 2) sh.getRange(2, 1, last - 1, USERS.headers.length).getValues().forEach(function (r) {
    var id = String(r[0]).trim(); if (!id) return;
    ex[id] = { kind: String(r[COL.kind - 1]), region: String(r[COL.region - 1]), level: String(r[COL.level - 1]), purpose: String(r[COL.purpose - 1]), from: String(r[COL.from - 1]).trim() };
    byPrefix[id.replace(/[^A-Za-z0-9]/g, '').substring(0, 8)] = String(r[COL.name - 1]);
  });
  var refCount = {};
  res.users.forEach(function (u) {
    var e = ex[u.id] || {}; u.kind = e.kind || ''; u.region = e.region || ''; u.level = e.level || ''; u.purpose = e.purpose || '';
    u.from = e.from || ''; u.fromName = e.from ? (byPrefix[e.from.substring(0, 8)] || '') : '';
    if (u.from) refCount[u.from] = (refCount[u.from] || 0) + 1;
  });
  res.users.forEach(function (u) { u.refs = refCount[String(u.id).replace(/[^A-Za-z0-9]/g, '').substring(0, 8)] || 0; });   // 이 분이 소개해서 들어온 사람 수
  var us = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(KC_USE.name), ul = us ? us.getLastRow() : 0, byDay = {}, total = 0, usedIds = {};
  if (ul >= 2) us.getRange(2, 1, ul - 1, 4).getValues().forEach(function (r) {
    var d = dayStr_(r[0]), c = Number(r[2]) || 0; if (!d) return;
    byDay[d] = (byDay[d] || 0) + c; total += c; if (c) usedIds[String(r[1]).trim()] = 1;
  });
  var days = [];
  for (var i = 13; i >= 0; i--) { var d2 = Utilities.formatDate(new Date(Date.now() - i * 86400000), TZ, 'yyyy-MM-dd'); days.push({ d: d2.substring(5), n: byDay[d2] || 0 }); }
  res.usage = { calls: total, schools: Object.keys(usedIds).length, days: days };
  return res;
}

/* ---------- 학년부 기획 상장 메이커(awards) 사용자 등록 · 운영자 목록 ----------
 * 기존 register_ 는 그대로 두고, app=awards 일 때만 이 함수로 와요. 사용목적은 여러 개를 쉼표로 받아요. */
function awPurposes_(v) {
  var out = [];
  String(v || '').split(/\s*,\s*/).forEach(function (x) { x = x.trim(); if (AW_PURPOSES.indexOf(x) >= 0 && out.indexOf(x) < 0) out.push(x); });
  return out.join(', ');
}
function registerAwards_(p) {
  var kind = kcPick_(p.kind, KC_KINDS), region = kcPick_(p.region, KC_REGIONS), level = kcPick_(p.level, KC_LEVELS), purpose = awPurposes_(p.purpose);
  if (!kind) throw new Error('구분을 선택해 주세요.');
  if (!purpose) throw new Error('사용 목적을 선택해 주세요.');
  if (kind === '교사' && (!region || !level)) throw new Error('지역과 학교급을 선택해 주세요.');
  var q = {}; for (var k in p) q[k] = p[k];
  q.school = (region || level) ? ((region + ' ' + level).replace(/^\s+|\s+$/g, '')) : '(기타)';
  q.cls = '';
  var res = register_(q);
  var id = String(p.id || '').trim().substring(0, 80), row = findRow_(id);
  if (row > 0) {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      var sh = usersSheet_();
      sh.getRange(row, COL.kind, 1, 4).setValues([[kind, region, level, purpose]]);
      var from = String(p.from || '').replace(/[^A-Za-z0-9_-]/g, '').substring(0, 12);
      if (from && !String(sh.getRange(row, COL.from).getValue()).trim()) sh.getRange(row, COL.from).setValue(from);
    } finally { lock.releaseLock(); }
  }
  return res;
}
function ownerListAwards_(p) {
  var res = ownerList_(p), sh = usersSheet_(), last = sh.getLastRow(), ex = {}, byPrefix = {};
  if (last >= 2) sh.getRange(2, 1, last - 1, USERS.headers.length).getValues().forEach(function (r) {
    var id = String(r[0]).trim(); if (!id) return;
    ex[id] = { kind: String(r[COL.kind - 1]), region: String(r[COL.region - 1]), level: String(r[COL.level - 1]), purpose: String(r[COL.purpose - 1]), from: String(r[COL.from - 1]).trim() };
    byPrefix[id.replace(/[^A-Za-z0-9]/g, '').substring(0, 8)] = String(r[COL.name - 1]);
  });
  var refCount = {};
  res.users.forEach(function (u) {
    var e = ex[u.id] || {}; u.kind = e.kind || ''; u.region = e.region || ''; u.level = e.level || ''; u.purpose = e.purpose || '';
    u.from = e.from || ''; u.fromName = e.from ? (byPrefix[e.from.substring(0, 8)] || '') : '';
    if (u.from) refCount[u.from] = (refCount[u.from] || 0) + 1;
  });
  res.users.forEach(function (u) { u.refs = refCount[String(u.id).replace(/[^A-Za-z0-9]/g, '').substring(0, 8)] || 0; });
  return res;
}

/* ---------- 🏝️ 섬탈출원정대(island) 전용 ----------
 * 섬탈출 앱은 등록부로 보내는 칸 이름이 다른 앱과 달라요 (pre·uid·role·iid·stars·good…).
 * 기존 함수(register_·check_·status_·ownerList_·ownerReview_)는 그대로 두고, 여기서 칸 이름만 바꿔서 넘겨요.
 *  register : 선생님 등록 (pre- 임시 ID) · link : 시트 연결 뒤 pre- → 설치ID 합치기 · visit : 하루 1번 접속 기록
 *  review / improve : 후기·개선점 (role=teacher|student) · islRvOn : 지금 후기를 받는지 · islOwner : 👑 이용현황·후기 건수 */
var ISL_ACT = { register: islRegister_, link: islLink_, visit: islVisit_, review: islReview_, improve: islImprove_, islRvOn: islRvOn_, islOwner: islOwner_ };
function islKnown_(id) { id = String(id || '').trim(); return !!id && (findRow_(id) > 0 || isOwnerId_(id)); }
function islRegister_(p) {
  var kind = kcPick_(p.role, ISL_KINDS), region = kcPick_(p.region, KC_REGIONS), level = kcPick_(p.level, KC_LEVELS);
  var purpose = kind ? kcPick_(p.purpose, ISL_PURPOSES[kind]) : '';
  if (!kind) throw new Error('구분을 선택해 주세요.');
  if (!purpose) throw new Error('사용 목적을 선택해 주세요.');
  if (kind === '교사' && (!region || !level)) throw new Error('지역과 학교급을 선택해 주세요.');
  var id = String(p.pre || '').trim().substring(0, 80);
  if (id.indexOf('pre-') !== 0) throw new Error('등록 번호가 올바르지 않아요.');
  var res = register_({ app: 'island', id: id, name: p.uid, school: (region || level) ? ((region + ' ' + level).replace(/^\s+|\s+$/g, '')) : '(기타)', cls: '', agree: String(p.consent || '') === '1' ? '1' : '' });
  var row = findRow_(id);
  if (row > 0) {
    var lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try { usersSheet_().getRange(row, COL.kind, 1, 4).setValues([[kind, region, level, purpose]]); }
    finally { lock.releaseLock(); }
  }
  return res;
}
function islLink_(p) {
  var id = String(p.iid || '').trim();
  if (!id || id.indexOf('pre-') === 0) return { ok: false, error: '설치 ID가 없어요.' };
  return check_({ app: 'island', id: id, old: p.pre });   // pre- 줄을 설치ID로 바꿔 끼우고, 오늘 접속도 기록
}
function islVisit_(p) {
  var id = String(p.iid || '').trim();
  if (!id || id.indexOf('pre-') === 0 || !islKnown_(id)) return { ok: true };   // 등록 안 된 곳은 조용히 무시
  return { ok: true, status: status_(id) };   // 하루 1번만 사용자 탭·일별_섬탈출·접속일지에 기록
}
function islRvOn_(p) { return { ok: true, on: reviewOn_('island') && islKnown_(p.iid) }; }
function islRow_(p, rate, chips, other, lows, one, kind, imp) {
  if (!reviewOn_('island')) throw new Error('후기 받기가 마감되었어요. 참여해 주셔서 감사합니다 🙏');
  var id = String(p.iid || '').trim(), stu = String(p.role || '') === 'student', row = findRow_(id);
  if (!islKnown_(id)) throw new Error(stu ? '이 반은 아직 후기를 받을 수 없어요.' : '등록된 선생님만 후기를 남길 수 있어요.');
  var r = row > 0 ? usersSheet_().getRange(row, 1, 1, USERS.headers.length).getValues()[0] : null;
  var name = r ? String(r[COL.name - 1]) : '관리자', school = r ? String(r[COL.school - 1]) : '', cls = r ? String(r[COL.cls - 1]) : '';
  var spec = stu ? SREVIEW_ISLAND : REVIEW_ISLAND, U = ISL_USE[stu ? 'student' : 'teacher'];
  var use = U.opts.indexOf(String(p.use || '')) >= 0 ? String(p.use) : U.def;
  var low = rate >= 1 && rate <= 3;   // 아쉬운 점은 별점 3점 이하일 때만
  var vals = stu ? [now_(), spec.app, school, cls, rate || ''] : [now_(), spec.app, name, r ? (String(r[COL.kind - 1]) || '교사') : '교사', school, cls, rate || ''];
  spec.chips.forEach(function (c) { vals.push(chips.indexOf(c) >= 0 ? 'O' : ''); });
  vals.push(other);
  spec.lows.forEach(function (c) { vals.push(low && lows.indexOf(c) >= 0 ? 'O' : ''); });
  vals = vals.concat(['', one, kind, imp, use, id]);
  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { SpreadsheetApp.getActiveSpreadsheet().getSheetByName(spec.name).appendRow(vals); }
  finally { lock.releaseLock(); }
  return { ok: true };
}
function islList_(v) { try { var a = JSON.parse(String(v || '[]')); return Array.isArray(a) ? a.map(String) : []; } catch (e) { return []; } }
function islReview_(p) {
  var rate = Math.round(Number(p.stars) || 0);
  if (rate < 1 || rate > 5) throw new Error('별점을 먼저 눌러 주세요.');
  return islRow_(p, rate, islList_(p.good), cut_(p.other, 30), islList_(p.bad), cut_(p.line, 100), '', '');
}
function islImprove_(p) {
  var kind = REVIEW_ISLAND.kinds.indexOf(String(p.kind || '')) >= 0 ? String(p.kind) : '', imp = cut_(p.text, 300);
  if (!kind || !imp) throw new Error('종류를 고르고 내용을 적어 주세요.');
  return islRow_(p, 0, [], '', [], '', kind, imp);
}
/** 👑 아듬샘 전용: 기존 ownerList_(이용현황·선생님 후기 건수) + 학생 후기·개선점 건수 */
function islOwner_(p) {
  var res = ownerList_({ app: 'island', id: p.id }), sh = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(SREVIEW_ISLAND.name);
  var n = sh && sh.getLastRow() >= 2 ? sh.getLastRow() - 1 : 0, imp = 0, ic = SREVIEW_ISLAND_HEAD.indexOf('개선점') + 1;
  if (n) sh.getRange(2, ic, n, 1).getValues().forEach(function (r) { if (String(r[0]).trim()) imp++; });
  res.review.sreviews = n - imp; res.review.simproves = imp;
  var ti = res.review.improves; res.review.reviews = res.review.reviews - ti;   // 후기 = 별점 남긴 줄, 개선점 = 개선점만 적은 줄
  return res;
}

/* ---------- 🗺️ 예비고1 수학 개념 지도(prehigh) 전용 ----------
 * 학생이 많이 쓰는 공개 앱이라 '접속 폭주'를 먼저 생각했어요 (CLAUDE.md 2-2).
 *  - 잠금은 3초만 기다리고, 못 잡으면 { busy: true } 로 돌려보내요 → 앱이 기기에 모아 뒀다가 나중에 다시 보내요.
 *  - 오늘 이미 기록한 기기·스위치 값은 CacheService에 잠깐 기억해서 시트를 다시 읽지 않아요.
 *  - 긴급 스위치: 설정 탭 '접속기록_prehigh' = OFF 면 등록·접속 기록을 받지 않아요 (앱 학습 기능은 그대로).
 *  register : 등록(처음·수정) · visit : 하루 1번 접속 · review / improve : 후기·개선점 · phOwner / phSwitch : 👑 이용현황·스위치
 *  기존 공용 함수(register_·logVisit_·review_)는 그대로 두고, 여기서만 따로 받아요. */
var PH_ACT = { register: phRegister_, visit: phVisit_, review: phReview_, improve: phImprove_, phOwner: phOwner_, phSwitch: phSwitch_ };
PH_ACT.phLogin = phLogin_;   // 👑 관리자 모드 비밀번호 로그인 (2026-12-13 추가)
/** 👑 관리자 모드 로그인: 설정 탭 '관리자비번_prehigh' 칸과 맞으면 이 기기 번호를 관리자설치ID에 이어 적고 이용 현황을 돌려줘요.
 *  비밀번호는 시트에만 있고 앱·저장소에는 없어요. 틀리면 기기마다 10분에 5번까지. 칸이 비어 있으면 아무도 못 들어와요. */
var PH_PW = '관리자비번_prehigh';
function phLogin_(p) {
  var id = phId_(p.id); if (!id) throw new Error('기기 번호가 올바르지 않아요.');
  if (isOwnerId_(id)) return phOwner_({ id: id });
  var cache = cache_(), ck = 'phpw:' + id, n = cache ? Number(cache.get(ck) || 0) : 0;
  if (n >= 5) throw new Error('비밀번호를 여러 번 틀렸어요. 10분 뒤에 다시 해 주세요.');
  var pw = conf_(PH_PW);
  if (!pw) throw new Error("등록부 설정 탭의 '" + PH_PW + "' 칸에 비밀번호를 먼저 적어 주세요.");
  if (String(p.pw || '') !== pw) { if (cache) cache.put(ck, String(n + 1), 600); throw new Error('비밀번호가 맞지 않아요.'); }
  var lock = phLock_(); if (!lock) return { busy: true };
  try { if (!isOwnerId_(id)) setConf_('관리자설치ID', ownerIds_().concat([id]).join(',')); } finally { lock.releaseLock(); }
  if (cache) cache.remove(ck);
  return phOwner_({ id: id });
}
var PH_LOG = '접속기록_prehigh';
function phConf_(key) {   // 설정 값을 60초 동안 캐시 (요청마다 설정 탭을 읽지 않게)
  var cache = cache_(), ck = 'phc:' + key, v = cache ? cache.get(ck) : null;
  if (v === null) { v = conf_(key) || 'ON'; if (cache) cache.put(ck, v, 60); }
  return String(v).toUpperCase() !== 'OFF';
}
function phSw_() { return { log: phConf_(PH_LOG), rv: phConf_(APPS.prehigh.confKey) }; }
function phId_(v) { var id = String(v || '').trim().substring(0, 40); return /^ph-[A-Za-z0-9]{6,}$/.test(id) ? id : ''; }
function phLock_() { var lock = LockService.getScriptLock(); return lock.tryLock(3000) ? lock : null; }
function phToday_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }
/** 하루 첫 접속 기록: 사용자 탭(마지막접속일·접속일수·마지막사용) + 일별_개념지도(학생은 학생 열, 교사·기타는 교사 열) + 접속일지 (잠금 안에서 불러요) */
function phLogDay_(sh, row, id) {
  var today = phToday_(), r = sh.getRange(row, 1, 1, USERS.headers.length).getValues()[0], prev = dayStr_(r[COL.day - 1]);
  if (prev === today) return;
  var days = (Number(r[COL.days - 1]) || (prev ? 1 : 0)) + 1;
  sh.getRange(row, COL.last).setValue(now_());
  sh.getRange(row, COL.day).setNumberFormat('@').setValue(today);
  sh.getRange(row, COL.days).setValue(days);
  bumpDaily_(today, String(r[COL.kind - 1]) === '학생' ? 3 : 2, 'prehigh');
  var lg = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(LOG.name);
  lg.appendRow([today, APPS.prehigh.name, id, String(r[COL.name - 1]), String(r[COL.school - 1])]);
  lg.getRange(lg.getLastRow(), 1).setNumberFormat('@').setValue(today);
}
function phRegister_(p) {
  var sw = phSw_();
  if (!sw.log) return { ok: true, off: true, sw: sw };   // 긴급 스위치 OFF: 받지 않지만 앱은 그대로 써요
  var id = phId_(p.id);
  if (!id) throw new Error('기기 번호가 올바르지 않아요.');
  var kind = kcPick_(p.kind, PH_KINDS), region = kcPick_(p.region, KC_REGIONS), level = kcPick_(p.level, PH_LEVELS);
  var purpose = kind ? kcPick_(p.purpose, PH_PURPOSES[kind]) : '', uid = cut_(p.uid, 20);
  if (!kind) throw new Error('구분을 선택해 주세요.');
  if (!uid) throw new Error('아이디(별명)를 적어 주세요.');
  if (!purpose) throw new Error('사용 목적을 선택해 주세요.');
  if (kind !== '기타' && (!region || !level)) throw new Error('지역과 학교급을 선택해 주세요.');
  if (kind === '기타') { region = ''; level = ''; }
  var agreed = String(p.agree || '') === '1', school = (region + ' ' + level).replace(/^\s+|\s+$/g, '') || '(기타)';
  var lock = phLock_();
  if (!lock) return { ok: false, busy: true };
  try {
    var sh = usersSheet_(), row = findRow_(id);
    if (row < 0) {
      if (!agreed) throw new Error('개인정보 수집·이용에 동의해 주세요.');
      sh.appendRow([id, now_(), uid, school, '', now_(), false, false, '', '해당 없음', '', '', now_(), '', '', APPS.prehigh.name, kind, region, level, purpose, '']);
      row = sh.getLastRow();
      sh.getRange(row, COL.ok, 1, 2).insertCheckboxes();
    } else {
      if (appOfCell_(sh.getRange(row, COL.app).getValue()) !== 'prehigh') throw new Error('다른 앱의 기기 번호예요.');
      sh.getRange(row, COL.name, 1, 2).setValues([[uid, school]]);
      sh.getRange(row, COL.kind, 1, 4).setValues([[kind, region, level, purpose]]);
    }
    phLogDay_(sh, row, id);
  } finally { lock.releaseLock(); }
  var cache = cache_(); if (cache) cache.put('phv:' + id + ':' + phToday_(), '1', 21600);
  return { ok: true, sw: sw };
}
function phVisit_(p) {
  var sw = phSw_(), id = phId_(p.id);
  if (!sw.log || !id) return { ok: true, off: !sw.log, sw: sw };
  var cache = cache_(), ck = 'phv:' + id + ':' + phToday_();
  if (cache && cache.get(ck)) return { ok: true, sw: sw };   // 오늘 이미 기록함 (시트 안 읽음)
  var row = findRow_(id);
  if (row < 0) return { ok: true, unknown: true, sw: sw };   // 등록이 아직 안 들어간 기기 → 앱이 등록을 다시 보내요
  var lock = phLock_();
  if (!lock) return { ok: false, busy: true };
  try { phLogDay_(usersSheet_(), row, id); } finally { lock.releaseLock(); }
  if (cache) cache.put(ck, '1', 21600);
  return { ok: true, sw: sw };
}
/** 후기·개선점 한 줄 (구분·이름·학교는 앱이 보낸 값이 아니라 등록부에 있는 값을 써요) */
function phRow_(p, rate, chips, other, lows, one, kind, imp) {
  if (!phConf_(APPS.prehigh.confKey)) throw new Error('후기 받기가 마감되었어요. 참여해 주셔서 감사합니다 🙏');
  var id = phId_(p.id), row = id ? findRow_(id) : -1;
  if (row < 0 && !isOwnerId_(id)) return { ok: false, unknown: true };   // 등록이 아직 안 들어갔으면 앱이 등록부터 다시 보내요
  var cache = cache_(), ck = 'phr:' + id + ':' + phToday_(), n = cache ? Number(cache.get(ck) || 0) : 0;
  if (n >= 5) throw new Error('오늘은 충분히 보내 주셨어요. 고마워요 🙏');   // 같은 기기 하루 5건까지 (연타·도배 막기)
  var r = row > 0 ? usersSheet_().getRange(row, 1, 1, USERS.headers.length).getValues()[0] : null;
  var who = r ? (String(r[COL.kind - 1]) || '기타') : '관리자', U = PH_USE[who === '학생' ? 'student' : 'teacher'];
  var use = U.opts.indexOf(String(p.use || '')) >= 0 ? String(p.use) : U.def;
  var low = rate >= 1 && rate <= 3, spec = REVIEW_PREHIGH;
  var vals = [now_(), spec.app, r ? String(r[COL.name - 1]) : '관리자', who, r ? String(r[COL.school - 1]) : '', '', rate || ''];
  spec.chips.forEach(function (c) { vals.push(chips.indexOf(c) >= 0 ? 'O' : ''); });
  vals.push(other);
  spec.lows.forEach(function (c) { vals.push(low && lows.indexOf(c) >= 0 ? 'O' : ''); });
  vals = vals.concat([low ? cut_(p.lo, 30) : '', one, kind, imp, use, id]);
  var lock = phLock_();
  if (!lock) return { ok: false, busy: true };
  try { SpreadsheetApp.getActiveSpreadsheet().getSheetByName(spec.name).appendRow(vals); }
  finally { lock.releaseLock(); }
  if (cache) cache.put(ck, String(n + 1), 21600);
  return { ok: true };
}
function phReview_(p) {
  var rate = Math.round(Number(p.stars) || 0);
  if (rate < 1 || rate > 5) throw new Error('별점을 먼저 눌러 주세요.');
  return phRow_(p, rate, islList_(p.good), cut_(p.other, 30), islList_(p.bad), cut_(p.line, 100), '', '');
}
function phImprove_(p) {
  var kind = REVIEW_PREHIGH.kinds.indexOf(String(p.kind || '')) >= 0 ? String(p.kind) : '', imp = cut_(p.text, 300);
  if (!kind || !imp) throw new Error('종류를 고르고 내용을 적어 주세요.');
  return phRow_(p, 0, [], '', [], '', kind, imp);
}
/** 👑 아듬샘 전용: 기존 ownerList_(이용현황·후기 건수) + 긴급 스위치 2개 + 구분별 사용자 수 */
function phOwner_(p) {
  var res = ownerList_({ app: 'prehigh', id: p.id }), ti = res.review.improves;
  res.review.reviews = res.review.reviews - ti;   // 후기 = 별점 남긴 줄, 개선점 = 개선점만 적은 줄
  res.sw = { log: conf_(PH_LOG).toUpperCase() !== 'OFF', rv: reviewOn_('prehigh') };
  var sh = usersSheet_(), last = sh.getLastRow(), kinds = { '학생': 0, '교사': 0, '기타': 0 };
  if (last >= 2) sh.getRange(2, COL.app, last - 1, 2).getValues().forEach(function (r) {
    if (appOfCell_(r[0]) === 'prehigh' && kinds.hasOwnProperty(String(r[1]))) kinds[String(r[1])]++;
  });
  res.kinds = kinds;
  return res;
}
function phSwitch_(p) {
  owner_(p);
  var key = p.which === 'log' ? PH_LOG : p.which === 'rv' ? APPS.prehigh.confKey : '';
  if (!key) throw new Error('잘못된 요청이에요.');
  setConf_(key, p.on === '1' ? 'ON' : 'OFF');
  var cache = cache_(); if (cache) cache.remove('phc:' + key);
  return { ok: true };
}

/* ---------- ⭕ 예비고1 오개념 OX(prehigh-ox) · ✏️ 연산 드릴(prehigh-drill) 전용 ----------
 * 등록은 개념 지도(prehigh)에서 한 번만 해요. 두 앱은 같은 기기 번호(ph-…)로 접속·후기만 보내요.
 *  - 사용자 탭은 읽기만 해요 (마지막접속일·접속일수는 개념 지도 몫이라 건드리지 않아요 → 개념 지도 집계가 그대로예요).
 *  - 접속: 앱마다 일별 탭(학생은 학생 열, 교사·기타는 교사 열) +1 · 접속일지 한 줄. 기기는 하루 1번만 보내고, 서버도 캐시로 한 번 더 막아요.
 *  - 잠금 3초 · 못 잡으면 { busy: true } (앱이 기기에 모았다가 나중에 다시) · 긴급 스위치는 개념 지도와 같은 '접속기록_prehigh'.
 *  visit : 하루 1번 접속 · review / improve : 후기·개선점 · psOwner / psSwitch : 👑 앱별 이용현황·후기 받기 스위치 */
var PS_ACT = { visit: psVisit_, review: psReview_, improve: psImprove_, psOwner: psOwner_, psSwitch: psSwitch_ };
function psKey_(p) { var k = appKey_(p); return (k === 'prehigh-ox' || k === 'prehigh-drill') ? k : ''; }
function psSw_(key) { return { log: phConf_(PH_LOG), rv: phConf_(APPS[key].confKey) }; }
/** 개념 지도에 등록된 기기만 (다른 앱 기기 번호는 받지 않아요) → 사용자 탭 한 줄 값, 없으면 null */
function psUser_(id) {
  var row = id ? findRow_(id) : -1;
  if (row < 0) return null;
  var r = usersSheet_().getRange(row, 1, 1, USERS.headers.length).getValues()[0];
  return appOfCell_(r[COL.app - 1]) === 'prehigh' ? r : null;
}
function psVisit_(p) {
  var key = psKey_(p), sw = psSw_(key), id = phId_(p.id);
  if (!sw.log || !id) return { ok: true, off: !sw.log, sw: sw };
  var today = phToday_(), cache = cache_(), ck = 'psv:' + key + ':' + id + ':' + today;
  if (cache && cache.get(ck)) return { ok: true, sw: sw };   // 오늘 이미 기록함
  var r = psUser_(id);
  if (!r) return { ok: true, unknown: true, sw: sw };   // 개념 지도 등록이 아직 서버에 안 들어간 기기 → 나중에 다시
  var lock = phLock_();
  if (!lock) return { ok: false, busy: true };
  try {
    if (cache && cache.get(ck)) return { ok: true, sw: sw };   // 같은 순간에 들어온 요청이 먼저 기록했으면 건너뜀
    bumpDaily_(today, String(r[COL.kind - 1]) === '학생' ? 3 : 2, key);
    var lg = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(LOG.name);
    lg.appendRow([today, APPS[key].name, id, String(r[COL.name - 1]), String(r[COL.school - 1])]);
    lg.getRange(lg.getLastRow(), 1).setNumberFormat('@').setValue(today);
    if (cache) cache.put(ck, '1', 21600);
  } finally { lock.releaseLock(); }
  return { ok: true, sw: sw };
}
/** 후기·개선점 한 줄 (구분·이름·학교는 등록부에 있는 값을 써요 · 개념 지도 phRow_ 와 같은 방식) */
function psRow_(p, rate, chips, other, lows, one, kind, imp) {
  var key = psKey_(p), spec = APPS[key].review;
  if (!phConf_(APPS[key].confKey)) throw new Error('후기 받기가 마감되었어요. 참여해 주셔서 감사합니다 🙏');
  var id = phId_(p.id), r = psUser_(id);
  if (!r && !isOwnerId_(id)) return { ok: false, unknown: true };
  var cache = cache_(), ck = 'psr:' + key + ':' + id + ':' + phToday_(), n = cache ? Number(cache.get(ck) || 0) : 0;
  if (n >= 5) throw new Error('오늘은 충분히 보내 주셨어요. 고마워요 🙏');
  var who = r ? (String(r[COL.kind - 1]) || '기타') : '관리자', U = PH_USE[who === '학생' ? 'student' : 'teacher'];
  var use = U.opts.indexOf(String(p.use || '')) >= 0 ? String(p.use) : U.def;
  var low = rate >= 1 && rate <= 3;
  var vals = [now_(), spec.app, r ? String(r[COL.name - 1]) : '관리자', who, r ? String(r[COL.school - 1]) : '', '', rate || ''];
  spec.chips.forEach(function (c) { vals.push(chips.indexOf(c) >= 0 ? 'O' : ''); });
  vals.push(other);
  spec.lows.forEach(function (c) { vals.push(low && lows.indexOf(c) >= 0 ? 'O' : ''); });
  vals = vals.concat([low ? cut_(p.lo, 30) : '', one, kind, imp, use, id]);
  var lock = phLock_();
  if (!lock) return { ok: false, busy: true };
  try { SpreadsheetApp.getActiveSpreadsheet().getSheetByName(spec.name).appendRow(vals); }
  finally { lock.releaseLock(); }
  if (cache) cache.put(ck, String(n + 1), 21600);
  return { ok: true };
}
function psReview_(p) {
  var rate = Math.round(Number(p.stars) || 0);
  if (rate < 1 || rate > 5) throw new Error('별점을 먼저 눌러 주세요.');
  return psRow_(p, rate, islList_(p.good), cut_(p.other, 30), islList_(p.bad), cut_(p.line, 100), '', '');
}
function psImprove_(p) {
  var key = psKey_(p), kind = APPS[key].review.kinds.indexOf(String(p.kind || '')) >= 0 ? String(p.kind) : '', imp = cut_(p.text, 300);
  if (!kind || !imp) throw new Error('종류를 고르고 내용을 적어 주세요.');
  return psRow_(p, 0, [], '', [], '', kind, imp);
}

/** 👑 아듬샘 전용: 이 앱(오개념 OX / 연산 드릴)의 이용현황 · 사용자 탭엔 이 앱 줄이 없어서 일별 탭·접속일지로 세요 */
function psOwner_(p) {
  owner_(p);
  var key = psKey_(p), app = APPS[key], ss = SpreadsheetApp.getActiveSpreadsheet(), today = phToday_();
  var byT = {}, byS = {}, visits = 0, stuVisits = 0, dl = ss.getSheetByName(app.daily), last = dl ? dl.getLastRow() : 0;
  if (last >= 2) dl.getRange(2, 1, last - 1, 3).getValues().forEach(function (r) {
    var d = dayStr_(r[0]), t = Number(r[1]) || 0, s2 = Number(r[2]) || 0;
    byT[d] = (byT[d] || 0) + t; byS[d] = (byS[d] || 0) + s2; visits += t + s2; stuVisits += s2;
  });
  var lg = ss.getSheetByName(LOG.name), ll = lg ? lg.getLastRow() : 0, ids = {}, users = 0;
  if (ll >= 2) lg.getRange(2, 2, ll - 1, 2).getValues().forEach(function (r) {
    if (String(r[0]) === app.name) { var id = String(r[1]); if (!ids[id]) { ids[id] = 1; users++; } }
  });
  var days = [];
  for (var i = 13; i >= 0; i--) {
    var d2 = Utilities.formatDate(new Date(Date.now() - i * 86400000), TZ, 'yyyy-MM-dd');
    days.push({ d: d2.substring(5), n: byT[d2] || 0, s: byS[d2] || 0 });
  }
  var rvSh = ss.getSheetByName(app.review.name), reviews = 0, improves = 0, impCol = app.head.indexOf('개선점') + 1;
  if (rvSh && rvSh.getLastRow() >= 2) {
    var n = rvSh.getLastRow() - 1;
    rvSh.getRange(2, impCol, n, 1).getValues().forEach(function (r) { if (String(r[0]).trim()) improves++; });
    reviews = n - improves;   // 후기 = 별점 남긴 줄, 개선점 = 개선점만 적은 줄
  }
  return { ok: true, app: app.name,
    stats: { today: (byT[today] || 0) + (byS[today] || 0), stuToday: byS[today] || 0, users: users, visits: visits, stuVisits: stuVisits, days: days },
    review: { on: reviewOn_(key), reviews: reviews, improves: improves }, sw: { log: conf_(PH_LOG).toUpperCase() !== 'OFF', rv: reviewOn_(key) } };
}
/** 👑 후기 받기 ON/OFF (이 앱 것만) · 접속 기록 긴급 스위치는 세 앱 공용이라 개념 지도 관리자 화면에서만 바꿔요 */
function psSwitch_(p) {
  owner_(p);
  var key = psKey_(p);
  if (p.which !== 'rv') throw new Error('잘못된 요청이에요.');
  setConf_(APPS[key].confKey, p.on === '1' ? 'ON' : 'OFF');
  var cache = cache_(); if (cache) cache.remove('phc:' + APPS[key].confKey);
  return { ok: true };
}

/* ---------- 🗺️ 고1 수학 개념 지도(h1map) · ⭕ 오개념 OX(h1-ox) · ✏️ 연산 드릴(h1-drill) 전용 (2026-12-13 추가) ----------
 * 예비고1 세트(PH_ACT · PS_ACT)와 똑같이 동작해요. 예비고1 코드는 그대로 두고, 같은 일을 하는 묶음을 학년별로 하나 더 만들어요.
 *  - 등록은 개념 지도(h1map)에서 한 번만 · OX·드릴은 같은 기기 번호(h1-…)로 접속·후기만 보내요.
 *  - 설정 탭: 관리자비번_h1map · 접속기록_h1map(세 앱 공용 긴급 스위치) · 후기받기_h1map / 후기받기_h1-ox / 후기받기_h1-drill
 *  - 다음 학년(고2 등)도 mkGradeSet_ 에 값만 바꿔 한 번 더 부르면 돼요. */
function mkGradeSet_(cfg) {
  var M = cfg.map, LOGK = cfg.log, PWK = cfg.pw, P = cfg.pfx;
  function conf(key) { var cache = cache_(), ck = P + 'c:' + key, v = cache ? cache.get(ck) : null;
    if (v === null) { v = conf_(key) || 'ON'; if (cache) cache.put(ck, v, 60); } return String(v).toUpperCase() !== 'OFF'; }
  function sw(key) { return { log: conf(LOGK), rv: conf(APPS[key].confKey) }; }
  function devId(v) { var id = String(v || '').trim().substring(0, 40); return cfg.idRe.test(id) ? id : ''; }
  function isMine(r) { return appOfCell_(r[COL.app - 1]) === M; }
  function logDay(sh, row, id) {
    var today = phToday_(), r = sh.getRange(row, 1, 1, USERS.headers.length).getValues()[0], prev = dayStr_(r[COL.day - 1]);
    if (prev === today) return;
    var days = (Number(r[COL.days - 1]) || (prev ? 1 : 0)) + 1;
    sh.getRange(row, COL.last).setValue(now_());
    sh.getRange(row, COL.day).setNumberFormat('@').setValue(today);
    sh.getRange(row, COL.days).setValue(days);
    bumpDaily_(today, String(r[COL.kind - 1]) === '학생' ? 3 : 2, M);
    var lg = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(LOG.name);
    lg.appendRow([today, APPS[M].name, id, String(r[COL.name - 1]), String(r[COL.school - 1])]);
    lg.getRange(lg.getLastRow(), 1).setNumberFormat('@').setValue(today);
  }
  function owner(p) {
    var res = ownerList_({ app: M, id: p.id }), ti = res.review.improves;
    res.review.reviews = res.review.reviews - ti;
    res.sw = { log: conf_(LOGK).toUpperCase() !== 'OFF', rv: reviewOn_(M) };
    var sh = usersSheet_(), last = sh.getLastRow(), kinds = { '학생': 0, '교사': 0, '기타': 0 };
    if (last >= 2) sh.getRange(2, COL.app, last - 1, 2).getValues().forEach(function (r) {
      if (appOfCell_(r[0]) === M && kinds.hasOwnProperty(String(r[1]))) kinds[String(r[1])]++;
    });
    res.kinds = kinds;
    return res;
  }
  function login(p) {
    var id = devId(p.id); if (!id) throw new Error('기기 번호가 올바르지 않아요.');
    if (isOwnerId_(id)) return owner({ id: id });
    var cache = cache_(), ck = P + 'pw:' + id, n = cache ? Number(cache.get(ck) || 0) : 0;
    if (n >= 5) throw new Error('비밀번호를 여러 번 틀렸어요. 10분 뒤에 다시 해 주세요.');
    var pw = conf_(PWK);
    if (!pw) throw new Error("등록부 설정 탭의 '" + PWK + "' 칸에 비밀번호를 먼저 적어 주세요.");
    if (String(p.pw || '') !== pw) { if (cache) cache.put(ck, String(n + 1), 600); throw new Error('비밀번호가 맞지 않아요.'); }
    var lock = phLock_(); if (!lock) return { busy: true };
    try { if (!isOwnerId_(id)) setConf_('관리자설치ID', ownerIds_().concat([id]).join(',')); } finally { lock.releaseLock(); }
    if (cache) cache.remove(ck);
    return owner({ id: id });
  }
  function register(p) {
    var s = sw(M);
    if (!s.log) return { ok: true, off: true, sw: s };
    var id = devId(p.id);
    if (!id) throw new Error('기기 번호가 올바르지 않아요.');
    var kind = kcPick_(p.kind, cfg.kinds), region = kcPick_(p.region, KC_REGIONS), level = kcPick_(p.level, cfg.levels);
    var purpose = kind ? kcPick_(p.purpose, cfg.purposes[kind]) : '', uid = cut_(p.uid, 20);
    if (cfg.multi && kind) { var pl = []; String(p.purpose || '').split(/\s*,\s*/).forEach(function (x) { x = x.trim(); if (cfg.purposes[kind].indexOf(x) >= 0 && pl.indexOf(x) < 0) pl.push(x); }); purpose = pl.join(', '); }   // 사용목적 여러 개 (multi: true 인 앱만 · 쉼표로 이어 적어요)
    if (!kind) throw new Error('구분을 선택해 주세요.');
    if (!uid) throw new Error('아이디(별명)를 적어 주세요.');
    if (!purpose) throw new Error('사용 목적을 선택해 주세요.');
    if (kind !== '기타' && (!region || !level)) throw new Error('지역과 학교급을 선택해 주세요.');
    if (kind === '기타') { region = ''; level = ''; }
    var agreed = String(p.agree || '') === '1', school = (region + ' ' + level).replace(/^\s+|\s+$/g, '') || '(기타)';
    var lock = phLock_();
    if (!lock) return { ok: false, busy: true };
    try {
      var sh = usersSheet_(), row = findRow_(id);
      if (row < 0) {
        if (!agreed) throw new Error('개인정보 수집·이용에 동의해 주세요.');
        sh.appendRow([id, now_(), uid, school, '', now_(), false, false, '', '해당 없음', '', '', now_(), '', '', APPS[M].name, kind, region, level, purpose, '']);
        row = sh.getLastRow();
        sh.getRange(row, COL.ok, 1, 2).insertCheckboxes();
      } else {
        if (appOfCell_(sh.getRange(row, COL.app).getValue()) !== M) throw new Error('다른 앱의 기기 번호예요.');
        sh.getRange(row, COL.name, 1, 2).setValues([[uid, school]]);
        sh.getRange(row, COL.kind, 1, 4).setValues([[kind, region, level, purpose]]);
      }
      logDay(sh, row, id);
    } finally { lock.releaseLock(); }
    var cache = cache_(); if (cache) cache.put(P + 'v:' + id + ':' + phToday_(), '1', 21600);
    return { ok: true, sw: s };
  }
  function visit(p) {
    var s = sw(M), id = devId(p.id);
    if (!s.log || !id) return { ok: true, off: !s.log, sw: s };
    var cache = cache_(), ck = P + 'v:' + id + ':' + phToday_();
    if (cache && cache.get(ck)) return { ok: true, sw: s };
    var row = findRow_(id);
    if (row < 0) return { ok: true, unknown: true, sw: s };
    var lock = phLock_();
    if (!lock) return { ok: false, busy: true };
    try { logDay(usersSheet_(), row, id); } finally { lock.releaseLock(); }
    if (cache) cache.put(ck, '1', 21600);
    return { ok: true, sw: s };
  }
  /** 후기·개선점 한 줄 (key = h1map / h1-ox / h1-drill · 구분·이름·학교는 등록부에 있는 값) */
  function row(key, p, rate, chips, other, lows, one, kind, imp) {
    var spec = APPS[key].review;
    if (!conf(APPS[key].confKey)) throw new Error('후기 받기가 마감되었어요. 참여해 주셔서 감사합니다 🙏');
    var id = devId(p.id), rn = id ? findRow_(id) : -1;
    var r = rn > 0 ? usersSheet_().getRange(rn, 1, 1, USERS.headers.length).getValues()[0] : null;
    if (r && !isMine(r)) r = null;
    if (!r && !isOwnerId_(id)) return { ok: false, unknown: true };
    var cache = cache_(), ck = P + 'r:' + key + ':' + id + ':' + phToday_(), n = cache ? Number(cache.get(ck) || 0) : 0;
    if (n >= 5) throw new Error('오늘은 충분히 보내 주셨어요. 고마워요 🙏');
    var who = r ? (String(r[COL.kind - 1]) || '기타') : '관리자', U = cfg.use[who === '학생' ? 'student' : 'teacher'];
    var use = U.opts.indexOf(String(p.use || '')) >= 0 ? String(p.use) : U.def;
    var low = rate >= 1 && rate <= 3;
    var vals = [now_(), spec.app, r ? String(r[COL.name - 1]) : '관리자', who, r ? String(r[COL.school - 1]) : '', '', rate || ''];
    spec.chips.forEach(function (c) { vals.push(chips.indexOf(c) >= 0 ? 'O' : ''); });
    vals.push(other);
    spec.lows.forEach(function (c) { vals.push(low && lows.indexOf(c) >= 0 ? 'O' : ''); });
    vals = vals.concat([low ? cut_(p.lo, 30) : '', one, kind, imp, use, id]);
    var lock = phLock_();
    if (!lock) return { ok: false, busy: true };
    try { SpreadsheetApp.getActiveSpreadsheet().getSheetByName(spec.name).appendRow(vals); }
    finally { lock.releaseLock(); }
    if (cache) cache.put(ck, String(n + 1), 21600);
    return { ok: true };
  }
  function review(key, p) {
    var rate = Math.round(Number(p.stars) || 0);
    if (rate < 1 || rate > 5) throw new Error('별점을 먼저 눌러 주세요.');
    return row(key, p, rate, islList_(p.good), cut_(p.other, 30), islList_(p.bad), cut_(p.line, 100), '', '');
  }
  function improve(key, p) {
    var kind = APPS[key].review.kinds.indexOf(String(p.kind || '')) >= 0 ? String(p.kind) : '', imp = cut_(p.text, 300);
    if (!kind || !imp) throw new Error('종류를 고르고 내용을 적어 주세요.');
    return row(key, p, 0, [], '', [], '', kind, imp);
  }
  function mSwitch(p) {
    owner_(p);
    var key = p.which === 'log' ? LOGK : p.which === 'rv' ? APPS[M].confKey : '';
    if (!key) throw new Error('잘못된 요청이에요.');
    setConf_(key, p.on === '1' ? 'ON' : 'OFF');
    var cache = cache_(); if (cache) cache.remove(P + 'c:' + key);
    return { ok: true };
  }
  /* OX·드릴: 사용자 탭은 읽기만 · 앱별 일별 탭 +1 · 접속일지 한 줄 */
  function sKey(p) { var k = appKey_(p); return cfg.subs.indexOf(k) >= 0 ? k : ''; }
  function sUser(id) {
    var rn = id ? findRow_(id) : -1; if (rn < 0) return null;
    var r = usersSheet_().getRange(rn, 1, 1, USERS.headers.length).getValues()[0];
    return isMine(r) ? r : null;
  }
  function sVisit(p) {
    var key = sKey(p), s = sw(key), id = devId(p.id);
    if (!s.log || !id) return { ok: true, off: !s.log, sw: s };
    var today = phToday_(), cache = cache_(), ck = P + 'sv:' + key + ':' + id + ':' + today;
    if (cache && cache.get(ck)) return { ok: true, sw: s };
    var r = sUser(id);
    if (!r) return { ok: true, unknown: true, sw: s };
    var lock = phLock_();
    if (!lock) return { ok: false, busy: true };
    try {
      if (cache && cache.get(ck)) return { ok: true, sw: s };
      bumpDaily_(today, String(r[COL.kind - 1]) === '학생' ? 3 : 2, key);
      var lg = SpreadsheetApp.getActiveSpreadsheet().getSheetByName(LOG.name);
      lg.appendRow([today, APPS[key].name, id, String(r[COL.name - 1]), String(r[COL.school - 1])]);
      lg.getRange(lg.getLastRow(), 1).setNumberFormat('@').setValue(today);
      if (cache) cache.put(ck, '1', 21600);
    } finally { lock.releaseLock(); }
    return { ok: true, sw: s };
  }
  function sOwner(p) {
    owner_(p);
    var key = sKey(p), app = APPS[key], ss = SpreadsheetApp.getActiveSpreadsheet(), today = phToday_();
    var byT = {}, byS = {}, visits = 0, stuVisits = 0, dl = ss.getSheetByName(app.daily), last = dl ? dl.getLastRow() : 0;
    if (last >= 2) dl.getRange(2, 1, last - 1, 3).getValues().forEach(function (r) {
      var d = dayStr_(r[0]), t = Number(r[1]) || 0, s2 = Number(r[2]) || 0;
      byT[d] = (byT[d] || 0) + t; byS[d] = (byS[d] || 0) + s2; visits += t + s2; stuVisits += s2;
    });
    var lg = ss.getSheetByName(LOG.name), ll = lg ? lg.getLastRow() : 0, ids = {}, users = 0;
    if (ll >= 2) lg.getRange(2, 2, ll - 1, 2).getValues().forEach(function (r) {
      if (String(r[0]) === app.name) { var id = String(r[1]); if (!ids[id]) { ids[id] = 1; users++; } }
    });
    var days = [];
    for (var i = 13; i >= 0; i--) {
      var d2 = Utilities.formatDate(new Date(Date.now() - i * 86400000), TZ, 'yyyy-MM-dd');
      days.push({ d: d2.substring(5), n: byT[d2] || 0, s: byS[d2] || 0 });
    }
    var rvSh = ss.getSheetByName(app.review.name), reviews = 0, improves = 0, impCol = app.head.indexOf('개선점') + 1;
    if (rvSh && rvSh.getLastRow() >= 2) {
      var n = rvSh.getLastRow() - 1;
      rvSh.getRange(2, impCol, n, 1).getValues().forEach(function (r) { if (String(r[0]).trim()) improves++; });
      reviews = n - improves;
    }
    return { ok: true, app: app.name,
      stats: { today: (byT[today] || 0) + (byS[today] || 0), stuToday: byS[today] || 0, users: users, visits: visits, stuVisits: stuVisits, days: days },
      review: { on: reviewOn_(key), reviews: reviews, improves: improves }, sw: { log: conf_(LOGK).toUpperCase() !== 'OFF', rv: reviewOn_(key) } };
  }
  function sSwitch(p) {
    owner_(p);
    var key = sKey(p);
    if (p.which !== 'rv') throw new Error('잘못된 요청이에요.');
    setConf_(APPS[key].confKey, p.on === '1' ? 'ON' : 'OFF');
    var cache = cache_(); if (cache) cache.remove(P + 'c:' + APPS[key].confKey);
    return { ok: true };
  }
  return {
    map: { register: register, visit: visit, phLogin: login, phOwner: owner, phSwitch: mSwitch,
      review: function (p) { return review(M, p); }, improve: function (p) { return improve(M, p); } },
    sub: { visit: sVisit, psOwner: sOwner, psSwitch: sSwitch,
      review: function (p) { return review(sKey(p), p); }, improve: function (p) { return improve(sKey(p), p); } },
    setup: function (ss) {
      [M].concat(cfg.subs).forEach(function (k) {
        ensureSheet_(ss, APPS[k].review.name, APPS[k].head);
        ensureSheet_(ss, APPS[k].daily, DAILY.head);
        if (conf_(APPS[k].confKey) === '') setConf_(APPS[k].confKey, 'ON');
      });
      if (conf_(LOGK) === '') setConf_(LOGK, 'ON');
    }
  };
}
var H1 = mkGradeSet_({
  map: 'h1map', subs: ['h1-ox', 'h1-drill'], pfx: 'h1', idRe: /^h1-[A-Za-z0-9]{6,}$/,
  pw: '관리자비번_h1map', log: '접속기록_h1map',
  kinds: PH_KINDS, levels: PH_LEVELS, use: PH_USE,
  purposes: {   // 고1 개념 지도 화면의 REG_PURPOSE 와 같아야 해요 (교사·기타는 예비고1과 같아요)
    '학생': ['고1 수학 개념 정리', '내신·시험 대비', '선생님이 내 준 과제', '기타'],
    '교사': PH_PURPOSES['교사'], '기타': PH_PURPOSES['기타']
  }
});
var MS = mkGradeSet_({   // 아듬's 수학탐험 — 학생은 등록하지 않아요(이름·학번 미수집). 선생님·기타만.
  map: 'mathisland', subs: [], pfx: 'ms', idRe: /^ms-[A-Za-z0-9]{6,}$/,
  pw: '관리자비번_mathisland', log: '접속기록_mathisland',
  kinds: ['교사', '기타'], levels: PH_LEVELS, use: PH_USE,
  purposes: {   // 앱 화면(reg.js)의 PURPOSE 와 같아야 해요
    '교사': ['수업 활동(대결 게임)', '복습·형성평가', '학급 행사·조회', '기타'],
    '기타': ['앱 구경·체험', '연수·행사', '기타']
  }
});
var SD = mkGradeSet_({   // 생기부 문장 사전 — 선생님용 도구라 학생은 등록하지 않아요. 선생님·기타만.
  map: 'sgbdict', subs: [], pfx: 'sd', idRe: /^sd-[A-Za-z0-9]{6,}$/,
  multi: true,   // 사용목적 여러 개 고를 수 있어요 (사용자 탭 사용목적 칸에 쉼표로)
  pw: '관리자비번_sgbdict', log: '접속기록_sgbdict',
  kinds: ['교사', '기타'], levels: PH_LEVELS, use: PH_USE,
  purposes: {   // 앱 화면의 REG_PURPOSE 와 같아야 해요
    '교사': ['담임 기록(행발·자율·진로)', '교과세특 기록', '기재 점검·연수 자료', '기타'],
    '기타': ['앱 구경·체험', '연수·행사', '기타']
  }
});
var BM = mkGradeSet_({   // 발문 번역 지도 (2026-12-21) · 고1 개념 지도와 같은 공장 함수 · 짝 앱이 없어서 subs는 비워 둬요
  map: 'balmun', subs: [], pfx: 'bm', idRe: /^bm-[A-Za-z0-9]{6,}$/,
  pw: '관리자비번_balmun', log: '접속기록_balmun',
  kinds: PH_KINDS, levels: PH_LEVELS, use: PH_USE,
  purposes: {   // 발문 번역 지도 화면의 REG_PURPOSE 와 같아야 해요 (교사·기타는 예비고1과 같아요)
    '학생': ['발문 해석 연습', '내신·시험 대비', '선생님이 내 준 과제', '기타'],
    '교사': PH_PURPOSES['교사'], '기타': PH_PURPOSES['기타']
  }
});

/* ---------- 🗄️ 자동 백업 (BACKUP_TAG가 바뀐 새 코드가 처음 실행될 때 딱 한 번) ----------
 * 등록부 스프레드시트를 내 드라이브에 '[백업] 시트이름 날짜 (태그)' 사본으로 만들어요. 시트 탭을 바꾸기(setupSheets_) 전에 해요.
 * 시트 권한(spreadsheets)만 써서 새 권한 승인이 필요 없어요. 결과는 설정 탭의 백업태그·백업시각·백업오류 칸에 남아요.
 * 백업이 실패해도 앱은 멈추지 않아요(백업오류 칸에 이유를 적어요). */
function autoBackup_() {
  try {
    if (conf_('백업태그') === BACKUP_TAG) return;
    var lock = LockService.getScriptLock();
    if (!lock.tryLock(20000)) return;
    try {
      if (conf_('백업태그') === BACKUP_TAG) return;
      var ss = SpreadsheetApp.getActiveSpreadsheet(), at = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm');
      var cp = ss.copy('[백업] ' + ss.getName() + ' ' + at + ' (' + BACKUP_TAG + ')');
      setConf_('백업태그', BACKUP_TAG); setConf_('백업시각', at); setConf_('백업파일', cp.getUrl()); setConf_('백업오류', '');
    } finally { lock.releaseLock(); }
  } catch (e) {
    try { setConf_('백업오류', Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm') + ' ' + String(e && e.message || e).substring(0, 200)); } catch (e2) {}
  }
}
/** Claude가 배포 뒤 백업이 됐는지 확인하는 용도 (태그·시각·오류만, 시트 내용·주소는 보내지 않아요) */
function backupInfo_() { return { ok: true, tag: conf_('백업태그'), at: conf_('백업시각'), err: conf_('백업오류'), want: BACKUP_TAG }; }
