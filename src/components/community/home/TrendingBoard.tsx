import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../constants/colors'
import { GLASS_TINT } from '../../../constants/glass'
import { RADIUS, SPACING } from '../../../constants/spacing'
import { FONTS, TYPE } from '../../../constants/typography'
import FlameIcon from '../../common/FlameIcon'

export type TrendingTab = 'keyword' | 'post' | 'ask' | 'notice'

export interface TrendingRow {
  key: string
  label: string
  /** 오른쪽 끝의 작은 글(게시판 이름·오름 표시). */
  hint?: string
  onPress: () => void
}

const TABS: { id: TrendingTab; name: string }[] = [
  { id: 'keyword', name: '키워드' },
  { id: 'post', name: '게시글' },
  { id: 'ask', name: '물어보기' },
  { id: 'notice', name: '공지' },
]

interface Props {
  rows: Record<TrendingTab, TrendingRow[]>
  /** 비었을 때 문구. */
  empty: Record<TrendingTab, string>
  onMorePosts?: () => void
}

const COLLAPSED_KEY = '@hongikon_trending_collapsed'

/** 첫 화면 '지금 뜨는' 카드: 탭 하나에 1~5위. 제목 줄을 누르면 접었다 펴고, 고른 상태는 기기에 남는다. */
export default function TrendingBoard({ rows, empty, onMorePosts }: Props) {
  const [tab, setTab] = useState<TrendingTab>('keyword')
  const [collapsed, setCollapsed] = useState(false)
  useEffect(() => {
    AsyncStorage.getItem(COLLAPSED_KEY)
      .then((v) => v === '1' && setCollapsed(true))
      .catch(() => undefined)
  }, [])
  const toggle = () => {
    const next = !collapsed
    setCollapsed(next)
    void AsyncStorage.setItem(COLLAPSED_KEY, next ? '1' : '0').catch(() => undefined)
  }
  const list = rows[tab].slice(0, 5)
  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Pressable
          onPress={toggle}
          style={styles.titleRow}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={collapsed ? '지금 뜨는 펴기' : '지금 뜨는 접기'}
          accessibilityState={{ expanded: !collapsed }}
        >
          <FlameIcon variant="full" size={18} />
          <Text style={styles.title}>지금 뜨는</Text>
          <Ionicons name={collapsed ? 'chevron-down' : 'chevron-up'} size={16} color={COLORS.textTertiary} />
        </Pressable>
        {!collapsed && tab === 'post' && onMorePosts ? (
          <Pressable onPress={onMorePosts} hitSlop={8} accessibilityRole="button" accessibilityLabel="지금 뜨는 게시글 더보기">
            <Text style={styles.more}>더보기 ›</Text>
          </Pressable>
        ) : null}
      </View>
      {collapsed ? null : (
        <>
          <View style={styles.tabs} accessibilityRole="tablist">
            {TABS.map((t) => (
              <Pressable
                key={t.id}
                onPress={() => setTab(t.id)}
                style={[styles.tab, tab === t.id && styles.tabOn]}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === t.id }}
              >
                <Text style={[styles.tabText, tab === t.id && styles.tabTextOn]}>{t.name}</Text>
              </Pressable>
            ))}
          </View>
          {list.length === 0 ? <Text style={styles.empty}>{empty[tab]}</Text> : null}
          {list.map((row, index) => (
            <Pressable
              key={row.key}
              onPress={row.onPress}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              accessibilityRole="button"
            >
              <Text style={[styles.rank, index < 3 && styles.rankTop]}>{index + 1}</Text>
              <Text style={styles.label} numberOfLines={1}>
                {row.label}
              </Text>
              {row.hint ? <Text style={styles.hint}>{row.hint}</Text> : null}
            </Pressable>
          ))}
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  card: { marginTop: SPACING.sm, padding: SPACING.lg, borderRadius: RADIUS.lg, backgroundColor: COLORS.white },
  head: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontFamily: FONTS.bold, fontSize: 17, color: COLORS.textPrimary },
  more: { ...TYPE.caption, fontSize: 13, color: COLORS.textTertiary },
  tabs: {
    flexDirection: 'row',
    gap: SPACING.xs,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
  },
  tab: {
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: GLASS_TINT,
  },
  tabOn: { backgroundColor: COLORS.primary },
  tabText: {
    fontFamily: FONTS.medium,
    fontSize: 13,
    color: COLORS.textSecondary,
  },
  tabTextOn: { color: COLORS.white, fontFamily: FONTS.bold },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
    height: 38,
  },
  pressed: { opacity: 0.6 },
  rank: {
    width: 18,
    fontFamily: FONTS.bold,
    fontSize: 15,
    color: COLORS.textTertiary,
  },
  rankTop: { color: COLORS.primary },
  label: { ...TYPE.body, fontSize: 15, color: COLORS.textPrimary, flex: 1 },
  hint: { ...TYPE.caption, color: COLORS.textTertiary },
  empty: {
    ...TYPE.callout,
    color: COLORS.textTertiary,
    textAlign: 'center',
    paddingVertical: SPACING.lg,
  },
})
