import type { Building } from '../../../types'
import { buildFloorOptions, formatFloor } from '../../common/floors'

/** 장소 설명에 층이 이미 적혀 있는지: '3층', '1F', 'B2', 'L층', '지하', '로비층'. */
const FLOOR_IN_TEXT = /\d\s*(층|F(?![a-z]))|(^|[^A-Za-z])B\d|L층|지하|로비층/i

/** 건물 안 제보의 장소: '건물 층 · 설명'. 설명에 이미 적힌 건물 이름·층은 되풀이하지 않는다. */
export function insidePlaceText(building: Building, floor: number, placeLabel?: string | null): string {
  const label = placeLabel?.trim() ?? ''
  const named = label.includes(building.name) || (!!building.shortName && label.includes(building.shortName))
  // 운동장처럼 층 정보가 없는 곳은 예전에 저장된 층이 있어도 붙이지 않는다.
  const floorText =
    buildFloorOptions(building).length === 0 || FLOOR_IN_TEXT.test(label) ? '' : ` ${formatFloor(floor)}`
  if (named) return `${label}${floorText}`
  return label ? `${building.name}${floorText} · ${label}` : `${building.name}${floorText}`
}
