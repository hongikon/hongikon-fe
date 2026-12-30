import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../../constants/colors'
import { RADIUS } from '../../../../constants/spacing'
import { FONTS } from '../../../../constants/typography'
import type { ReportComposerForm } from '../../../../hooks/map/report/useReportComposerForm'
import { REPORT_PLACE_MAX_LENGTH } from '../../../../utils/map/report/reportComposer'
import {
  REPORT_MAX_EXTRA_PLACES,
  REPORT_SUBTITLE_MAX_LENGTH,
  resolvePlaceDraft,
} from '../../../../utils/map/report/reportPlaceDraft'
import TextField from '../../../common/TextField'
import WheelPicker from '../../../common/WheelPicker'
import { composerStyles } from './composerStyles'

interface Props {
  form: ReportComposerForm
  onAdd: () => void
}

/** 추가 핀 목록과 '장소 추가'. 추가 핀이 있으면 대표 장소의 소제목 칸도 보여 준다. */
export default function ComposerExtraPlaces({ form, onAdd }: Props) {
  const { extraPlaces } = form
  return (
    <View style={styles.wrap}>
      {extraPlaces.length > 0 && (
        <TextField
          value={form.placeSubtitle}
          onChangeText={form.setPlaceSubtitle}
          placeholder="위 장소의 소제목 (선택, 예: 주점)"
          accessibilityLabel="대표 장소 소제목"
          maxLength={REPORT_SUBTITLE_MAX_LENGTH}
        />
      )}
      {extraPlaces.map((draft, index) => {
        const place = resolvePlaceDraft(draft, form.buildings)
        const name = `추가 장소 ${index + 1}`
        return (
          <View key={draft.key} style={styles.card}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{name}</Text>
              <Pressable
                onPress={() => form.removePlace(draft.key)}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={`${name} 삭제`}
              >
                <Ionicons name="trash-outline" size={17} color={COLORS.textSecondary} />
              </Pressable>
            </View>
            <TextField
              value={draft.subtitle}
              onChangeText={(subtitle) => form.updatePlace(draft.key, { subtitle })}
              placeholder="소제목 (선택, 예: 부스)"
              accessibilityLabel={`${name} 소제목`}
              maxLength={REPORT_SUBTITLE_MAX_LENGTH}
            />
            <TextField
              value={place.shownPlace}
              onChangeText={(placeLabel) => form.updatePlace(draft.key, { placeLabel })}
              placeholder="장소 설명"
              accessibilityLabel={`${name} 장소 설명`}
              maxLength={REPORT_PLACE_MAX_LENGTH}
            />
            {place.floorItems && (
              <View style={styles.floor}>
                <WheelPicker
                  items={place.floorItems}
                  value={draft.floor}
                  onChange={(floor) => form.updatePlace(draft.key, { floor })}
                  visibleRows={3}
                  accessibilityLabel={`${name} 층`}
                  style={styles.floorWheel}
                />
              </View>
            )}
            {place.problem && <Text style={composerStyles.fieldHint}>{place.problem}</Text>}
          </View>
        )
      })}
      {extraPlaces.length < REPORT_MAX_EXTRA_PLACES && (
        <Pressable
          onPress={onAdd}
          style={({ pressed }) => [styles.add, pressed && styles.pressed]}
          accessibilityRole="button"
          accessibilityLabel="장소 추가"
        >
          <Ionicons name="add" size={16} color={COLORS.primary} />
          <Text style={styles.addText}>장소 추가</Text>
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { marginTop: 8, marginBottom: 16, gap: 8 },
  card: { gap: 8, padding: 10, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitle: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.textPrimary },
  floor: { alignSelf: 'flex-start', padding: 4, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border },
  floorWheel: { width: 104 },
  add: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    height: 40,
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: COLORS.primary,
  },
  pressed: { opacity: 0.6 },
  addText: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.primary },
})
