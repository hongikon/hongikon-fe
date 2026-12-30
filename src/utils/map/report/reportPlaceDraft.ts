import { CAMPUS_CENTER } from '../../../constants/map'
import { REPORT_OFF_CAMPUS_MAX_METERS } from '../../../constants/report'
import type { Building } from '../../../types'
import { haversineMeters, isInsideBuilding } from '../../common/geo'
import { BASEMENT_NUMBERS, FLOOR_NUMBERS, buildingFloorDialItems } from './reportComposer'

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
  const floorItems = building && !nearBuilding ? buildingFloorDialItems(building) ?? COMMON_FLOOR_ITEMS : null
  const problem =
    !building && !offCampus
      ? `캠퍼스에서 ${REPORT_OFF_CAMPUS_MAX_METERS / 1000}km 밖은 제보할 수 없어요. 이 장소를 지워 주세요.`
      : offCampus && !shownPlace.trim()
        ? '캠퍼스 밖 장소는 어디인지 적어 주세요.'
        : null
  return { building, nearBuilding, shownPlace, floorItems, floor: floorItems ? draft.floor : undefined, problem }
}
