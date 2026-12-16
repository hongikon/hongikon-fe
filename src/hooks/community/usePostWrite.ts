import { useEffect, useRef, useState } from 'react'
import * as haptics from '../../lib/haptics'
import { useAuth } from '../../contexts/AuthContext'
import { communityErrorMessage, createPost, getPost, updatePost, type PostDetail } from '../../apis/communityPosts'
import { isNetworkError, isRetryableError } from '../../apis/client'
import type { CommunityBoardId } from '../../constants/communityBoards'

export const POST_TITLE_MAX = 60
export const POST_CONTENT_MAX = 3000

interface SubmitError {
  message: string
  network: boolean
  retryable: boolean
}

/**
 * 글쓰기·고치기. postId 가 있으면 내 글을 불러와 채우고 제목·본문만 고친다(게시판·익명은 처음 정한 대로 — 서버와 같다).
 * 서버 문구(필터 400·빈도 429)를 그대로 보여 준다.
 */
export function usePostWrite({ board, postId, buildingId, onDone }: { board: CommunityBoardId | null; postId?: number; buildingId?: number | null; onDone: (post: PostDetail) => void }) {
  const { accessToken } = useAuth()
  const editing = postId !== undefined
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [anonymous, setAnonymous] = useState(false)
  const [loading, setLoading] = useState(editing)
  const [submitting, setSubmitting] = useState(false)
  const [validation, setValidation] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<SubmitError | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    if (!editing || !accessToken) return
    const controller = new AbortController()
    getPost(postId, accessToken, controller.signal)
      .then((post) => {
        setTitle(post.title)
        setContent(post.content)
        setAnonymous(post.anonymous)
      })
      .catch((e) => {
        if (!controller.signal.aborted) {
          setSubmitError({ message: communityErrorMessage(e, '글을 불러오지 못했어요.'), network: isNetworkError(e), retryable: false })
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [editing, postId, accessToken])

  const submit = async () => {
    if (submitting || !accessToken) return
    const t = title.trim()
    const c = content.trim()
    if (!editing && !board) return setValidation('어느 게시판에 쓸지 골라 주세요.')
    if (!t) return setValidation('제목을 입력해 주세요.')
    if (!c) return setValidation('내용을 입력해 주세요.')
    setValidation(null)
    setSubmitting(true)
    setSubmitError(null)
    try {
      const saved = editing
        ? await updatePost(postId, { title: t, content: c }, accessToken)
        : await createPost({ board: board as CommunityBoardId, title: t, content: c, anonymous, buildingId: buildingId ?? undefined }, accessToken)
      if (!mountedRef.current) return
      haptics.success()
      onDone(saved)
    } catch (e) {
      if (!mountedRef.current) return
      setSubmitError({
        message: communityErrorMessage(e, '글을 올리지 못했어요. 잠시 뒤 다시 시도해 주세요.'),
        network: isNetworkError(e),
        retryable: isRetryableError(e),
      })
    } finally {
      if (mountedRef.current) setSubmitting(false)
    }
  }

  return { editing, title, setTitle, content, setContent, anonymous, setAnonymous, loading, submitting, validation, submitError, submit }
}
