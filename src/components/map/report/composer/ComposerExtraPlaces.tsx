import { StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../../../../constants/colors'
import { RADIUS } from '../../../../constants/spacing'
import { FONTS } from '../../../../constants/typography'
import type { usePlaceDrafts } from '../../../../hooks/map/report/usePlaceDrafts'
import type { Building } from '../../../../types'
import { resolvePlaceDraft } from '../../../../utils/map/report/reportPlaceDraft'
import WheelPicker from '../../../common/WheelPicker'
import PlaceFields from './PlaceFields'
import { composerStyles } from './composerStyles'

interface Props {
  form: ReturnType<typeof usePlaceDrafts> & { buildings: readonly Building[] }
}

/** 핀 카드 목록(0번 = 대표). 핀 추가·삭제·위치는 핀 편집 화면에서 다룬다. */
export default function ComposerExtraPlaces({ form }: Props) {
  const { extraPlaces } = form
  const several = extraPlaces.length > 1
  return (
    <View style={styles.wrap}>
      {extraPlaces.map((draft, index) => {
        const place = resolvePlaceDraft(draft, form.buildings)
        const isMain = index === 0
        const name = isMain ? '대표 장소' : `추가 장소 ${index}`
        return (
          // 자리가 바뀌면 새로 그린다 — 옮겨진 층 휠은 스크롤이 맨 위로 돌아간다.
          <View key={`${draft.key}-${index}`} style={[styles.card, isMain && styles.mainCard]}>
            <Text style={styles.cardTitle}>{name}</Text>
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
          </View>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { marginTop: 8, marginBottom: 16, gap: 8 },
  card: { gap: 8, padding: 10, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border },
  cardTitle: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.textPrimary },
  floor: { alignSelf: 'flex-start', padding: 4, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border },
  floorWheel: { width: 104 },
  mainCard: { borderColor: COLORS.primary },
})
