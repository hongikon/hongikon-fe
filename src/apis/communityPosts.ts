import { ApiError, apiRequest, getErrorMessage } from './client'
import type { CommunityBoardId } from '../constants/communityBoards'
import type { ReportFlagReason } from '../types'

/**
 * 학생 게시판 API(hongikon-be `PostController`). 모든 요청은 로그인 + 학교 인증 필요 — 아니면 403.
 * 화면은 StudentOnlyGate 를 지난 뒤에만 부른다.
 */

/**
 * 실패를 화면 문구로. 서버가 사용자에게 보이려고 쓴 문구(필터에 걸린 이유, 빈도 한도, 이미 신고함 등 400·403·404·409·429)를
 * 먼저 쓰고, 없으면 상태 코드별 공통 문구·기본 문구.
 */
export function communityErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof ApiError && error.serverMessage) return error.serverMessage
  return getErrorMessage(error, fallback)
}

/** 앱 게시판 id('free') → 서버 PostBoard 이름('FREE'). 캠퍼스는 제보라 여기 없다. */
export function boardApiName(board: CommunityBoardId): string {
  return board.toUpperCase()
}

export interface PostSummary {
  id: number
  board: string
  title: string
  excerpt: string
  /** 실명이면 표시 이름, 익명이면 '익명'. */
  authorName: string
  authorOfficial: boolean
  anonymous: boolean
  /** "이 사용자 숨기기"용. 익명 글이면 null. */
  authorKey: string | null
  isMine: boolean
  /** 서버 시각(UTC, 존 없음) */
  createdAt: string
  editedAt: string | null
  likeCount: number
  commentCount: number
  viewCount: number
  /** 글이 태그한 건물(건물 게시판에 모인다). 없으면 null·없음(이 기능 전 서버). */
  buildingId?: number | null
  buildingName?: string | null
}

export interface PostDetail extends PostSummary {
  content: string
  likedByMe: boolean
  flaggedByMe: boolean
  /** 질문 글에 '물어보기'가 먼저 단 답. */
  autoAnswer?: { answer: string; linkTitle: string | null; linkUrl: string | null } | null
}

export interface PostListPage {
  items: PostSummary[]
  /** 다음 요청의 cursor. 끝이면 null. */
  nextCursor: number | null
}

export interface PostComment {
  id: number
  parentId: number | null
  /** 자리 표시(placeholder)면 null. */
  content: string | null
  /** 지웠거나 숨겼지만 답글이 남은 최상위 댓글이면 'DELETED' | 'HIDDEN'. 보통은 null. */
  placeholder: string | null
  /** 실명 이름, 또는 '익명1'·'익명2'…, 글쓴이가 익명으로 쓰면 '글쓴이'. */
  authorName: string | null
  authorOfficial: boolean
  authorKey: string | null
  isMine: boolean
  byPostAuthor: boolean
  createdAt: string
  flaggedByMe: boolean
  likeCount: number
  likedByMe: boolean
  /** 최상위 댓글에만. */
  replies: PostComment[] | null
}

/**
 * 글 목록(최신 순). board 가 없으면 모든 학생 게시판을 섞고(커뮤니티 첫 화면 '새 글'),
 * q 가 있으면 모든 게시판의 제목·본문을 찾는다(검색 화면 — 첫 페이지 검색은 서버의 '지금 뜨는 키워드'에 센다).
 */
export function listPosts(
  options: { board?: CommunityBoardId; buildingId?: number; cursor?: number | null; q?: string; size?: number },
  accessToken: string,
  signal?: AbortSignal,
): Promise<PostListPage> {
  const params = new URLSearchParams()
  if (options.board) params.set('board', boardApiName(options.board))
  if (options.buildingId !== undefined) params.set('buildingId', String(options.buildingId))
  if (options.cursor) params.set('cursor', String(options.cursor))
  if (options.q) params.set('q', options.q)
  if (options.size) params.set('size', String(options.size))
  return apiRequest<PostListPage>(`/community/posts?${params.toString()}`, { accessToken, signal })
}

/** `GET /community/trending`(서버 CommunityTrendingService). trend 는 30분 전 순위와 비교. */
export interface TrendingKeyword {
  rank: number
  word: string
  trend: 'NEW' | 'UP' | 'DOWN' | 'SAME'
}

export function getTrendingKeywords(accessToken: string, signal?: AbortSignal): Promise<{ keywords: TrendingKeyword[]; updatedAt: string }> {
  return apiRequest(`/community/trending`, { accessToken, signal })
}

/** 더보기의 기간 고르기. */
export type HotPeriod = 'DAY' | 'WEEK' | 'MONTH' | 'ALL'

