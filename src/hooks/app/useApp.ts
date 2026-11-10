import { useEffect } from 'react'
import { useFonts } from 'expo-font'
import * as SplashScreen from 'expo-splash-screen'
import { FONT_ASSETS } from '../../constants/typography'
import { useApplyUpdateOnLaunch } from '../common/useApplyUpdateOnLaunch'

/** App 의 상태·효과·핸들러. 화면 파일은 이 훅을 불러 그리기만 한다. */
export function useApp() {
  const [fontsLoaded, fontError] = useFonts(FONT_ASSETS)
  // 켤 때 새 업데이트가 있으면 받아서 바로 적용한다(useApplyUpdateOnLaunch).
  const launchUpdate = useApplyUpdateOnLaunch()
  // 폰트 로드에 실패해도 스플래시는 내린다. 시스템 폰트로라도 앱은 써야 한다.
  const fontsDone = fontsLoaded || !!fontError
  const ready = fontsDone && launchUpdate.ready
  // 업데이트를 받는 동안에는 시스템 스플래시를 내리고 '업데이트 적용 중' 시작 화면을 보여 준다(스플래시 위엔 글자를 못 올린다).
  const applyingUpdate = fontsDone && launchUpdate.applying

  useEffect(() => {
    if (ready || applyingUpdate) SplashScreen.hideAsync()
  }, [ready, applyingUpdate])
  return { ready, applyingUpdate }
}
