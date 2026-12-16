import { useCallback, useMemo, useRef, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { useAuth } from '../../contexts/AuthContext'
import { listPosts, type PostSummary } from '../../apis/communityPosts'
import { getErrorMessage, isNetworkError } from '../../apis/client'
import { useHiddenAuthorKeys, withoutHiddenAuthors } from '../../lib/hiddenAuthors'
import type { CommunityBoardId } from '../../constants/communityBoards'

/**
 * 게시판 글 목록(최신 순, 커서로 이어 받기). buildingId 를 주면 그 건물을 태그한 모든 게시판의 글(건물 게시판). 화면에 다시 돌아올 때마다(글쓰기·상세에서 돌아옴) 첫 페이지를 다시 받는다.
 * 숨긴 사용자의 글은 뺀다(익명 글은 숨기기 대상이 아니다).
 */
export function usePostList(scope: { board?: CommunityBoardId; buildingId?: number }) {
  const { board, buildingId } = scope
  const { accessToken } = useAuth()
  const hidden = useHiddenAuthorKeys()
  const [items, setItems] = useState<PostSummary[]>([])
  const [nextCursor, setNextCursor] = useState<number | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<{ message: string; network: boolean } | null>(null)
  /** 새로 불러오기를 시작하면 올려, 늦게 온 이전 응답을 버린다. */
  const genRef = useRef(0)

  const reload = useCallback(async () => {
    if (!accessToken) return
    const gen = ++genRef.current
    setRefreshing(true)
    try {
      const page = await listPosts({ board, buildingId }, accessToken)
      if (gen !== genRef.current) return
      setItems(page.items)
      setNextCursor(page.nextCursor)
      setError(null)
    } catch (e) {
      if (gen !== genRef.current) return
      setError({ message: getErrorMessage(e, '글을 불러오지 못했어요.'), network: isNetworkError(e) })
    } finally {
      if (gen === genRef.current) {
        setRefreshing(false)
        setLoaded(true)
      }
    }
  }, [accessToken, board, buildingId])

  const loadMore = useCallback(async () => {
    if (!accessToken || nextCursor === null || loadingMore || refreshing) return
    const gen = genRef.current
    setLoadingMore(true)
    try {
      const page = await listPosts({ board, buildingId, cursor: nextCursor }, accessToken)
      if (gen !== genRef.current) return
      setItems((prev) => {
        const seen = new Set(prev.map((p) => p.id))
        return [...prev, ...page.items.filter((p) => !seen.has(p.id))]
      })
      setNextCursor(page.nextCursor)
    } catch {
      // 다음 페이지 실패는 조용히 — 아래로 다시 끌면 또 시도한다.
    } finally {
      setLoadingMore(false)
    }
  }, [accessToken, board, buildingId, nextCursor, loadingMore, refreshing])

  useFocusEffect(
    useCallback(() => {
      void reload()
    }, [reload]),
  )

  const visible = useMemo(() => withoutHiddenAuthors(items, hidden), [items, hidden])
  return { items: visible, loaded, refreshing, loadingMore, error, reload, loadMore }
}
