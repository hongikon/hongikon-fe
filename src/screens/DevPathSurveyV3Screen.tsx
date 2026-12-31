import { ScrollView, StyleSheet, Text, View } from 'react-native'
import NaverMapView from '../components/map/NaverMapView'
import { COLORS } from '../constants/colors'
import { FONTS } from '../constants/typography'
import { removeEdge, setEdgeMemo, setNodeMemo } from '../utils/pathSurveyV3/store'
import { contextLevels, saveStateOf } from '../utils/pathSurveyV3/transfer'
import LegacyPanel from './pathSurvey/LegacyPanel'
import { Btn, ui } from './pathSurvey/ui'
import BackupPanel from './pathSurveyV3/BackupPanel'
import CheckPanel from './pathSurveyV3/CheckPanel'
import EditTab from './pathSurveyV3/EditTab'
import KeyLegend from './pathSurveyV3/KeyLegend'
import PanelHandle from './pathSurveyV3/PanelHandle'
import SaveStatus from './pathSurveyV3/SaveStatus'
import SelectionSheets from './pathSurveyV3/SelectionSheets'
import ServerPanel from './pathSurveyV3/ServerPanel'
import SnapshotPanel from './pathSurveyV3/SnapshotPanel'
import SurveyTopBar from './pathSurveyV3/SurveyTopBar'
import { FloorEditContext } from '../hooks/pathSurveyV3/floorEditContext'
import { useDevPathSurveyV3Screen } from '../hooks/debug/useDevPathSurveyV3Screen'

/**
 * Developer screen at /dev/path-survey: survey points and edges in one graph.
 * Every change is kept in localStorage. The save button adds a save point on top of that.
 * State and handlers live in hooks/pathSurveyV3/*, one concern per hook; this file wires them to the panels.
 */
