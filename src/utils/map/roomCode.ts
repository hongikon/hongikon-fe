/** 강의실 코드 → 건물·층. 확실할 때만 층을 답한다. 층 목록은 지도 데이터(Building.code·floorLevels)에서 받는다. */
export interface RoomBuilding { code?: string; name: string; floorLevels?: number[] }
export type RoomResult<B> =
  | { kind: 'floor'; code: string; building: B; floor: number }
  | { kind: 'building'; code: string; building: B }
  | { kind: 'unknown'; code: string; reason: 'empty' | 'format' | 'otherCampus' | 'ambiguousB' | 'noBuilding' }
  | { kind: 'noFloor'; code: string; building: B; floor: number }

/** 건물 글자로 쓰는 것만. 체육관·기숙사는 강의실 코드 근거가 없어 뺀다. */
const PATTERN = /^(MH|Z[1-4]|[A-L]|[P-U])(동)?(B?)(\d{3,4})(-\d{1,2})?호?$/

export function resolveRoomCode<B extends RoomBuilding>(raw: string, buildings: readonly B[]): RoomResult<B> {
  const code = raw.normalize('NFKC').toUpperCase().replace(/[‐-―−]/g, '-').replace(/\s+/g, '')
    .replace(/^(MH|Z[1-4]|[A-Z])-(?=B?\d{3})/, '$1')
  if (!code) return { kind: 'unknown', code, reason: 'empty' }
  if (/^DA-?B?\d{3}/.test(code)) return { kind: 'unknown', code, reason: 'otherCampus' }
  const m = PATTERN.exec(code)
  if (!m) return { kind: 'unknown', code, reason: 'format' }
  const [, letter, dong, under, digits] = m
  // B101 은 B동 1층일 수도, 다른 건물의 지하 1층일 수도 있다. 'B동 101'처럼 적었을 때만 B동으로 읽는다.
  if (letter === 'B' && !dong && !under) return { kind: 'unknown', code, reason: 'ambiguousB' }
  const building = buildings.find((b) => b.code === `hongik_${letter.toLowerCase()}`)
  if (!building) return { kind: 'unknown', code, reason: 'noBuilding' }
  const only: RoomResult<B> = { kind: 'building', code, building }
  // D동은 지하 건물이고 안내와 층 목록이 서로 어긋난다. P0205 는 지하 2층, P208 은 지상 2층이다. T0011 은 앞문 번호다.
  if (letter === 'D' || (letter === 'P' && digits.length === 4 && digits[0] === '0')) return only
  const n = Number(digits.slice(0, -2))
  if (n === 0) return only
  const floor = under ? -n : n
  if (!building.floorLevels?.length) return only
  return { kind: building.floorLevels.includes(floor) ? 'floor' : 'noFloor', code, building, floor }
}

const floorWords = (floor: number) => (floor < 0 ? `지하 ${-floor}층` : `${floor}층`)

/** 검색 결과 맨 위에 보일 강의실 안내. 강의실로 보이지 않는 검색어(업체 이름 등)는 null 이라 줄을 만들지 않는다. */
export type RoomHint<B> =
  | { type: 'place'; title: string; note: string | null; building: B; floor: number | null }
  | { type: 'notice'; message: string }

export function roomHint<B extends RoomBuilding>(query: string, buildings: readonly B[]): RoomHint<B> | null {
  const room = resolveRoomCode(query, buildings)
  switch (room.kind) {
    case 'floor':
      return { type: 'place', title: `${room.building.name} ${floorWords(room.floor)}`, note: null, building: room.building, floor: room.floor }
    case 'building':
      return { type: 'place', title: room.building.name, note: '이 코드만으로는 층을 알 수 없어요', building: room.building, floor: null }
    case 'noFloor':
      return { type: 'notice', message: `${room.building.name}에는 ${floorWords(room.floor)}이 없어요` }
    case 'unknown':
      if (room.reason === 'ambiguousB') {
        const digits = room.code.slice(1)
        return { type: 'notice', message: `B동 강의실일 수도, 다른 건물의 지하일 수도 있어요. B동이면 'B동 ${digits}'처럼 적어 주세요` }
      }
      if (room.reason === 'otherCampus') return { type: 'notice', message: '대학로 강의실로 보여요. 여기서는 서울캠퍼스만 찾아요' }
      return null
  }
}
