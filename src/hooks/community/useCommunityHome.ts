import { useCallback, useMemo, useRef, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { useAuth } from '../../contexts/AuthContext'
import { getLiveReports } from '../../apis/reports'
import { getHotPosts, getTrendingKeywords, listPosts, type PostSummary, type TrendingKeyword } from '../../apis/communityPosts'
import { useHiddenAuthorKeys, withoutHiddenAuthors } from '../../lib/hiddenAuthors'
import { parseServerTime } from '../../utils/common/serverTime'
import type { ReportListItem } from '../../types'
import { useSchoolVerificationStatus } from '../auth/useSchoolVerificationStatus'

/**
 * 커뮤니티 첫 화면 데이터: 진행 중 캠퍼스 제보(누구나), 지금 뜨는 키워드(로그인), 모든 게시판 새 글(학교 인증).
 * 화면에 돌아올 때마다 다시 받는다. 하나가 실패해도 나머지는 그대로 보인다(실패한 칸만 비거나 숨는다).
 */
export function useCommunityHome() {
  const { accessToken, status } = useAuth()
  const school = useSchoolVerificationStatus()
  const verified = school.status?.verified === true
  const hidden = useHiddenAuthorKeys()
  const [live, setLive] = useState<ReportListItem[] | null>(null)
  const [trending, setTrending] = useState<TrendingKeyword[]>([])
  const [recent, setRecent] = useState<PostSummary[] | null>(null)
  const [hot, setHot] = useState<PostSummary[]>([])
  const [refreshing, setRefreshing] = useState(false)
  const genRef = useRef(0)
  const cursorRef = useRef<number | null>(null)
  const recentRef = useRef<PostSummary[] | null>(null)
  recentRef.current = recent
  const moreRef = useRef(false)
  const [loadingMore, setLoadingMore] = useState(false)

  const load = useCallback(async () => {
    const gen = ++genRef.current
    const stale = () => gen !== genRef.current
    await Promise.all([
      getLiveReports({ accessToken })
        .then((reports) => !stale() && setLive(reports))
        .catch(() => !stale() && setLive((prev) => prev ?? [])),
      // 인기 키워드는 학생 전용 API(인증 전에는 403)라 인증한 뒤에만 부른다.
      accessToken && verified
        ? getTrendingKeywords(accessToken)
            .then((res) => !stale() && setTrending(res.keywords ?? []))
            .catch(() => undefined)
        : Promise.resolve(setTrending([])),
      // 학교 인증 전(로그인만 한 회원)에는 학교 인증 없이 쓰는 '누구나' 게시판 글만 '새 글'에 보인다.
      accessToken
        ? listPosts({ size: 15, board: verified ? undefined : 'open' }, accessToken)
            .then((page) => {
              if (stale()) return
              // 글을 보고 돌아왔을 때 이어 받아 둔 목록이 줄지 않게: 새 첫 쪽의 끝이 이미 있으면 그 뒤는 남긴다.
              const prev = recentRef.current
              const lastId = page.items[page.items.length - 1]?.id
              const tail = prev && prev.some((p) => p.id === lastId) ? prev.filter((p) => p.id < (lastId as number)) : []
              if (tail.length === 0) cursorRef.current = page.nextCursor
              setRecent([...page.items, ...tail])
            })
            .catch(() => !stale() && setRecent((prev) => prev ?? []))
        : Promise.resolve(setRecent(null)),
      accessToken && verified
        ? getHotPosts(accessToken)
            .then((res) => !stale() && setHot(res.items))
            .catch(() => undefined)
        : Promise.resolve(setHot([])),
    ])
  }, [accessToken, verified])

  useFocusEffect(
    useCallback(() => {
      void load()
    }, [load]),
  )

  /** '새 글' 다음 쪽. 끝이면 아무것도 안 한다. */
  const loadMore = useCallback(async () => {
    const cursor = cursorRef.current
    if (!accessToken || !cursor || moreRef.current) return
    moreRef.current = true
    setLoadingMore(true)
    const gen = genRef.current
    try {
      const page = await listPosts({ size: 15, cursor, board: verified ? undefined : 'open' }, accessToken)
      if (gen === genRef.current) {
        cursorRef.current = page.nextCursor
        setRecent((prev) => [...(prev ?? []), ...page.items.filter((p) => !prev?.some((q) => q.id === p.id))])
      }
    } catch {
      // 다음에 끝까지 내리면 다시 시도한다.
    } finally {
      moreRef.current = false
      setLoadingMore(false)
    }
  }, [accessToken, verified])

  const refresh = async () => {
    setRefreshing(true)
    recentRef.current = null
    await load()
    setRefreshing(false)
  }

  // 지금 진행 중인 것만, 곧 끝나는 순. 숨긴 사용자의 제보는 뺀다.
  const liveVisible = useMemo(() => {
    if (!live) return null
    const now = Date.now()
    return withoutHiddenAuthors(live, hidden)
      .filter((r) => parseServerTime(r.startsAt) <= now && parseServerTime(r.endsAt) > now)
      .sort((a, b) => parseServerTime(a.endsAt) - parseServerTime(b.endsAt))
  }, [live, hidden])
  const recentVisible = useMemo(() => (recent ? withoutHiddenAuthors(recent, hidden) : null), [recent, hidden])

  const hotVisible = useMemo(() => withoutHiddenAuthors(hot, hidden), [hot, hidden])
  return {
    isGuest: status !== 'authenticated',
    verified,
    school,
    live: liveVisible,
    trending,
    recent: recentVisible,
    hot: hotVisible,
    refreshing,
    refresh,
    loadMore,
    loadingMore,
  }
}
