import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { getLiveReports, getReportHistory } from '../../apis/reports'
import { ApiError, getErrorMessage, isNetworkError } from '../../apis/client'
import type { ReportListItem } from '../../types'

const PAGE_SIZE = 20

/**
 * 캠퍼스 게시판 — 지금 진행 중·예정 제보(맨 위)와 지난 제보(최근에 끝난 순, 끝까지 내리면 다음 쪽).
 * 지난 제보 API 가 없는 서버(배포 전 404)는 지난 목록만 비워 둔다.
 */
export function useCampusReports() {
  const { accessToken } = useAuth()
  const [live, setLive] = useState<ReportListItem[]>([])
  const [past, setPast] = useState<ReportListItem[]>([])
  const [hasNext, setHasNext] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<{ message: string; network: boolean } | null>(null)
  const pageRef = useRef(0)
  const genRef = useRef(0)

  const reload = useCallback(async () => {
    const gen = ++genRef.current
    setRefreshing(true)
    try {
      const [liveList, firstPage] = await Promise.all([
        getLiveReports({ accessToken, includeUpcoming: true }),
        getReportHistory({ page: 0, size: PAGE_SIZE, accessToken }).catch((e) => {
          if (e instanceof ApiError && (e.status === 404 || e.status === 405)) return { reports: [], hasNext: false }
          throw e
        }),
      ])
      if (gen !== genRef.current) return
      setLive(liveList)
      setPast(firstPage.reports)
      setHasNext(firstPage.hasNext)
      pageRef.current = 0
      setError(null)
    } catch (e) {
      if (gen !== genRef.current) return
      setError({ message: getErrorMessage(e, '제보를 불러오지 못했어요.'), network: isNetworkError(e) })
    } finally {
      if (gen === genRef.current) {
        setRefreshing(false)
        setLoaded(true)
      }
    }
  }, [accessToken])

  const loadMore = useCallback(async () => {
    if (!hasNext || loadingMore || refreshing) return
    const gen = genRef.current
    setLoadingMore(true)
    try {
      const next = await getReportHistory({ page: pageRef.current + 1, size: PAGE_SIZE, accessToken })
      if (gen !== genRef.current) return
      pageRef.current += 1
      setPast((prev) => {
        const seen = new Set(prev.map((r) => r.id))
        return [...prev, ...next.reports.filter((r) => !seen.has(r.id))]
      })
      setHasNext(next.hasNext)
    } catch {
      // 다음 쪽 실패는 조용히 — 다시 내리면 또 시도한다.
    } finally {
      setLoadingMore(false)
    }
  }, [accessToken, hasNext, loadingMore, refreshing])

  useEffect(() => {
    void reload()
  }, [reload])

  return { live, past, loaded, refreshing, loadingMore, error, reload, loadMore }
}
