import { parseServerTime } from '../common/serverTime'

/**
 * 진행 중 캠퍼스 제보의 남은 시간: '40분 남음' · '2시간 남음' · '12월 3일까지'(하루 넘게 남으면 한국 날짜). 끝났거나 이상한 값이면 빈칸.
 */
export function formatLiveRemaining(endsAt: string, now: number = Date.now()): string {
  const end = parseServerTime(endsAt)
  if (!Number.isFinite(end) || end <= now) return ''
  const minutes = Math.ceil((end - now) / 60000)
  if (minutes < 60) return `${minutes}분 남음`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}시간 남음`
  const kst = new Date(end + 9 * 3600_000)
  return `${kst.getUTCMonth() + 1}월 ${kst.getUTCDate()}일까지`
}

export interface HighlightPart {
  text: string
  hit: boolean
}

/** 검색 결과에서 찾은 말을 칠하려고 나눈다(대소문자 무시, 겹치지 않게 앞에서부터). 검색어가 비면 통째로. */
export function highlightParts(text: string, query: string): HighlightPart[] {
  const q = query.trim().toLowerCase()
  if (!q) return [{ text, hit: false }]
  const lower = text.toLowerCase()
  const parts: HighlightPart[] = []
  let from = 0
  for (let at = lower.indexOf(q); at !== -1; at = lower.indexOf(q, from)) {
    if (at > from) parts.push({ text: text.slice(from, at), hit: false })
    parts.push({ text: text.slice(at, at + q.length), hit: true })
    from = at + q.length
  }
  if (from < text.length) parts.push({ text: text.slice(from), hit: false })
  return parts
}

/** 최근 검색어 목록에 새 검색어를 맨 앞으로(같은 말은 한 번, 최대 max 개). */
export function pushRecentSearch(list: readonly string[], query: string, max = 10): string[] {
  const q = query.trim()
  if (!q) return [...list]
  return [q, ...list.filter((item) => item !== q)].slice(0, max)
}
