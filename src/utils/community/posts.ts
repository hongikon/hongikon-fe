import type { PostComment } from '../../apis/communityPosts'
import { parseServerTime } from '../common/serverTime'

/**
 * 게시판 글·댓글 시각. 일주일 안은 '방금 전'·'12분 전'·'3시간 전'·'2일 전', 그보다 오래되면 '11월 3일'(올해) / '25.11.03'(다른 해).
 * 게시판 글은 제보와 달리 오래 남아 'N일 전'만으로는 읽기 어렵다.
 */
export function formatPostTime(iso: string, now: number = Date.now()): string {
  const ms = parseServerTime(iso)
  if (!Number.isFinite(ms)) return ''
  const minutes = Math.floor((now - ms) / 60000)
  if (minutes < 1) return '방금 전'
  if (minutes < 60) return `${minutes}분 전`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours}시간 전`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}일 전`
  // 한국 시간으로 날짜를 읽는다(서버 시각은 UTC).
  const kst = new Date(ms + 9 * 3600_000)
  const nowKst = new Date(now + 9 * 3600_000)
  const month = kst.getUTCMonth() + 1
  const day = kst.getUTCDate()
  if (kst.getUTCFullYear() === nowKst.getUTCFullYear()) return `${month}월 ${day}일`
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${String(kst.getUTCFullYear()).slice(2)}.${pad(month)}.${pad(day)}`
}

/**
 * 숨긴 사용자의 댓글을 뺀다. 최상위 댓글을 빼면 답글도 같이 빠진다(답글만 덩그러니 남지 않게).
 * 익명 댓글은 authorKey 가 없어 숨기기 대상이 아니다.
 */
export function withoutHiddenComments(comments: readonly PostComment[], hidden: ReadonlySet<string>): PostComment[] {
  if (hidden.size === 0) return comments as PostComment[]
  const visible = (c: PostComment) => !c.authorKey || !hidden.has(c.authorKey)
  return comments
    .filter(visible)
    .map((c) => (c.replies ? { ...c, replies: c.replies.filter(visible) } : c))
}

/** 보이는 댓글 수(자리 표시 제외, 답글 포함). */
export function countComments(comments: readonly PostComment[]): number {
  return comments.reduce((sum, c) => sum + (c.placeholder ? 0 : 1) + (c.replies?.length ?? 0), 0)
}
