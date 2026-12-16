import { useCallback, useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'

const KEY = '@hongikon_community_buildings'
/** 예전엔 건물 하나만 저장했다. 있으면 첫 칩으로 옮겨 온다. */
const LEGACY_KEY = '@hongikon_community_building'
export const MAX_SAVED_BUILDINGS = 8
const MAX_SAVED = MAX_SAVED_BUILDINGS

export interface PickedBuilding {
  id: number
  name: string
}

interface Stored {
  list: PickedBuilding[]
  activeId: number | null
}

const valid = (v: unknown): v is PickedBuilding =>
  typeof v === 'object' && v !== null && typeof (v as PickedBuilding).id === 'number' && typeof (v as PickedBuilding).name === 'string'

/**
 * 건물 게시판에서 내가 담은 건물들(기기에만 저장). 위쪽 칩 줄로 보이고, 칩을 누르면 그 건물 글로 바뀐다.
 * loaded 가 true 가 되기 전에는 list 가 비어 있어도 '담은 적 없음'이 아니다.
 */
export function useMyBuilding() {
  const [state, setState] = useState<Stored>({ list: [], activeId: null })
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const raw = await AsyncStorage.getItem(KEY)
        if (raw) {
          const v = JSON.parse(raw) as Partial<Stored>
          const list = Array.isArray(v.list) ? v.list.filter(valid) : []
          if (alive) setState({ list, activeId: list.some((b) => b.id === v.activeId) ? (v.activeId as number) : (list[0]?.id ?? null) })
          return
        }
        const old = await AsyncStorage.getItem(LEGACY_KEY)
        if (old) {
          const b = JSON.parse(old) as unknown
          if (valid(b) && alive) setState({ list: [{ id: b.id, name: b.name }], activeId: b.id })
        }
      } catch {
        // 저장값이 깨졌으면 빈 상태로 시작한다.
      } finally {
        if (alive) setLoaded(true)
      }
    })()
    return () => {
      alive = false
    }
  }, [])

  const save = (next: Stored) => {
    setState(next)
    void AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => {})
  }

  /** 고른 건물들로 한꺼번에 바꾼다(고르는 창의 '확인'). 보던 건물이 남아 있으면 그대로, 아니면 새로 담은 첫 건물을 본다. */
  const apply = useCallback(
    (next: PickedBuilding[]) => {
      const list = next.slice(0, MAX_SAVED)
      const kept = list.some((x) => x.id === state.activeId)
      const added = list.find((x) => !state.list.some((o) => o.id === x.id))
      save({ list, activeId: kept && !added ? state.activeId : (added ?? list[0])?.id ?? null })
    },
    [state],
  )
  /** 다른 화면에서 건물 이름을 눌러 들어왔을 때: 안 담은 건물이면 담고, 그 건물을 보는 중으로 한다. */
  const focus = useCallback(
    (b: PickedBuilding) => {
      const list = state.list.some((x) => x.id === b.id) ? state.list : [...state.list, b].slice(-MAX_SAVED)
      save({ list, activeId: b.id })
    },
    [state.list],
  )
  const select = useCallback((id: number) => save({ ...state, activeId: id }), [state])
  const active = state.list.find((b) => b.id === state.activeId) ?? null
  return { list: state.list, active, loaded, apply, select, focus }
}
