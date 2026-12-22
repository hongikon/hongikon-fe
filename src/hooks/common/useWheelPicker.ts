import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Platform,
  ScrollView,
  type AccessibilityActionEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native'
import * as haptics from '../../lib/haptics'
import {
  DEFAULT_VISIBLE_ROWS,
  IS_WEB,
  SETTLE_DELAY_MS,
  WHEEL_ITEM_HEIGHT,
  type WheelItem,
} from '../../utils/common/wheelPicker'
import type { WheelPickerProps } from '../../components/common/WheelPicker'

function nearestEnabled<T>(list: readonly WheelItem<T>[], index: number): number {
  const clamped = Math.min(Math.max(index, 0), list.length - 1)
  if (!list[clamped]?.disabled) return clamped
  for (let distance = 1; distance < list.length; distance += 1) {
    if (list[clamped + distance] && !list[clamped + distance].disabled) return clamped + distance
    if (list[clamped - distance] && !list[clamped - distance].disabled) return clamped - distance
  }
  return clamped
}

/** WheelPicker 의 상태·효과·핸들러. 화면 파일은 이 훅을 불러 그리기만 한다. */
export function useWheelPicker<T>({
  items,
  value,
  onChange,
  visibleRows = DEFAULT_VISIBLE_ROWS,
}: Pick<WheelPickerProps<T>, 'items' | 'value' | 'onChange' | 'visibleRows'>) {
  const padRows = Math.max(0, Math.floor((visibleRows - 1) / 2))
  const scrollRef = useRef<ScrollView>(null)
  const selectedIndex = Math.max(0, items.findIndex((item) => item.value === value))
  /** 스크롤 중 가운데에 든 칸(강조용). 멈추면 selectedIndex 와 같아진다. */
  const [centerIndex, setCenterIndex] = useState(selectedIndex)

  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // contentOffset 은 iOS 만 적용되므로, 웹·Android 는 실제 시작 위치(0)로 초기화한다.
  const lastY = useRef(Platform.OS === 'ios' ? selectedIndex * WHEEL_ITEM_HEIGHT : 0)
  const dragging = useRef(false)
  /** 사용자가 끌어서 돌린 스크롤이 아직 값으로 확정되지 않았는지(앱). */
  const userScroll = useRef(false)
  /** 코드로 돌리는 중인 목표 위치(웹). 도착하거나 만료될 때까지 중간 스크롤은 값으로 받지 않는다. */
  const programmatic = useRef<{ y: number; until: number } | null>(null)
  const hasMounted = useRef(false)
  const hasLaidOut = useRef(false)

  // contentOffset 은 처음 위치로만 쓴다 — 렌더마다 바뀐 값을 넘기면 iOS 가 돌리는 중에도 되돌린다.
  const initialOffset = useRef({ x: 0, y: selectedIndex * WHEEL_ITEM_HEIGHT }).current
  // 늦게 도는 타이머·핸들러가 옛 값·옛 콜백을 쓰지 않게 최신 값을 ref 로 들고 있는다.
  const latest = useRef({ items, value, onChange, selectedIndex })
  latest.current = { items, value, onChange, selectedIndex }

  const clearSettle = useCallback(() => {
    if (settleTimer.current) clearTimeout(settleTimer.current)
    settleTimer.current = null
  }, [])

  const scrollToIndex = useCallback((index: number, animated: boolean) => {
    const y = index * WHEEL_ITEM_HEIGHT
    if (Math.abs(lastY.current - y) <= 1) return
    if (IS_WEB) programmatic.current = { y, until: Date.now() + 600 }
    scrollRef.current?.scrollTo({ y, animated })
  }, [])

  /** index 칸을 고른다(막혔으면 가장 가까운 칸). 값이 바뀌면 onChange + 햅틱. */
  const commit = useCallback(
    (index: number) => {
      clearSettle()
      const { items: list, value: current, onChange: change } = latest.current
      const target = nearestEnabled(list, index)
      setCenterIndex(target)

      const item = list[target]
      if (item && item.value !== current && !item.disabled) {
        haptics.selection()
        change(item.value) // 값이 바뀌면 아래 useEffect 에서 scrollToIndex 를 한 번만 호출한다.
      } else {
        scrollToIndex(target, true) // 값이 그대로면 useEffect 가 안 돌므로 여기서만 제자리로 맞춘다.
      }
    },
    [clearSettle, scrollToIndex],
  )

  const settleNow = useCallback(() => {
    clearSettle()
    if (dragging.current) return
    if (!IS_WEB && !userScroll.current) return
    userScroll.current = false
    commit(Math.round(lastY.current / WHEEL_ITEM_HEIGHT))
  }, [clearSettle, commit])

  const scheduleSettle = useCallback(
    (delay: number = SETTLE_DELAY_MS) => {
      clearSettle()
      settleTimer.current = setTimeout(settleNow, delay)
    },
    [clearSettle, settleNow],
  )

  // 바깥에서 값이 바뀌거나 commit 이 change 를 불렀을 때 그 칸으로 돌린다.
  useEffect(() => {
    if (dragging.current) return
    setCenterIndex(selectedIndex)
    scrollToIndex(selectedIndex, hasMounted.current)
    hasMounted.current = true
  }, [selectedIndex, scrollToIndex])

  useEffect(() => clearSettle, [clearSettle])

  const handleLayout = useCallback(() => {
    if (hasLaidOut.current) return
    hasLaidOut.current = true
    // 웹·Android 는 contentOffset 을 무시하므로 첫 레이아웃 때 고른 칸으로 맞춘다.
    scrollToIndex(latest.current.selectedIndex, false)
  }, [scrollToIndex])

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      const y = event.nativeEvent.contentOffset.y
      // 코드 스크롤 중에도 실제 위치를 항상 기록해야 다음 클릭에서 위치 오판이 안 난다.
      lastY.current = y

      const { items: list, selectedIndex: currentIdx } = latest.current
      const index = Math.min(Math.max(Math.round(y / WHEEL_ITEM_HEIGHT), 0), list.length - 1)
      setCenterIndex((prev) => (prev === index ? prev : index))

      // 앱은 OS 가 칸에 붙이고(snapToInterval) 멈춤 이벤트로 확정한다.
      if (!IS_WEB) return

      const target = programmatic.current
      if (target && !dragging.current) {
        if (Math.abs(y - target.y) <= 1 || Date.now() > target.until) programmatic.current = null
        return
      }
      programmatic.current = null

      // 코드 스크롤이 끝난 직후 잔여 이벤트가 이미 선택된 칸으로 오면 다시 commit 하지 않는다.
      if (Math.abs(y - currentIdx * WHEEL_ITEM_HEIGHT) <= 1) {
        clearSettle()
        return
      }
      scheduleSettle()
    },
    [clearSettle, scheduleSettle],
  )

  const handleScrollBeginDrag = useCallback(() => {
    dragging.current = true
    userScroll.current = true
    programmatic.current = null
    clearSettle()
  }, [clearSettle])

  const handleScrollEndDrag = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      dragging.current = false
      lastY.current = event.nativeEvent.contentOffset.y
      scheduleSettle()
    },
    [scheduleSettle],
  )

  const handleMomentumScrollBegin = useCallback(() => {
    if (!IS_WEB) clearSettle()
  }, [clearSettle])

  const handleMomentumScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (!userScroll.current || dragging.current) return
      lastY.current = event.nativeEvent.contentOffset.y
      settleNow()
    },
    [settleNow],
  )

  /** 막힌 칸은 건너뛰고 한 칸 옮긴다. */
  const step = useCallback(
    (direction: 1 | -1) => {
      const { items: list, selectedIndex: currentIdx } = latest.current
      for (let index = currentIdx + direction; index >= 0 && index < list.length; index += direction) {
        if (!list[index].disabled) {
          commit(index)
          return
        }
      }
    },
    [commit],
  )

  const handleAccessibilityAction = useCallback(
    (event: AccessibilityActionEvent) => {
      if (event.nativeEvent.actionName === 'increment') step(1)
      if (event.nativeEvent.actionName === 'decrement') step(-1)
    },
    [step],
  )

  // react-native-web 은 View 에 onKeyDown 을 넘겨준다(RN 타입엔 없음).
  const webKeyProps =
    Platform.OS === 'web'
      ? {
          onKeyDown: (event: { key: string; preventDefault: () => void }) => {
            if (event.key === 'ArrowDown') {
              event.preventDefault()
              step(1)
            } else if (event.key === 'ArrowUp') {
              event.preventDefault()
              step(-1)
            }
          },
        }
      : {}

  return {
    padRows,
    scrollRef,
    selectedIndex,
    centerIndex,
    initialOffset,
    commit,
    handleLayout,
    handleScroll,
    handleScrollBeginDrag,
    handleScrollEndDrag,
    handleMomentumScrollBegin,
    handleMomentumScrollEnd,
    handleAccessibilityAction,
    webKeyProps,
  }
}