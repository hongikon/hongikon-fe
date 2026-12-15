export type PendingAction = 'apple' | 'kakao' | 'google' | 'guest' | null

export type LoginAction = 'apple' | 'kakao' | 'google'

/**
 * 로그인 버튼 종류에 맞는 처리 함수를 고른다. 예전엔 'apple' 이 아니면 모두 카카오로 갔다 — 종류가 늘어도
 * 빠뜨리지 않게 하나씩 적고, 모르는 값은 타입 검사(never)에서 막는다.
 */
export function pickLoginHandler<T>(action: LoginAction, handlers: Record<LoginAction, T>): T {
  switch (action) {
    case 'apple':
      return handlers.apple
    case 'kakao':
      return handlers.kakao
    case 'google':
      return handlers.google
    default: {
      const unknown: never = action
      throw new Error(`알 수 없는 로그인 종류: ${String(unknown)}`)
    }
  }
}
