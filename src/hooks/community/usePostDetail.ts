import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import * as haptics from '../../lib/haptics'
import { useAuth } from '../../contexts/AuthContext'
import {
  communityErrorMessage,
  createPostComment,
  deletePost,
  deletePostComment,
  flagPost,
  flagPostComment,
  getPost,
  listPostComments,
  setPostCommentLike,
  setPostLike,
  type PostComment,
  type PostDetail,
} from '../../apis/communityPosts'
import { isNetworkError } from '../../apis/client'
import { hideAuthor, useHiddenAuthorKeys } from '../../lib/hiddenAuthors'
import { confirmDestructive } from '../../lib/confirm'
import { withCommentLike } from '../../utils/community/likeComment'
import { parseServerTime } from '../../utils/common/serverTime'
import { countComments, withoutHiddenComments } from '../../utils/community/posts'
import type { ReportFlagReason } from '../../types'

/** 메뉴를 연 대상: 글 또는 댓글. */
export type PostMenuTarget = { kind: 'post' } | { kind: 'comment'; comment: PostComment }

/**
 * 글 상세: 글·댓글 불러오기(화면에 돌아올 때마다 — 고치고 돌아오면 바로 보인다), 공감, 댓글·답글 쓰기, 지우기, 신고, 숨기기.
 * 실패 문구는 서버 문구를 먼저 쓴다(communityErrorMessage). 글이 사라졌으면(404) onGone 으로 목록에 돌아간다.
 */
