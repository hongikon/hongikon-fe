import { useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { GOOGLE_WEB_CLIENT_ID } from '../../constants/googleAuth'
import { createAppleNonce } from '../../lib/appleNonce'
import { isFedcmSupported, startSchoolGoogleRedirect } from '../../lib/schoolGoogleRedirect'
import { COLORS } from '../../constants/colors'
import { FONTS } from '../../constants/typography'

const SCRIPT = 'https://accounts.google.com/gsi/client'

type GoogleId = {
  initialize: (options: object) => void
  renderButton: (parent: HTMLElement, options: object) => void
}

const googleId = () => (window as unknown as { google?: { accounts: { id: GoogleId } } }).google?.accounts.id

/** 웹은 늘 쓸 수 있다. 네이티브(SchoolGoogleButton.tsx)는 바이너리마다 달라 같은 이름의 함수로 맞춘다. */
export function isSchoolGoogleAvailable(): boolean {
  return true
}

/** Google 이 그려 주는 공식 버튼. hd 로 학교 계정 선택을 먼저 보여 주고, 도메인 검사는 서버가 한다. */
export default function SchoolGoogleButton({ onToken }: { onToken: (idToken: string, nonce: string) => void }) {
  // 크롬처럼 FedCM 이 되면 Google 버튼(계정 선택창), 사파리 등은 팝업이 결과를 못 넘기고 흰 화면에서 멈추므로
  // Google 인증 페이지로 이동했다가 돌아오는 방식을 쓴다.
  if (!isFedcmSupported()) return <RedirectButton />
  return <GsiButton onToken={onToken} />
}

function RedirectButton() {
  return (
    <View style={styles.box}>
      <Pressable
        onPress={startSchoolGoogleRedirect}
        style={({ pressed }) => [styles.redirect, pressed && { opacity: 0.8 }]}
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

function GsiButton({ onToken }: { onToken: (idToken: string, nonce: string) => void }) {
  const box = useRef<View>(null)
  const onTokenRef = useRef(onToken)
  onTokenRef.current = onToken
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let alive = true
    const render = () => {
      const api = googleId()
      const parent = box.current as unknown as HTMLElement | null
      if (!alive || !api || !parent) return
      const nonce = createAppleNonce()
      api.initialize({
        client_id: GOOGLE_WEB_CLIENT_ID,
        hd: 'g.hongik.ac.kr',
        // 팝업 창(accounts.google.com/gsi/transform)이 결과를 못 넘기고 흰 화면에서 멈추는 일이 있어(12-16 확인),
        // 브라우저 자체 계정 선택창(FedCM)을 먼저 쓴다. 지원하지 않는 브라우저는 기존 팝업으로 돌아간다.
        use_fedcm_for_button: true,
        nonce: nonce.hashed,
        callback: ({ credential }: { credential: string }) => onTokenRef.current(credential, nonce.raw),
      })
      api.renderButton(parent, { theme: 'outline', size: 'large', shape: 'pill', text: 'continue_with', locale: 'ko', width: 320 })
    }
    if (googleId()) {
      render()
    } else {
      const script = document.createElement('script')
      script.src = SCRIPT
      script.async = true
      script.onload = render
      script.onerror = () => alive && setFailed(true)
      document.head.appendChild(script)
    }
    return () => {
      alive = false
    }
  }, [])

  if (failed) return <Text style={styles.failed}>Google 로그인을 불러오지 못했어요. 새로고침해 다시 시도해 주세요.</Text>
  return <View ref={box} style={styles.box} />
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
  failed: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textSecondary },
})
