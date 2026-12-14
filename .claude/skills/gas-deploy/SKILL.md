---
name: gas-deploy
description: adeum-survey의 GAS(.gs)를 clasp로 편집기에 올리고 "수정 배포"까지 하는 절차. 아듬샘이 GAS 수정 후 "올려", "배포해줘"라고 할 때 사용.
---

# GAS 배포 절차 (clasp · 수정 배포)

1. `git pull` → 해당 `gas/<앱폴더>/`에서 `clasp pull` (편집기에서 직접 고친 게 있는지 확인). 다르면 먼저 알리고 합치기.
2. 저장소 루트의 `.gs` 원본과 `gas/<앱폴더>/` 코드를 맞춤. 연동된 HTML도 같이 확인.
3. 검증: 문법 검사 + GAS 모의 서버 테스트. **등록부(`gas/registry/`)면** `registry.md`의 자체점검(옛/새 비교) 필수.
4. diff 요약 + 테스트 결과를 보여주고 **"올려" 승인을 매번** 받기.
5. `clasp push` → `clasp deploy --deploymentId <gas.md 표의 웹앱 배포 ID>` (새 배포 금지 — 주소 바뀜).
6. 배포 후 확인: 웹앱 주소로 읽기 전용 요청(예: 등록부는 `?action=check`, `?action=backupInfo`).
7. `gas.md` 표의 버전(@n 기준) 갱신, git 커밋·main 푸시.
8. 되돌리기: `clasp update-deployment <배포ID> -V <이전 버전>`.

clasp 미등록 앱이면: 아듬샘에게 편집기 주소만 받아 스크립트 ID를 뽑고 `clasp clone` → 위 순서. 아듬샘에게 붙여넣기·배포를 시키지 않는다.
