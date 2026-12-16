import type { PostComment } from '../../apis/communityPosts'

/** 접었을 때 보이는 답글 수. */
export const REPLIES_SHOWN = 3

export interface CommentRow {
  comment: PostComment
  reply: boolean
  /** 이 줄 아래 '답글 N개 더 보기'(접힌 답글 수)와 그 묶음의 최상위 댓글 id. */
  more?: { rootId: number; count: number }
}

/** 최상위 댓글과 답글을 화면의 한 줄씩으로. opened 에 없는 묶음은 답글을 REPLIES_SHOWN 개까지만. */
export function commentRows(comments: readonly PostComment[], opened: ReadonlySet<number>): CommentRow[] {
  return comments.flatMap((root) => {
    const replies = root.replies ?? []
    const shown = opened.has(root.id) ? replies : replies.slice(0, REPLIES_SHOWN)
    const rows: CommentRow[] = [{ comment: root, reply: false }, ...shown.map((comment) => ({ comment, reply: true }))]
    const hidden = replies.length - shown.length
    if (hidden > 0) rows[rows.length - 1] = { ...rows[rows.length - 1], more: { rootId: root.id, count: hidden } }
    return rows
  })
}
