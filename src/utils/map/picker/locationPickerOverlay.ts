import { CAMPUS_CENTER } from '../../../constants/map'
import { REPORT_OFF_CAMPUS_MAX_METERS } from '../../../constants/report'
import type { Building } from '../../../types'
import { haversineMeters, isInsideBuilding } from '../../common/geo'

/**
 * report: 제보, partner: 정보 제보(설정의 정보 제보 창), routeTo·routeFrom: 길찾기 도착·출발 건물을 핀으로.
 * routeFrom(11-30): 길찾기에서 도착만 정했을 때 출발을 가운데 핀으로 고른다(출발만 정했을 땐 routeTo).
 */
export type PickerPurpose = 'report' | 'reportExtra' | 'partner' | 'routeTo' | 'routeFrom'

/** 길찾기 건물을 고르는 핀인지(핀 아래 건물이 있어야 정할 수 있다). */
export function isRoutePurpose(purpose: PickerPurpose): purpose is 'routeTo' | 'routeFrom' {
  return purpose === 'routeTo' || purpose === 'routeFrom'
}

export interface PickerCenter {
  lat: number
  lng: number
  buildingName: string | null
}

/** 아래 카드의 위치 문구. */
export function locationText(
  purpose: PickerPurpose,
  center: PickerCenter | null,
  routeBuildingName: string | null,
  buildings: readonly Building[] = [],
): string {
  if (!center) return '위치 확인 중...'
  if (isRoutePurpose(purpose)) {
    if (!routeBuildingName) return '근처에 길찾기할 수 있는 건물이 없어요'
    return `${purpose === 'routeTo' ? '도착' : '출발'}: ${routeBuildingName}`
  }
  const forReport = purpose === 'report' || purpose === 'reportExtra'
  if (center.buildingName) {
    // 제보 핀은 건물 안이면 건물명만 — 층을 고를 수 있는지 지도를 움직이면서 알 수 있게.
    const building = forReport ? buildings.find((b) => b.name === center.buildingName) : undefined
    return building && isInsideBuilding(center, building) ? center.buildingName : `${center.buildingName} 근처`
  }
  if (forReport) {
    // 캠퍼스 밖 제보(10-27): 홍대 생활권 안이면 장소를 직접 적어 올리고, 더 멀면 올릴 수 없다고 미리 알린다.
    return haversineMeters(CAMPUS_CENTER.lat, CAMPUS_CENTER.lng, center.lat, center.lng) <= REPORT_OFF_CAMPUS_MAX_METERS
      ? '캠퍼스 밖 · 다음 화면에서 장소를 적어 주세요'
      : `캠퍼스에서 ${REPORT_OFF_CAMPUS_MAX_METERS / 1000}km 밖은 제보할 수 없어요`
  }
  return `${center.lat.toFixed(5)}, ${center.lng.toFixed(5)}`
}