/** 지금 뜨는 게시글(불꽃 + 댓글×2 순). period 가 없으면 최근 3일 5개. 학교 인증 필요. */
export function getHotPosts(
  accessToken: string,
  options: { period?: HotPeriod; size?: number } = {},
  signal?: AbortSignal,
): Promise<{ items: PostSummary[] }> {
  const params = new URLSearchParams()
  if (options.period) params.set('period', options.period)
  if (options.size) params.set('size', String(options.size))
  return apiRequest(`/community/posts/hot?${params.toString()}`, { accessToken, signal })
}

/** 댓글 불꽃 켜기·끄기. */
export function setPostCommentLike(postId: number, commentId: number, liked: boolean, accessToken: string): Promise<{ liked: boolean; likeCount: number }> {
  return apiRequest(`/community/posts/${postId}/comments/${commentId}/like`, { method: liked ? 'PUT' : 'DELETE', accessToken })
}

export function getPost(postId: number, accessToken: string, signal?: AbortSignal): Promise<PostDetail> {
  return apiRequest<PostDetail>(`/community/posts/${postId}`, { accessToken, signal })
}

/** 글쓰기. 필터(400)·빈도(429)는 다시 보내도 같아 자동 재시도하지 않는다. */
export function createPost(
  input: { board: CommunityBoardId; title: string; content: string; anonymous: boolean; buildingId?: number },
  accessToken: string,
): Promise<PostDetail> {
  return apiRequest<PostDetail>('/community/posts', {
    method: 'POST',
    body: { ...input, board: boardApiName(input.board) },
    accessToken,
    retries: 0,
  })
}

export function updatePost(postId: number, input: { title: string; content: string }, accessToken: string): Promise<PostDetail> {
  return apiRequest<PostDetail>(`/community/posts/${postId}`, { method: 'PUT', body: input, accessToken, retries: 0 })
}

export function deletePost(postId: number, accessToken: string): Promise<void> {
  return apiRequest<void>(`/community/posts/${postId}`, { method: 'DELETE', accessToken })
}

/** 공감 켜기·끄기. PUT/DELETE 라 다시 보내도 결과가 같다. */
export function setPostLike(postId: number, liked: boolean, accessToken: string): Promise<{ liked: boolean; likeCount: number }> {
  return apiRequest(`/community/posts/${postId}/like`, { method: liked ? 'PUT' : 'DELETE', accessToken })
}

export function flagPost(postId: number, reason: ReportFlagReason, accessToken: string): Promise<{ hidden: boolean }> {
  return apiRequest(`/community/posts/${postId}/flags`, { method: 'POST', body: { reason }, accessToken, retries: 0 })
}

export function listPostComments(postId: number, accessToken: string, signal?: AbortSignal): Promise<PostComment[]> {
  return apiRequest<PostComment[]>(`/community/posts/${postId}/comments`, { accessToken, signal })
}

/** 댓글 쓰기 — 서버가 댓글 목록 전체를 돌려준다(익명 번호가 글 전체 순서로 정해져서). */
export function createPostComment(
  postId: number,
  input: { content: string; parentId: number | null; anonymous: boolean },
  accessToken: string,
): Promise<PostComment[]> {
  return apiRequest<PostComment[]>(`/community/posts/${postId}/comments`, {
    method: 'POST',
    body: input,
    accessToken,
    retries: 0,
  })
}

export function deletePostComment(postId: number, commentId: number, accessToken: string): Promise<void> {
  return apiRequest<void>(`/community/posts/${postId}/comments/${commentId}`, { method: 'DELETE', accessToken })
}

export function flagPostComment(postId: number, commentId: number, reason: ReportFlagReason, accessToken: string): Promise<{ hidden: boolean }> {
  return apiRequest(`/community/posts/${postId}/comments/${commentId}/flags`, {
    method: 'POST',
    body: { reason },
    accessToken,
    retries: 0,
  })
}

/** `GET /community/stats`·`POST /community/visit`: 최근 10분 이용자 수, 오늘(한국 시간) 방문 횟수·이용자 수. 로그인만 하면 된다. */
export interface CommunityStats {
  activeNow: number
  visitsToday: number
  usersToday: number
}

/** 커뮤니티를 열어 둔 동안 부르면 방문이 기록되고(1분 안의 중복은 서버가 무시) 현재 현황이 돌아온다. */
export function recordCommunityVisit(accessToken: string, signal?: AbortSignal): Promise<CommunityStats> {
  return apiRequest<CommunityStats>('/community/visit', { method: 'POST', accessToken, signal, retries: 0 })
}
