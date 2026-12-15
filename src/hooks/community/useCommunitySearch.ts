import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { communityErrorMessage, getTrendingKeywords, listPosts, type PostSummary, type TrendingKeyword } from '../../apis/communityPosts'
import { isNetworkError } from '../../apis/client'
import { useHiddenAuthorKeys, withoutHiddenAuthors } from '../../lib/hiddenAuthors'
import { useRecentSearches } from '../../lib/community/recentSearches'
import { useSchoolVerificationStatus } from '../auth/useSchoolVerificationStatus'

/**
 * 커뮤니티 검색: 입력 → 검색(모든 학생 게시판 제목·본문, 학교 인증 필요) → 결과(다음 페이지 이어 받기).
 * 검색 전에는 최근 검색(기기)과 지금 뜨는 키워드를 보인다.
 */
export function useCommunitySearch(initialQuery?: string) {
  const { accessToken } = useAuth()
  const school = useSchoolVerificationStatus()
  const verified = school.status?.verified === true
  const hidden = useHiddenAuthorKeys()
  const recent = useRecentSearches()
  const [input, setInput] = useState(initialQuery ?? '')
  const [query, setQuery] = useState(initialQuery?.trim() ?? '')
  const [items, setItems] = useState<PostSummary[] | null>(null)
  const [nextCursor, setNextCursor] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<{ message: string; network: boolean } | null>(null)
  const [trending, setTrending] = useState<TrendingKeyword[]>([])
  const genRef = useRef(0)

  useEffect(() => {
    if (!accessToken) return
    getTrendingKeywords(accessToken)
      .then((res) => setTrending(res.keywords ?? []))
      .catch(() => undefined)
  }, [accessToken])

  const run = useCallback(
    async (q: string) => {
      if (!accessToken || !verified || !q) return
      const gen = ++genRef.current
      setLoading(true)
      setError(null)
      try {
        const page = await listPosts({ q }, accessToken)
        if (gen !== genRef.current) return
        setItems(page.items)
        setNextCursor(page.nextCursor)
      } catch (e) {
        if (gen !== genRef.current) return
        setError({ message: communityErrorMessage(e, '검색하지 못했어요.'), network: isNetworkError(e) })
      } finally {
        if (gen === genRef.current) setLoading(false)
      }
    },
    [accessToken, verified],
  )

  // 처음 들어올 때(키워드를 눌러 들어온 경우) 바로 찾는다. 인증 상태가 늦게 와도 다시 시도한다.
  useEffect(() => {
    if (query) void run(query)
  }, [query, run])

  const submit = (raw?: string) => {
    const q = (raw ?? input).trim().slice(0, 20)
    if (!q) return
    setInput(q)
    recent.add(q)
    if (q === query) void run(q)
    else setQuery(q)
  }

  const clear = () => {
    genRef.current += 1
    setInput('')
    setQuery('')
    setItems(null)
    setError(null)
  }

  const loadMore = async () => {
    if (!accessToken || nextCursor === null || loading || !query) return
    const gen = genRef.current
    try {
      const page = await listPosts({ q: query, cursor: nextCursor }, accessToken)
      if (gen !== genRef.current) return
      setItems((prev) => [...(prev ?? []), ...page.items.filter((p) => !(prev ?? []).some((x) => x.id === p.id))])
      setNextCursor(page.nextCursor)
    } catch {
      // 다음 페이지 실패는 조용히.
    }
  }

  return {
    verified,
    input,
    setInput,
    query,
    items: items ? withoutHiddenAuthors(items, hidden) : null,
    loading,
    error,
    trending,
    recent,
    submit,
    clear,
    loadMore,
    retry: () => void run(query),
  }
}
