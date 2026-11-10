import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import * as Updates from 'expo-updates'

/** 켤 때 새 업데이트가 있는지 확인만 기다리는 시간. 넘기면 지금 버전으로 연다. */
const CHECK_WAIT_MS = 3000
/** 새 업데이트가 있으면 받아서 적용하기까지 기다리는 최대 시간. 넘기면 지금 버전으로 열고 다 받으면 배너로 알린다. */
const APPLY_WAIT_MS = 8000

/**
 * 앱을 처음 켤 때(콜드 스타트) 새 OTA 가 있으면 받아서 바로 적용한다(11-10 사용자 요청, 11-27 다시 살림).
 * 예전에는 켤 때 뒤에서 받기만 해서, 새 버전은 '지금 적용' 배너를 누르거나 다음에 켤 때 보였다.
 *
 * - 네이티브가 켤 때 하는 확인·받기(expo-updates 기본 ON_LOAD)의 상태를 `useUpdates` 로 본다(요청을 따로 보내지 않는다).
 * - 업데이트가 없거나 확인이 실패하면, 또는 `CHECK_WAIT_MS` 안에 새 업데이트가 안 보이면 바로 연다.
 * - 새 업데이트가 보이면 `applying` 을 켜고(화면: '업데이트 적용 중') `APPLY_WAIT_MS` 까지 받기를 기다렸다가 다시 시작해 적용한다.
 * - 다시 시작한 뒤(restartCount > 0)에는 기다리지 않는다 — 리로드가 되풀이되지 않게. 웹·개발 빌드는 expo-updates 가 꺼져 있어 바로 연다.
 */
export function useApplyUpdateOnLaunch(): { ready: boolean; applying: boolean } {
  const {
    isUpdateAvailable,
    isUpdatePending,
    isChecking,
    isDownloading,
    checkError,
    downloadError,
    lastCheckForUpdateTimeSinceRestart,
    restartCount,
  } = Updates.useUpdates()
  const enabled = Updates.isEnabled && Platform.OS !== 'web' && restartCount === 0
  const [waited, setWaited] = useState<'none' | 'check' | 'apply'>('none')

  useEffect(() => {
    if (!enabled) return
    const check = setTimeout(() => setWaited('check'), CHECK_WAIT_MS)
    const apply = setTimeout(() => setWaited('apply'), APPLY_WAIT_MS)
    return () => {
      clearTimeout(check)
      clearTimeout(apply)
    }
  }, [enabled])

  const failed = !!checkError || !!downloadError
  const found = !failed && (isUpdateAvailable || isDownloading || isUpdatePending)
  const noUpdate = !!lastCheckForUpdateTimeSinceRestart && !isChecking && !isUpdateAvailable
  const timedOut = waited === 'apply' || (waited === 'check' && !found)
  const ready = !enabled || noUpdate || failed || timedOut

  useEffect(() => {
    if (ready || !isUpdatePending) return
    Updates.reloadAsync().catch(() => setWaited('apply'))
  }, [ready, isUpdatePending])

  return { ready, applying: !ready && found }
}
