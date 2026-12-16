import { apiRequest } from './client'
import type { PostComment } from './communityPosts'
import type { ReportFlagReason } from '../types'

/** 학교 공지 댓글(hongikon-be `NewsCommentController`). 로그인 + 학교 인증 필요. 모양은 게시판 댓글과 같다. */
const base = (newsId: number) => `/news/${newsId}/comments`

export function listNewsComments(newsId: number, accessToken: string): Promise<PostComment[]> {
  return apiRequest<PostComment[]>(base(newsId), { accessToken })
}

export function createNewsComment(
  newsId: number,
  input: { content: string; parentId: number | null; anonymous: boolean },
  accessToken: string,
): Promise<PostComment[]> {
  return apiRequest<PostComment[]>(base(newsId), { method: 'POST', body: input, accessToken, retries: 0 })
}

export function deleteNewsComment(newsId: number, commentId: number, accessToken: string): Promise<void> {
  return apiRequest<void>(`${base(newsId)}/${commentId}`, { method: 'DELETE', accessToken })
}

export function setNewsCommentLike(newsId: number, commentId: number, liked: boolean, accessToken: string): Promise<{ likeCount: number }> {
  return apiRequest(`${base(newsId)}/${commentId}/like`, { method: liked ? 'PUT' : 'DELETE', accessToken })
}

export function flagNewsComment(newsId: number, commentId: number, reason: ReportFlagReason, accessToken: string): Promise<{ hidden: boolean }> {
  return apiRequest(`${base(newsId)}/${commentId}/flags`, { method: 'POST', body: { reason }, accessToken, retries: 0 })
}
