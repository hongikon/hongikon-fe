import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../constants/colors'
import { GLASS_TINT } from '../../../constants/glass'
import { RADIUS, SPACING } from '../../../constants/spacing'
import { FONTS } from '../../../constants/typography'
import { findCommunityBoard, type CommunityBoard, type CommunityBoardId } from '../../../constants/communityBoards'

interface Props {
  /** 인증 전. 타일에는 표시하지 않고(안내 카드가 한 번만 알린다) 화면 낭독에만 쓴다. */
  locked: boolean
  onOpen: (board: CommunityBoard) => void
  /** 건물 게시판(담은 건물 칩으로 그 건물을 태그한 글을 본다). */
  onOpenBuilding: () => void
}

type Tile =
  | { key: string; label: string; icon: keyof typeof Ionicons.glyphMap; hint: string; board: CommunityBoardId }
  | { key: string; label: string; icon: keyof typeof Ionicons.glyphMap; hint: string; action: 'building' }

/** 5칸 × 2줄. 캠퍼스는 제보 목록, 건물은 건물별 글 모음, 누구나는 학교 인증 없이 쓰는 게시판. */
const TOP: Tile[] = ['info', 'free', 'question', 'market', 'recruit'].map((id) => boardTile(id as CommunityBoardId))
const BOTTOM: Tile[] = [
  boardTile('lost'),
  boardTile('works'),
  boardTile('campus'),
  { key: 'building', label: '건물', icon: 'business-outline', hint: '건물별 이야기', action: 'building' },
  boardTile('open'),
]

function boardTile(id: CommunityBoardId): Tile {
  const b = findCommunityBoard(id)
  return { key: id, label: b?.name ?? id, icon: b?.icon ?? 'help-outline', hint: b?.description ?? '', board: id }
}

/** 게시판 칸 — 타일마다 상자를 두지 않고 유리 패널 하나에 담는다. */
export default function BoardTiles({ locked, onOpen, onOpenBuilding }: Props) {
  const render = (tile: Tile) => {
    const board = 'board' in tile ? findCommunityBoard(tile.board) : undefined
    const needsStudent = 'board' in tile ? board?.studentOnly === true : true
    return (
      <Pressable
        key={tile.key}
        style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
        onPress={() => {
          if ('board' in tile) {
            if (board) onOpen(board)
          } else onOpenBuilding()
        }}
        accessibilityRole="button"
        accessibilityLabel={`${tile.label} 게시판, ${tile.hint}${locked && needsStudent ? ', 학생 인증 필요' : ''}`}
      >
        <Ionicons name={tile.icon} size={24} color={COLORS.primary} />
        <Text style={styles.name}>{tile.label}</Text>
      </Pressable>
    )
  }
  return (
    <View style={styles.grid}>
      <View style={styles.row}>{TOP.map(render)}</View>
      <View style={styles.row}>{BOTTOM.map(render)}</View>
    </View>
  )
}

const styles = StyleSheet.create({
  grid: { paddingVertical: SPACING.sm, paddingHorizontal: SPACING.xs, borderRadius: RADIUS.lg, backgroundColor: COLORS.white },
  row: { flexDirection: 'row' },
  tile: { width: '20%', alignItems: 'center', gap: 6, paddingVertical: SPACING.md, borderRadius: 16 },
  pressed: { backgroundColor: GLASS_TINT },
  name: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.textPrimary },
})
