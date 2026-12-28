import { useEffect, useRef, useState } from 'react'
import { AppState, Platform } from 'react-native'
import * as Notifications from 'expo-notifications'
import Constants from 'expo-constants'
import { navigationRef } from '../navigation/navigationRef'
import { isRetryableError } from '../apis/client'
import { useReconnect } from './connectivity'
import { useNotificationPermission } from './notificationPermission'
import { deactivateStoredPushDevice, registerPushDevice } from './pushDevice'
import { useAuth } from '../contexts/AuthContext'
import { useSettings } from '../contexts/SettingsContext'
import { requestMapIntent } from './mapIntents'
import { isAdminNotification, notificationTarget } from '../utils/settings/notificationRouting'
import { requestSettingsIntent } from './settingsIntents'
import { navigateToAdminTab, notifyAdminAlertReceived, requestAdminIntent } from './adminIntents'
import { useIsAdmin } from '../admin/AdminAccess'
import { handleNearbyNotificationAction } from './nearbyPartners/background'
import { notify } from '../utils/common/dialog'
import type { PushNotificationData } from '../types'

/**
 * 앱이 켜져 있을 때 알림을 어떻게 보여줄지. 배너·목록엔 띄우되 배지는 안 쓴다.
 * 관리자 알림(ADMIN_*)은 처리할 일이 생긴 것이라 앱을 보고 있어도 배너와 함께 소리도 낸다.
 */
Notifications.setNotificationHandler({
  handleNotification: async (notification) => {
    const admin = isAdminNotification(notification.request.content.data)
    return {
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: admin,
      shouldSetBadge: false,
    }
  },
})

/** 관리자 알림 Android 채널. 서버(`AdminAlertDispatcher`)가 `channelId: "admin"` 으로 보낸다. */
export const ADMIN_NOTIFICATION_CHANNEL_ID = 'admin'

/**
 * Android 알림 채널 "관리자 알림"(중요도 높음 — 헤드업 표시)을 만든다. 같은 id 로 다시 불러도 안전하다(이름·설명만 갱신).
 * JS 런타임 호출이라 OTA 로 배포된다. 관리자 계정에서만 만든다 — 일반 사용자의 휴대폰 알림 설정에 "관리자 알림"이 보이지 않게.
 * 채널이 아직 없는 기기로 온 관리자 알림은 Expo 기본 채널로 표시된다(유실되지 않음).
 */
function ensureAdminNotificationChannel(): void {
  if (Platform.OS !== 'android') return
  Notifications.setNotificationChannelAsync(ADMIN_NOTIFICATION_CHANNEL_ID, {
    name: '관리자 알림',
    description: '새 제보 승인 대기, 새 문의, 신고로 자동 숨김된 제보',
    importance: Notifications.AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PRIVATE,
  }).catch((error) => {
    if (__DEV__) console.warn('관리자 알림 채널을 만들지 못했습니다:', error)
  })
}

/**
 * 아직 처리하지 못한 알림 탭. 앱이 꺼진 상태에서 알림으로 켜지면(콜드 스타트) 내비게이션이
 * 준비되기 전이거나 웰컴 화면(로그인 전 — 상세 화면이 아직 없음)이라 바로 이동할 수 없다.
 * 여기 두었다가 이동할 수 있게 되는 순간(내비게이션 준비, 둘러보기/로그인 완료) 처리한다.
 */
let pendingNotification: PushNotificationData | null = null
/** 같은 알림을 두 번 처리하지 않게(콜드 스타트 조회와 탭 리스너가 같은 알림을 함께 줄 수 있다). */
let lastHandledNotificationId: string | null = null

function canRouteTo(routeName: 'NewsDetail' | 'Main'): boolean {
  if (!navigationRef.isReady()) return false
  const routeNames = navigationRef.getRootState()?.routeNames ?? []
  return routeNames.includes(routeName)
}

