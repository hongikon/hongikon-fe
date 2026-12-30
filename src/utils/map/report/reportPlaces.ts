import type { ReportExtraPlace, ReportListItem } from '../../../types'

type PlacedReport = Pick<
  ReportListItem,
  'lat' | 'lng' | 'floor' | 'buildingId' | 'placeLabel' | 'placeSubtitle' | 'extraPlaces'
>

/**
 * 제보의 핀 전체. 0번이 대표 핀이고, 추가 핀은 서버 순서(= 수정 요청의 `mainPlaceIndex` + 1)다.
 * 지도 마커와 시트 목록이 같은 순서를 써서, 번호 마커를 붙여도 번호가 서로 맞는다.
 */
export function reportPlaces(report: PlacedReport): ReportExtraPlace[] {
  return [
    {
      subtitle: report.placeSubtitle ?? null,
      buildingId: report.buildingId ?? null,
      floor: report.floor,
      lat: report.lat,
      lng: report.lng,
      placeLabel: report.placeLabel ?? null,
    },
    ...(report.extraPlaces ?? []),
  ]
}
