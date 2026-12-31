import { Pressable, StyleSheet, Text } from 'react-native'
import { COLORS } from '../../constants/colors'
import { FONTS } from '../../constants/typography'

/** Tab on the border between the map and the panel. It stays on the map edge, so a folded panel opens from the same place. */
export default function PanelHandle({ open, wide, onPress }: { open: boolean; wide: boolean; onPress: () => void }) {
  return (
    <Pressable
      testID="panel-handle"
      onPress={onPress}
      style={[styles.handle, wide ? styles.side : styles.bottom]}
      accessibilityRole="button"
      accessibilityLabel={open ? '패널 접기' : '패널 펴기'}
      accessibilityState={{ expanded: open }}
    >
      <Text style={styles.text}>{open ? '접기' : '펴기'}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  handle: {
    position: 'absolute',
    zIndex: 11,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    boxShadow: '0 2px 10px rgba(0,0,0,.14)',
  },
  // At the top, in line with the tool bar, which leaves room for it (SurveyTopBar).
  side: { right: 0, top: 10, width: 52, height: 48, borderRightWidth: 0, borderTopLeftRadius: 12, borderBottomLeftRadius: 12 },
  // In the middle, under the key bar: the corners hold the Naver logo and scale, which must stay visible.
  bottom: { left: '50%', marginLeft: -44, bottom: 0, width: 88, height: 26, borderBottomWidth: 0, borderTopLeftRadius: 10, borderTopRightRadius: 10 },
  text: { fontFamily: FONTS.semibold, fontSize: 13, lineHeight: 17, color: COLORS.textPrimary, textAlign: 'center' },
})
