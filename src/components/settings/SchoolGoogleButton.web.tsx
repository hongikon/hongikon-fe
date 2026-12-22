import { useEffect, useRef } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { startSchoolGoogleSignIn } from '../../lib/schoolGoogleRedirect'
import { COLORS } from '../../constants/colors'
import { FONTS } from '../../constants/typography'

/** 웹은 늘 쓸 수 있다. 네이티브(SchoolGoogleButton.tsx)는 바이너리마다 달라 같은 이름의 함수로 맞춘다. */
export function isSchoolGoogleAvailable(): boolean {
  return true
}

/** 누르면 Google 로그인 팝업을 연다. hd 로 학교 계정을 먼저 보여 주고, 도메인 검사는 서버가 한다. */
export default function SchoolGoogleButton({
  onToken,
  onError,
  disabled = false,
}: {
  onToken: (idToken: string, nonce: string) => void
  onError?: (error: unknown) => void
  disabled?: boolean
}) {
  // 팝업이 떠 있는 동안 부모가 다시 그려질 수 있어 끝났을 때의 콜백을 부른다. 인증 창을 닫았으면 인증하지 않는다(한 번 하면 못 바꾼다).
  const callbacksRef = useRef({ onToken, onError })
  callbacksRef.current = { onToken, onError }
  const mountedRef = useRef(false)
  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  const handlePress = () =>
    startSchoolGoogleSignIn((result) => {
      if (!mountedRef.current) return
      if (result.kind === 'ok') callbacksRef.current.onToken(result.idToken, result.nonce)
      else callbacksRef.current.onError?.(new Error(result.message))
    })

  return (
    <View style={styles.box}>
      <Pressable
        onPress={handlePress}
        disabled={disabled}
        style={({ pressed }) => [styles.redirect, (pressed || disabled) && { opacity: 0.6 }]}
        accessibilityRole="button"
        accessibilityLabel="Google 계정으로 계속하기"
      >
        <GoogleG />
        <Text style={styles.redirectText}>Google 계정으로 계속하기</Text>
      </Pressable>
    </View>
  )
}

/** Google 'G' 로고(공식 색). */
function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.1 5.5c4.2-3.9 6.6-9.6 6.6-16.9z" />
      <path fill="#FBBC05" d="M10.5 28.7c-.5-1.5-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.3 0 20 0 24s.9 7.7 2.6 10.8l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.1-5.5c-2 1.4-4.6 2.2-8.8 2.2-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  )
}

const styles = StyleSheet.create({
  box: { alignItems: 'center', minHeight: 44 },
  redirect: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    width: 320,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#DADCE0',
    backgroundColor: COLORS.white,
  },
  redirectText: { fontFamily: FONTS.medium, fontSize: 14, color: '#3C4043' },
})
