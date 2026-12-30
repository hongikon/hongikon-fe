import { Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../../constants/colors'
import { FONTS } from '../../../../constants/typography'
import type { Building, ReportListItem } from '../../../../types'
import { reportPlaces } from '../../../../utils/map/report/reportPlaces'
import { reportPlaceText } from '../../../../utils/map/report/shareReport'

interface Props {
  report: ReportListItem
  buildings: readonly Building[]
  selectedPin: number
  onPressPlace?: (place: { lat: number; lng: number }, pin: number) => void
}

/** 핀이 여러 개인 제보의 장소 목록. 누르면 지도가 그 핀으로 간다. */
export default function ReportPlaceList({ report, buildings, selectedPin, onPressPlace }: Props) {
  return (
    <View>
      {reportPlaces(report).map((place, index) => {
        const text = reportPlaceText(place, buildings)
        const label = place.subtitle ? `${place.subtitle} · ${text}` : text
        return (
          <Pressable
            key={index}
            onPress={() => onPressPlace?.(place, index)}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityState={{ selected: index === selectedPin }}
            accessibilityLabel={`${label}, 지도에서 보기`}
          >
            <Ionicons
              name={index === selectedPin ? 'location' : 'location-outline'}
              size={13}
              color={index === selectedPin ? COLORS.primary : COLORS.textSecondary}
            />
            <Text style={[styles.text, index === selectedPin && styles.selected]} numberOfLines={2}>
              {label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: 4, paddingVertical: 5 },
  pressed: { opacity: 0.6 },
  text: { flex: 1, fontFamily: FONTS.regular, fontSize: 12.5, lineHeight: 17, color: COLORS.textSecondary },
  selected: { fontFamily: FONTS.semibold, color: COLORS.primary },
})
