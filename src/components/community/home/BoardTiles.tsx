import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../constants/colors'
import { SPACING } from '../../../constants/spacing'
import { FONTS } from '../../../constants/typography'
import { COMMUNITY_BOARDS, type CommunityBoard } from '../../../constants/communityBoards'

interface Props {
  /** 인증 전이면 학생 게시판 타일에 작은 자물쇠. */
  locked: boolean
  onOpen: (board: CommunityBoard) => void
}

/** 게시판 타일 4×2(학생 게시판 7 + 캠퍼스). 캠퍼스는 점선 타일로 지도 제보로 간다. */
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
          <View style={[styles.square, !board.studentOnly && styles.squareCampus]}>
            <Ionicons name={board.icon} size={24} color={COLORS.primary} />
            {locked && board.studentOnly ? (
              <View style={styles.lock}>
                <Ionicons name="lock-closed" size={9} color={COLORS.white} />
              </View>
            ) : null}
          </View>
          <Text style={styles.name}>{board.name}</Text>
          <Text style={styles.desc} numberOfLines={1}>
            {board.description}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}

const styles = StyleSheet.create({
  grid: { flexDirection: 'row', flexWrap: 'wrap', rowGap: SPACING.md },
  tile: { width: '25%', alignItems: 'center', gap: 4 },
  pressed: { opacity: 0.7 },
  square: { width: 54, height: 54, borderRadius: 18, backgroundColor: COLORS.primarySoft, alignItems: 'center', justifyContent: 'center' },
  squareCampus: { backgroundColor: COLORS.white, borderWidth: 1.5, borderStyle: 'dashed', borderColor: '#DCE0F5' },
  lock: {
    position: 'absolute',
    right: -3,
    top: -3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: COLORS.primary,
    borderWidth: 2,
    borderColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.textPrimary },
  desc: { fontFamily: FONTS.regular, fontSize: 11, color: COLORS.textTertiary },
})
