import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import AppModal from '../../common/AppModal'
import Button from '../../common/Button'
import MapCrosshair from './MapCrosshair'
import { COLORS } from '../../../constants/colors'
import { RADIUS } from '../../../constants/spacing'
import { FONTS } from '../../../constants/typography'
import type { PinEditor } from '../../../hooks/map/report/usePinEditor'
import { useMapData } from '../../../lib/mapData'
import { REPORT_MAX_EXTRA_PLACES, pinPlace } from '../../../utils/map/report/reportPlaceDraft'

interface Props {
  editor: PinEditor
  top: number
  bottom: number
  side: number
}

/** 핀 편집: 선택한 핀은 지도 가운데 고정(지도를 움직여 옮김), 나머지는 번호 마커. 아래 목록에서 고르고 바꾼다. */
export default function PinEditorOverlay({ editor, top, bottom, side }: Props) {
  const { buildings } = useMapData()
  /** 건물 목록을 연 핀 번호. */
  const [choosing, setChoosing] = useState<number | null>(null)
  const { pins, selected } = editor
  const places = pins.map((pin) => pinPlace(pin, buildings))
  const inset = { left: 12 + side, right: 12 + side }
  const blocked = places.some((place) => place.blocked)

  return (
    <>
      <MapCrosshair>
        <View style={styles.pinAnchor}>
          <View style={styles.bubble}>
            <Text style={styles.bubbleText}>{selected + 1}</Text>
          </View>
          <View style={styles.tail} />
        </View>
        <View style={styles.dot} />
      </MapCrosshair>

      <View style={[styles.topBar, inset, { top }]}>
        <Text style={styles.topText}>지도를 움직여 {selected + 1}번 핀을 맞춰 주세요</Text>
        <Pressable onPress={editor.cancel} hitSlop={8} accessibilityRole="button" accessibilityLabel="핀 편집 취소">
          <Ionicons name="close" size={18} color={COLORS.textPrimary} />
        </Pressable>
      </View>

      <View style={[styles.panel, inset, { bottom }]}>
        <View style={styles.numbers}>
          {pins.map((pin, i) => (
            <View key={pin.key} style={styles.numberArea}>
              <Pressable
                onPress={() => editor.select(i)}
                style={[styles.number, i === selected && styles.numberSelected]}
                hitSlop={6}
                accessibilityRole="button"
                accessibilityState={{ selected: i === selected }}
                accessibilityLabel={`${i + 1}번 핀 ${places[i].label}`}
              >
                <Text style={[styles.numberText, i === selected && styles.numberTextSelected, places[i].blocked && i !== selected && styles.blocked]}>
                  {i + 1}
                </Text>
              </Pressable>
              {i === 0 && (
                <View style={styles.mainBadge}>
                  <Text style={styles.mainBadgeText}>대표</Text>
                </View>
              )}
            </View>
          ))}
          {pins.length <= REPORT_MAX_EXTRA_PLACES && (
            <View style={styles.numberArea}>
              <Pressable onPress={editor.add} style={[styles.number, styles.add]} hitSlop={6} accessibilityRole="button" accessibilityLabel="핀 추가">
                <Ionicons name="add" size={18} color={COLORS.primary} />
              </Pressable>
            </View>
          )}
        </View>
        <View style={styles.dropdownRow}>
          <Pressable
            onPress={() => setChoosing(selected)}
            style={styles.dropdown}
            accessibilityRole="button"
            accessibilityLabel={`${selected + 1}번 핀 건물 고르기`}
          >
            <Text style={[styles.dropdownText, places[selected]?.blocked && styles.blocked]} numberOfLines={1}>
              {places[selected]?.label}
            </Text>
            <Ionicons name="chevron-down" size={15} color={COLORS.textSecondary} />
          </Pressable>
          {pins.length > 1 && (
            <Pressable
              onPress={() => editor.remove(selected)}
              style={styles.remove}
              accessibilityRole="button"
              accessibilityLabel={`${selected + 1}번 핀 삭제`}
            >
              <Text style={styles.removeText}>삭제</Text>
            </Pressable>
          )}
        </View>
        <Button label={editor.editing ? '완료' : '다음'} onPress={editor.done} disabled={!editor.ready || blocked} />
      </View>

      <AppModal transparent visible={choosing !== null} animationType="fade" onRequestClose={() => setChoosing(null)}>
        <View style={styles.backdrop}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setChoosing(null)} accessibilityLabel="건물 목록 닫기" />
          <View style={styles.sheet}>
            <ScrollView>
              {buildings.map((building) => (
                <Pressable
                  key={building.name}
                  onPress={() => {
                    if (choosing !== null) editor.chooseBuilding(choosing, building)
                    setChoosing(null)
                  }}
                  style={styles.option}
                  accessibilityRole="button"
                >
                  <Text style={styles.optionText}>{building.name}</Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </View>
      </AppModal>
    </>
  )
}

const shadow = {
  shadowColor: '#000',
  shadowOffset: { width: 0, height: 2 },
  shadowOpacity: 0.12,
  shadowRadius: 8,
  elevation: 4,
}

const styles = StyleSheet.create({
  pinAnchor: { position: 'absolute', alignItems: 'center', transform: [{ translateY: -25 }] },
  bubble: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: COLORS.white,
  },
  bubbleText: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.white },
  tail: { width: 2, height: 9, backgroundColor: COLORS.primary, marginTop: -1 },
  dot: { position: 'absolute', width: 7, height: 7, borderRadius: 3.5, backgroundColor: COLORS.danger },
  topBar: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.floating,
    ...shadow,
  },
  topText: { flex: 1, fontFamily: FONTS.medium, fontSize: 13, color: COLORS.textPrimary },
  panel: { position: 'absolute', gap: 8, padding: 12, backgroundColor: COLORS.white, borderRadius: RADIUS.floating, ...shadow },
  numbers: { flexDirection: 'row', gap: 12 },
  numberArea: { width: 40, height: 46, alignItems: 'center', justifyContent: 'center' },
  number: { width: 30, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: COLORS.primary, backgroundColor: COLORS.white },
  mainBadge: { position: 'absolute', bottom: 0, paddingHorizontal: 4, borderRadius: 999, backgroundColor: COLORS.primary },
  mainBadgeText: { fontFamily: FONTS.semibold, fontSize: 9, lineHeight: 13, color: COLORS.white },
  numberSelected: { backgroundColor: COLORS.primary },
  numberText: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.primary },
  numberTextSelected: { color: COLORS.white },
  add: { borderStyle: 'dashed' },
  dropdownRow: { flexDirection: 'row', gap: 8 },
  dropdown: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 4,
    height: 40,
    paddingHorizontal: 12,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.chipBorder,
    backgroundColor: COLORS.white,
  },
  remove: { height: 40, paddingHorizontal: 14, justifyContent: 'center', borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.chipBorder },
  removeText: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.danger },
  dropdownText: { flex: 1, fontFamily: FONTS.medium, fontSize: 14, color: COLORS.textPrimary },
  blocked: { color: COLORS.danger },
  backdrop: { flex: 1, justifyContent: 'center', padding: 32, backgroundColor: 'rgba(0,0,0,0.4)' },
  sheet: { maxHeight: '70%', width: '100%', maxWidth: 360, alignSelf: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.md },
  option: { paddingHorizontal: 16, paddingVertical: 12 },
  optionText: { fontFamily: FONTS.regular, fontSize: 14, color: COLORS.textPrimary },
})
