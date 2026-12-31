import { Pressable, StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../../constants/colors'
import { FONTS } from '../../constants/typography'
import type { NodeType } from '../../utils/pathSurveyV3/types'
import { floating, ToolButton } from './controls'
import { PLACE_KEYS } from './keyboard'

/**
 * Bottom of the map: the keys to hold while clicking, lit while held, and the last notice above them.
 * On touch devices the same items are buttons that stay on until pressed again.
 */
export default function KeyLegend({
  touch,
  active,
  onTouchType,
  touchMove,
  onTouchMove,
  notice,
  onCloseNotice,
}: {
  touch: boolean
  active: NodeType | null
  onTouchType: (type: NodeType | null) => void
  touchMove: boolean
  onTouchMove: () => void
  notice: string
  onCloseNotice: () => void
}) {
  return (
    <View style={styles.overlay} pointerEvents="box-none">
      {notice ? (
        <Pressable onPress={onCloseNotice} style={styles.notice} accessibilityRole="button" accessibilityLabel={`${notice} 닫기`}>
          <Text style={styles.noticeText}>{notice}</Text>
        </Pressable>
      ) : null}
      {touch ? (
        <View style={floating.bar}>
          {PLACE_KEYS.map((k) => (
            <ToolButton key={k.key} label={k.label} on={active === k.type} onPress={() => onTouchType(active === k.type ? null : k.type)} toggle />
          ))}
          <ToolButton label="옮기기" on={touchMove} onPress={onTouchMove} toggle />
        </View>
      ) : (
        <View style={[floating.bar, styles.keys]} pointerEvents="none">
          {PLACE_KEYS.map((k) => (
            <KeyItem key={k.key} cap={k.key} label={k.label} on={active === k.type} />
          ))}
          <Text style={styles.label}>{'누른 채 클릭'}</Text>
          <View style={styles.divider} />
          <KeyItem cap="Shift" label="선택한 점 드래그" />
          <KeyItem cap="Cmd/Ctrl" label="다른 점 클릭해 잇기" />
        </View>
      )}
    </View>
  )
}

function KeyItem({ cap, label, on = false }: { cap: string; label: string; on?: boolean }) {
  return (
    <View style={[styles.item, on && styles.itemOn]}>
      <Text style={styles.cap}>{cap}</Text>
      <Text style={[styles.label, on && styles.labelOn]}>{label}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', left: 10, right: 10, bottom: 28, gap: 8, alignItems: 'center', zIndex: 10 },
  keys: { paddingHorizontal: 10, paddingVertical: 6, gap: 8, justifyContent: 'center' },
  item: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingRight: 6, borderRadius: 6 },
  itemOn: { backgroundColor: '#05014A' },
  cap: {
    minWidth: 24,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.fill,
    textAlign: 'center',
    fontFamily: FONTS.semibold,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  label: { fontFamily: FONTS.medium, fontSize: 12.5, color: COLORS.textSecondary },
  labelOn: { color: '#FFFFFF' },
  divider: { width: 1, height: 18, backgroundColor: COLORS.border },
  notice: { maxWidth: 560, paddingHorizontal: 14, paddingVertical: 9, borderRadius: 10, backgroundColor: 'rgba(17,24,39,.9)' },
  noticeText: { fontFamily: FONTS.medium, fontSize: 13, color: '#FFFFFF' },
})
