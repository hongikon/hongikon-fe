import { useCallback, useEffect, useMemo, useState } from 'react'
import * as haptics from '../../lib/haptics'
import { useAuth } from '../../contexts/AuthContext'
import { communityErrorMessage, type PostComment } from '../../apis/communityPosts'
import { createNewsComment, deleteNewsComment, flagNewsComment, listNewsComments, setNewsCommentLike } from '../../apis/newsComments'
import { hideAuthor, useHiddenAuthorKeys } from '../../lib/hiddenAuthors'
import { confirmDestructive } from '../../lib/confirm'
import { countComments, withoutHiddenComments } from '../../utils/community/posts'
import { withCommentLike } from '../../utils/community/likeComment'
import type { ReportFlagReason } from '../../types'

/** 공지 댓글: 불러오기·쓰기·답글·불꽃·지우기·신고·숨기기. enabled(학교 인증)일 때만 부른다. */
export function useNewsComments(newsId: number, enabled: boolean) {
  const { accessToken } = useAuth()
  const hidden = useHiddenAuthorKeys()
  const [comments, setComments] = useState<PostComment[]>([])
  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState<PostComment | null>(null)
  const [menu, setMenu] = useState<PostComment | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [sending, setSending] = useState(false)

  const fail = (e: unknown, fallback: string) => setNotice(communityErrorMessage(e, fallback))

  const load = useCallback(async () => {
    if (!accessToken || !enabled) return
    try {
      setComments(await listNewsComments(newsId, accessToken))
    } catch (e) {
      setNotice(communityErrorMessage(e, '댓글을 불러오지 못했어요.'))
    }
  }, [accessToken, enabled, newsId])

  useEffect(() => {
    setComments([])
    void load()
  }, [load])

  const send = async () => {
    const content = draft.trim()
    if (!accessToken || !content || sending) return
    setSending(true)
    try {
      setComments(await createNewsComment(newsId, { content, parentId: replyTo?.id ?? null, anonymous: false }, accessToken))
      setDraft('')
      setReplyTo(null)
      setNotice(null)
    } catch (e) {
      fail(e, '댓글을 달지 못했어요.')
    } finally {
      setSending(false)
    }
  }

  const like = async (c: PostComment) => {
    if (!accessToken || c.isMine) return
    const next = !c.likedByMe
    setComments((list) => withCommentLike(list, c.id, next, c.likeCount + (next ? 1 : -1)))
    try {
      const result = await setNewsCommentLike(newsId, c.id, next, accessToken)
      setComments((list) => withCommentLike(list, c.id, next, result.likeCount))
      if (next) haptics.tapLight()
    } catch (e) {
      setComments((list) => withCommentLike(list, c.id, c.likedByMe, c.likeCount))
      fail(e, '불꽃을 누르지 못했어요.')
    }
  }

  const remove = async (c: PostComment) => {
    if (!accessToken) return
    if (!(await confirmDestructive('댓글을 지울까요?', '지운 댓글은 되돌릴 수 없어요.', '지우기'))) return
    try {
      await deleteNewsComment(newsId, c.id, accessToken)
      await load()
    } catch (e) {
      fail(e, '댓글을 지우지 못했어요.')
    }
  }

  const flag = async (reason: ReportFlagReason) => {
    if (!accessToken || !menu) return
    try {
      await flagNewsComment(newsId, menu.id, reason, accessToken)
      await load()
      setNotice('신고했어요. 운영진이 확인할게요.')
    } catch (e) {
      fail(e, '신고하지 못했어요.')
    }
  }

  const hideMenuAuthor = () => {
    if (!menu?.authorKey) return
    hideAuthor(menu.authorKey, menu.authorName ?? '')
    setNotice('이 사용자의 글과 댓글을 이 기기에서 숨겼어요.')
  }

  const visible = useMemo(() => withoutHiddenComments(comments, hidden), [comments, hidden])
  return {
    comments: visible,
    count: countComments(visible),
    draft,
    setDraft,
    replyTo,
    setReplyTo,
    menu,
    setMenu,
    notice,
    sending,
    send,
    like,
    remove,
    flag,
    hideMenuAuthor,
  }
}