function handleNotificationResponse(response: Notifications.NotificationResponse | null): void {
  if (!response) return
  const id = response.notification.request.identifier
  if (id === lastHandledNotificationId) return
  lastHandledNotificationId = id
  const data = response.notification.request.content.data ?? null
  // 근처 제휴 알림의 버튼(이 가게 알림 끄기·오늘은 그만 받기): 이동하지 않고 처리만 한 뒤 무엇을 했는지 알린다.
  const action = response.actionIdentifier
  if (action && action !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
    forgetLastNotificationResponse()
    void handleNearbyNotificationAction(action, data)
      .then((message) => {
        if (message) notify('근처 제휴 알림', message)
      })
      .catch(() => {})
    return
  }
  pendingNotification = data as PushNotificationData | null
  flushPendingNotification()
}

/** 보관해 둔 알림 탭이 있고 지금 이동할 수 있으면 이동한다. */
function flushPendingNotification(): void {
  const data = pendingNotification
  if (!data) return
  const target = notificationTarget(data)
  const routeName = target.kind === 'news' ? 'NewsDetail' : 'Main'
  if (!canRouteTo(routeName)) return
  pendingNotification = null
  routeForNotification(data)
  forgetLastNotificationResponse()
}

/**
 * 처리한 알림 탭을 네이티브의 '마지막 알림 응답'에서 지운다. 안 지우면 JS 만 다시 띄울 때(OTA 적용
 * `Updates.reloadAsync` 등) 콜드 스타트 조회(`getLastNotificationResponseAsync`)가 같은 응답을 다시 돌려줘
 * 오래전 알림 화면으로 또 이동한다(`lastHandledNotificationId` 는 JS 메모리라 다시 띄우면 사라진다).
 * 이동한 뒤에 지운다 — 이동 전에 다시 띄워지면 그때 다시 처리하게 둔다.
 * 함수가 없는 옛 네이티브 빌드에 OTA 로 나가도 던지지 않게(UnavailabilityError) 감싼다.
 */
function forgetLastNotificationResponse(): void {
  if (Platform.OS === 'web' || typeof Notifications.clearLastNotificationResponse !== 'function') return
  try {
    Notifications.clearLastNotificationResponse()
  } catch (error) {
    if (__DEV__) console.warn('마지막 알림 응답을 지우지 못했습니다:', error)
  }
}

/**
 * 알림을 탭했을 때 이동할 화면(`utils/notificationRouting.ts` 가 정한다).
 * - NEWS: 상세 화면(id로 상세 API 조회)
 * - REPORT_STATUS(승인)·REPORT_NEW·REPORT_COMMENT(내 제보에 댓글): 지도 탭 + 그 제보 포커스 요청(`mapIntents` focusReport) — MapScreen 이
 *   진행 중 제보를 받아 찾아 띄운다. 지도가 아직 안 떠 있으면(콜드 스타트) 지도 탭이 포커스될 때 처리한다.
 * - REPORT_STATUS(반려): 지도에 없는 제보라 설정 탭 + 내 제보 내역(`settingsIntents` openMyReports)을 열어 사유를 보여 준다.
 *   서버에 내역 API 가 없으면(배포 전) 내역 창이 "준비 중" 안내를 띄운다.
 * - COMMENT_MODERATED(내 댓글 숨김·삭제): 지도 탭 + 그 제보 포커스 — 사유는 알림 본문에 있다.
 * - ACCOUNT_SUSPENDED·ACCOUNT_UNSUSPENDED: 설정 탭(맨 위 이용 제한 안내).
 * - ADMIN_*: 관리 탭 + 해당 섹션(`adminIntents`). 관리 탭은 서버가 관리자라고 답한 뒤에 붙으므로, 아직 없으면
 *   요청만 남겨 두고 `AdminAccessProvider` 가 확인을 마친 뒤 관리 탭을 열거나(관리자) 지도 탭 + 안내(아님)로 처리한다.
 */
