import { StyleSheet, Text, View } from 'react-native'
import type { GraphVersionSummary } from '../../apis/routeGraph'
import { useContextBar } from '../../hooks/pathSurveyV3/useContextBar'
import { COLORS } from '../../constants/colors'
import { FONTS } from '../../constants/typography'
import type { BuildingIndex } from '../../utils/pathSurveyV3/buildings'
import { offerText, type ServerOffer } from '../../utils/pathSurveyV3/serverSave'
import type { WorkContext } from '../../utils/pathSurveyV3/transfer'
import { Btn } from '../pathSurvey/ui'
import ContextBar from './ContextBar'
import { floating, ToolButton } from './controls'
import type { MapMode } from './mapState'
import SaveBar from './SaveBar'

interface Props {
  /** The panel is on the right, and its handle takes the top right corner of the map. */
  wide: boolean
  saveBar: Parameters<typeof SaveBar>[0]
  offer: ServerOffer<GraphVersionSummary> | null
  serverSaving: boolean
  onAcceptOffer: () => void
  onCloseOffer: () => void
  mode: MapMode
  onMode: (mode: MapMode) => void
  chain: boolean
  onToggleChain: () => void
  /** Touch devices cannot hold Ctrl/Cmd, so they keep a button for joining points. */
  touch: boolean
  index: BuildingIndex
  context: WorkContext
  used: ReadonlyMap<string, number[]>
  closeSignal: string | null
  onContext: (next: WorkContext) => void
}

/**
 * Tools floating over the map: where new points go, chaining, many points, and saving. Only the buttons take
 * presses, so the map under and between them stays usable. Placing, moving and joining are keys (KeyLegend).
 */
export default function SurveyTopBar(props: Props) {
  const { saveBar, offer, serverSaving, mode, onMode, chain, onToggleChain, touch, index, context, used, closeSignal, onContext } = props
  const place = useContextBar({ index, context, closeSignal, onChange: onContext })
  const toggleMode = (key: MapMode) => onMode(mode === key ? 'add' : key)

  return (
    <View style={[styles.overlay, props.wide && styles.overlayWide]} pointerEvents="box-none">
      <View style={styles.row} pointerEvents="box-none">
        <View style={floating.bar}>
          <ToolButton label={`새 점: ${place.summary}`} on={place.open} warn={place.missing} onPress={() => place.setOpen((v) => !v)} expanded={place.open} />
          <ToolButton testID="chain-toggle" label="이어 찍기" on={chain} onPress={onToggleChain} toggle />
          {touch ? <ToolButton label="잇기" on={mode === 'link'} onPress={() => toggleMode('link')} toggle /> : null}
          <ToolButton label="여러 점" on={mode === 'select'} onPress={() => toggleMode('select')} toggle />
        </View>
        <View style={styles.spacer} pointerEvents="none" />
        <View style={floating.bar}>
          <SaveBar {...saveBar} />
        </View>
      </View>
      {place.open ? (
        <View style={[floating.card, styles.popover]}>
          <ContextBar index={index} context={context} used={used} place={place} />
        </View>
      ) : null}
      {offer ? (
        <View style={[floating.card, styles.offer]}>
          <Text style={styles.offerText}>{offerText(offer)}</Text>
          <View style={styles.offerRow}>
            <Btn label={offer.kind === 'baseline' ? '서버에 올리기' : '서버에서 불러오기'} kind="primary" onPress={props.onAcceptOffer} disabled={serverSaving} />
            <Btn label="닫기" onPress={props.onCloseOffer} />
          </View>
        </View>
      ) : null}
    </View>
  )
}

const styles = StyleSheet.create({
  overlay: { position: 'absolute', top: 10, left: 10, right: 10, gap: 8, alignItems: 'flex-start', zIndex: 10 },
  overlayWide: { right: 60 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignSelf: 'stretch' },
  spacer: { flex: 1 },
  popover: { width: 340, maxWidth: '100%' },
  offer: { maxWidth: 420, gap: 8 },
  offerText: { fontFamily: FONTS.medium, fontSize: 13, color: COLORS.textPrimary },
  offerRow: { flexDirection: 'row', gap: 6 },
})
