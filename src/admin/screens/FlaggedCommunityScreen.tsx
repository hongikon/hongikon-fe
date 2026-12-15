import { StyleSheet, View } from 'react-native'
import { FlaggedCommunityCard } from '../components/community/FlaggedCommunityCard'
import { communityItemKey, useFlaggedCommunity } from '../hooks/community/useFlaggedCommunity'
import { Button, EmptyState, InlineError, Loading, ScreenHeader } from '../ui'

/**
 * 신고 게시글 — 학생 게시판의 글·댓글 중 마지막 검토 뒤 신고가 들어온 것을 최근 신고 순으로 모아 본다(`GET /admin/community/flagged`).
 * 신고 3건이면 자동으로 숨겨져 '자동 숨김'으로 올라온다. 처리는 신고 댓글과 같다(유지·숨김·삭제·다시 공개, 숨김·삭제는 작성자에게 사유 알림).
 * App Store 1.2(사용자 생성 콘텐츠) — 신고된 내용을 운영진이 확인해 조치하는 화면.
 */
export default function FlaggedCommunityScreen() {
  const { items, total, loading, error, missing, handled, reload, handleDone } = useFlaggedCommunity()

  const header = (
    <ScreenHeader
      title="신고 게시글"
      subtitle={`학생 게시판에서 신고가 들어온 글·댓글을 최근 신고 순으로 보여 줍니다(최대 200건). 검토 대기 ${total}건.`}
      right={<Button label="새로고침" icon="refresh" onPress={reload} loading={loading && !!items} small />}
    />
  )

  if (missing) {
    return (
      <View>
        {header}
        <InlineError message="서버 업데이트가 필요합니다. 게시판 신고 목록은 커뮤니티 기능이 배포된 서버에서 볼 수 있어요." />
      </View>
    )
  }

  return (
    <View>
      {header}
      {error ? <InlineError message={error} onRetry={reload} style={styles.listError} /> : null}
      {!items ? (
        loading ? <Loading /> : null
      ) : items.length === 0 ? (
        <EmptyState message="검토할 신고 게시글이 없습니다." />
      ) : (
        <View style={styles.list}>
          {items.map((item) => (
            <FlaggedCommunityCard key={communityItemKey(item)} item={item} handled={handled[communityItemKey(item)] ?? null} onDone={handleDone} />
          ))}
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  listError: { marginBottom: 12 },
  list: { gap: 12 },
})
