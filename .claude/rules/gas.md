---
paths:
  - "*.gs"
  - "**/*.gs"
  - "gas/**"
  - "docs/clasp-인수인계.md"
  - "docs/앱-GAS-목록.md"
---

# GAS · clasp 규칙 (.gs 파일이나 gas/ 폴더를 만질 때)

## GAS(Google Apps Script) 연동
- 응답 확인이 필요하면 **no-cors 금지, JSONP 방식**(`<script>` 태그 인젝션 + callback) 사용. no-cors는 실패해도 `.then()`이 실행돼서 사용자에게 "성공"으로 잘못 표시됨.
- 재배포는 반드시 **"수정 배포"** — "새 배포" 하면 기존 배포 링크가 깨짐.
- 트리거는 목적에 맞게: 행 삭제/구조 변경 감지 필요하면 `onChange`, 단순 셀 수정 감지는 `onEdit`.
- 시트 탭은 통째로 삭제 금지 — 행만 삭제하거나 앱 내 취소 기능 사용. 실수로 삭제됐으면 관련 트리거 함수 수동 재실행으로 헤더 복구.
- ID값 비교 시 숫자·문자 혼용 버그 주의 → `String()` 변환 후 비교.
- 타임스탬프는 `Utilities.formatDate()`로 KST 변환 (`setHours` 등 직접 조작 금지 — 서버 시간대 오류 유발).
- 시트에 여러 값 넣을 땐 구분자(`|` 등)로 한 셀에 합치지 말고 **헤더/값 각각 별도 셀**에 입력.
- GAS URL 미설정 상태에서 저장 시도 시 명확한 안내 메시지 표시.

