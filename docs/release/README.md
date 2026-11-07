# release — 출시·배포

스토어 문안·스크린샷·키·제출 체크리스트는 저장소 밖 `../hongikon-app/`. OTA 는 `pnpm update:<프로필>`(`scripts/eas-update.mjs`).

| 파일 | 담은 것 | 읽을 때 |
|---|---|---|
| `release-build.md` | 스토어 빌드·제출, TestFlight, OTA 규칙, 콘솔 체크리스트 | 앱을 빌드·제출하거나 OTA 를 올릴 때 — 먼저 이것 |
| `deployment.md` | 웹(Netlify)·백엔드 배포와 앱 제공 방식 | hongikon.com 배포, 환경 변수 |
| `nearby-store-submission-plan.md` | 근처 제휴 알림 App Store·Play 심사 준비 — 심사 메모, App Privacy, 순서 | 위치 권한이 든 버전을 제출할 때 |
| `nearby-partner-alert-release-plan.md` | 근처 제휴 알림 고도화와 출시 계획, 끄기(수신 거부) | 알림 기능의 출시 단계·스위치를 바꿀 때 |
