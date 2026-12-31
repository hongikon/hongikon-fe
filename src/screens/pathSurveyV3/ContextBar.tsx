import { ScrollView, StyleSheet, Text, View } from 'react-native'
import type { ContextBarState } from '../../hooks/pathSurveyV3/useContextBar'
import { type BuildingIndex } from '../../utils/pathSurveyV3/buildings'
import { type WorkContext } from '../../utils/pathSurveyV3/transfer'
import { ui } from '../pathSurvey/ui'
import { Segmented } from './controls'
import { BuildingSearch, FloorPicker } from './LevelPicker'

const SCOPES: { key: WorkContext['scope']; label: string }[] = [
  { key: 'outdoor', label: '외부' },
  { key: 'indoor', label: '내부' },
]

/** Where new points go. It stays set while points are placed. The type comes from the key held while clicking. */
export default function ContextBar({ index, context, used, place }: { index: BuildingIndex; context: WorkContext; used: ReadonlyMap<string, number[]>; place: ContextBarState }) {
  const { set } = place
  const { building, floors } = context
  return (
    <View style={styles.wrap}>
      <Segmented value={context.scope} options={SCOPES} onChange={(scope) => set({ scope })} />
      <Text style={ui.sectionHelp}>{'계단, 엘리베이터, 출입구는 외부일 때도 아래 건물과 층으로 들어가요. 출입구는 고른 층 중 첫 층 하나만 써요.'}</Text>
      <ScrollView style={styles.picker} contentContainerStyle={styles.pickerBody} keyboardShouldPersistTaps="handled">
        <BuildingSearch index={index} selected={building} onPick={(next) => set({ building: next, floors: [] })} />
        {building ? (
          <FloorPicker
            key={building}
            index={index}
            building={building}
            selected={floors}
            used={used.get(building) ?? []}
            single={false}
            onToggle={(floor) => set({ floors: floors.includes(floor) ? floors.filter((f) => f !== floor) : [...floors, floor] })}
            onSetMany={(many, on) => set({ floors: on ? [...new Set([...floors, ...many])] : floors.filter((f) => !many.includes(f)) })}
          />
        ) : null}
      </ScrollView>
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  picker: { maxHeight: 320 },
  pickerBody: { gap: 8, paddingBottom: 4 },
})
