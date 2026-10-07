import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native'
import {
  EMERGENCY_CONTACTS,
  SCHOOL_LIFE_CATEGORIES,
  SCHOOL_LIFE_CHECKED_AT,
  SCHOOL_LIFE_GUIDES,
  type SchoolLifeCategory,
  type SchoolLifeGuide,
} from '../constants/schoolLife'
import { openExternalUrl } from '../utils/openExternalUrl'
import { COLORS } from '../constants/colors'
import { FONTS } from '../constants/typography'

type Filter = 'all' | SchoolLifeCategory

/**
 * 개발용 `/dev/schoollife` — 캠퍼스 생활 가이드(src/constants/schoolLife.ts)를 상황별 카드로 보여 준다.
 * 운영진 검수 전 초안이라 개발 서버·개발 빌드(웹)에서만 열린다. 검색엔진에는 안 걸리게 noindex 를 단다.
 * 상담·인권 항목이 있어 무엇을 열어 봤는지는 어디에도 남기지 않는다(펼침 상태도 화면 안에서만).
 */
export default function DevSchoolLifeScreen() {
  const [filter, setFilter] = useState<Filter>('all')
  const [openIds, setOpenIds] = useState<Set<string>>(() => new Set())

  useEffect(() => {
    if (typeof document === 'undefined') return
    const meta = document.createElement('meta')
    meta.name = 'robots'
    meta.content = 'noindex, nofollow'
    document.head.appendChild(meta)
    document.title = '캠퍼스 생활 가이드 | 홍익온'
    return () => {
      meta.remove()
    }
  }, [])

  const guides = useMemo(
    () => (filter === 'all' ? SCHOOL_LIFE_GUIDES : SCHOOL_LIFE_GUIDES.filter((g) => g.category === filter)),
    [filter],
  )
  const checkCount = SCHOOL_LIFE_GUIDES.filter((g) => g.status === 'check').length

  const toggle = (id: string) =>
    setOpenIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.body}>
      <View style={styles.column}>
        <Text style={styles.title}>캠퍼스 생활 가이드</Text>
        <Text style={styles.subtitle}>{`홍익대 서울캠퍼스 · 확인일 ${SCHOOL_LIFE_CHECKED_AT}`}</Text>

        <View style={styles.draftBanner}>
          <Text style={styles.draftText}>
            {`개발용 초안이에요. 운영진 검수 전이라 앱에는 아직 나오지 않아요. 전체 ${SCHOOL_LIFE_GUIDES.length}개 중 ${checkCount}개는 부서 확인이 더 필요해요.`}
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
          <Chip label="전체" selected={filter === 'all'} onPress={() => setFilter('all')} />
          {SCHOOL_LIFE_CATEGORIES.map((c) => (
            <Chip key={c.id} label={c.label} selected={filter === c.id} onPress={() => setFilter(c.id)} />
          ))}
        </ScrollView>

        {(filter === 'all' || filter === 'emergency') && <EmergencyCard />}

        {guides.map((guide) => (
          <GuideCard key={guide.id} guide={guide} open={openIds.has(guide.id)} onToggle={() => toggle(guide.id)} />
        ))}
      </View>
    </ScrollView>
  )
}

function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[styles.chip, selected && styles.chipSelected]}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </Pressable>
  )
}

function EmergencyCard() {
  return (
    <View style={[styles.card, styles.emergencyCard]}>
      <Text style={styles.emergencyTitle}>긴급 연락처</Text>
      {EMERGENCY_CONTACTS.map((c) => (
        <Pressable
          key={c.number}
          onPress={() => Linking.openURL(`tel:${c.number.replace(/-/g, '')}`).catch(() => {})}
          accessibilityRole="link"
          accessibilityLabel={`${c.label} ${c.number}에 전화`}
          style={styles.contactRow}
        >
          <Text style={styles.contactNumber}>{c.number}</Text>
          <View style={styles.contactInfo}>
            <Text style={styles.contactLabel}>{c.label}</Text>
            <Text style={styles.contactNote}>{c.note}</Text>
          </View>
        </Pressable>
      ))}
    </View>
  )
}

