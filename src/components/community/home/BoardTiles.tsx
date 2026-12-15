import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../constants/colors'
import { GLASS_SURFACE, GLASS_TINT } from '../../../constants/glass'
import { SPACING } from '../../../constants/spacing'
import { FONTS } from '../../../constants/typography'
import { COMMUNITY_BOARDS, type CommunityBoard } from '../../../constants/communityBoards'

interface Props {
  /** 인증 전. 타일에는 표시하지 않고(안내 카드가 한 번만 알린다) 화면 낭독에만 쓴다. */
  locked: boolean
  onOpen: (board: CommunityBoard) => void
}

/** 게시판 4×2(학생 게시판 7 + 캠퍼스) — 타일마다 상자를 두지 않고 유리 패널 하나에 담는다. 캠퍼스는 지도 제보로 간다. */
export default function BoardTiles({ locked, onOpen }: Props) {
  const ordered = [...COMMUNITY_BOARDS.filter((b) => b.studentOnly), ...COMMUNITY_BOARDS.filter((b) => !b.studentOnly)]
  return (
    <View style={styles.grid}>
      {ordered.map((board) => (
        <Pressable
          key={board.id}
          style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
          onPress={() => onOpen(board)}
          accessibilityRole="button"
          accessibilityLabel={`${board.name} 게시판, ${board.description}${locked && board.studentOnly ? ', 학생 인증 필요' : ''}`}
        >
          <Ionicons name={board.icon} size={24} color={COLORS.primary} />
          <Text style={styles.name}>{board.name}</Text>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', paddingVertical: SPACING.sm, paddingHorizontal: SPACING.xs, borderRadius: 24, ...GLASS_SURFACE },
  tile: { width: '25%', alignItems: 'center', gap: 6, paddingVertical: SPACING.md, borderRadius: 16 },
  pressed: { backgroundColor: GLASS_TINT },
  name: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.textPrimary },
})
