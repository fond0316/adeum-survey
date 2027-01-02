# 인수인계: GAS 앱 clasp 세팅 (2026-12-04 기준)

다음 Claude가 이어받기 위한 메모. **시작 전에 CLAUDE.md와 docs/앱-GAS-목록.md를 먼저 읽는다.** 사용자 호칭은 반드시 "아듬샘".

## 목표
수학여행앱처럼 나머지 GAS 앱도 하나씩 clasp로 관리하게 세팅한다 (`gas/<앱폴더>/`).

## 현재 상태
- clasp 3.4.1 설치·로그인 완료 (`~/.clasprc.json`, .gitignore 처리 · 절대 커밋 금지).
- 세팅 끝난 앱:
  | 앱 | 폴더 | 스크립트 ID | 배포 ID |
  |---|---|---|---|
  | 수학여행 원정대 | `gas/field-trip-mission/` | `1_8AlKEDH0Cyl8L7_JW1_EYZVoVBEzT1OCGOZJ-goaFfc77BIoJahHQRL` | @7 `AKfycbxGEq0QsCsomLXIcskkfBoCKCCeeocvriW5pXQl0aZQmd4_ILDIL_Wz5cAz8T5GAJSJ5A` |
  | 사용자 등록부(공용) | `gas/registry/` | `1G2a0L_xdk6QijrdFPyEmgZupq7kD41HFv0DyzMFfQzc__Odj9cfQD24Y` | @28 `AKfycbzrgeAlZhEGyvp7vo_j0hgesVoIoI6T_GMayKJCfvOFaV5Sb3wO1xvackSeQLc3HQxsnQ` |
  | ACTIVITY CHECK | `gas/activity-check/` | `1Kvpj0j6Dn7bCc3rKAhSFQ3LBILsEMA82kgRx-FKGW3a1VJZ0s_gfdhYF` | @24 `AKfycbxcq-l3dh_FjXE5UY_A8nAXT0ZQqVh2ezPJmQn_ONd-PO5PHDJ6twh5SCAkuMEujQLxrw` |
  | 학년부보드 | `gas/grade-board/` | `1f43FOya4y4hcccGKfvohKmnn5YeHFhyQCXIoGUVa8Y8ptKlDKREXUaGC` | @1 `AKfycbyesQYo3Rts-TlRgO-GmNz5K1MeDvJbfppd24lq1phGPiq8jLGbe5no_q5DA_WNHHgv` |
  | CLASS BOARD | `gas/class-board/` | `13fg8qOKdL7SKBOVDSeePoQGwzio_iGjoOyyKzkIjB_LyNeioA4ZNW1uC` | @28 `AKfycbzERKwAKTMf0pczTMmSpj2-jf905cyUQVKA6WoukJ6M5mmEdULhlPHCQ7H3NVzAcuVe` (2026-12-17 등록, v10 수정 배포) |
- 등록부 메모 (12-04 오전 다른 세션 작업):
  - `gas/registry/Code.js` = 루트 `Cheon-R-registry-GAS.gs` (내용 동일, 상장메이커 `awards` 포함). 12-04 커밋 `1aca3df`로 저장소에 올라감 (등록부 자체점검 도구 `tools/registry-selftest.cjs`, `tools/gasmock.cjs`도 같이).
  - 남은 일: docs/앱-GAS-목록.md의 등록부 줄(스크립트 ID·배포 ID·.gs 칸)이 아직 비어 있음 → 채우기. 옛 파일 `Cheon-R-class-board-registry-GAS.gs` 처리(지우지 말고 아듬샘에게 묻기).
  - 편집기 코드와 로컬이 같은지는 다음 작업 시작 때 확인 (로컬에 안 올린 변경이 있을 수 있으니 `clasp pull` 전에 로컬 파일을 먼저 백업/커밋).

