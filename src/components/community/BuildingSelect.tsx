import { useMemo, useState } from 'react'
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../constants/colors'
import { RADIUS, SPACING } from '../../constants/spacing'
import { FONTS } from '../../constants/typography'
import { useMapData } from '../../lib/mapData'
import SearchBar from '../news/SearchBar'
import EmptyState from '../common/EmptyState'
import type { PickedBuilding } from '../../hooks/community/useMyBuilding'

interface Props {
  onSelect: (building: PickedBuilding) => void
  /** 이미 담은 건물들(목록에서 표시). */
  selectedIds?: number[]
  /** 여러 건물을 체크해 두는 모드: 담은 건물 행에 체크 표시, 다시 누르면 빼고 닫지 않는다. */
  multiple?: boolean
  bottomInset?: number
}

/** 건물 고르기: 이름으로 거르는 검색칸(공지 검색과 같은 칸) + 건물 목록. 서버 id 가 있는 건물만 고를 수 있다. */
export default function BuildingSelect({ onSelect, selectedIds = [], multiple = false, bottomInset = 0 }: Props) {
  const { buildings } = useMapData()
  const [query, setQuery] = useState('')
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return buildings
      .filter((b): b is typeof b & { id: number } => b.id !== undefined)
      .filter((b) => !q || b.name.toLowerCase().includes(q) || (b.code ?? '').toLowerCase().includes(q))
      .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
  }, [buildings, query])

  return (
    <View style={styles.wrap}>
      <SearchBar value={query} onChangeText={setQuery} placeholder="건물 이름 검색 (예: 홍문관, R동)" accessibilityLabel="건물 이름 검색" style={styles.search} />
      <FlatList
        data={rows}
        keyExtractor={(b) => String(b.id)}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[styles.list, { paddingBottom: bottomInset + SPACING.xxl }]}
        ListEmptyComponent={
          <EmptyState icon="business-outline" message={buildings.length === 0 ? '건물 목록을 불러오는 중이에요' : '맞는 건물이 없어요'} />
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => onSelect({ id: item.id, name: item.name })}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityState={{ selected: selectedIds.includes(item.id) }}
            accessibilityLabel={item.name}
          >
            <Ionicons name="business-outline" size={18} color={selectedIds.includes(item.id) ? COLORS.primary : COLORS.textTertiary} />
            <Text style={[styles.name, selectedIds.includes(item.id) && styles.nameOn]} numberOfLines={1}>
              {item.name}
            </Text>
            {multiple ? (
              <Ionicons
                name={selectedIds.includes(item.id) ? 'checkbox' : 'square-outline'}
                size={22}
                color={selectedIds.includes(item.id) ? COLORS.primary : COLORS.iconMuted}
              />
            ) : (
              <Ionicons name={selectedIds.includes(item.id) ? 'checkmark' : 'chevron-forward'} size={16} color={selectedIds.includes(item.id) ? COLORS.primary : COLORS.iconMuted} />
            )}
          </Pressable>
        )}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  search: { marginHorizontal: SPACING.md, marginTop: SPACING.sm, marginBottom: SPACING.xs },
  list: { paddingHorizontal: SPACING.md, paddingTop: SPACING.xs, gap: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, minHeight: 52, paddingHorizontal: SPACING.lg, backgroundColor: COLORS.white, borderRadius: RADIUS.md },
  pressed: { opacity: 0.7 },
  name: { flex: 1, fontFamily: FONTS.medium, fontSize: 15, color: COLORS.textPrimary },
  nameOn: { fontFamily: FONTS.bold, color: COLORS.primary },
})
