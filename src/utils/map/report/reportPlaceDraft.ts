import { CAMPUS_CENTER } from '../../../constants/map'
import { REPORT_OFF_CAMPUS_MAX_METERS } from '../../../constants/report'
import type { Building } from '../../../types'
import { haversineMeters, isInsideBuilding } from '../../common/geo'
import { BASEMENT_NUMBERS, FLOOR_NUMBERS, buildingFloorDialItems, hasNoFloors } from './reportComposer'

export const REPORT_MAX_EXTRA_PLACES = 4
export const REPORT_SUBTITLE_MAX_LENGTH = 20

/** 작성 중인 추가 핀. */
export interface ReportPlaceDraft {
  key: number
  lat: number
  lng: number
  buildingName: string | null
  subtitle: string
  floor: number
  /** 직접 고친 장소 설명. null 이면 핀 근처 건물 이름을 따른다. */
  placeLabel: string | null
  /** 수정 중인 제보의 원래 대표 핀. 좌표·건물은 서버 값 그대로라 거리는 다시 검사하지 않는다. */
  origin?: { inBuilding: boolean }
  /** 층 없이 올린 핀. */
  noFloor?: boolean
}

/** 일반 건물의 층 목록(위층 → 아래층). */
const COMMON_FLOOR_ITEMS = [
  ...[...FLOOR_NUMBERS].reverse().map((n) => ({ value: n, label: `${n}F` })),
  ...BASEMENT_NUMBERS.map((n) => ({ value: -n, label: `B${n}` })),
]

/** 추가 핀의 화면·전송 값. 규칙은 대표 핀(`useReportComposerForm`)과 같다. */
export function resolvePlaceDraft(draft: ReportPlaceDraft, buildings: readonly Building[]) {
  const building = draft.buildingName ? buildings.find((b) => b.name === draft.buildingName) ?? null : null
  const nearBuilding = building !== null && !isInsideBuilding(draft, building)
  const offCampus =
    building === null &&
    haversineMeters(CAMPUS_CENTER.lat, CAMPUS_CENTER.lng, draft.lat, draft.lng) <= REPORT_OFF_CAMPUS_MAX_METERS
  const defaultPlace = !draft.buildingName
    ? ''
    : building && !nearBuilding
      ? draft.buildingName
      : `${draft.buildingName} 근처`
  const shownPlace = draft.placeLabel ?? defaultPlace
  const noFloor = !!draft.noFloor || hasNoFloors(building)
  const floorItems = building && !nearBuilding && !noFloor ? buildingFloorDialItems(building) ?? COMMON_FLOOR_ITEMS : null
  if (draft.origin) {
    const problem = !draft.origin.inBuilding && !shownPlace.trim() ? '캠퍼스 밖 장소는 어디인지 적어 주세요.' : null
    return { building, nearBuilding, shownPlace, floorItems, floor: noFloor ? undefined : draft.floor, problem }
  }
  const problem =
    !building && !offCampus
      ? `캠퍼스에서 ${REPORT_OFF_CAMPUS_MAX_METERS / 1000}km 밖은 제보할 수 없어요. 이 장소를 지워 주세요.`
      : offCampus && !shownPlace.trim()
        ? '캠퍼스 밖 장소는 어디인지 적어 주세요.'
        : null
  return { building, nearBuilding, shownPlace, floorItems, floor: floorItems ? draft.floor : undefined, problem }
}

/**
 * 화면 목록(0번 = 대표)을 수정 요청 모양으로 나눈다. 원래 대표 핀이 아래로 내려갔으면, 서버가 '대표 값 고치기 → 추가 핀 교체
 * → `mainPlaceIndex` 와 자리 바꿈' 순서로 처리하므로 새 대표를 그 자리에 넣어 보낸다. 결과 순서는 화면과 같다.
 */
export function splitForUpdate(list: readonly ReportPlaceDraft[]) {
  const at = list.findIndex((place) => place.origin)
  const extras = list.slice(1)
  if (at <= 0) return { main: list[0], extras, mainPlaceIndex: undefined }
  extras[at - 1] = list[0]
  return { main: list[at], extras, mainPlaceIndex: at - 1 }
}

/** 핀 편집 화면이 주고받는 핀 하나. 목록 0번이 대표다. */
export interface ReportPin {
  key: number
  lat: number
  lng: number
  buildingName: string | null
}

/** 핀 목록에 맞춰 입력값을 옮긴다. 입력값은 key 를 따라가고, 건물이 바뀐 핀의 장소 설명은 새 건물 이름으로 되돌린다. */
export function syncDrafts(prev: readonly ReportPlaceDraft[], pins: readonly ReportPin[]): ReportPlaceDraft[] {
  return pins.map((pin) => {
    const old = prev.find((draft) => draft.key === pin.key)
    if (!old) return { ...pin, subtitle: '', floor: 1, placeLabel: null }
    return { ...old, ...pin, placeLabel: old.buildingName === pin.buildingName ? old.placeLabel : null }
  })
}

/** 핀 목록에 보일 위치 이름. blocked 면 그 위치로는 제보할 수 없다. */
export function pinPlace(pin: ReportPin, buildings: readonly Building[]): { label: string; blocked: boolean } {
  const { building, nearBuilding, problem } = resolvePlaceDraft(
    { ...pin, subtitle: '', floor: 1, placeLabel: '-' },
    buildings,
  )
  if (building) return { label: nearBuilding ? `${building.name} 근처` : building.name, blocked: false }
  return problem ? { label: '제보할 수 없는 위치', blocked: true } : { label: '캠퍼스 밖', blocked: false }
}