/** @param signedIn an admin login is present (DevPathSurveyV3Gate). Without it the server parts are off. */
export default function DevPathSurveyV3Screen({ signedIn }: { signedIn: boolean }) {
  const { webViewRef, panelRef, buildings, data, status, reload, mapHTML, wide, notice, setNotice, tab, setTab, showChanges, setShowChanges, labelMode, setLabelMode, legacyToggles, setLegacyToggles, index, overlay, floorActions, context, setContext, settings, setSettings, mode, setMode, chain, setChain, selected, setSelected, pending, setPending, selectedEdge, multi, clearSelection, touch, activeType, setTouchType, touchMove, setTouchMove, panelOpen, setPanelOpen, showTab, edits, store, storeRef, commit, change, undo, redo, filter, onlyFilter, selectMany, canEditNode, canEditEdgeId, applyFilter, showRouteLines, focusNode, goToIssue, replace, save, actions, check, fingerprint, used, backupStatus, sampleIds, changeCounts, allIssues, handleReady, serverLine, tabs } = useDevPathSurveyV3Screen({ signedIn })

  const panel = (
    <ScrollView ref={panelRef} style={wide ? styles.panelWide : styles.panelNarrow} contentContainerStyle={styles.panelBody} keyboardShouldPersistTaps="handled">
      <SaveStatus summary={`지점 ${store.nodes.length}, 간선 ${store.edges.length}`} server={serverLine} uploading={save.serverSaving} canUpload={signedIn} onUpload={save.uploadNow} />
      {edits.saveFailed ? <Text style={ui.error}>{'브라우저에 보관하지 못했어요(용량 또는 브라우저 제한). 지금 내용은 이 탭에만 있으니 백업 파일을 내려받아 주세요.'}</Text> : null}
      <SelectionSheets
        mode={mode}
        store={store}
        index={index}
        used={used}
        multi={multi}
        onSelectMany={selectMany}
        onApplyBulk={actions.applyBulk}
        onExitSelect={() => {
          setMode('add')
          selectMany([])
        }}
        selected={selected}
        selectedEdge={selectedEdge}
        canEditNode={canEditNode}
        canEditEdgeId={canEditEdgeId}
        undoTick={edits.undoTick}
        allIssues={allIssues}
        contextLevels={contextLevels(context)}
        onChange={change}
        onNodeMemo={(id, text, first) => commit(setNodeMemo(storeRef.current, id, text), first)}
        onEdgeMemo={(id, text, first) => commit(setEdgeMemo(storeRef.current, id, text), first)}
        onFocusNode={focusNode}
        onDeleteNode={actions.deleteNode}
        onDeleteEdge={(id) => {
          commit(removeEdge(storeRef.current, id))
          clearSelection()
          setNotice('간선을 지웠어요')
        }}
        onClose={clearSelection}
      />
      <View style={styles.tabRow}>
        {tabs.map((t) => (
          <Btn key={t.key} label={t.label} kind={tab === t.key ? 'active' : 'default'} onPress={() => setTab(t.key)} style={styles.tab} />
        ))}
      </View>
      {tab === 'edit' ? (
        <EditTab
          mode={mode}
          pending={pending}
          nodes={store.nodes}
          index={index}
          filter={filter}
          onFilter={(next) => applyFilter(next, onlyFilter)}
          onlyFilter={onlyFilter}
          onToggleOnlyFilter={() => applyFilter(filter, !onlyFilter)}
          showChanges={showChanges}
          onToggleShowChanges={() => setShowChanges((v) => !v)}
          changeCounts={changeCounts}
          labelMode={labelMode}
          onLabelMode={setLabelMode}
          sampleCount={sampleIds.length}
          onAddSample={actions.addSample}
          onRemoveSample={() => actions.removeSample(sampleIds)}
          legacy={<LegacyPanel overlay={overlay} toggles={legacyToggles} onChange={setLegacyToggles} />}
        />
      ) : null}
      {tab === 'check' ? (
        <CheckPanel check={check} tolerance={settings.entranceToleranceM} onTolerance={(entranceToleranceM) => setSettings({ entranceToleranceM })} onGo={goToIssue} />
      ) : null}
      {tab === 'backup' ? (
        <BackupPanel
          store={store}
          index={index}
          tolerance={settings.entranceToleranceM}
          backupStatus={backupStatus}
          onBackedUp={replace.markBackedUp}
          onRestore={replace.runRestore}
          onPulled={replace.runGistPull}
          onNotice={setNotice}
        />
      ) : null}
      {tab === 'server' ? (
        <ServerPanel
          signedIn={signedIn}
          buildings={buildings}
          onLoadVersion={(id) => save.loadFromServer(id)}
          onRouteLines={showRouteLines}
          onNotice={setNotice}
          onUpload={(name) => save.pushToServer(storeRef.current, { name })}
          tick={save.serverTick}
        />
      ) : null}
      {tab === 'snapshots' ? (
        <SnapshotPanel store={store} tick={replace.snapshotTick} onRestore={replace.runSnapshotRestore} onRestoreFile={replace.runRestore} onChanged={replace.bumpSnapshotTick} onNotice={setNotice} />
      ) : null}
    </ScrollView>
  )

  return (
    <FloorEditContext.Provider value={floorActions}>
      <View style={[styles.container, wide && styles.containerWide]}>
        <View style={styles.mapArea}>
          {!data ? (
            <Text style={styles.loading} onPress={status === 'error' ? reload : undefined}>
              {status === 'error' ? '지도 정보를 불러오지 못했어요. 다시 시도' : '지도 정보를 불러오는 중이에요'}
            </Text>
          ) : (
            <NaverMapView key={data.version} ref={webViewRef} html={mapHTML} onReady={handleReady} onMessage={(event: unknown) => actions.handlerRef.current(event)} />
          )}
          <SurveyTopBar
            wide={wide}
            saveBar={{
              state: saveStateOf(save.saveMeta, fingerprint),
              lastSaveAt: save.saveMeta.lastSaveAt,
              errors: check.errors.length,
              onSave: save.saveNow,
              undoCount: edits.undoCount,
              onUndo: undo,
              redoCount: edits.redoCount,
              onRedo: redo,
              onShowCheck: () => showTab('check'),
            }}
            offer={save.offer}
            serverSaving={save.serverSaving}
            onAcceptOffer={save.acceptOffer}
            onCloseOffer={() => save.setOffer(null)}
            mode={mode}
            onMode={(key) => {
              setMode(key)
              setPending(null)
              if (key === 'select') setSelected(null)
              else selectMany([])
            }}
            chain={chain}
            onToggleChain={() => setChain((v) => !v)}
            touch={touch}
            index={index}
            context={context}
            used={used}
            closeSignal={selected ?? selectedEdge}
            onContext={setContext}
          />
          <KeyLegend
            touch={touch}
            active={activeType}
            onTouchType={setTouchType}
            touchMove={touchMove}
            onTouchMove={() => setTouchMove((v) => !v)}
            notice={notice}
            onCloseNotice={() => setNotice('')}
          />
          <PanelHandle open={panelOpen} wide={wide} onPress={() => setPanelOpen((v) => !v)} />
        </View>
        {panelOpen ? panel : null}
      </View>
    </FloorEditContext.Provider>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.white },
  containerWide: { flexDirection: 'row' },
  mapArea: { flex: 1, minHeight: 200 },
  loading: { padding: 20, fontFamily: FONTS.medium, color: COLORS.textSecondary },
  panelWide: { width: 380, flexGrow: 0, borderLeftWidth: 1, borderLeftColor: COLORS.border },
  panelNarrow: { maxHeight: '50%', borderTopWidth: 1, borderTopColor: COLORS.border },
  panelBody: { padding: 12, gap: 10 },
  tabRow: { flexDirection: 'row', gap: 4 },
  tab: { minHeight: 36, paddingHorizontal: 4 },
})
