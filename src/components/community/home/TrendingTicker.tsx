import { useEffect, useRef, useState } from 'react'
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native'
import { Ionicons } from '@expo/vector-icons'
import { COLORS } from '../../../constants/colors'
import { RADIUS, SPACING } from '../../../constants/spacing'
import { FONTS, TYPE } from '../../../constants/typography'
import type { TrendingKeyword } from '../../../apis/communityPosts'
import { HOME_COLORS } from './homeColors'

interface Props {
  keywords: readonly TrendingKeyword[]
  onPick: (word: string) => void
}

const ROTATE_MS = 3000

function TrendMark({ trend }: { trend: TrendingKeyword['trend'] }) {
  if (trend === 'NEW') return <Text style={styles.new}>NEW</Text>
  if (trend === 'UP') return <Text style={[styles.arrow, { color: HOME_COLORS.up }]}>▲</Text>
  if (trend === 'DOWN') return <Text style={[styles.arrow, { color: HOME_COLORS.down }]}>▼</Text>
  return <Text style={[styles.arrow, styles.same]}>–</Text>
}

/**
 * 지금 뜨는 키워드: 접혀 있으면 1위부터 3초마다 한 줄씩 넘어가고, 누르면 1~10위를 두 줄로 펼친다. 키워드를 누르면 그 말로 검색.
 * 키워드가 없으면(게스트·서버 배포 전·아직 쌓이지 않음) 그리지 않는다.
 */
export default function TrendingTicker({ keywords, onPick }: Props) {
  const [index, setIndex] = useState(0)
  const [open, setOpen] = useState(false)
  const slide = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (open || keywords.length < 2) return
    const timer = setInterval(() => {
      Animated.timing(slide, { toValue: -1, duration: 220, useNativeDriver: true }).start(() => {
        setIndex((i) => (i + 1) % keywords.length)
        slide.setValue(1)
        Animated.timing(slide, { toValue: 0, duration: 220, useNativeDriver: true }).start()
      })
    }, ROTATE_MS)
    return () => clearInterval(timer)
  }, [open, keywords.length, slide])

  if (keywords.length === 0) return null
  const current = keywords[index % keywords.length]
  const translateY = slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [-14, 0, 14] })
  const opacity = slide.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] })

  return (
    <View style={styles.wrap}>
      <View style={styles.row}>
        <Text style={styles.label}>지금 뜨는</Text>
        {open ? (
          <Text style={styles.openTitle}>키워드 1~{keywords.length}위</Text>
        ) : (
          <Pressable style={styles.tickerArea} onPress={() => onPick(current.word)} accessibilityRole="button" accessibilityLabel={`${current.rank}위 ${current.word} 검색`}>
            <Animated.View style={[styles.tickerLine, { transform: [{ translateY }], opacity }]}>
              <Text style={styles.rank}>{current.rank}</Text>
              <Text style={styles.word} numberOfLines={1}>
                {current.word}
              </Text>
              <TrendMark trend={current.trend} />
            </Animated.View>
          </Pressable>
        )}
        <Pressable onPress={() => setOpen(!open)} hitSlop={8} style={styles.toggle} accessibilityRole="button" accessibilityLabel={open ? '키워드 접기' : '키워드 1~10위 펼치기'}>
          <Text style={styles.toggleText}>{open ? '접기' : `1~${keywords.length}위`}</Text>
          <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={14} color={HOME_COLORS.heroSub} />
        </Pressable>
      </View>
      {open ? (
        <View style={styles.grid}>
          {keywords.map((k) => (
            <Pressable key={k.word} style={styles.cell} onPress={() => onPick(k.word)} accessibilityRole="button" accessibilityLabel={`${k.rank}위 ${k.word} 검색`}>
              <Text style={[styles.rank, k.rank <= 3 && { color: HOME_COLORS.live }]}>{k.rank}</Text>
              <Text style={styles.cellWord} numberOfLines={1}>
                {k.word}
              </Text>
              <TrendMark trend={k.trend} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { marginTop: SPACING.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, minHeight: 28 },
  label: {
    ...TYPE.label,
    color: COLORS.primary,
    backgroundColor: HOME_COLORS.chipBg,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    overflow: 'hidden',
  },
  openTitle: { ...TYPE.subhead, fontSize: 14, color: HOME_COLORS.heroText, flex: 1 },
  tickerArea: { flex: 1, height: 24, overflow: 'hidden', justifyContent: 'center' },
  tickerLine: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  rank: { fontFamily: FONTS.bold, fontSize: 14, color: COLORS.primary, minWidth: 14 },
  word: { fontFamily: FONTS.semibold, fontSize: 14, color: HOME_COLORS.heroText, flexShrink: 1 },
  arrow: { fontFamily: FONTS.bold, fontSize: 11 },
  same: { color: '#C4C4C4' },
  new: { fontFamily: FONTS.bold, fontSize: 9, color: COLORS.white, backgroundColor: HOME_COLORS.live, paddingHorizontal: 4, paddingVertical: 1, borderRadius: 5, overflow: 'hidden' },
  toggle: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  toggleText: { ...TYPE.caption, color: HOME_COLORS.heroSub },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: SPACING.sm,
    paddingVertical: SPACING.xs,
    paddingHorizontal: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.white,
  },
  cell: { width: '50%', flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, height: 34, paddingRight: SPACING.sm },
  cellWord: { ...TYPE.body, fontSize: 14, color: COLORS.textPrimary, flex: 1 },
})
