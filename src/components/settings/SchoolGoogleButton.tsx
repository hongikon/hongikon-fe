import { useEffect, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { getGoogleButton, isGoogleSignInAvailable, isGoogleSignInCanceled, requestGoogleSignIn } from '../../lib/googleAuth'
import { SCHOOL_GOOGLE_DOMAIN } from '../../utils/settings/schoolGoogle'

/**
 * 이 기기에서 학교 Google 인증 버튼을 쓸 수 있는지. 네이티브 모듈이 없는 옛 바이너리(OTA 로 이 JS 만 받은 앱)는 false 라
 * 화면이 웹 인증을 안내한다. 바이너리마다 달라 상수가 아니라 그릴 때 부르는 함수다.
 */
export function isSchoolGoogleAvailable(): boolean {
  return isGoogleSignInAvailable()
}

interface Props {
  /** 구글 ID 토큰과 원본 nonce(해시 전). 서버 인증은 받는 쪽이 한다 — 여기서 로그인 API 는 부르지 않는다. */
  onToken: (idToken: string, nonce: string) => void
  /** 구글 창에서 난 오류. 사용자가 창을 닫은 것은 오류가 아니라 부르지 않는다. */
  onError?: (error: unknown) => void
  /** 서버 확인 중처럼 바깥 사정으로 막을 때. */
  disabled?: boolean
}

/** 학교 Google 계정 인증 버튼(iOS·Android). 로그인 화면과 같은 구글 공식 버튼을 쓴다. 웹은 SchoolGoogleButton.web.tsx. */
export default function SchoolGoogleButton({ onToken, onError, disabled = false }: Props) {
  const [pending, setPending] = useState(false)
  /** 다시 그려지기 전에 들어온 두 번째 누름까지 막는다. */
  const pendingRef = useRef(false)
  const mountedRef = useRef(false)
  // 구글 창이 떠 있는 동안 부모가 다시 그려졌을 수 있어(액세스 토큰 재발급 등) 끝났을 때의 콜백을 부른다.
  const callbacksRef = useRef({ onToken, onError })
  callbacksRef.current = { onToken, onError }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const handlePress = async () => {
    if (pendingRef.current || disabled) return
    pendingRef.current = true
    setPending(true)
    try {
      const { idToken, nonce } = await requestGoogleSignIn({ hostedDomain: SCHOOL_GOOGLE_DOMAIN })
      // 그사이 인증 창을 닫았으면 인증하지 않는다(한 번 인증하면 바꿀 수 없다).
      if (mountedRef.current) callbacksRef.current.onToken(idToken, nonce)
    } catch (error: unknown) {
      if (isGoogleSignInCanceled(error)) return
      if (__DEV__) console.warn('학교 구글 인증 실패:', error)
      if (mountedRef.current) callbacksRef.current.onError?.(error)
    } finally {
      pendingRef.current = false
      if (mountedRef.current) setPending(false)
    }
  }

  const GoogleButton = getGoogleButton()
  if (!GoogleButton) return null
  const blocked = pending || disabled
  return (
    <View pointerEvents={blocked ? 'none' : 'auto'} style={styles.wrap}>
      <GoogleButton
        signInBehavior="none"
        onPress={() => void handlePress()}
        colorScheme="light"
        size="wide"
        disabled={blocked}
        loading={pending}
        style={styles.button}
        accessibilityLabel="학교 Google 계정으로 인증하기"
      />
    </View>
  )
}

const styles = StyleSheet.create({
  // 로그인 화면(WelcomeScreen)의 구글 버튼과 같은 크기.
  wrap: { alignItems: 'center' },
  button: { width: '100%', height: 48 },
})
