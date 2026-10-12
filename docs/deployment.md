# 배포·앱 제공 가이드

| 구성 | 주소 | 호스팅 |
|---|---|---|
| 백엔드 API | `https://api.hongikon.com` (Swagger: `/swagger-ui/index.html`, 상태: `/status`) | EC2 + Nginx + Let's Encrypt (`hongikon-be/deploy/`) |
| 웹판 | `https://hongikon.com` | Netlify |
| 앱 | iOS/Android 스토어 | EAS Build/Submit |

## 1. 도메인 DNS (도메인 구매처 관리 화면)

| 호스트 | 타입 | 값 | 용도 |
|---|---|---|---|
| `api` | A | `54.180.195.51` (EC2 Elastic IP) | 백엔드 |
| `@` (루트) | A | `75.2.60.5` (Netlify 로드밸런서) | 웹판 |
| `www` | CNAME | `<Netlify 사이트명>.netlify.app` | 웹판 |

반영 확인: `dig +short api.hongikon.com` 이 EC2 IP를 돌려줄 때까지 기다린다(보통 수 분~수 시간).

## 2. 백엔드 HTTPS (EC2)

```bash
cd ~/hongikon-be && git pull
sudo EMAIL=<인증서 알림 받을 이메일> bash deploy/setup-https.sh
```

스크립트가 DNS 반영·백엔드 기동을 먼저 확인하고, Nginx 설정 설치 → 인증서 발급 → http→https 리다이렉트 → `https://api.hongikon.com/status` 확인까지 한다. 인증서 갱신은 certbot 타이머가 자동으로 한다.

이어서:
- 카카오 개발자 콘솔 → Redirect URI에 `https://api.hongikon.com/login/oauth2/code/kakao` 추가
- 스크립트는 IP 직접 접속용 기존 기본 사이트를 끄고, 도메인이 아닌 Host 요청은 끊는다(444). 그래서 `http://54.180.195.51` 로는 더 이상 접속되지 않는다
- 백엔드 컨테이너는 `-p 127.0.0.1:8080:8080` 으로 띄운다(스크립트가 외부 바인딩이면 경고한다)

## 3. 웹판 (Netlify)

Site configuration → Domain management → `hongikon.com` 추가(Primary), `www` 는 자동 리다이렉트. HTTPS 인증서는 Netlify가 자동 발급한다.
`netlify.toml` 이 `/api/*` 를 `https://api.hongikon.com` 으로 프록시하므로 백엔드 CORS 설정은 필요 없다. Netlify 대시보드에 `EXPO_PUBLIC_API_BASE_URL` 이 남아 있으면 지운다(`netlify.toml` 값 `/api` 를 써야 한다).

## 4. 앱 빌드·제출

**반드시 2단계(`https://api.hongikon.com/status` 응답)가 끝난 뒤에 빌드한다.** 앱은 https만 허용하므로 그 전에 만든 빌드는 서버에 붙지 못한다.

```bash
npm i -g eas-cli && eas login
eas build --profile preview --platform android     # 내부 테스트용 APK
eas build --profile production --platform android  # Play 스토어용 AAB
eas build --profile production --platform ios      # App Store용 (Apple 개발자 계정 필요)
eas submit --profile production --platform android|ios
```

`production` 은 `appVersionSource: remote` + `autoIncrement` 라 빌드 번호를 EAS가 올린다. 사용자에게 보이는 `version` 은 `app.json` 에서 직접 올린다.

스토어 제출·TestFlight·OTA 규칙·콘솔 체크리스트는 [release-build.md](./release-build.md) 를 본다.

## 실행 환경 (개발 / 테스트 / 운영)

`app.config.ts` 가 `APP_VARIANT` 에 따라 앱 이름과 패키지 id 를 갈라준다. 패키지 id 가 달라
한 기기에 세 가지를 나란히 깔 수 있고, 앱 상태 화면의 '빌드 환경' 줄에서 지금 보고 있는 게
어느 빌드인지 확인할 수 있다.

| 환경 | 만드는 법 | 앱 이름 | 패키지 id |
|---|---|---|---|
| 개발 | `pnpm dev` (또는 `eas build --profile development`) | 캠퍼스온 (개발) | `com.hongikon.app.dev` |
| 테스트 | `eas build --profile preview` | 캠퍼스온 (테스트) | `com.hongikon.app.preview` |
| 운영 | `eas build --profile production` | 캠퍼스온 | `com.hongikon.app` |

카카오 로그인 복귀 주소(`hongikon://`)는 백엔드가 고정으로 들고 있어 세 빌드가 같다. 두 개
이상 깔려 있으면 로그인 후 어느 앱으로 돌아갈지 OS 가 고르므로, 로그인 흐름을 검증할 땐
한 번에 하나만 설치한다.

## 환경변수가 들어가는 곳

| 대상 | 설정 위치 | `EXPO_PUBLIC_API_BASE_URL` |
|---|---|---|
| 로컬 개발 | `.env` (`.env.example` 참고) | `https://api.hongikon.com` |
| 로컬 + 로컬 백엔드 | `pnpm dev:local` | `http://localhost:8080` |
| EAS 빌드 | `eas.json` 의 `build.base.env` | `https://api.hongikon.com` |
| Netlify 웹 | `netlify.toml` | `/api` (프록시) |

실기기에서 로컬 백엔드에 붙을 땐 `localhost` 가 아니라 PC 의 LAN IP 를 `.env` 에 적는다
(Android 에뮬레이터는 `10.0.2.2`). iOS 는 `NSAllowsLocalNetworking` 으로 이 경우만 열어 뒀다.

`.env` 는 git·EAS 업로드에서 빠지므로 빌드용 공개값은 `eas.json` 에 둔다. 시크릿에는 `EXPO_PUBLIC_` 접두사를 붙이지 않는다.

## 전송 보안

- iOS: `NSAllowsArbitraryLoads: false` (Expo 기본 템플릿은 `true` 라 명시적으로 막았다). `NSAllowsLocalNetworking` 은 로컬 백엔드 개발용으로 남긴다.
- Android: 릴리스 빌드는 기본적으로 평문 http를 막는다. 로컬 http 백엔드로 개발할 땐 개발 빌드(디버그)로 붙는다.

## 로고·아이콘

원본 SVG는 `assets/brand/` 에 있다. 교체 후 `pnpm icons:generate` 로 `assets/` 의 아이콘·스플래시·파비콘 PNG를 다시 만든다.
