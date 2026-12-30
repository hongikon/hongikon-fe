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
  /** 수정 중인 제보의 원래 대표 핀(옮기지 않은 것). 서버 값 그대로라 거리는 다시 검사하지 않는다. */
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

/** 핀 편집 화면이 주고받는 핀 하나. 목록 0번이 대표다. */
export interface ReportPin {
  key: number
  lat: number
  lng: number
  buildingName: string | null
}

let nextKey = 1
/** 핀과 입력값을 잇는 번호(겹치지 않게 한곳에서 만든다). */
export const nextPinKey = () => nextKey++

/** 선택한 핀은 지도 가운데를 따라간다. 거의 움직이지 않았으면 저장된 좌표·건물을 그대로 둔다. */
export function followCenter(pin: ReportPin, center: Omit<ReportPin, 'key'>): ReportPin {
  if (haversineMeters(pin.lat, pin.lng, center.lat, center.lng) < 0.5) return pin
  return { ...pin, lat: center.lat, lng: center.lng, buildingName: center.buildingName }
}

/** 핀 목록에 맞춰 입력값을 옮긴다. 입력값은 key 를 따라가고, 건물이 바뀐 핀의 장소 설명은 새 건물 이름으로 되돌린다. */
export function syncDrafts(prev: readonly ReportPlaceDraft[], pins: readonly ReportPin[]): ReportPlaceDraft[] {
  return pins.map((pin) => {
    const old = prev.find((draft) => draft.key === pin.key)
    if (!old) return { ...pin, subtitle: '', floor: 1, placeLabel: null }
    const next = { ...old, ...pin, placeLabel: old.buildingName === pin.buildingName ? old.placeLabel : null }
    // 옮긴 핀은 새 위치 기준으로 다시 검사하고, 저장할 때 좌표를 보낸다.
    const moved = old.lat !== pin.lat || old.lng !== pin.lng
    return moved ? { ...next, origin: undefined, noFloor: undefined } : next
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
