import { useState } from 'react'
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'
import type { CommunityStackParamList } from '../navigation/CommunityStackNavigator'
import { COLORS } from '../constants/colors'
import { layoutStyles } from '../constants/layout'
import { RADIUS, SPACING } from '../constants/spacing'
import { FONTS, TYPE } from '../constants/typography'
import { COMMUNITY_BOARDS, findCommunityBoard, type CommunityBoardId } from '../constants/communityBoards'
import Chip from '../components/common/Chip'
import ScreenHeader from '../components/common/ScreenHeader'
import TextField from '../components/common/TextField'
import Button from '../components/common/Button'
import RetryableError from '../components/common/RetryableError'
import ToggleSwitch from '../components/settings/ToggleSwitch'
import { POST_CONTENT_MAX, POST_TITLE_MAX, usePostWrite } from '../hooks/community/usePostWrite'
import CommunityRules from '../components/community/CommunityRules'

type Props = NativeStackScreenProps<CommunityStackParamList, 'CommunityWrite'>

/** 게시판마다 쓰기 전에 보일 주의(community-tab-plan 4·13장). 없으면 공통 안내만. */
const BOARD_NOTES: Partial<Record<CommunityBoardId, string>> = {
  market: '앱은 결제를 다루지 않아요. 선입금 요구는 사기일 수 있으니 직접 만나 거래하세요. 시험 자료·개인정보가 담긴 물건은 팔 수 없어요.',
  lost: '학생증·카드 번호, 연락처가 보이지 않게 적어 주세요. 찾은 물건은 학생지원팀 등 맡긴 곳을 적어 주면 좋아요.',
  recruit: '지원은 댓글로 받아요. 연락처·오픈채팅 링크는 올릴 수 없어요.',
}

