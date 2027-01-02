# 아듬샘 Claude 프로젝트 지침 — adeum-survey (학교 앱 모음)

> 나에 대해·말투·스레드 협업은 전체 지침(`~/.claude/CLAUDE.md`)에 있음.
> 세부 규칙은 `.claude/rules/`에 나눠 둠 — 해당 파일을 만질 때 자동으로 읽힘.
> - `gas.md` (.gs·gas/ · clasp 목록) · `design.md` (.html 디자인·모바일) · `app-essentials.md` (앱 필수 요소 5가지·배포 구조)
> - `registry.md` (공용 등록부 GAS) · `launcher.md` (런처 앱 목록)
> 절차는 스킬로: 새 앱 만들기 → `new-app` · GAS 배포 → `gas-deploy`
> 올리기 전 점검 → `upload-check` (diff·삭제 줄 수·직원 2명·보고 한 번에) · 고친 직후 JS 문법 검사는 훅(`.claude/hooks/syntax-check.mjs`)이 자동으로

<!-- 시작카드:시작 (요약 뒤 .claude/hooks/start-card.mjs가 이 칸을 다시 넣음) -->
## 🚦 시작 카드 (일 시작할 때 먼저 · 💡#16, 2026-12-17)
- 새 앱(새 파일을 만들면 "새 앱"이라는 말이 없어도)은 `new-app` 스킬부터 꺼낸다.
- 파일명·버전 번호 금지("시제품 v0.x"도) → `new-app` 3번.
- 올리기 = diff 요약 → "올려" → main 바로 푸시, 배포는 GitHub Pages → 이 파일 "깃허브 작업 규칙".
- 관리자 모드 = 화면의 👑 버튼 → 비번 → 관리자 화면. 주소(#admin·?admin=) 안내 금지, 아듬샘께 묻지 않음 → `app-essentials.md` 2-3.
- GAS 프로젝트 제목 → `gas.md` "GAS 프로젝트 제목".
- `.html`·`.gs` 규칙(`app-essentials.md`·`design.md`·`gas.md`)은 파일을 열기 전이라도 일 시작할 때 직접 열어 읽는다.
- "○○ 구조처럼" 같은 구조 질문은 그 앱 코드를 열어 보고 답한다. 매뉴얼에 있는 건 되묻지 않는다.
<!-- 시작카드:끝 -->

---

## 🛠️ 기술 스택 (공통)

| 항목 | 내용 |
|---|---|
| 파일 구조 | 단일 HTML (CSS/JS 모두 한 파일에 포함, 서버 불필요) |
| 백엔드 | 필요 시 Google Apps Script(GAS) + Google Sheets |
| 저장 | localStorage 또는 구글 시트 |
| AI 연동 | Claude API / GPT API (키는 localStorage 저장) |
| 배포 | GitHub Pages + QR코드 |
| 앱 크레딧 | "Made by Cheon_R" |
| 관리자 비밀번호 | 개인용은 별도 보관, 배포용은 각자 설정(노출 금지) |

---

## ⚙️ 핵심 코딩 규칙

### 회귀 방지 — 최우선 원칙
- 기존 작동 기능은 절대 건드리지 않기. 요청받은 부분만 정확히 수정. (수정 요청 시 해당 부분만 정확히 수정, 다른 부분은 건드리지 않기.)
- 수정 범위가 다른 함수/화면에 영향 줄 수 있으면 **작업 전에 먼저 알리고 확인받기**. (작업 중 다른 기능에 영향 생길 수 있으면 반드시 먼저 알릴 것.)
- 함수/변수명 리네이밍은 명시적 요청 없으면 하지 않기 (연쇄 참조 깨짐 방지).
- 여러 파일이 연동된 구조(프론트+GAS, 두 앱 간 데이터 연동 등)는 한쪽만 고치면 깨질 수 있음 → 수정 시 연동 파일도 같이 확인.
- 원본 대비 **삭제·변경 줄 0개, 추가만**이 기본 원칙.

### 코드 검증
- JS 수정 후 문법 검사(Node.js 등) 먼저 하고 전달.
- 전달 전 검증: Node.js 문법 검사 + Playwright UI 테스트 + GAS 모의 서버 테스트.
- 하드코딩 지양: 매년 바뀌는 수치는 외부 링크로 대체, 요일/시간 등 변동 가능성 있는 값은 체크박스·입력값 기반으로 유동 설계.

### 새 앱·기존 앱 공통
- **파일 올리기는 드래그&드롭과 클릭 선택 둘 다 되게** 만든다 (2026-12-17 아듬샘 결정 — 대체로 드래그로 올림). 올리는 칸은 `dragover/dragleave/drop` + 클릭 시 파일 선택창, 여러 파일 동시 선택을 기본으로.
- 모든 앱은 불특정 다수 교사·학생이 쓰는 것을 전제로 함 → 필수 요소 5가지(구조·등록부·개인정보 동의·문의 메일·후기)가 빠지면 먼저 알릴 것. 자세한 건 `app-essentials.md`.
- **AI 넣는 앱은 모두 GPT·Claude 키 자동 구분 + 모델 자동 선택** (2026-12-27 아듬샘): 키 앞부분으로 회사를 구분하고, 모델이 종료되면 다음 모델로 자동 교체. 한 회사 전용으로 만들지 않는다. 본보기: `Cheon-R-homeroom-counsel-ai.html`의 "AI 모델 자동 선택".

---

### 🙋 아듬샘에게 넘기지 않기 — Claude가 직접 하는 일 (아듬샘 결정, 2026-12-27)
- Claude가 할 수 있는 설치·설정은 **아듬샘에게 "직접 하세요"로 넘기지 않고 Claude가 한다.** 묻지 말고 진행하고, 끝난 뒤 결과만 보고.
  - GAS: 시트·스크립트 만들기, 코드 올리기(clasp), 웹 앱 배포·수정 배포, 시트 탭·헤더 만들기, 테스트 실행
  - 깃허브: 파일 넣기, diff 정리, (확인 후) 푸시, 런처 반영
  - 링크·QR 만들기, 설정값이 미리 들어간 링크 만들기
- 방법: 아듬샘 PC의 Remote Control(clasp, git) → 구글 시트 커넥터 → Claude 내장 브라우저 순서로 시도.
- **아듬샘에게 묻는 건 "보안 승인"만**: API 키 같은 비밀값 넣기, 구글 권한 허용 화면, 결제가 걸린 일, main 푸시 확인.
  - 비밀값은 채팅에 붙여 달라고 하지 않는다. GAS 시트 '설정' 탭에 넣게 하면 첫 실행 때 스크립트 속성으로 옮기고 칸을 지우는 방식 사용.
- 막혀서 정말 못 할 때만, 무엇이 왜 막혔는지 한 줄 + 아듬샘이 할 최소 단계만 알린다.

## 🧑‍💻 깃허브 작업 규칙
- 작업 시작 전 저장소의 최신 상태에서 시작. 파일명은 고정(버전 번호 붙인 새 파일 만들지 않기).
- 수정 후에는 **바뀐 줄 요약(diff)** 을 먼저 보여주고, "삭제·변경 줄 0개, 추가만" 원칙을 지켰는지 함께 보고.
- 커밋·푸시·병합은 아듬샘이 확인한 뒤에. 메시지는 한국어로 무엇을 왜 바꿨는지 한 줄.
- 직원(`.claude/agents/`): 수정 후 diff를 보여주기 전에 **code-reviewer**(회귀 검사), 커밋·푸시 직전에 **privacy-auditor**(개인정보·보안 검사)를 불러 결과를 같이 보고한다. 비밀이 섞이면 훅(`.claude/hooks/block-secrets.mjs`)이 커밋·푸시를 막는다.
- 수정 후 diff 요약을 보여주고, 아듬샘이 '올려'라고 확인하면 main에 바로 푸시한다. 작업 브랜치·병합 단계는 쓰지 않는다. 문제가 생기면 revert 커밋으로 되돌린다.

## 🧵 본부장과 팀(방)
- 이 본부(배포용어플코딩본부)의 **본부장 방(코딩 본부장)**: 방들의 작업을 조율하고, 결정은 `docs/본부기억.md`에 적고, 회사 전체에 해당하면 사장(`claude-hq` 본사 방)에 보고한다.
- 생기부어플(`Cheon-R-saengibu-ai-2026.html`)은 전용 방(팀)에서만 고친다. 다른 방에서 요청이 오면 직접 고치지 말고 그 방으로 넘긴다.
- 방을 시작하면 `docs/본부기억.md`부터 읽는다.

### 🚪 앱 이름으로 방(스레드)을 열 때 기본 순서 (2026-12-17 아듬샘 결정)
아듬샘이 "○○ 스레드 열어줘", "○○ 봐줘"처럼 **앱 이름만** 말하면 "뭘 할까요?"라고 되묻지 않는다. 이 순서로 바로 시작한다.
1. **찾기**: 아래 별칭 표에서 그 이름을 찾는다.
   - 정확히 있으면 그 파일 묶음(본판·share·admin·짝 GAS)을 저장소에서 연다.
   - 없거나 비슷한 게 여럿이면 후보 2~3개(별칭·파일명·앱 제목)를 보여 주고 "이거 맞아요?"만 묻는다.
2. **점검**: 열자마자 그 앱을 점검한다. 문법 검사, Playwright로 PC·폰 화면 열어 콘솔 오류, 필수 요소 5가지(`app-essentials.md`), 짝 GAS 연결, 그 앱의 보류 질문(아래 📌), `docs/본부기억.md`에 남은 그 앱 이야기.
   - **레이아웃 점검** (2026-12-18 아듬샘 ㅇㅋ): 🎨 디자이너 직원(`designer`, opus)이 화면을 PC·폰으로 열어 가독성, 같은 기능이 여러 곳에 흩어진 곳, 찾기 어려운 기능을 보고 3단계 보완 후보 표에 넣는다. 시안은 고치기로 고르면 그때 2~3개.
   - **회의해 봐** (2026-12-21 아듬샘): 아듬샘이 "회의해 봐", "아이디어 회의"라고 하면 🎨 `designer`(레이아웃) · 🧑‍🎓 `student-view`(학생 눈, sonnet) · 📋 `edu-planner`(수업 설계, opus)를 한꺼번에 불러 각자 표를 받고, 방이 겹치는 건 합쳐 표 하나(# / 항목 / 내용 / 근거 / 구분)로 보고한다. 법·저작권·사실 확인이 필요하면 🔍 `researcher`도 같이 부른다.
3. **보고**: 점검 결과와 보완 후보를 표(# / 항목 / 내용 / 근거 / 구분[추천★·보통])로 보여 주고 "어떤 걸 고칠까요?"를 묻는다. 아듬샘이 따로 할 일을 말했으면 그걸 먼저 한다.
4. 고치는 건 고른 것만, 회귀 방지 규칙대로. 올리기는 "올려" 뒤에.

---

## 📌 Claude가 먼저 알려줄 것 (아듬샘은 기억 안 해도 됨)
- 새 PC에서 node·git·clasp 로그인이 없으면 두 번째 PC 세팅 절차(Node.js 설치 → git 설치 → clasp login + 깃허브 로그인)를 먼저 안내하고 순서대로 진행.
- 아듬샘 개인 비번이 남은 파일을 수정할 때는 개인 비번 정리도 같이 할지 먼저 묻는다.
- 확인 질문이 보류된 앱(등록부·ACTIVITY·KCSAT·생기부 AI·섬 탈출·수학탐구실·학생상담)을 작업할 때는 그 앱의 보류 질문부터 꺼낸다.
- GAS 관련 알림(스크립트 ID 비었을 때, 수학여행 첫 배포 확인, clasp 인수인계)은 `gas.md` 참조.

---

## 🏷️ 앱 별칭 표 (아듬샘이 부르는 이름 → 파일명)

- 저장소: `fond0316/adeum-survey` (아듬샘 깃허브 계정은 fond0316 하나만 사용). 앱은 모두 이 저장소 루트에 있는 파일.
- 아듬샘이 별칭으로 부르면 아래 표에서 파일명을 찾아 작업한다. 배포판(share)·관리자(admin)·짝 GAS(.gs)는 같은 별칭 묶음으로 함께 확인.
- **별칭과 정확히 같지 않게 부르면**(예: "생기부앱", "섬탈출 게임") 후보 파일을 2~3개 골라 "이거랑 이거 중에 어떤 거예요?"라고 먼저 묻고 시작한다. 짐작으로 바로 고치지 않기.
- 새 앱이 생기면 이 표에 한 줄 추가.

| # | 별칭 | 파일명 (묶음) | 앱 제목 |
|---|---|---|---|
| 1 | 생기부어플 | `Cheon-R-saengibu-ai-2026.html` (+`Cheon-R-saengibu-ai-share.2026.html`) | 🌟 아듬's 생기부 AI |
| 2 | 생기부설문 | `Cheon-R-record-survey-form-2026.html` (+`Cheon-R-record-survey-form-share.2026.html`) | 생기부 AI · 기초자료조사 |
| 3 | 수학여행앱 | `Cheon-R-field-trip-mission.html` (+`.gs`, `gas/field-trip-mission/`) | 🌟 수학여행 원정대 |
| 4 | 클래스보드 | `Cheon-R-class-board.html` (+`-admin.html`, `-GAS.gs`, `-sw.js`, `-manifest.json`, 아이콘) | CLASS BOARD |
| 5 | 활동점검 | `Cheon-R-activity-check.html` (+`-admin.html`, `-GAS.gs`, `-saengibu-GAS.gs`, `-attach-GAS.gs`) | ACTIVITY CHECK |
| 6 | 학부모상담 | `Cheon-R-consult-booking-2026.html` (+`.gs`) | 🌟 학부모 상담 예약 |
| 7 | 학생상담 | `Cheon-R-student-consult-2026.html` | 학생 상담 예약 |
| 8 | 담임상담AI | `Cheon-R-homeroom-counsel-ai.html` | 🌟 아듬's 담임상담 AI |
| 9 | 수능감독 | `Cheon-R-KCSAT-call-board.html` (+`.gs`) | KCSAT 감독 호출 보드 |
| 10 | 학급활동기록 | `Cheon-R-class-study.html` (+`-GAS.gs`) | 🌟 아듬's 학급활동기록 2026 (시트 이름은 '자율스터디') |
| 11 | 경력노트 | `Cheon-R-career.html` (+`_gas.gs`) | 경력 노트 |
| 12 | 상장메이커 (런처 카드: 학년부기획(상장메이커)) | `Cheon-R-grade-office-awards.html` | 🌟 아듬's 학년부 기획 상장 메이커 |
| 13 | 등급계산기 | `Cheon-R-exam-grade-calculator.html` | 🌟 등급계산기 |
| 14 | 수학탐구실 | `Cheon-R-MATH-EXPLORER-v1.html` | 🌟 아듬's 수학탐구실 |
| 15 | 섬탈출 | `Cheon-R-island-escape.html` | 🏝️ 섬탈출원정대 |
| 16 | 섬탈출테스트 | `Cheon-R-island-escape-math-test.html` (+`.gs`) | 🏝️ 섬탈출원정대 (수학 테스트판) |
| 17 | 런처 | `Cheon-R-Apps-launcher.html` | Cheon_R 런처 |
| 18 | 마음기록 | `Cheon-R-mind.html` | 🌟 아듬's 마음 기록 |
| 19 | 취미허브 | `Cheon-R-hobby-hub.html` | 🌟 아듬's 취미허브 |
| 20 | 레이스크루 | `Cheon-R-race-crew.html` | 레이스 크루 |
| 21 | 하이록스 | `Cheon-R-hyrox-hw-tracker-share.html` | 🔥 하이록스 생존일지 |
| 22 | 릴스편집기 | `Cheon-R-reels-editor.html` | 릴스 편집 스튜디오 |
| 23 | 삿포로여행 | `Cheon-R-sapporo-trip.html` | 삿포로 5박 6일 여행 플랜 |
| 24 | 삿포로쇼핑 | `Cheon-R-sapporo-shopping.html` | 삿포로 쇼핑리스트 |
| 25 | 등록부 | `Cheon-R-registry-GAS.gs` (공용 원본 · clasp 폴더 `gas/registry/` → `registry.md` 참조) | 사용자 등록부 GAS |
| 26 | 학년부보드 | `Cheon-R-grade-board.html` (GAS는 `gas/grade-board/`) | GRADE BOARD · 1학년부 보드 |
| 27 | 수행평가서명부 | `Cheon-R-student-score-signbook.html` (+`.gs`) | 수행평가 서명부 (채점 확인 전자서명) |
| 28 | 개념지도 (예비고1 개념지도) | `Cheon-R-prehigh-math-map.html` (시안·변환 스크립트는 프로젝트 폴더 `prehigh-math/`) | 예비고1 수학 개념 지도 (중학 개념 → 고1 공통수학1 계통도·점검) |
| 29 | 오개념OX (예비고1 오개념 OX) | `Cheon-R-prehigh-math-ox.html` (원본·빌드는 프로젝트 폴더 `prehigh-math/ox-drill/정식판/`) | 예비고1 수학 · 오개념 OX (개념지도 2단계) |
| 30 | 연산드릴 (예비고1 연산 드릴) | `Cheon-R-prehigh-math-drill.html` (원본·빌드는 프로젝트 폴더 `prehigh-math/ox-drill/정식판/`) | 예비고1 수학 · 연산 드릴 & 학습지 (개념지도 2단계) |
| 31 | 타임캡슐 (방탈출 게임) | `Cheon-R-timecapsule-escape.html` (+`-GAS.gs`, 원본·시안은 프로젝트 폴더 `class-escape/`) | 사라진 타임캡슐 (칠판-태블릿 연결 3D 방탈출) |
| 32 | 고1개념지도 (고1 개념지도) | `Cheon-R-h1-math-map.html` (원본·빌드는 프로젝트 폴더 `h1-math/정식판/`) | 고1 수학 개념 지도 (중학 뿌리 → 고1 공통수학1·2 → 고2 대수·미적분Ⅰ·확통) |
| 33 | 고1오개념OX (고1 오개념 OX) | `Cheon-R-h1-math-ox.html` (원본·빌드는 프로젝트 폴더 `h1-math/ox-drill/정식판/`) | 고1 수학 · 오개념 OX (고1 개념지도 2단계) |
| 34 | 고1연산드릴 (고1 연산 드릴) | `Cheon-R-h1-math-drill.html` (원본·빌드는 프로젝트 폴더 `h1-math/ox-drill/정식판/`) | 고1 수학 · 연산 드릴 & 학습지 (고1 개념지도 2단계) |
| 35 | 고1모고 (고1 모의고사 실전) | `Cheon-R-h1-math-mock.html` (원본·데이터는 프로젝트 폴더 `h1-math/mock/시험판/`, 시험지 PDF는 저장소에 넣지 않음) | 고1 수학 · 실전 모의고사 (유형 지도, 고1 개념지도 3단계·시험판) |
| 36 | 점검기배포판 (생기부 점검기 배포판) | `Cheon-R-saengibu-checker-share.html` (나이스 엑셀 끌어넣기→사전 점검→같은 엑셀로 저장, AI 없음. 생기부어플·개인 점검기와 분리. 등록부 app 값 `sgbcheck`, 패치 초안은 프로젝트 폴더 `saengibu-checker-share/registry-patch/`) | 생기부 점검기 (배포판) |
| 37 | 발문번역지도 (발문 번역 지도) | `Cheon-R-balmun-translate-map.html` (원본·빌드는 프로젝트 폴더 `balmun-translate/build/`, 원자료는 구글 드라이브 `📘 발문 번역 지도_v11`) | 📘 발문 번역 지도 (시험 발문 → 첫 줄 식 번역 연습, 고1 개념지도와 연결) |
| 38 | 고3상담 (고3 상담 워크스페이스) | `Cheon-R-gosam-counsel.html` (원본·빌드는 프로젝트 폴더 `senior-counsel/`. 짝 GAS 앱 '3학년 수시 지원 현황판'은 프로젝트 폴더 `senior-counsel/susi-board/`, 저장소에는 없음) | 고3 담임 연간 상담 워크스페이스 |
| 39 | 허리비서 | `Cheon-R-mom-health.html` (서버 GAS는 🔒 비공개 저장소 `fond0316/claude-hq`의 `apps/mom-health/`) | 딸래미표 엄마 허리 비서 |
| 40 | 수학탐험 (아듬's 수학탐험·곰곰 수학섬) | `Cheon-R-math-adventure.html` (+`-GAS.gs`, 원본·빌드는 프로젝트 폴더 `bear-island/`) | 아듬's 수학탐험 (곰·토끼로 섬을 돌며 친구와 수학 대결하는 실시간 3D 게임) |
| 41 | 문장사전 (생기부 문장 사전) | `Cheon-R-saengibu-dict.html` | 생기부 문장 사전 · 담임·교과 |
| 42 | 점검기 (개인 생기부 점검기) | `Cheon-R-saengibu-checker.html` (배포판은 36번 점검기배포판) | 🔎 생기부 점검기 |
| 43 | 오답노트 (오답 노트) | `Cheon-R-wrong-note.html` (+`-GAS.gs`, clasp 폴더 `gas/wrong-note/`, 시안·점검 스크립트는 프로젝트 폴더 `wrong-note/`) | 오답 노트 (아듬샘 반 전용, 태블릿) |
