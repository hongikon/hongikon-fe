/** 어떤 계정으로 로그인했는지. 기기 저장 값(LOGIN_PROVIDER_KEY)과 같은 글자다. React Native 의존 없음(테스트용). */
export type LoginProvider = 'kakao' | 'apple' | 'google' | 'demo'

const KNOWN_PROVIDERS: readonly LoginProvider[] = ['kakao', 'apple', 'google', 'demo']

/**
 * 기기에 저장된 로그인 종류를 읽는다.
 * - 값이 없으면(Apple 로그인 추가 전에 로그인한 사용자) 카카오 — 그때는 카카오 로그인뿐이었다(기존 동작).
 * - 아는 값이면 그대로.
 * - 모르는 값이면 null. 예전엔 무엇이든 카카오로 바꿔, 이 JS 가 모르는 로그인 종류(더 새 버전이 저장한 값 등)를
 *   카카오 계정으로 잘못 보였다. null 이면 화면은 로그인 종류를 정하지 않은 것으로 다룬다.
 */
export function toLoginProvider(value: string | null): LoginProvider | null {
  if (value === null || value === '') return 'kakao'
  return (KNOWN_PROVIDERS as readonly string[]).includes(value) ? (value as LoginProvider) : null
}
