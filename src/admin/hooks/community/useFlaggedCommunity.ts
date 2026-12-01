import { useCallback, useEffect, useState } from 'react'
import { getErrorMessage, isCancelledError } from '../../../apis/client'
import { fetchFlaggedCommunity, isAdminCommentsMissing } from '../../api'
import type { AdminFlaggedCommunityItem } from '../../types'
import type { CommentAction } from '../../utils/comments/commentModeration'

/** 글·댓글 id 가 겹칠 수 있어 kind 를 붙인 키로 '방금 처리함'을 기억한다. */
export function communityItemKey(item: Pick<AdminFlaggedCommunityItem, 'kind' | 'id'>): string {
  return `${item.kind}-${item.id}`
}

/**
 * 신고된 게시판 글·댓글 목록(신고 댓글 useFlaggedComments 와 같은 방식). 처리한 카드는 지우지 않고 바뀐 상태로 남긴다
 * (실수했을 때 바로 되돌릴 수 있게). 이 기능 전 서버(경로 없음)면 `missing`.
 */
export function useFlaggedCommunity() {
  const [items, setItems] = useState<AdminFlaggedCommunityItem[] | null>(null)
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)
  const [handled, setHandled] = useState<Record<string, CommentAction>>({})
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)
    fetchFlaggedCommunity(controller.signal)
      .then((result) => {
        setItems(result.items)
        setTotal(result.total)
        setHandled({})
      })
      .catch((err: unknown) => {
        if (isCancelledError(err)) return
        if (isAdminCommentsMissing(err)) {
          setMissing(true)
          return
        }
        setError(getErrorMessage(err, '신고된 게시글을 불러오지 못했습니다.'))
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false)
      })
    return () => controller.abort()
  }, [reloadKey])

  const reload = () => setReloadKey((key) => key + 1)

  const handleDone = useCallback((updated: AdminFlaggedCommunityItem, action: CommentAction) => {
    const key = communityItemKey(updated)
    setItems((prev) => prev?.map((item) => (communityItemKey(item) === key ? { ...item, ...updated } : item)) ?? prev)
    setHandled((prev) => ({ ...prev, [key]: action }))
  }, [])

  return { items, total, loading, error, missing, handled, reload, handleDone }
}
