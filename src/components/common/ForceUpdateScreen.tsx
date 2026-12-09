import { useState } from 'react'
import { Image, Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { StatusBar } from 'expo-status-bar'
import { COLORS } from '../../constants/colors'
import { APP_STORE_URL, PLAY_STORE_URL } from '../../constants/storeLinks'

/**
 * 1.0.0 앱 전용 업데이트 화면(12-09 운영진: 1.0.0 은 업데이트 안내만 하고 앱 사용을 막는다).
 *
 * 1.0.0 runtime OTA(hotfix/1.0.0-force-update)에만 들어간다 — 1.1.0 앱·웹 코드(dev/main)에는 없다.
 * App.tsx 가 폰트를 읽은 뒤 바로 이 화면만 그리고, 내비게이션·로그인·지도·푸시는 만들지 않는다(서버 호출도 없다).
 * 닫기 버튼은 없다. 스토어를 열지 못하면 스토어에서 '홍익온'을 찾으라는 문구를 보여 준다.
 */
const IS_ANDROID = Platform.OS === 'android'
const STORE_NAME = IS_ANDROID ? 'Play 스토어' : 'App Store'
const STORE_URL = IS_ANDROID ? PLAY_STORE_URL : APP_STORE_URL
/** Play 스토어 앱으로 바로 여는 주소. 안 되면 웹 주소(STORE_URL)로 연다. */
const ANDROID_MARKET_URL = 'market://details?id=com.hongikon.app'

async function openStore(): Promise<boolean> {
  const candidates = IS_ANDROID ? [ANDROID_MARKET_URL, STORE_URL] : [STORE_URL]
  for (const url of candidates) {
    if (!url) continue
    try {
      await Linking.openURL(url)
      return true
    } catch {
      // 다음 주소로
    }
  }
  return false
}

export default function ForceUpdateScreen() {
  const [failed, setFailed] = useState(false)

  const onPress = async () => {
    setFailed(!(await openStore()))
  }

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <SafeAreaView style={styles.safe}>
        <View style={styles.body}>
          <Image source={require('../../../assets/icon.png')} style={styles.icon} accessibilityIgnoresInvertColors />
          <Text style={styles.title} accessibilityRole="header">
            새 버전으로 업데이트해 주세요
          </Text>
          <Text style={styles.text}>
            지금 쓰는 홍익온(1.0.0)은 더 이상 지원하지 않아요. {STORE_NAME}에서 홍익온을 업데이트하면 계속 쓸 수 있어요.
          </Text>
          <Text style={styles.note}>업데이트해도 로그인·설정·관심 목록은 그대로예요.</Text>
        </View>
        <View style={styles.footer}>
          {failed ? (
            <Text style={styles.failed}>
              {STORE_NAME}를 열지 못했어요. {STORE_NAME}에서 '홍익온'을 검색해 업데이트해 주세요.
            </Text>
          ) : null}
          <Pressable
            onPress={onPress}
            accessibilityRole="button"
            accessibilityLabel={`${STORE_NAME}에서 업데이트하기`}
            style={({ pressed }) => [styles.button, pressed && styles.buttonPressed]}
          >
            <Text style={styles.buttonText}>{STORE_NAME}에서 업데이트하기</Text>
          </Pressable>
          <Text style={styles.contact}>문의 hongikonsupport@gmail.com</Text>
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  )
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.white },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 28 },
  icon: { width: 88, height: 88, borderRadius: 20, marginBottom: 28 },
  title: { fontSize: 22, fontWeight: '700', color: COLORS.textPrimary, textAlign: 'center', marginBottom: 12 },
  text: { fontSize: 16, lineHeight: 24, color: COLORS.textSecondary, textAlign: 'center' },
  note: { fontSize: 14, lineHeight: 20, color: COLORS.textTertiary, textAlign: 'center', marginTop: 12 },
  footer: { paddingHorizontal: 20, paddingBottom: 16 },
  failed: { fontSize: 14, lineHeight: 20, color: COLORS.textSecondary, textAlign: 'center', marginBottom: 12 },
  button: { backgroundColor: COLORS.primary, borderRadius: 12, paddingVertical: 16, alignItems: 'center' },
  buttonPressed: { opacity: 0.85 },
  buttonText: { fontSize: 16, fontWeight: '700', color: COLORS.white },
  contact: { fontSize: 13, color: COLORS.textTertiary, textAlign: 'center', marginTop: 12 },
})
