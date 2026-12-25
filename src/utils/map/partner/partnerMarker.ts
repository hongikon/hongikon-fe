import { partnerCategoryMeta, PARTNER_MAP_ICON_COLOR } from '../../../constants/partnerCategories'
import type { Partner } from '../../../types'
import { groupPartnersByBuilding } from './partners'

/** WebView 지도 페이지(setPartners)로 넘길 마커 정보. 배지 색·아이콘을 여기서 정한다. */
export function toMarker(partner: Partner, memberIds?: string[]) {
  const meta = partnerCategoryMeta(partner.category)
  // mapIcon 으로 아이콘을 덮어쓴 마커(병원 등)는 전용 색을, 아니면 카테고리 색을 쓴다.
  const color = partner.mapIcon ? PARTNER_MAP_ICON_COLOR[partner.mapIcon] : meta.color
  return {
    id: partner.id,
    name: partner.name,
    lat: partner.lat,
    lng: partner.lng,
    color,
    iconKey: partner.mapIcon ?? partner.category,
    /** 같은 건물 업체가 둘 이상일 때만, 대표 핀에 묶인 업체 id 전체(대표 포함). 지도가 수 배지와 "외 N곳"을 그린다. */
    ...(memberIds && memberIds.length > 1 ? { memberIds } : {}),
  }
}

/** 같은 건물 업체는 핀 하나로 묶어 지도에 올릴 마커 목록으로 만든다(`groupPartnersByBuilding`). */
export function toMarkers(partners: readonly Partner[]) {
  return groupPartnersByBuilding(partners).map(({ leader, members }) =>
    toMarker(leader, members.map((m) => m.id)),
  )
}
