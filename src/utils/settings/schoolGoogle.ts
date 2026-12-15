/** 학교 Google 계정의 도메인. 구글 창에 주는 힌트일 뿐이고, 도메인 검사는 서버가 한다. */
export const SCHOOL_GOOGLE_DOMAIN = 'g.hongik.ac.kr'

/**
 * 앱의 구글 창에서 난 오류(requestGoogleSignIn 이 던진 것, 취소 제외)를 화면 문구로. 원문은 영어라 그대로 보이지 않는다.
 * 구글 패키지(react-native-nitro-google-signin 2.3.1)의 값을 import 하지 않으려고(옛 바이너리 보호) code·message 로만 가른다.
 * - 다른 도메인 계정: Android 는 계정을 고른 뒤에 패키지가 걸러 던진다. 전용 코드가 없어 문구로 알아본다.
 * - noSavedCredentialFound: 기기에 쓸 수 있는 구글 계정이 없다(buildGoogleLoginRequest 가 문구에 넣는다).
 */
export function schoolGoogleErrorMessage(error: unknown): string {
  const { code, message } = (typeof error === 'object' && error !== null ? error : {}) as { code?: unknown; message?: unknown }
  const text = typeof message === 'string' ? message : ''
  if (text.includes('required Google Workspace domain')) {
    return `학교 Google 계정(@${SCHOOL_GOOGLE_DOMAIN})이 아니에요. 학교 계정을 골라 다시 시도해 주세요.`
  }
  if (text.includes('noSavedCredentialFound')) {
    return `이 기기에서 Google 계정을 찾지 못했어요. 기기 설정에서 학교 계정(@${SCHOOL_GOOGLE_DOMAIN})을 추가한 뒤 다시 시도해 주세요.`
  }
  if (code === 'PLAY_SERVICES_NOT_AVAILABLE') {
    return 'Google Play 서비스를 업데이트한 뒤 다시 시도해 주세요.'
  }
  return 'Google 계정 확인을 마치지 못했어요. 잠시 뒤 다시 시도해 주세요.'
}
