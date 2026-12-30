import { StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../../../../constants/colors'
import { FONTS } from '../../../../constants/typography'
import { REPORT_PLACE_MAX_LENGTH } from '../../../../utils/map/report/reportComposer'
import { REPORT_SUBTITLE_MAX_LENGTH } from '../../../../utils/map/report/reportPlaceDraft'
import TextField from '../../../common/TextField'

interface Props {
  name: string
  /** 넘기지 않으면 장소 칸만(핀이 하나일 때). */
  subtitle?: string
  onChangeSubtitle?: (value: string) => void
  place: string
  onChangePlace: (value: string) => void
  placeholder?: string
}

/** 소제목(왼쪽)·장소(오른쪽) 입력칸. 칸 위에 이름을 적는다. */
export default function PlaceFields({ name, subtitle, onChangeSubtitle, place, onChangePlace, placeholder = '장소 설명' }: Props) {
  return (
    <View style={styles.row}>
      {onChangeSubtitle && (
        <View style={styles.subtitle}>
          <Text style={styles.label}>소제목</Text>
          <TextField
            value={subtitle ?? ''}
            onChangeText={onChangeSubtitle}
            placeholder="선택"
            accessibilityLabel={`${name} 소제목`}
            maxLength={REPORT_SUBTITLE_MAX_LENGTH}
          />
        </View>
      )}
      <View style={styles.place}>
        <Text style={styles.label}>장소</Text>
        <TextField
          value={place}
          onChangeText={onChangePlace}
          placeholder={placeholder}
          accessibilityLabel={`${name} 장소 설명`}
          maxLength={REPORT_PLACE_MAX_LENGTH}
        />
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  subtitle: { flex: 2 },
  place: { flex: 3 },
  label: { fontFamily: FONTS.medium, fontSize: 12, color: COLORS.textSecondary, marginBottom: 4 },
})
