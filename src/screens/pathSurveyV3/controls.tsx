import { useRef, useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native'
import { COLORS } from '../../constants/colors'
import { FONTS } from '../../constants/typography'
import { PRESS } from '../../utils/pathSurveyV3/controls'
import { ui } from '../pathSurvey/ui'

/** Small shared controls of the v3 screen. Touch devices get finger sized targets. */

export function Chip({ label, on, color, onPress, disabled }: { label: string; on?: boolean; color?: string; onPress: () => void; disabled?: boolean }) {
  return (
    <Pressable
      onPress={disabled ? undefined : onPress}
      style={[styles.chip, on && { backgroundColor: color ?? '#05014A', borderColor: color ?? '#05014A' }, disabled && styles.disabled]}
      accessibilityRole="button"
      accessibilityState={{ selected: !!on, disabled: !!disabled }}
    >
      <Text style={[styles.chipText, on && styles.chipTextOn]}>{label}</Text>
    </Pressable>
  )
}

/** A button of the bars floating over the map. toggle: it stays on until pressed again. */
export function ToolButton({
  label,
  onPress,
  on = false,
  toggle = false,
  primary = false,
  danger = false,
  warn = false,
  disabled = false,
  expanded,
  hint,
  testID,
}: {
  label: string
  onPress: () => void
  on?: boolean
  toggle?: boolean
  primary?: boolean
  danger?: boolean
  warn?: boolean
  disabled?: boolean
  expanded?: boolean
  hint?: string
  testID?: string
}) {
  const filled = on || primary
  return (
    <Pressable
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      style={[styles.tool, filled && styles.toolOn, disabled && styles.disabled]}
      accessibilityRole={toggle ? 'switch' : 'button'}
      accessibilityState={{ disabled, expanded, ...(toggle ? { checked: on } : null) }}
      accessibilityHint={hint}
    >
      <Text style={[styles.toolText, danger && styles.toolDanger, warn && styles.toolWarn, filled && styles.chipTextOn]} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  )
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { key: T; label: string }[]; onChange: (key: T) => void }) {
  return (
    <View style={styles.segmented}>
      {options.map((o) => (
        <Pressable
          key={o.key}
          onPress={() => onChange(o.key)}
          style={[styles.segment, value === o.key && styles.segmentOn]}
          accessibilityRole="button"
          accessibilityState={{ selected: value === o.key }}
        >
          <Text style={[styles.chipText, value === o.key && styles.chipTextOn]}>{o.label}</Text>
        </Pressable>
      ))}
    </View>
  )
}

export function Collapsible({ title, initialOpen = false, children }: { title: string; initialOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(initialOpen)
  return (
    <View style={styles.collapsible}>
      <Pressable onPress={() => setOpen((v) => !v)} style={styles.collapsibleHead} accessibilityRole="button" accessibilityState={{ expanded: open }}>
        <Text style={ui.rowText}>{title}</Text>
        <Text style={ui.hint}>{open ? '접기' : '펴기'}</Text>
      </Pressable>
      {open ? children : null}
    </View>
  )
}

/**
 * Optional memo. Typing stays local to the input, so the map is not redrawn. The first change after focusing
 * is reported as first, which makes the whole edit one undo step.
 */
export function MemoBox({ value, onEdit }: { value: string | undefined; onEdit: (text: string, first: boolean) => void }) {
  const first = useRef(true)
  return (
    <Collapsible title={value ? '메모 (있음)' : '메모 (선택)'} initialOpen={!!value}>
      <TextInput
        defaultValue={value ?? ''}
        onFocus={() => {
          first.current = true
        }}
        onChangeText={(text) => {
          onEdit(text, first.current)
          first.current = false
        }}
        placeholder="메모 (선택 입력)"
        multiline
        style={ui.memoInput}
      />
    </Collapsible>
  )
}

const styles = StyleSheet.create({
  chip: {
    minHeight: PRESS,
    minWidth: PRESS,
    paddingHorizontal: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.white,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.textPrimary },
  chipTextOn: { color: '#FFFFFF', fontFamily: FONTS.semibold },
  disabled: { opacity: 0.4 },
  tool: { minHeight: 40, paddingHorizontal: 11, borderRadius: 8, alignItems: 'center', justifyContent: 'center', maxWidth: 260 },
  toolOn: { backgroundColor: '#05014A' },
  toolText: { fontFamily: FONTS.semibold, fontSize: 13, color: COLORS.textPrimary },
  toolDanger: { color: '#DC2626' },
  toolWarn: { color: '#B45309' },
  segmented: { flexDirection: 'row', gap: 6 },
  segment: {
    flex: 1,
    minHeight: PRESS + 4,
    paddingHorizontal: 6,
    borderRadius: 8,
    backgroundColor: COLORS.fill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentOn: { backgroundColor: '#05014A' },
  collapsible: { gap: 6 },
  collapsibleHead: { flexDirection: 'row', alignItems: 'center', minHeight: PRESS, gap: 8 },
})

const surface = {
  borderRadius: 12,
  borderWidth: 1,
  borderColor: COLORS.border,
  backgroundColor: COLORS.white,
  boxShadow: '0 2px 10px rgba(0,0,0,.14)',
} as const

/** Surfaces that float over the map. */
export const floating = StyleSheet.create({
  bar: { ...surface, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 2, padding: 3, maxWidth: '100%' },
  card: { ...surface, padding: 12 },
})