function routeForNotification(data: PushNotificationData): void {
  if (!navigationRef.isReady()) return

  const target = notificationTarget(data)
  // pop: true — 소식 상세 등을 보던 중이면 밑에 있는 Main 으로 돌아간다. 없으면 지도까지 든 Main 이 하나 더 쌓인다.
  switch (target.kind) {
    case 'news':
      navigationRef.navigate('NewsDetail', { newsId: target.newsId })
      return
    case 'map':
      if (target.focusReportId !== null) requestMapIntent({ type: 'focusReport', reportId: target.focusReportId })
      if (target.nearbyPartnerIds) requestMapIntent({ type: 'nearbyGroup', partnerIds: target.nearbyPartnerIds })
      else if (target.focusPartnerId) requestMapIntent({ type: 'focusPartner', partnerId: target.focusPartnerId })
      navigationRef.navigate('Main', { screen: 'Map' }, { pop: true })
      return
    case 'myReports':
      requestSettingsIntent({ type: 'openMyReports', reportId: target.reportId })
      navigationRef.navigate('Main', { screen: 'Settings' }, { pop: true })
      return
    case 'admin':
      requestAdminIntent(target.intent)
      navigateToAdminTab()
      return
    case 'settings':
      navigationRef.navigate('Main', { screen: 'Settings' }, { pop: true })
      return
    case 'community':
      navigationRef.navigate('Main', { screen: 'Community', params: { screen: 'CommunityHome' } }, { pop: true })
      return
    case 'none':
      return
  }
}

async function getExpoPushToken(): Promise<string | null> {
  const projectId = Constants.expoConfig?.extra?.eas?.projectId
  if (!projectId) return null

  try {
    const { data } = await Notifications.getExpoPushTokenAsync({ projectId })
    return data
  } catch (error) {
    if (__DEV__) console.warn('푸시 토큰을 가져오지 못했습니다:', error)
    return null
  }
}

/**
 * 권한 요청 → Expo 푸시 토큰 발급 → 로그인 상태면 서버에 등록(`POST /users/me/devices`)까지
 * 처리한다. 기기 등록 API는 로그인을 요구해(`UserDeviceController`) 게스트는 건너뛴다.
 * 웹은 원격 푸시를 지원하지 않아 바로 종료한다.
 *
 * 설정의 '구독 소식 알림'이 꺼져 있으면 등록하지 않고, 이미 등록된 기기는 비활성화한다
 * (`DELETE /users/me/devices/{id}`) — 서버에 알림 전체 끄기 설정이 따로 없어 기기 단위로 끈다.
 * 다시 켜면 새로 등록한다.
 *
 * `App.tsx`에서 `NavigationContainer` 안(한 번만) 호출한다.
 */