function GuideCard({ guide, open, onToggle }: { guide: SchoolLifeGuide; open: boolean; onToggle: () => void }) {
  const needsCheck = guide.status === 'check'
  return (
    <View style={styles.card}>
      <Pressable onPress={onToggle} accessibilityRole="button" accessibilityState={{ expanded: open }} style={styles.cardHead}>
        <View style={styles.cardHeadText}>
          <Text style={styles.cardTitle}>{guide.title}</Text>
          <Text style={styles.cardSummary}>{guide.summary}</Text>
        </View>
        <View style={[styles.badge, needsCheck && styles.badgeCheck]}>
          <Text style={[styles.badgeText, needsCheck && styles.badgeTextCheck]}>{needsCheck ? '확인 필요' : '확인됨'}</Text>
        </View>
      </Pressable>

      {open && (
        <View style={styles.detail}>
          {guide.steps?.length ? (
            <Block title="할 일">
              {guide.steps.map((step, i) => (
                <Text key={i} style={styles.item}>{`${i + 1}. ${step}`}</Text>
              ))}
            </Block>
          ) : null}

          {guide.offers?.length ? (
            <Block title={guide.offersLabel ?? '이용할 수 있는 것'}>
              {guide.offers.map((offer, i) => (
                <Text key={i} style={styles.item}>{`· ${offer}`}</Text>
              ))}
            </Block>
          ) : null}

          {guide.facts?.length ? (
            <Block title="장소·연락처">
              {guide.facts.map((fact, i) => (
                <View key={i} style={styles.factRow}>
                  <Text style={styles.factLabel}>{fact.label}</Text>
                  <Text style={styles.factValue}>{fact.value}</Text>
                </View>
              ))}
            </Block>
          ) : null}

          {guide.caution ? (
            <View style={styles.caution}>
              <Text style={styles.cautionText}>{guide.caution}</Text>
            </View>
          ) : null}

          {guide.links?.length ? (
            <View style={styles.links}>
              {guide.links.map((link) => (
                <Pressable key={link.url} onPress={() => openExternalUrl(link.url)} accessibilityRole="link" style={styles.linkButton}>
                  <Text style={styles.linkText}>{link.label}</Text>
                </Pressable>
              ))}
            </View>
          ) : null}

          <Text style={styles.source}>{`출처: ${guide.source}`}</Text>
        </View>
      )}
    </View>
  )
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.block}>
      <Text style={styles.blockTitle}>{title}</Text>
      {children}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  body: { paddingHorizontal: 16, paddingVertical: 24 },
  column: { width: '100%', maxWidth: 720, alignSelf: 'center', gap: 12 },
  title: { fontFamily: FONTS.bold, fontSize: 22, color: COLORS.textPrimary },
  subtitle: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.textSecondary, marginTop: -6 },
  draftBanner: { backgroundColor: COLORS.primarySoft, borderRadius: 10, padding: 12 },
  draftText: { fontFamily: FONTS.medium, fontSize: 13, lineHeight: 19, color: COLORS.primary },
  chips: { gap: 8, paddingVertical: 2 },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  chipSelected: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  chipText: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.textSecondary },
  chipTextSelected: { color: COLORS.white },
  card: { backgroundColor: COLORS.cardBg, borderRadius: 12, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  emergencyCard: { padding: 16, gap: 4 },
  emergencyTitle: { fontFamily: FONTS.bold, fontSize: 15, color: COLORS.textPrimary, marginBottom: 4 },
  contactRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 6 },
  contactNumber: { width: 104, fontFamily: FONTS.bold, fontSize: 15, color: COLORS.primary },
  contactInfo: { flex: 1 },
  contactLabel: { fontFamily: FONTS.semibold, fontSize: 13.5, color: COLORS.textPrimary },
  contactNote: { fontFamily: FONTS.regular, fontSize: 12, color: COLORS.textTertiary },
  cardHead: { flexDirection: 'row', alignItems: 'flex-start', gap: 12, padding: 16 },
  cardHeadText: { flex: 1, gap: 6 },
  cardTitle: { fontFamily: FONTS.bold, fontSize: 15.5, color: COLORS.textPrimary },
  cardSummary: { fontFamily: FONTS.regular, fontSize: 13.5, lineHeight: 20, color: COLORS.textSecondary },
  badge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6, backgroundColor: COLORS.primarySoft },
  badgeCheck: { backgroundColor: COLORS.fill },
  badgeText: { fontFamily: FONTS.semibold, fontSize: 11.5, color: COLORS.primary },
  badgeTextCheck: { color: COLORS.textSecondary },
  detail: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 16, gap: 14, borderTopWidth: 1, borderTopColor: COLORS.divider },
  block: { gap: 4 },
  blockTitle: { fontFamily: FONTS.bold, fontSize: 13, color: COLORS.textPrimary, marginBottom: 2 },
  item: { fontFamily: FONTS.regular, fontSize: 13.5, lineHeight: 20, color: COLORS.textPrimary },
  factRow: { flexDirection: 'row', gap: 10, paddingVertical: 2 },
  factLabel: { width: 112, fontFamily: FONTS.medium, fontSize: 13, color: COLORS.textTertiary },
  factValue: { flex: 1, fontFamily: FONTS.regular, fontSize: 13.5, lineHeight: 20, color: COLORS.textPrimary },
  caution: { backgroundColor: COLORS.fill, borderRadius: 8, padding: 10 },
  cautionText: { fontFamily: FONTS.regular, fontSize: 12.5, lineHeight: 18, color: COLORS.textSecondary },
  links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  linkButton: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 8, backgroundColor: COLORS.primarySoft },
  linkText: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.primary },
  source: { fontFamily: FONTS.regular, fontSize: 11.5, color: COLORS.textTertiary },
})
