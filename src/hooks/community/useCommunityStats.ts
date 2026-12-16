import { useCallback, useState } from 'react'
import { useFocusEffect } from '@react-navigation/native'
import { recordCommunityVisit, type CommunityStats } from '../../apis/communityPosts'
import { useAuth } from '../../contexts/AuthContext'

const BEAT_MS = 60_000

/**
 * 커뮤니티 이용 현황. 화면이 보이는 동안 열 때와 1분마다 방문을 알리고 현황을 받아 온다(서버가 1분 안의 중복을 무시한다).
 * 게스트이거나 못 받으면 null — 현황 줄을 숨긴다.
 */
export function useCommunityStats(): CommunityStats | null {
  const { accessToken } = useAuth()
  const [stats, setStats] = useState<CommunityStats | null>(null)
  useFocusEffect(
    useCallback(() => {
      if (!accessToken) {
        setStats(null)
        return undefined
      }
      const abort = new AbortController()
      const beat = () =>
        recordCommunityVisit(accessToken, abort.signal)
          .then((s) => !abort.signal.aborted && setStats(s))
          .catch(() => undefined)
      void beat()
      const timer = setInterval(() => void beat(), BEAT_MS)
      return () => {
        abort.abort()
        clearInterval(timer)
      }
    }, [accessToken]),
  )
  return stats
}