export function usePushNotifications(): void {
  const permission = useNotificationPermission()
  const { accessToken, status } = useAuth()
  const { settings, pushPrefReady } = useSettings()
  const alertEnabled = settings.subscriptionAlert
  const isAdmin = useIsAdmin()
  const registeredTokenRef = useRef<string | null>(null)
  /**
   * 기기 등록·비활성화가 연결 문제로 실패했는지. 사용자가 볼 화면이 없는 백그라운드 작업이라
   * 버튼 대신 연결이 돌아오거나 앱으로 돌아올 때 조용히 다시 시도한다.
   * (POST 라 client 는 자동 재시도하지 않는다 — 같은 토큰 재등록은 이렇게 드문 시점에만 한다.)
   */
  const syncFailedRef = useRef(false)
  const [retryNonce, setRetryNonce] = useState(0)

  const retryRegistration = () => {
    if (!syncFailedRef.current) return
    syncFailedRef.current = false
    setRetryNonce((n) => n + 1)
  }

  // 로그아웃하면 기기가 비활성화된다(AuthContext.logout). 같은 실행 중 다시 로그인하면 새로 등록해야 한다.
  useEffect(() => {
    if (!accessToken) registeredTokenRef.current = null
  }, [accessToken])

  useReconnect(retryRegistration, Platform.OS !== 'web' && Boolean(accessToken))

  useEffect(() => {
    if (Platform.OS === 'web' || !accessToken) return
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') retryRegistration()
    })
    return () => subscription.remove()
  }, [accessToken])

  // 관리자로 확인되면 Android "관리자 알림" 채널을 만든다.
  useEffect(() => {
    if (isAdmin) ensureAdminNotificationChannel()
  }, [isAdmin])

  // 앱이 켜져 있을 때 관리자 알림이 오면 관리 탭 배지·대시보드 수치를 다시 받는다.
  useEffect(() => {
    if (Platform.OS === 'web') return
    const subscription = Notifications.addNotificationReceivedListener((notification) => {
      if (isAdminNotification(notification.request.content.data)) notifyAdminAlertReceived()
    })
    return () => subscription.remove()
  }, [])

  // 앱이 켜져 있거나 백그라운드일 때 알림 탭
  useEffect(() => {
    if (Platform.OS === 'web') return
    const subscription = Notifications.addNotificationResponseReceivedListener(handleNotificationResponse)
    return () => subscription.remove()
  }, [])

  // 앱이 꺼진 상태에서 알림을 눌러 켜진 경우(콜드 스타트). 리스너가 붙기 전에 일어난 탭이라 따로 조회한다.
  useEffect(() => {
    if (Platform.OS === 'web') return
    Notifications.getLastNotificationResponseAsync()
      .then(handleNotificationResponse)
      .catch(() => {})
  }, [])

  // 내비게이션이 준비되거나 화면 구성이 바뀔 때(웰컴 → 둘러보기/로그인) 보관해 둔 알림을 처리한다.
  useEffect(() => {
    flushPendingNotification()
    const unsubscribe = navigationRef.addListener('state', flushPendingNotification)
    return unsubscribe
  }, [status])

  useEffect(() => {
    if (Platform.OS === 'web' || !accessToken) return
    // 로그인 직후 이 계정의 알림 스위치 값을 되살리기 전에는 아무것도 하지 않는다(`pushPrefReady` 주석). 그 전의 값은 게스트
    // 기본값(켜짐)이라 꺼 둔 계정도 한 번 등록됐다가 내려가고, 그 사이 푸시가 올 수 있었다. 되살린 뒤 이 효과가 다시 돈다.
    if (!pushPrefReady) return

    if (!alertEnabled) {
      // 꺼짐: 권한을 묻지 않고, 등록돼 있던 기기만 서버에서 내린다. 다시 켜면 새로 등록하게 기억을 지운다.
      registeredTokenRef.current = null
      let cancelled = false
      deactivateStoredPushDevice(accessToken).then((done) => {
        if (!cancelled && !done) syncFailedRef.current = true
      })
      return () => {
        cancelled = true
      }
    }

    // 시스템 허용 창은 여기서 띄우지 않는다 — 앱이 이유를 먼저 설명한 뒤(NotificationPrimer·설정 화면)
    // 사용자가 누를 때 띄운다. 허용되면 이 effect 가 permission 변화로 다시 돌아 등록한다.
    if (permission.status !== 'granted') return

    let cancelled = false
    ;(async () => {

      const token = await getExpoPushToken()
      if (!token || cancelled || registeredTokenRef.current === token) return

      try {
        // 받은 기기 id 는 registerPushDevice 가 저장한다 — 알림 끄기·로그아웃 때 비활성화에 쓴다.
        await registerPushDevice(token, Platform.OS === 'ios' ? 'IOS' : 'ANDROID', accessToken)
        // 등록하는 사이 알림을 껐으면 꺼짐 처리(비활성화)가 이 등록 뒤로 줄 서 있다가 곧 내린다.
        // 그때는 "등록됨"으로 기억하지 않아야 다시 켤 때 새로 등록한다.
        if (cancelled) return
        registeredTokenRef.current = token
        syncFailedRef.current = false
      } catch (error) {
        if (cancelled) return
        syncFailedRef.current = isRetryableError(error)
        if (__DEV__) console.warn('기기를 서버에 등록하지 못했습니다:', error)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [accessToken, alertEnabled, pushPrefReady, retryNonce, permission.status])
}
