import { useCallback, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { getPopularGuides } from '../../apis/ask'
import { getPopularNotices, type PopularNotice } from '../../apis/news'
import { guidesFromIds, type GreetingGuide } from '../../utils/ask/askGreeting'

/** '지금 뜨는' 카드의 물어보기·공지 순위(누구나). 못 받으면 그 탭만 빈다. */
export function useTrendingBoard() {
  const [asks, setAsks] = useState<GreetingGuide[]>([])
  const [notices, setNotices] = useState<PopularNotice[]>([])
  useFocusEffect(
    useCallback(() => {
      const abort = new AbortController()
      getPopularGuides(abort.signal)
        .then(({ ids, trending }) => !abort.signal.aborted && setAsks(guidesFromIds([...trending, ...ids]).slice(0, 5)))
        .catch(() => undefined)
      getPopularNotices(abort.signal)
        .then((items) => !abort.signal.aborted && setNotices(items.slice(0, 5)))
        .catch(() => undefined)
      return () => abort.abort()
    }, []),
  )
  return { asks, notices }
}
