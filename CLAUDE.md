@AGENTS.md

# hongikon-fe — Claude 작업 안내

홍익온 앱(Expo, iOS·Android·웹 공용)과 웹(hongikon.com, Netlify). 이 파일은 매번 읽히므로 짧게 두고, 자세한 내용은 `docs/` 아래 주제 폴더에 나눠 둔다.

## 문서 고르는 법

1. 요청을 아래 표의 키워드와 맞춰 주제 폴더를 고른다(여러 개면 모두).
2. 그 폴더의 `README.md`(목록)를 먼저 읽고, 목록이 가리키는 파일만 연다. 폴더 전체를 읽지 않는다.
3. 맞는 주제가 없으면 `docs/worklog.md` 를 날짜·키워드로 검색한다(전체를 읽지 않는다).

| 주제 폴더 | 이런 요청일 때 (키워드) |
|---|---|
| [`docs/rag_system/`](docs/rag_system/README.md) | 물어보기 탭, 챗봇 화면, chatbot, ask, 평가 스크립트(`scripts/ask`), 안내 원문·색인 데이터 — 서버 쪽은 `../hongikon-be/docs/rag_system/` |
| [`docs/design/`](docs/design/README.md) | 기능 설계, 구현 계획, 근처 제휴 알림(위치·지오펜스), 실시간 제보, 학생 생활 팁 |
| [`docs/uiux/`](docs/uiux/README.md) | 화면 디자인, UI, UX, 설정 화면, 컴포넌트 모양, 애니메이션, 문구 톤 |
| [`docs/api/`](docs/api/README.md) | API 연동, 백엔드 스키마, DB 테이블, 제보 API, 프론트-백엔드 대조 |
| [`docs/release/`](docs/release/README.md) | 스토어 출시, App Store, Play, TestFlight, 심사, EAS 빌드, OTA(eas update), Netlify 웹 배포 |
| [`docs/data/`](docs/data/README.md) | 제휴업체 데이터, 제휴 반영 대기, 데이터 충돌 |
| [`docs/process/`](docs/process/README.md) | 브랜치, PR base, 작업 로그 쓰는 법 |
| `docs/worklog.md` | 언제 무엇을 바꿨나, 과거 결정의 이유 |

서버 쪽 문서는 `../hongikon-be/CLAUDE.md` 의 표를 본다. 스토어 문안·스크린샷·제출 체크리스트는 저장소 밖 `../hongikon-app/`, 조사·보안·법률 문서는 `../docs/`(작업 폴더 `CLAUDE.md`).

## 항상 지킬 것

- 패키지 관리자는 `pnpm`.
- 작업 브랜치는 `dev` 에서 갈라 `dev` 로 합친다. `main` 은 `dev` → `main` 릴리스로만 바뀌고, `main` 에 푸시하면 Netlify 가 hongikon.com 에 배포한다(`docs/process/branching.md`).
- JS 만 바뀌면 OTA 로, 네이티브 설정(권한·아이콘·네이티브 모듈·app.json 네이티브 값)이 바뀌면 새 빌드로 낸다(`docs/release/release-build.md`). runtimeVersion 은 앱 버전을 따른다.
- 사용자에게 보이는 문구에 이모지를 쓰지 않는다. 앱 아이콘과 남색 팔레트(`src/constants/colors.ts`)를 쓴다.
- 키 실제 값은 저장소·이슈·채팅에 남기지 않는다.

## 새 문서를 둘 곳

- 위 표의 주제에 맞는 폴더에 두고, 그 폴더 `README.md` 목록에 한 줄을 더한다.
- 맞는 폴더가 없으면 새 폴더를 만들고 `README.md` 와 위 표의 한 줄을 함께 더한다.
- 문서 안에서 다른 문서를 가리킬 때는 저장소 기준 경로(`docs/release/release-build.md`)를 쓴다.
