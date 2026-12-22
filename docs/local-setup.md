# 로컬에서 커뮤니티 기능 확인하기

운영 서버(api.hongikon.com)에는 아직 커뮤니티 API 가 없어서, 앱 `dev` 만 받아서는 커뮤니티가 비거나 오류가 납니다.
서버(hongikon-be)도 `dev` 로 받아 내 컴퓨터에서 같이 띄워야 합니다. 아래 순서대로 하면 됩니다.

## 0. 준비물

- Java 17, MySQL(실행 중), Node 22 이상, pnpm
- 서버·앱 저장소 둘 다 `dev` 최신: `git pull origin dev`
  - 앱에 `scripts/dev/dev-login.html` 이 없다면 아직 최신 `dev` 를 받지 않은 것입니다.

## 1. 서버(hongikon-be)

1. 로컬 DB 에 `hongmap` DB 와 `hongmap_app` 계정이 있어야 합니다(서버 README 의 '로컬 실행 방법').
2. `application-local.properties` 를 만듭니다(깃에 없습니다. DB 주소·계정 같은 비밀 값은 파일에만 두고 채팅·깃에 남기지 않습니다).
3. **DB 스크립트를 먼저 실행합니다.** 서버는 `ddl-auto=validate` 라서 테이블·컬럼이 없으면 뜨지 않습니다. 이미 적용돼 있으면 "이미 있음" 오류는 무시해도 됩니다.
   - `db/add_posts_building_2026_12_16.sql` (글의 건물 태그)
   - `db/create_community_visits_2026_12_16.sql` (이용 현황)
   - `db/create_ask_consents_2026_12_15.sql` (물어보기 동의)
4. `local` 프로필로 실행합니다. **`local` 이 아니면 테스트 로그인이 열리지 않습니다.**
   ```
   SPRING_PROFILES_ACTIVE=local ./gradlew bootRun
   ```
   기본 포트는 8080 입니다.
5. 학교 인증까지 써 보려면 환경 변수 `SCHOOL_VERIFICATION_KEY_SECRET` 에 로컬용 아무 긴 문자열을 넣습니다. 없으면 인증이 꺼져 있습니다(503).
   Google 로그인은 `GOOGLE_CLIENT_IDS` 가 있어야 하고 필수는 아닙니다.

## 2. 테스트 계정을 관리자로 만들기 (가장 많이 막히는 곳)

커뮤니티 탭은 **관리자 계정에만** 보입니다(`src/navigation/TabNavigator.tsx`).
서버의 테스트 토큰(`/auth/test-token`)은 계정을 일반 회원으로 만들어서, 한 번 로그인한 뒤 DB 에서 관리자로 바꿔야 합니다.

1. 아래 3단계의 `dev-login.html` 로 한 번 로그인해 테스트 계정을 만듭니다(이때는 탭이 안 보입니다).
2. MySQL 에서 실행합니다.
   ```sql
   UPDATE users SET role = 'ADMIN' WHERE social_id = 'test-account';
   ```
3. 앱을 새로고침하면 하단에 커뮤니티 탭이 보입니다. 권한은 요청마다 DB 에서 읽어 바로 반영됩니다.

## 3. 앱(hongikon-fe)

1. `pnpm install`
2. `.env.example` 을 `.env` 로 복사합니다. 서버 주소는 로컬 서버를 가리켜야 합니다.
   - 웹·iOS 시뮬레이터: `EXPO_PUBLIC_API_BASE_URL=http://localhost:8080`
   - 간단히는 `pnpm dev:local`(이 값으로 띄움). 웹은 `pnpm dev:local` 실행 후 `w`.
   - **Windows 는 `pnpm dev:local` 이 동작하지 않습니다**(환경 변수를 앞에 붙이는 형태라서). `.env` 에 `EXPO_PUBLIC_API_BASE_URL=http://localhost:8080` 을 넣고 `pnpm dev` 로 띄웁니다.
3. 테스트 로그인 도우미를 `public/` 에 복사합니다(복사본은 `.gitignore` 라 깃에 올라가지 않습니다).
   ```
   cp scripts/dev/dev-login.html public/dev-login.html
   ```
4. 브라우저에서 엽니다. 서버가 8080 이면 `?api=` 를 붙입니다(도우미 기본값은 8198).
   ```
   http://localhost:8081/dev-login.html?api=http://localhost:8080
   ```
   로그인되면 `/community` 로 이동합니다. `?api=` 는 `localhost`·`127.0.0.1` 주소만 받습니다.

