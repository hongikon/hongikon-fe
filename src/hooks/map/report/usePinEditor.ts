import { useCallback, useEffect, useRef, useState } from 'react'
import type { Building } from '../../../types'
import type { PickerCenter } from '../../../utils/map/picker/locationPickerOverlay'
import { followCenter, nextPinKey, type ReportPin } from '../../../utils/map/report/reportPlaceDraft'

interface Picker {
  picking: boolean
  purpose: string
  center: PickerCenter | null
  start: (purpose: 'report' | 'reportEdit') => void
  stop: () => void
  moveTo: (center: PickerCenter) => void
}

interface Session {
  pins: ReportPin[]
  selected: number
  /** 작성창에서 다시 연 것인지(확인 버튼 문구). */
  editing: boolean
}

/** lat 0 은 아직 자리를 안 잡은 핀 — 지도 가운데를 따라간다. */
export function newPin(at: PickerCenter = { lat: 0, lng: 0, buildingName: null }): ReportPin {
  return { key: nextPinKey(), lat: at.lat, lng: at.lng, buildingName: at.buildingName }
}

/**
 * 핀 편집 화면의 상태. 선택한 핀은 지도 가운데를 따라가고, 나머지는 번호 마커로 지도에 남는다.
 */
export function usePinEditor(postToMap: (msg: object) => void, picker: Picker) {
  const [session, setSession] = useState<Session | null>(null)
  const onDoneRef = useRef<(pins: ReportPin[]) => void>(() => {})
  const active = session !== null && picker.picking && (picker.purpose === 'report' || picker.purpose === 'reportEdit')

  const { center } = picker
  const pins = session
    ? session.pins.map((pin, i) => (i === session.selected && center ? followCenter(pin, center) : pin))
    : []

  useEffect(() => {
    postToMap({
      type: 'setEditorPins',
      pins: session
        ? session.pins.flatMap((pin, i) =>
            i === session.selected || !pin.lat ? [] : [{ n: i + 1, lat: pin.lat, lng: pin.lng }],
          )
        : [],
    })
  }, [session, postToMap])

  // 뒤로가기·알림 등 다른 길로 고르기가 끝나면 편집도 끝낸다.
  const wasActive = useRef(false)
  useEffect(() => {
    if (wasActive.current && !active) setSession(null)
    wasActive.current = active
  }, [active])

  const goTo = (pin: ReportPin) => {
    if (pin.lat) picker.moveTo(pin)
  }
  const open = useCallback(
    (
      initial: readonly ReportPin[],
      onDone: (pins: ReportPin[]) => void,
      /** 'create': 새 제보, 'composer': 작성창의 위치 수정, 'sheet': 올린 제보 고치기(시트를 남긴다). */
      from: 'create' | 'composer' | 'sheet' = 'create',
    ) => {
      onDoneRef.current = onDone
      // 지도를 먼저 옮기고 고르기를 켠다(켜는 순간 지도 가운데를 알려 온다).
      if (initial[0]) postToMap({ type: 'movePicker', lat: initial[0].lat, lng: initial[0].lng })
      picker.start(from === 'sheet' ? 'reportEdit' : 'report')
      setSession({ pins: initial.length ? [...initial] : [newPin()], selected: 0, editing: from !== 'create' })
    },
    [picker.start, postToMap],
  )

  const select = (index: number) => {
    if (!session || index === session.selected) return
    goTo(pins[index])
    setSession({ ...session, pins, selected: index })
  }
  const add = () => {
    if (!session) return
    setSession({ ...session, pins: [...pins, newPin(center ?? undefined)], selected: pins.length })
  }
  const remove = (index: number) => {
    if (!session || pins.length < 2) return
    const next = pins.filter((_, i) => i !== index)
    let selected = session.selected
    if (index === selected) {
      selected = 0
      goTo(next[0])
    } else if (index < selected) selected -= 1
    setSession({ ...session, pins: next, selected })
  }
  const chooseBuilding = (index: number, building: Building) => {
    if (!session) return
    const next = [...pins]
    next[index] = { ...next[index], lat: building.lat, lng: building.lng, buildingName: building.name }
    goTo(next[index])
    setSession({ ...session, pins: next, selected: index })
  }
  const done = () => {
    if (!session || !center) return
    picker.stop()
    setSession(null)
    onDoneRef.current(pins)
  }
  const cancel = () => {
    picker.stop()
    setSession(null)
  }

  return {
    active,
    pins,
    selected: session?.selected ?? 0,
    editing: session?.editing ?? false,
    ready: center !== null,
    open,
    select,
    add,
    remove,
    chooseBuilding,
    done,
    cancel,
  }
}

export type PinEditor = ReturnType<typeof usePinEditor>
