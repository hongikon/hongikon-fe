import { lazy, Suspense } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import ForbiddenScreen from '../admin/screens/ForbiddenScreen'
import LoginScreen from '../admin/screens/LoginScreen'
import { markReturnToSurvey } from '../admin/session'
import { COLORS } from '../constants/colors'
import { FONTS } from '../constants/typography'
import { useDevPathSurveyV3Gate } from '../hooks/debug/useDevPathSurveyV3Gate'
import { Btn } from './pathSurvey/ui'

const DevPathSurveyV3Screen = lazy(() => import('./DevPathSurveyV3Screen'))

/** `/dev/path-survey` 입구. 관리자 계정으로 로그인해야 조사 화면을 연다. */
export default function DevPathSurveyV3Gate() {
  const { phase, signedIn, message, check, handleLogout } = useDevPathSurveyV3Gate()

  if (phase === 'signedOut') {
    return <LoginScreen message={message} title="경로망 조사" description="관리자 권한이 있는 카카오 계정으로 로그인하세요." onLeave={markReturnToSurvey} />
  }
  if (phase === 'forbidden') return <ForbiddenScreen onLogout={handleLogout} />
  if (phase === 'error') {
    return (
      <View style={styles.center}>
        <Text style={styles.text}>{message}</Text>
        <Btn label="다시 확인" kind="primary" onPress={check} style={styles.button} />
      </View>
    )
  }
  if (phase === 'checking') return <Text style={styles.loading}>관리자 계정인지 확인하는 중이에요</Text>

  return (
    <View style={styles.fill}>
      {!signedIn && message ? (
        <View style={styles.expired}>
          <Text style={styles.expiredText}>{`${message} 조사 내용은 이 브라우저에 남아 있어요.`}</Text>
          <Btn label="다시 로그인" kind="primary" onPress={handleLogout} style={styles.button} />
        </View>
      ) : null}
      <Suspense fallback={<Text style={styles.loading}>불러오는 중이에요</Text>}>
        <DevPathSurveyV3Screen signedIn={signedIn} />
      </Suspense>
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12, padding: 16 },
  text: { fontFamily: FONTS.medium, fontSize: 14, color: COLORS.textPrimary },
  button: { flexGrow: 0 },
  loading: { padding: 20, fontFamily: FONTS.medium, color: COLORS.textSecondary },
  expired: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 12, paddingVertical: 6, backgroundColor: '#FEF3C7' },
  expiredText: { flex: 1, fontFamily: FONTS.medium, fontSize: 13, color: '#92400E' },
})