export function usePostDetail({ postId, onGone }: { postId: number; onGone: () => void }) {
  const { accessToken } = useAuth()
  const hidden = useHiddenAuthorKeys()
  const [post, setPost] = useState<PostDetail | null>(null)
  const [comments, setComments] = useState<PostComment[]>([])
  const [loadError, setLoadError] = useState<{ message: string; network: boolean } | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [draft, setDraft] = useState('')
  const [replyTo, setReplyTo] = useState<PostComment | null>(null)
  const [sending, setSending] = useState(false)
  const [menu, setMenu] = useState<PostMenuTarget | null>(null)
  const genRef = useRef(0)

  const load = useCallback(async () => {
    if (!accessToken) return
    const gen = ++genRef.current
    try {
      const [p, c] = await Promise.all([getPost(postId, accessToken), listPostComments(postId, accessToken)])
      if (gen !== genRef.current) return
      setPost(p)
      setComments(c)
      setLoadError(null)
    } catch (e) {
      if (gen !== genRef.current) return
      setLoadError({ message: communityErrorMessage(e, '글을 불러오지 못했어요.'), network: isNetworkError(e) })
    }
  }, [accessToken, postId])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  // 방금 쓴 내 질문 글은 물어보기 답이 몇 초 뒤에 붙는다 — 두 번 더 받아 본다.
  const waitingAnswer = post?.board === 'QUESTION' && post.isMine && !post.autoAnswer && Date.now() - parseServerTime(post.createdAt) < 60_000
  useEffect(() => {
    if (!waitingAnswer) return
    const timers = [6000, 15000].map((ms) => setTimeout(() => void load(), ms))
    return () => timers.forEach(clearTimeout)
  }, [waitingAnswer, load])

  // 알림 문구는 잠깐 보였다가 사라진다.
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(null), 2500)
    return () => clearTimeout(timer)
  }, [notice])

  const toggleLike = async () => {
    if (!post || !accessToken || post.isMine) return
    const next = !post.likedByMe
    // 바로 바꿔 보이고, 서버 값으로 맞춘다. 실패하면 되돌린다.
    setPost({ ...post, likedByMe: next, likeCount: post.likeCount + (next ? 1 : -1) })
    try {
      const result = await setPostLike(post.id, next, accessToken)
      setPost((current) => (current ? { ...current, likedByMe: result.liked, likeCount: result.likeCount } : current))
      if (next) haptics.tapLight()
    } catch (e) {
      setPost((current) => (current ? { ...current, likedByMe: post.likedByMe, likeCount: post.likeCount } : current))
      setNotice(communityErrorMessage(e, '불꽃을 누르지 못했어요.'))
    }
  }

  const toggleCommentLike = async (comment: PostComment) => {
    if (!accessToken || comment.isMine) return
    const next = !comment.likedByMe
    setComments((list) => withCommentLike(list, comment.id, next, comment.likeCount + (next ? 1 : -1)))
    try {
      const result = await setPostCommentLike(postId, comment.id, next, accessToken)
      setComments((list) => withCommentLike(list, comment.id, next, result.likeCount))
      if (next) haptics.tapLight()
    } catch (e) {
      setComments((list) => withCommentLike(list, comment.id, comment.likedByMe, comment.likeCount))
      setNotice(communityErrorMessage(e, '불꽃을 누르지 못했어요.'))
    }
  }

  const sendComment = async () => {
    if (!accessToken || sending) return
    const content = draft.trim()
    if (!content) return
    setSending(true)
    // 댓글은 닉네임으로 단다. 익명 글의 글쓴이만 익명('글쓴이')으로 — 닉네임으로 달면 누가 쓴 글인지 드러난다.
    const anonymous = Boolean(post?.anonymous && post.isMine)
    try {
      const next = await createPostComment(postId, { content, parentId: replyTo?.id ?? null, anonymous }, accessToken)
      setComments(next)
      setDraft('')
      setReplyTo(null)
      setPost((current) => (current ? { ...current, commentCount: countComments(next) } : current))
    } catch (e) {
      setNotice(communityErrorMessage(e, '댓글을 달지 못했어요.'))
    } finally {
      setSending(false)
    }
  }

  const removePost = async () => {
    if (!post || !accessToken) return
    if (!(await confirmDestructive('글을 지울까요?', '지운 글은 되돌릴 수 없어요.', '지우기'))) return
    try {
      await deletePost(post.id, accessToken)
      onGone()
    } catch (e) {
      setNotice(communityErrorMessage(e, '글을 지우지 못했어요.'))
    }
  }

  const removeComment = async (comment: PostComment) => {
    if (!accessToken) return
    if (!(await confirmDestructive('댓글을 지울까요?', '지운 댓글은 되돌릴 수 없어요.', '지우기'))) return
    try {
      await deletePostComment(postId, comment.id, accessToken)
      await load()
    } catch (e) {
      setNotice(communityErrorMessage(e, '댓글을 지우지 못했어요.'))
    }
  }

  const flag = async (reason: ReportFlagReason) => {
    if (!menu || !accessToken) return
    try {
      if (menu.kind === 'post') {
        const result = await flagPost(postId, reason, accessToken)
        if (result.hidden) return onGone()
        setPost((current) => (current ? { ...current, flaggedByMe: true } : current))
      } else {
        await flagPostComment(postId, menu.comment.id, reason, accessToken)
        await load()
      }
      setNotice('신고했어요. 운영진이 확인할게요.')
    } catch (e) {
      setNotice(communityErrorMessage(e, '신고하지 못했어요.'))
    }
  }

  const hideMenuAuthor = () => {
    if (!menu) return
    const target = menu.kind === 'post' ? post : menu.comment
    if (!target?.authorKey) return
    hideAuthor(target.authorKey, target.authorName ?? '')
    setNotice('이 사용자의 글과 댓글을 이 기기에서 숨겼어요.')
    if (menu.kind === 'post') onGone()
  }

  // 글이 없어졌으면(숨김·삭제 404) 목록으로.
  const gone = loadError !== null && /존재하지 않는 글/.test(loadError.message)
  useEffect(() => {
    if (gone) onGone()
  }, [gone, onGone])

  const visibleComments = useMemo(() => withoutHiddenComments(comments, hidden), [comments, hidden])

  return {
    post,
    comments: visibleComments,
    loadError,
    reload: load,
    notice,
    draft,
    setDraft,
    replyTo,
    setReplyTo,
    sending,
    sendComment,
    toggleLike,
    toggleCommentLike,
    removePost,
    removeComment,
    menu,
    setMenu,
    flag,
    hideMenuAuthor,
  }
}
