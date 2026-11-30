import { ApiError, apiRequest, getErrorMessage } from './client'
import type { CommunityBoardId } from '../constants/communityBoards'
import type { ReportFlagReason } from '../types'

/**
 * 학생 게시판 API(hongikon-be `PostController`). 모든 요청은 로그인 + 학교 메일 인증 필요 — 아니면 403.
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
}

export interface PostDetail extends PostSummary {
  content: string
  likedByMe: boolean
  flaggedByMe: boolean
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
  /** 최상위 댓글에만. */
  replies: PostComment[] | null
}

export function listPosts(board: CommunityBoardId, cursor: number | null, accessToken: string, signal?: AbortSignal): Promise<PostListPage> {
  const query = `board=${boardApiName(board)}${cursor ? `&cursor=${cursor}` : ''}`
  return apiRequest<PostListPage>(`/community/posts?${query}`, { accessToken, signal })
}

export function getPost(postId: number, accessToken: string, signal?: AbortSignal): Promise<PostDetail> {
  return apiRequest<PostDetail>(`/community/posts/${postId}`, { accessToken, signal })
}

/** 글쓰기. 필터(400)·빈도(429)는 다시 보내도 같아 자동 재시도하지 않는다. */
export function createPost(
  input: { board: CommunityBoardId; title: string; content: string; anonymous: boolean },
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
