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

  const load = useCallback(async () => {
    const gen = ++genRef.current
    const stale = () => gen !== genRef.current
    await Promise.all([
      getLiveReports({ accessToken })
        .then((reports) => !stale() && setLive(reports))
        .catch(() => !stale() && setLive((prev) => prev ?? [])),
      accessToken
        ? getTrendingKeywords(accessToken)
            .then((res) => !stale() && setTrending(res.keywords ?? []))
            .catch(() => undefined)
        : Promise.resolve(setTrending([])),
      accessToken && verified
        ? listPosts({ size: 15 }, accessToken)
            .then((page) => !stale() && setRecent(page.items))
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

  const refresh = async () => {
    setRefreshing(true)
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
  }
}
