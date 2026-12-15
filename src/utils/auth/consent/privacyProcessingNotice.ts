import type { LoginAction } from '../welcomeScreen'

/**
 * 로그인 계정별로 회원 식별·로그인 유지에 쓰는 정보. null 이면 모두 적는다.
 * 구글은 이메일을 받지 않는다(서버가 저장하지 않음) — 계정 식별자와, 이름이 있으면 닉네임만.
 */
export function accountInfoFor(provider: LoginAction | null): string {
  return provider === 'apple'
    ? 'Apple 사용자 식별자와 공유한 경우 이름'
    : provider === 'kakao'
      ? '카카오 회원번호와 닉네임'
      : provider === 'google'
        ? '구글 계정 식별자와 닉네임(이름이 있으면)'
        : '카카오 회원번호·닉네임(Apple 로그인은 사용자 식별자, 공유한 경우 이름. 구글 로그인은 구글 계정 식별자, 이름이 있으면 닉네임)'
}
