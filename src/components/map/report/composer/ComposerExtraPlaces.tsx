import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../../constants/colors'
import { RADIUS } from '../../../../constants/spacing'
import { FONTS } from '../../../../constants/typography'
import type { usePlaceDrafts } from '../../../../hooks/map/report/usePlaceDrafts'
import type { Building } from '../../../../types'
import {
  REPORT_MAX_EXTRA_PLACES,
  resolvePlaceDraft,
} from '../../../../utils/map/report/reportPlaceDraft'
import WheelPicker from '../../../common/WheelPicker'
import PlaceFields from './PlaceFields'
import { composerStyles } from './composerStyles'

interface Props {
  form: ReturnType<typeof usePlaceDrafts> & { buildings: readonly Building[] }
  onAdd?: () => void
  /** 수정창: 목록 0번이 대표 핀이다(작성창은 대표 핀이 위에 따로 있다). */
  mainFirst?: boolean
  /** 작성창: 추가·삭제·위치는 핀 편집 화면에서 다룬다. */
  fixedPins?: boolean
}

/** 핀 카드 목록과 '장소 추가'. */
export default function ComposerExtraPlaces({ form, onAdd, mainFirst = false, fixedPins = false }: Props) {
  const { extraPlaces } = form
  const max = REPORT_MAX_EXTRA_PLACES + (mainFirst ? 1 : 0)
  const several = !mainFirst || extraPlaces.length > 1
  return (
    <View style={styles.wrap}>
      {extraPlaces.map((draft, index) => {
        const place = resolvePlaceDraft(draft, form.buildings)
        const isMain = mainFirst && index === 0
        const name = isMain ? '대표 장소' : `추가 장소 ${mainFirst ? index : index + 1}`
        return (
          // 자리가 바뀌면 새로 그린다 — 옮겨진 층 휠은 스크롤이 맨 위로 돌아간다.
          <View key={`${draft.key}-${index}`} style={[styles.card, isMain && styles.mainCard]}>
            <View style={styles.cardHeader}>
              <Text style={styles.cardTitle}>{name}</Text>
              {!isMain && !fixedPins && (
                <Pressable
                  onPress={() => form.removePlace(draft.key)}
                  hitSlop={10}
                  accessibilityRole="button"
                  accessibilityLabel={`${name} 삭제`}
                >
                  <Ionicons name="trash-outline" size={17} color={COLORS.textSecondary} />
                </Pressable>
              )}
            </View>
            <PlaceFields
              name={name}
              subtitle={draft.subtitle}
              onChangeSubtitle={several ? (subtitle) => form.updatePlace(draft.key, { subtitle }) : undefined}
              place={place.shownPlace}
              onChangePlace={(placeLabel) => form.updatePlace(draft.key, { placeLabel })}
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
            {mainFirst && !isMain && !fixedPins && (
              <Pressable
                onPress={() => form.promotePlace(draft.key)}
                style={({ pressed }) => [styles.promote, pressed && styles.pressed]}
                hitSlop={8}
                accessibilityRole="button"
              >
                <Ionicons name="swap-vertical" size={12} color={COLORS.textSecondary} />
                <Text style={styles.promoteText}>대표 핀으로</Text>
              </Pressable>
            )}
          </View>
        )
      })}
      {onAdd && extraPlaces.length < max && (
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
  mainCard: { borderColor: COLORS.primary },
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
  promote: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.chipBorder,
  },
  promoteText: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.textSecondary },
  addText: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.primary },
})
