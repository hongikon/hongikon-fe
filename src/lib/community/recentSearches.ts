import { useCallback, useEffect, useState } from 'react'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { pushRecentSearch } from '../../utils/community/home'

/** 커뮤니티 최근 검색어. 이 기기에만 저장한다(서버로 보내지 않음 — 서버는 '지금 뜨는 키워드'용 개수만 센다). */
const KEY = 'hongikon_community_recent_searches'

export function useRecentSearches() {
  const [items, setItems] = useState<string[]>([])

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        const parsed: unknown = raw ? JSON.parse(raw) : []
        if (Array.isArray(parsed)) setItems(parsed.filter((v): v is string => typeof v === 'string').slice(0, 10))
      })
      .catch(() => undefined)
  }, [])

  const save = useCallback((next: string[]) => {
    setItems(next)
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined)
  }, [])

  return {
    items,
    add: (q: string) => save(pushRecentSearch(items, q)),
    remove: (q: string) => save(items.filter((item) => item !== q)),
    clear: () => save([]),
  }
}