## 4. 보이는 것

- 커뮤니티 홈: 게시판 5×2(정보·자유·질문·장터·모집 / 분실물·작품·캠퍼스·건물·누구나), 이용 현황 줄, 지금 뜨는, 인기 3개, 새 글
- 건물 게시판: 건물 칩 고르기, 글쓰기에서 건물 태그
- 누구나 게시판: 학교 인증 없이 글쓰기
- 학교 인증 화면은 설정 > 학교 인증(관리자에게만)

## 막히면 (증상 → 원인)

| 증상 | 원인 |
|---|---|
| `scripts/dev` 폴더가 없음 | 앱을 최신 `dev` 로 받지 않음 → `git pull origin dev` |
| `dev-login.html` 이 404 | 3단계 복사를 안 함 |
| "서버에 연결하지 못했어요" / 응답 404·401 | 서버가 `local` 프로필이 아님, 서버가 안 떠 있음, `?api=` 포트가 서버와 다름 |
| 서버가 시작하지 못함 | 위 DB 스크립트를 안 돌림(`validate` 오류), 로컬 DB 접속 설정 파일이 없음 |
| 로그인은 되는데 커뮤니티 탭이 없음 | 2번 관리자 지정을 안 함 |
| 커뮤니티는 열리는데 목록이 비거나 오류 | 앱이 운영 서버를 바라봄(`.env` 의 `EXPO_PUBLIC_API_BASE_URL`), 서버를 `dev` 로 안 받음 |
| 다른 기기(폰·다른 PC)에서 안 됨 | `localhost` 는 그 기기 자신을 가리킴. 서버·앱 모두 내 컴퓨터의 내부 주소(`192.168.x.x`)로 접근하게 하고, 실기기 API 주소도 그 주소로 바꿔야 함 |
| 폰 웹에서 Google 로그인이 안 됨 | Google 은 IP 주소(`http://192.168...`)를 리디렉션 주소로 받지 않음. 개발 중에는 `localhost`·https 도메인만 됨 |

## 알아둘 점

- 이 방식은 **로컬 확인용**입니다. 운영(hongikon.com)에서 보려면 서버·앱을 `main` 으로 릴리스해야 합니다.
- 학교 Google 로그인(사파리 등)을 실제 계정으로 확인하려면 Google 콘솔의 승인된 리디렉션 URI 가 필요합니다. 진행 상황은 이슈 #130.
- TestFlight·스토어 앱에는 이 변경이 아직 없습니다(새 빌드·OTA 필요).

## 5. 카카오 로그인을 로컬에서 확인하기

관리자로 만드는 테스트 로그인(2번) 대신 실제 카카오 로그인을 로컬에서 보고 싶을 때 씁니다.

1. 서버 README 의 '개발용 카카오 앱 만들기' 순서로 **내 개발용 카카오 앱**을 만들고, 서버 `application-local.properties` 에 내 키를 넣습니다. 운영 카카오 앱의 키는 쓰지 않고, 키 값은 메신저·문서·커밋에 남기지 않습니다.
2. 서버를 `local` 프로필로 띄웁니다(위 1번).
3. 서버 로그인 화면만 따로 보려면 브라우저에서 `http://localhost:8080/oauth2/authorization/kakao` 를 엽니다. 카카오 동의 화면이 뜨고, 끝나면 로컬 DB 의 `users` 에 회원이 생깁니다.
4. 이 뒤의 `hongikon://auth/callback` 이동은 앱을 여는 주소라 PC 브라우저에서는 열리지 않는 것이 정상입니다.

### 로그인이 자꾸 풀리거나 이상할 때

| 증상 | 원인과 해결 |
|---|---|
| 로컬 서버에 붙었는데 로그인이 만료됐다고 반복해서 나옴 | 브라우저 `localhost:8081` 의 저장소(localStorage)에 **운영 서버에서 받은 토큰**이 남아 있음. 개발자 도구 > Application > Local Storage > `http://localhost:8081` 의 항목을 지우고 새로고침 |
| 심사용 로그인 호출이 404 | 로컬 서버는 심사용 로그인이 꺼져 있어서 정상 |

### 운영 서버에 연결된 채로 테스트할 때 주의

`.env` 의 `EXPO_PUBLIC_API_BASE_URL` 이 운영 서버를 가리키면, 올린 **테스트 제보가 바로 공개**됩니다(새 제보 자동 게시가 기본값). 테스트는 로컬 서버로 하고, 운영에 올렸다면 바로 직접 삭제합니다.
