/**
 * 구글 로그인(react-native-nitro-google-signin) OAuth 클라이언트 ID.
 *
 * 모두 공개 값이다(앱 바이너리와 JS 번들에 어차피 그대로 들어간다). 비밀값(client secret)은 앱에 두지 않는다.
 * 이 파일은 app.config.ts(Node)에서도 읽으므로 react-native 등을 import 하지 않는다.
 *
 * - 웹 클라이언트 ID: 세 변형(개발·테스트·운영)이 같이 쓴다. 구글이 발급하는 ID 토큰의 aud 가 이 값이 되고,
 *   서버(POST /auth/google)가 aud 를 이 값으로 검사한다.
 * - iOS 클라이언트 ID: 번들 ID 마다 따로 만든다. 앱은 GIDConfiguration.clientID 로, 설정 플러그인은
 *   이를 뒤집은 URL scheme(com.googleusercontent.apps.<ID 앞부분>)으로 쓴다.
 * - Android 클라이언트 ID 는 코드에 두지 않는다. 구글 콘솔에 패키지 이름과 서명 SHA-1 을 등록만 하면 된다.
 * - Firebase 설정 파일(google-services.json, GoogleService-Info.plist)은 이 기능에 쓰지 않는다.
 */

export type GoogleAppVariant = 'development' | 'preview' | 'production'

export const GOOGLE_WEB_CLIENT_ID = '504827089481-2ibdd7k6ke7jh6fjfhhb26chrpmu62a0.apps.googleusercontent.com'

/** 변형(=번들 ID)별 iOS 클라이언트 ID. */
export const GOOGLE_IOS_CLIENT_IDS: Record<GoogleAppVariant, string> = {
  // com.hongikon.app
  production: '504827089481-b77nvr5agfkjs62f1fhpclghu1ipsdqt.apps.googleusercontent.com',
  // com.hongikon.app.preview
  preview: '504827089481-31u7dr7jm7ttc41sk7hbo3gj2698uean.apps.googleusercontent.com',
  // com.hongikon.app.dev
  development: '504827089481-rloa1csr2c2lv9simh8dqkn2ailv72na.apps.googleusercontent.com',
}

const CLIENT_ID_SUFFIX = '.apps.googleusercontent.com'

/** iOS 클라이언트 ID 를 뒤집은 URL scheme(REVERSED_CLIENT_ID). 구글 로그인 창이 앱으로 돌아올 때 쓴다. */
export function googleIosUrlScheme(iosClientId: string): string {
  if (!iosClientId.endsWith(CLIENT_ID_SUFFIX)) throw new Error(`iOS 클라이언트 ID 형식이 아닙니다: ${iosClientId}`)
  return `com.googleusercontent.apps.${iosClientId.slice(0, -CLIENT_ID_SUFFIX.length)}`
}
