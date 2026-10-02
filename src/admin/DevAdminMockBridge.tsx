import { useEffect } from 'react'
import { LogBox, Linking, Platform } from 'react-native'
import { navigationRef } from '../navigation/navigationRef'
import type { MainTabParamList } from '../navigation/TabNavigator'
import { ADMIN_DEV_MOCK, emitDevAdminCommand, parseDevAdminQuery, subscribeDevAdminCommand } from './devAdminMock'

/**
 * 개발 전용: `hongikon://dev-admin?...`(또는 `com.hongikon.app.dev://dev-admin?...`) 딥링크(웹은 `globalThis.__hongikonDevAdmin(query)`)를 받아
 * 관리 탭 목업 명령으로 바꾼다. 명령 목록은 `devAdminMock.ts`. `ADMIN_DEV_MOCK` 이 아니면 아무것도 하지 않는다.
 */
/** `hongikon://` 은 다른 빌드(테스트·운영)와 겹칠 수 있어 번들 id 스킴(`com.hongikon.app.dev://`)도 받는다. */
const DEV_ADMIN_PREFIX = /^[a-z][a-z0-9.+-]*:\/\/dev-admin\/?\?/
const TABS: (keyof MainTabParamList)[] = ['Map', 'News', 'Settings', 'Admin']

function handleUrl(url: string | null): void {
  if (!url || !DEV_ADMIN_PREFIX.test(url)) return
  run(url.replace(DEV_ADMIN_PREFIX, ''))
}

function run(query: string): void {
  parseDevAdminQuery(query).forEach(emitDevAdminCommand)
}

export default function DevAdminMockBridge() {
  useEffect(() => {
    if (!ADMIN_DEV_MOCK) return
    // 시뮬레이터 스크린샷에서 하단(탭 바·키보드 위)을 LogBox 알림이 가리지 않게 한다. 경고는 Metro 터미널에 그대로 찍힌다.
    LogBox.ignoreAllLogs(true)
    const unsubscribe = subscribeDevAdminCommand((command) => {
      if (command.type !== 'tab') return
      const screen = TABS.find((tab) => tab === command.value)
      if (screen && navigationRef.isReady()) navigationRef.navigate('Main', { screen })
    })
    // iOS 27 시뮬레이터는 `simctl openurl` 마다 "열까요?" 확인 창을 띄워 손 없이 딥링크를 쓸 수 없다.
    // 그래서 EXPO_PUBLIC_ADMIN_MOCK_COMMAND_URL(예: 맥에서 띄운 http://127.0.0.1:8765/next)을 1초마다 읽어
    // 받은 쿼리(예: `tab=Admin`)를 같은 명령으로 처리한다. 값이 없으면 폴링하지 않는다.
    const commandUrl = process.env.EXPO_PUBLIC_ADMIN_MOCK_COMMAND_URL
    const poll = commandUrl
      ? setInterval(() => {
          fetch(commandUrl, { cache: 'no-store' })
            .then((res) => res.text())
            .then((text) => text.split('\n').map((line) => line.trim()).filter(Boolean).forEach(run))
            .catch(() => {})
        }, 1000)
      : null
    const stopPoll = () => {
      if (poll) clearInterval(poll)
    }
    if (Platform.OS === 'web') {
      ;(globalThis as Record<string, unknown>).__hongikonDevAdmin = run
      return () => {
        stopPoll()
        unsubscribe()
        delete (globalThis as Record<string, unknown>).__hongikonDevAdmin
      }
    }
    Linking.getInitialURL().then(handleUrl).catch(() => {})
    const subscription = Linking.addEventListener('url', ({ url }) => handleUrl(url))
    return () => {
      stopPoll()
      unsubscribe()
      subscription.remove()
    }
  }, [])
  return null
}
