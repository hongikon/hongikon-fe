import type { PostComment } from '../../apis/communityPosts'

/** 댓글 목록(최상위 + 답글)에서 한 댓글의 불꽃 상태만 바꾼 새 목록. */
export function withCommentLike(comments: PostComment[], id: number, likedByMe: boolean, likeCount: number): PostComment[] {
  return comments.map((c) => {
    if (c.id === id) return { ...c, likedByMe, likeCount }
    return c.replies ? { ...c, replies: withCommentLike(c.replies, id, likedByMe, likeCount) } : c
  })
}