## 앱 하나당 절차 (세팅은 읽기만 — push·배포 안 함)
1. 아듬샘에게 편집기 주소를 받는다 (시트 → 확장 프로그램 → Apps Script → 주소창 통째로). `.../projects/<스크립트ID>/edit`에서 ID 추출.
2. `gas/<앱폴더>/`를 새로 만들고 그 안에서 `clasp clone <ID>`.
3. 받은 `Code.js`와 저장소 루트의 짝 `.gs`를 비교 → 다르면 아듬샘에게 보고 (어느 쪽이 최신인지 묻기).
4. `clasp deployments`로 웹앱 배포 ID 확인, HTML 속 웹앱 주소(AKfycb…)와 대조.
5. docs/앱-GAS-목록.md 표와 CLAUDE.md "clasp 등록 앱 목록"에 한 줄씩 추가.
6. diff 요약을 보여주고, 아듬샘이 "올려" 하면 main에 커밋·푸시 (메시지 한국어 한 줄, 작업 브랜치 안 씀).

## 규칙 (CLAUDE.md 요약)
- 작업 시작 전 `git pull` → 앱 폴더에서 `clasp pull`. push 전엔 반드시 pull (push는 편집기 코드를 통째로 덮어씀).
- 배포는 `--deploymentId`로 기존 ID에 "수정 배포"만. 새 배포 금지 (웹앱 주소 바뀜).
- 원본 대비 "삭제·변경 0줄, 추가만". 파일명에 버전 번호 안 붙임.
- 개인 비번이 남은 파일을 고칠 땐 개인 비번 정리도 같이 할지 먼저 묻기.

## 남은 앱 (폴더명은 제안)
| 앱 | 짝 .gs | 폴더(제안) | 먼저 물어볼 것 |
|---|---|---|---|
| ~~CLASS BOARD~~ ✅ 완료 (2026-12-17) | `Cheon-R-class-board-GAS.gs` | `gas/class-board/` | |
| 학부모상담 | `Cheon-R-consult-booking-2026.gs` | `gas/consult-booking/` | |
| KCSAT 수능감독 | `Cheon-R-KCSAT-call-board.gs` | `gas/kcsat-call-board/` | ⚠️ 시트 2개 중 지금 쓰는 쪽 |
| 경력노트(career) | `Cheon-R-career_gas.gs` | `gas/career/` | |
| 학급활동기록(자율스터디) | `Cheon-R-class-study-GAS.gs` | `gas/class-study/` | |
| 섬탈출테스트 | `Cheon-R-island-escape-math-test.gs` | `gas/island-escape-math-test/` | ⚠️ 보류 질문 |
| 섬탈출 | 없음 | `gas/island-escape/` | ⚠️ 보류 질문 |
| 수학탐구실 | 없음 | `gas/math-explorer/` | ⚠️ 보류 질문 |
| 학생설문폼 | 없음 | `gas/record-survey-form/` | |
| 런처 | 없음 | `gas/apps-launcher/` | |
| 마음기록 | 없음 | `gas/mind/` | |
| 레이스크루 | 없음 | `gas/race-crew/` | |
| 학생상담 | 없음 | `gas/student-consult/` | ⚠️ 보류 질문 |
| 생기부 AI | 없음 | `gas/saengibu-ai/` | ⚠️ 짝 시트·계정 모름 |
| 등급계산기 | 없음 | - | 자체 GAS 없을 수도 있음, 먼저 확인 |

- 상장메이커는 자체 GAS 없음 (등록부만 씀) → 세팅 불필요.
- ".gs 없음" 앱은 clone하면 코드가 처음 저장소에 들어옴. 루트에 짝 `.gs`를 따로 둘지 아듬샘에게 묻기.
- 별칭이 docs/앱목록.md 별칭 표와 정확히 같지 않으면 후보 2~3개를 보여주고 먼저 묻기.
- 한 앱 끝날 때마다 이 파일의 "세팅 끝난 앱" 표로 옮기고 "남은 앱"에서 지우기.
