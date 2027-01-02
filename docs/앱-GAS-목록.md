# 앱 ↔ GAS 목록

앱별 GAS(Apps Script) 짝을 정리한 표 (2026-12-02 기준, 읽기 전용 조사 결과).

- 앱 GAS는 대부분 **시트에 붙은 스크립트**라 `clasp list`에 나오지 않음 → 스크립트 ID는 앱 작업할 때마다 아듬샘에게 받아서 채우기 (시트 → 확장 프로그램 → Apps Script → ⚙️ 프로젝트 설정).
- 스크립트 ID를 채우면 `clasp deployments`로 배포 목록도 확인해서 배포 ID 칸을 채우고, `gas/<앱폴더>/`를 만든다.
- 여러 앱 HTML에 공통으로 들어 있는 `AKfycbzrgeAl…`는 각 앱 GAS가 아니라 **공용 사용자 등록부** 주소.
- 확신도: 확정 / 높음 / 보통 / 모름 (시트 이름·HTML 속 웹앱 주소로 추정한 값)

| 앱 | HTML | 짝 시트 (= GAS 위치) | 저장소 .gs | 스크립트 ID | 배포 ID | HTML 속 웹앱 주소 | 확신도 | 비고 |
|---|---|---|---|---|---|---|---|---|
| 수학여행 원정대 | `Cheon-R-field-trip-mission.html` | Cheon-R-field-trip-mission-2026(1-4) | ✅ (`gas/field-trip-mission/`) | `1_8AlKEDH0Cyl8L7_JW1_EYZVoVBEzT1OCGOZJ-goaFfc77BIoJahHQRL` | @7 `AKfycbxGEq0QsCsomLXIcskkfBoCKCCeeocvriW5pXQl0aZQmd4_ILDIL_Wz5cAz8T5GAJSJ5A` | 없음 (?gas=) | 확정 | clasp 등록 완료 |
| 사용자 등록부 (공용) | 여러 앱이 공유 | Cheon_R_Cheon-R-registry-GAS_배포용 어플 사용자 등록부(2026) | ✅ (루트 `Cheon-R-registry-GAS.gs` + `gas/registry/`) | `1G2a0L_xdk6QijrdFPyEmgZupq7kD41HFv0DyzMFfQzc__Odj9cfQD24Y` | @28 `AKfycbzrgeAlZhEGyvp7vo_j0hgesVoIoI6T_GMayKJCfvOFaV5Sb3wO1xvackSeQLc3HQxsnQ` | `AKfycbzrgeAl…` | 확정 | clasp 등록 완료 (`docs/clasp-인수인계.md` 기준). 옛 이름 `Cheon-R-class-board-registry-GAS.gs`는 폐기 파일(지울지는 아듬샘 결정) |
| CLASS BOARD | `Cheon-R-class-board.html`, `-admin.html` | Cheon_R_CLASS BOARD 2026(1-4) | ✅ | | | 등록부 주소만 | 높음 | |
| ACTIVITY CHECK | `Cheon-R-activity-check.html`, `-admin.html` | Cheon-R-activity-check-생기부점검 활동기록어플 | ✅ (`gas/activity-check/`) | `1Kvpj0j6Dn7bCc3rKAhSFQ3LBILsEMA82kgRx-FKGW3a1VJZ0s_gfdhYF` | @24 `AKfycbxcq-l3dh_FjXE5UY_A8nAXT0ZQqVh2ezPJmQn_ONd-PO5PHDJ6twh5SCAkuMEujQLxrw` | 등록부 주소만 | 확정 | clasp 등록 완료 · 배포 번호는 `gas.md`·`clasp-인수인계.md` 기준 @22로 맞춤(12-14, 실제 최신 번호는 다음 작업 때 `clasp deployments`로 확인) · 생기부연동 파일은 아듬샘 시트 전용으로 메인 프로젝트에 같이 있음 |
| 학년부보드 | `Cheon-R-grade-board.html` | (아듬샘 학년부보드 시트) | ✅ (`gas/grade-board/`, 루트 .gs 없음) | `1f43FOya4y4hcccGKfvohKmnn5YeHFhyQCXIoGUVa8Y8ptKlDKREXUaGC` | @1 `AKfycbyesQYo3Rts-TlRgO-GmNz5K1MeDvJbfppd24lq1phGPiq8jLGbe5no_q5DA_WNHHgv` | 없음 (?gas=) | 확정 | 2026-12-04 아듬샘이 주소 알려줌 · clasp clone만 함 (push·배포 안 함) |
| 수행평가 서명부 | `Cheon-R-student-score-signbook.html` | Cheon-R-student-score-signbook | ✅ (루트 `.gs` + `gas/student-score-signbook/`) | `1PNAYICx1nrD4CPpTyEUZ2Xug9LjC7YOOoc9nYxhcxtqvbhgBCFgx-WHB` | @1 `AKfycbyb_zKdBHWbBU8RC04Ckn-k6V-vKLnMFtVAlo9tgPi1F9bx9APnV1NAC5nxCc7Ak6sV6A` | 없음 (?gas=) | 확정 | 2026-12-08 Claude가 clasp로 시트·스크립트 새로 만들고 첫 배포 |
| 학부모상담예약 | `Cheon-R-consult-booking-2026.html` | Cheon-R-consult-booking-학부모상담-2026 | ✅ | | | 등록부 주소만 | 높음 | |
| KCSAT 감독 호출 보드 | `Cheon-R-KCSAT-call-board.html` | 시트 2개: Cheon-R-KCSAT-call-board / Cheon-R-KCSAT-call-board(해성교무공용 2026) | ✅ | | | 등록부 주소만 | 보통 | 확인 필요: 지금 쓰는 시트가 어느 쪽인지 |
| 진로 | `Cheon-R-career.html` | Cheon_R_career | ✅ | | | 없음 | 높음 | |
| 자율스터디 | `Cheon-R-class-study.html` | Cheon_R_class-study-2026학년도 담임_자율스터디 | ✅ | | | `AKfycbxDl-Nz…` | 높음 | |
| 섬 탈출 수학 테스트 | `Cheon-R-island-escape-math-test.html` | Cheon-R-island-escape-math-test | ✅ | | | 없음 | 높음 | |
| 섬 탈출 | `Cheon-R-island-escape.html` | Cheon-R-island-escape | ❌ | | | 없음 | 보통 | .gs 없음 |
| 수학탐구실 | `Cheon-R-MATH-EXPLORER-v1.html` | Cheon-R-MATH-EXPLORER-v1-2026 아듬's 수학탐구실 사용자등록부 | ❌ | | | `AKfycbzo2139…` | 보통 | .gs 없음 |
| 학생설문폼 | `Cheon-R-record-survey-form-2026.html` (+share) | Cheon_R_record-survey-form-2026학년도_학생설문폼 | ❌ | | | `AKfycbzARQxn…` | 높음 | .gs 없음 |
| 앱 런처 | `Cheon-R-Apps-launcher.html` | Cheon_R_Apps-launcher | ❌ | | | `AKfycbxnNLeG…` | 높음 | .gs 없음 |
| 마음일기 | `Cheon-R-mind.html` | Cheon-R-mind(마음일기) | ❌ | | | 없음 | 높음 | .gs 없음 |
| 레이스 크루 | `Cheon-R-race-crew.html` | Cheon-R-race-crew | ❌ | | | 없음 | 높음 | .gs 없음 |
| 학생상담 | `Cheon-R-student-consult-2026.html` | Cheon_R_2026학년도_학생상담(1-4) | ❌ | | | 없음 | 보통 | .gs 없음 |
| 생기부 AI | `Cheon-R-saengibu-ai-2026.html` (+share) | 이름이 맞는 시트 없음 | ❌ | | | `AKfycbxCB1e5…` | 모름 | 확인 필요: 짝 시트·계정 |
| 상장메이커 (학년부 기획 상장 메이커) | `Cheon-R-grade-office-awards.html` | 짝 시트 없음 (자체 GAS 없음 · 엑셀은 기기 안에서만 처리) | ❌ 필요 없음 | | | 등록부 주소만 (app=`awards`) | 높음 | 확인 필요: 공용 등록부 GAS의 APPS에 `awards`가 들어 있는지 |
| 성적 계산기 | `Cheon-R-exam-grade-calculator.html` | 짝 시트 없음 | ❌ | | | 등록부 주소만 | 모름 | 자체 GAS가 없을 수도 있음 |
| 생기부 AI 기기 동기화 | `Cheon-R-saengibu-ai-2026.html` | 모름 | ✅ (루트 `Cheon-R-saengibu-sync-GAS.gs`) | | | | 보통 | 12-14 추가. 생기부 AI의 `AKfycbxCB1e5…`가 이 GAS인지 확인 필요 · 생기부어플은 전용 방 담당 |
| 사라진 타임캡슐 | `Cheon-R-timecapsule-escape.html` | 선생님별 새 시트 (B구조, `?gas=`) | ✅ (루트 `Cheon-R-timecapsule-escape-GAS.gs`) | | | 없음 (?gas=) | 높음 | 12-14 추가. 배포용이라 아듬샘 본인 시트가 있으면 clasp 등록 대상 |
| 예비고1 개념지도 · 오개념OX · 연산드릴 | `Cheon-R-prehigh-math-map.html`, `-ox.html`, `-drill.html` | 짝 시트 없음 (등록부 GAS의 `prehigh` 기능 사용) | ❌ 필요 없음 | | | 등록부 주소만 (app=`prehigh-math`/`prehigh`) | 높음 | 12-14 추가 |
| 담임상담 AI | `Cheon-R-homeroom-counsel-ai.html` | 짝 시트 없음 | ❌ | | | 없음 | 보통 | 12-14 추가. 자체 GAS 없는 것으로 보임 |
| 생기부 점검기 | `Cheon-R-saengibu-checker.html` | 짝 시트 없음 | ❌ | | | 없음 | 보통 | 12-14 추가. docs/앱목록.md 별칭 표에 아직 없음 |
| 취미허브·하이록스·릴스편집기·삿포로여행·삿포로쇼핑 | 각 HTML | 짝 시트 없음 | ❌ | | | 없음 | 높음 | 12-14 추가. GAS 주소가 HTML에 없음 |

## 참고: 단독 스크립트 (`clasp list`에 나오는 것)
| GAS 프로젝트 | 스크립트 ID | 배포 | 비고 |
|---|---|---|---|
| Cheon-R's 비서 | `1vBOe5Z32v4dfLte7aNQxU5dxfIbsEBu_-uumUu1JjZqWDRkMNF0aQQh4` | @HEAD만 (버전 배포 없음) | 저장소 앱과 짝 없음 |