/** 글쓰기·내 글 고치기. 새 글은 올린 뒤 그 글로, 고친 글은 상세로 돌아간다. */
export default function CommunityWriteScreen({ navigation, route }: Props) {
  // 게시판 안에서 쓰면 그 게시판, 첫 화면 글쓰기 버튼이면 위에서 고른다.
  const [boardId, setBoardId] = useState<CommunityBoardId | null>(route.params.boardId ?? null)
  const board = boardId ? findCommunityBoard(boardId) : null
  const pickBoard = !route.params.boardId && route.params.postId === undefined
  // 건물 게시판에서 글쓰기를 눌렀으면 그 건물이 미리 태그된다(x 로 뗄 수 있다).
  const [building, setBuilding] = useState(route.params.buildingId !== undefined && route.params.buildingName ? { id: route.params.buildingId, name: route.params.buildingName } : null)
  const w = usePostWrite({
    board: boardId,
    postId: route.params.postId,
    buildingId: building?.id,
    onDone: (post) =>
      w.editing || !boardId ? navigation.goBack() : navigation.replace('CommunityPost', { boardId, postId: post.id }),
  })

  return (
    <SafeAreaView style={styles.container} edges={['top', 'bottom']}>
      <ScreenHeader
        title={w.editing ? '글 고치기' : board && !pickBoard ? `${board.name} 글쓰기` : '글쓰기'}
        onBack={() => navigation.goBack()}
        backIcon="close"
        card
        style={layoutStyles.readable}
      />
      {w.loading ? (
        <View style={styles.center}>
          <ActivityIndicator color={COLORS.primary} />
        </View>
      ) : (
        <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={[styles.body, layoutStyles.readable]} keyboardShouldPersistTaps="handled">
            {pickBoard ? (
              <View style={styles.boardPicker} accessibilityRole="radiogroup" accessibilityLabel="게시판 고르기">
                {COMMUNITY_BOARDS.filter((b) => b.source === 'posts').map((b) => (
                  <Chip key={b.id} label={b.name} icon={b.icon} role="radio" selected={boardId === b.id} onPress={() => setBoardId(b.id)} />
                ))}
              </View>
            ) : null}
            <TextField
              placeholder="제목"
              value={w.title}
              onChangeText={w.setTitle}
              maxLength={POST_TITLE_MAX}
              accessibilityLabel="제목"
              style={styles.title}
            />
            <TextField
              placeholder="내용을 입력하세요"
              value={w.content}
              onChangeText={w.setContent}
              maxLength={POST_CONTENT_MAX}
              multiline
              areaHeight={240}
              accessibilityLabel="내용"
            />
            <Text style={styles.counter}>
              {w.content.length}/{POST_CONTENT_MAX}
            </Text>
            {building && !w.editing && board?.studentOnly ? (
              <View style={styles.buildingTag}>
                <Ionicons name="business-outline" size={16} color={COLORS.primary} />
                <Text style={styles.buildingName} numberOfLines={1}>
                  {building.name}
                </Text>
                <Pressable onPress={() => setBuilding(null)} hitSlop={8} accessibilityRole="button" accessibilityLabel="건물 태그 떼기">
                  <Ionicons name="close" size={16} color={COLORS.textTertiary} />
                </Pressable>
              </View>
            ) : null}
            {!w.editing ? (
              <View style={styles.toggleRow}>
                <View style={styles.toggleText}>
                  <Text style={styles.toggleLabel}>익명으로 쓰기</Text>
                  <Text style={styles.toggleHint}>
                    {w.anonymous ? "다른 사람에게 '익명'으로 보여요. 운영 정책은 똑같이 적용돼요." : '켜면 이름 대신 \'익명\'으로 보여요.'}
                  </Text>
                </View>
                <ToggleSwitch value={w.anonymous} onToggle={() => w.setAnonymous(!w.anonymous)} accessibilityLabel="익명으로 쓰기" />
              </View>
            ) : null}
            {(board?.id === 'question' && !w.editing) || (board && BOARD_NOTES[board.id]) ? (
              <View style={styles.note}>
                {board?.id === 'question' && !w.editing ? (
                  <Text style={styles.noteText}>질문을 올리면 물어보기(AI 안내)가 글을 읽고 첫 답을 달아요. 이름·학번·연락처는 쓰지 마세요.</Text>
                ) : null}
                {board && BOARD_NOTES[board.id] ? <Text style={styles.noteText}>{BOARD_NOTES[board.id]}</Text> : null}
              </View>
            ) : null}
            {w.validation !== null && <Text style={styles.validation}>{w.validation}</Text>}
            {w.submitError !== null && (
              <RetryableError
                style={styles.error}
                message={w.submitError.message}
                isNetworkError={w.submitError.network}
                onRetry={w.submitError.retryable ? () => void w.submit() : undefined}
                retrying={w.submitting}
              />
            )}
            <Button label={w.editing ? '고치기' : '올리기'} onPress={() => void w.submit()} loading={w.submitting} />
            {!w.editing ? <CommunityRules /> : null}
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  flex: { flex: 1 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  body: { padding: SPACING.lg, gap: SPACING.sm },
  boardPicker: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.xs },
  title: { fontFamily: FONTS.semibold },
  counter: { ...TYPE.caption, color: COLORS.textTertiary, textAlign: 'right' },
  buildingTag: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingHorizontal: SPACING.md, minHeight: 44, borderRadius: RADIUS.md, backgroundColor: COLORS.white },
  buildingName: { flex: 1, fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.primary },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
  },
  toggleText: { flex: 1, gap: SPACING.xxs },
  toggleLabel: { ...TYPE.subhead, color: COLORS.textPrimary },
  toggleHint: { ...TYPE.caption, color: COLORS.textSecondary },
  note: { gap: SPACING.xs, padding: SPACING.md, borderRadius: RADIUS.md, backgroundColor: COLORS.fill },
  noteText: { ...TYPE.caption, color: COLORS.textSecondary },
  validation: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.danger },
  error: { marginBottom: SPACING.xs },
})
