import { StyleSheet, Text, View } from 'react-native'
import { COLORS } from '../../constants/colors'
import { FONTS } from '../../constants/typography'
import type { ServerStatusLine } from '../../utils/pathSurveyV3/serverSave'
import { Btn } from '../pathSurvey/ui'

/** Head of the panel: survey size, server draft state and the one button that sends the survey to the server. Nothing else uploads. */
export default function SaveStatus({ summary, server, uploading, canUpload, onUpload }: { summary: string; server: ServerStatusLine; uploading: boolean; canUpload: boolean; onUpload: () => void }) {
  return (
    <View style={styles.row}>
      <View style={styles.texts}>
        <Text style={styles.summary}>{summary}</Text>
        <Text style={[styles.text, TONE[server.tone]]}>{server.text}</Text>
      </View>
      <Btn label={uploading ? '올리는 중' : '서버에 올리기'} disabled={uploading || !canUpload} onPress={onUpload} style={styles.button} />
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  texts: { flex: 1, gap: 2 },
  summary: { fontFamily: FONTS.semibold, fontSize: 14, color: COLORS.textPrimary },
  text: { fontFamily: FONTS.medium, fontSize: 12 },
  button: { flexGrow: 0, minHeight: 36 },
  ok: { color: '#15803D' },
  warn: { color: '#B45309' },
  error: { color: '#DC2626' },
  muted: { color: COLORS.textSecondary },
})

const TONE = { ok: styles.ok, warn: styles.warn, error: styles.error, muted: styles.muted } as const
