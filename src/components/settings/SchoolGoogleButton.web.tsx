import { useEffect, useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { createAppleNonce } from '../../lib/appleNonce'
import { COLORS } from '../../constants/colors'
import { FONTS } from '../../constants/typography'

/** 웹 클라이언트 ID(공개 값). feat/google-login 의 constants/googleAuth.ts 와 같다 — 합칠 때 그쪽을 쓴다. 서버 GOOGLE_CLIENT_IDS 에도 있어야 한다. */
const CLIENT_ID = '504827089481-2ibdd7k6ke7jh6fjfhhb26chrpmu62a0.apps.googleusercontent.com'
const SCRIPT = 'https://accounts.google.com/gsi/client'

type GoogleId = {
  initialize: (options: object) => void
  renderButton: (parent: HTMLElement, options: object) => void
}

const googleId = () => (window as unknown as { google?: { accounts: { id: GoogleId } } }).google?.accounts.id

export const SCHOOL_GOOGLE_AVAILABLE = true

/** Google 이 그려 주는 공식 버튼. hd 로 학교 계정 선택을 먼저 보여 주고, 도메인 검사는 서버가 한다. */
export default function SchoolGoogleButton({ onToken }: { onToken: (idToken: string, nonce: string) => void }) {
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
        client_id: CLIENT_ID,
        hd: 'g.hongik.ac.kr',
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
  failed: { fontFamily: FONTS.regular, fontSize: 13, color: COLORS.textSecondary },
})