## GAS (clasp 사용 시)
- `.gs` 원본도 저장소에 함께 보관. HTML을 고치면 연동된 `.gs`도 같이 확인.
- `clasp push` 전에는 반드시 `clasp pull`로 편집기 쪽 최신 코드를 먼저 받기 (push는 편집기 코드를 통째로 덮어씀).
- 배포는 반드시 기존 배포 ID로 업데이트(`--deploymentId`) = "수정 배포". ID 없이 새 배포 만들기 금지(웹앱 주소가 바뀜).
- clasp에 아직 없는 앱도 붙여넣기 안내를 하지 않는다. 아래 줄처럼 clasp 등록부터 한다. 아듬샘 PC가 꺼져 있으면 고친 `.gs`를 저장소에 커밋해 두고 일지 ③에 "PC 켜지면 clasp 배포"로 남긴다. (💡#12, 2026-12-19)
- **배포는 항상 Claude가 직접 한다.** clasp는 이 PC에 세팅·로그인 완료. clasp 미등록 앱이면 아듬샘에게 편집기 주소만 받아 clasp 등록 → 수정 배포까지 Claude가 끝낸다. 아듬샘에게 .gs 붙여넣기·배포를 시키지 않는다. 아듬샘은 "올려" 한마디로 승인만 한다.
- 실제 배포 순서는 `gas-deploy` 스킬을 따른다.

## clasp 작업 순서 (필수)
- **작업 시작 전 항상 `git pull` + `clasp pull` 먼저.** (편집기에서 직접 고친 내용이 있을 수 있음)
- clasp 명령은 앱별 폴더(`gas/<앱폴더>/`) 안에서 실행. 각 폴더의 `.clasp.json`에 그 앱의 스크립트 ID가 들어 있음.
- 시트에 붙은 스크립트는 `clasp list`로 안 나옴 → 새 앱은 아듬샘에게 스크립트 ID(편집기 ⚙️ 프로젝트 설정)를 한 번 받아 아래 표와 `.clasp.json`에 등록.
- `.clasprc.json`(clasp 로그인 정보)은 절대 커밋 금지 (`.gitignore` 처리됨).
- clasp 로그인 계정: 아듬샘 개인 계정

## GAS 프로젝트 제목 (2026-12-17 아듬샘 ㅇㅋ · 💡#16)
- 새 GAS 프로젝트 제목은 **앱 HTML 파일명에서 `.html`을 뺀 이름과 똑같이** 한다. 예: `Cheon-R-class-board.html` → GAS 제목 `Cheon-R-class-board`. 아듬샘께 묻지 않는다.

## clasp 등록 앱 목록
| 앱 | HTML | GAS 폴더 | 스크립트 ID | 웹앱 배포 ID (수정 배포용) |
|---|---|---|---|---|
| 수학여행 원정대 | `Cheon-R-field-trip-mission.html` | `gas/field-trip-mission/` | `1_8AlKEDH0Cyl8L7_JW1_EYZVoVBEzT1OCGOZJ-goaFfc77BIoJahHQRL` | `AKfycbxGEq0QsCsomLXIcskkfBoCKCCeeocvriW5pXQl0aZQmd4_ILDIL_Wz5cAz8T5GAJSJ5A` (@7 기준) |
| 사용자 등록부 (공용) | 여러 앱 (`Cheon-R-registry-GAS.gs`) | `gas/registry/` | `1G2a0L_xdk6QijrdFPyEmgZupq7kD41HFv0DyzMFfQzc__Odj9cfQD24Y` | `AKfycbzrgeAlZhEGyvp7vo_j0hgesVoIoI6T_GMayKJCfvOFaV5Sb3wO1xvackSeQLc3HQxsnQ` (@31 기준, 12-27 balmun-chip) |
| ACTIVITY CHECK | `Cheon-R-activity-check.html`, `-admin.html` | `gas/activity-check/` | `1Kvpj0j6Dn7bCc3rKAhSFQ3LBILsEMA82kgRx-FKGW3a1VJZ0s_gfdhYF` | `AKfycbxcq-l3dh_FjXE5UY_A8nAXT0ZQqVh2ezPJmQn_ONd-PO5PHDJ6twh5SCAkuMEujQLxrw` (@24 기준, 12-28 파일 첨부. `첨부` 파일은 드라이브 권한 필요 → 새 권한이 생기면 편집기에서 `첨부권한허용` 실행 뒤 배포) |
| 학년부보드 | `Cheon-R-grade-board.html` | `gas/grade-board/` | `1f43FOya4y4hcccGKfvohKmnn5YeHFhyQCXIoGUVa8Y8ptKlDKREXUaGC` | `AKfycbyesQYo3Rts-TlRgO-GmNz5K1MeDvJbfppd24lq1phGPiq8jLGbe5no_q5DA_WNHHgv` (@1 기준) |
| 수행평가 서명부 | `Cheon-R-student-score-signbook.html` | `gas/student-score-signbook/` | `1PNAYICx1nrD4CPpTyEUZ2Xug9LjC7YOOoc9nYxhcxtqvbhgBCFgx-WHB` | `AKfycbyb_zKdBHWbBU8RC04Ckn-k6V-vKLnMFtVAlo9tgPi1F9bx9APnV1NAC5nxCc7Ak6sV6A` (@1 기준) |
| CLASS BOARD (클래스보드) | `Cheon-R-class-board.html`, `-admin.html` | `gas/class-board/` | `13fg8qOKdL7SKBOVDSeePoQGwzio_iGjoOyyKzkIjB_LyNeioA4ZNW1uC` | `AKfycbzERKwAKTMf0pczTMmSpj2-jf905cyUQVKA6WoukJ6M5mmEdULhlPHCQ7H3NVzAcuVe` (@32 기준, GAS v14) |
| 수학탐험 | `Cheon-R-math-adventure.html` | `gas/math-adventure/` (원본 `Cheon-R-math-adventure-GAS.gs`와 같게. `appsscript.json`은 아직 없음 → 첫 clasp 배포 전 `clasp pull`로 받기) | `1eU8JJe9kHRwRweQCqBY-KYuPbRm8YHdhLzew361i4r428PE1ftsSVzIX` | `AKfycbxPioHkSgdh2h_RbbcIyhSmhNDG3EeM7FgE1cDp-eZSCbCbxQgnkyivkC074ZylR2C7` (@5 기준, 12-30 입장 잠금·대결 멈춤 수정) |
| 허리비서 | 🔒 비공개 | 비공개 저장소 `fond0316/claude-hq`의 `apps/mom-health/gas/` | 비공개 저장소에 기록 | 비공개 저장소에 기록 |
| 오답 노트 | `Cheon-R-wrong-note.html` | `gas/wrong-note/` (원본 `Cheon-R-wrong-note-GAS.gs`와 같게) | `1EXU3YNm-eFAqswrUZEgSbkg3GVPVRyOx_J7kyMKhcBlkqV5aUbyY8TOe` | 공개 저장소에 적지 않음 → `clasp deployments`로 확인 (비밀번호 시험·잠금 방해를 막으려고) |

## GAS 작업 때 먼저 알려줄 것
- 앱 GAS 작업을 시작할 때 docs/앱-GAS-목록.md에 스크립트 ID가 비어 있으면: "그 앱 시트 → 확장 프로그램 → Apps Script → 편집기 주소창을 통째로 복사해서 붙여 주세요"라고 안내하고, 주소에서 ID를 뽑아 표를 채운다.
- 수학여행원정대 첫 배포 직전: 학생 링크 ?gas= 뒤 주소가 AKfycbxGEq...인지 확인을 받고 배포. 확인 후 이 줄에 "(확인 완료 날짜)" 표시.
- clasp 세팅을 이어서 할 때는 `docs/clasp-인수인계.md`를 먼저 읽고, 남은 앱 순서대로 진행한다. 한 앱 끝날 때마다 그 파일도 갱신.
