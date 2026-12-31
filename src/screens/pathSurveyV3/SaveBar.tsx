import { clockText } from '../../utils/pathSurveyV3/saveBar'
import type { SaveState } from '../../utils/pathSurveyV3/transfer'
import { ToolButton } from './controls'

/** Undo, redo, check errors and the save point button. The server upload is in the panel (SaveStatus). */
export default function SaveBar({
  state,
  lastSaveAt,
  errors,
  onSave,
  undoCount,
  onUndo,
  redoCount,
  onRedo,
  onShowCheck,
}: {
  state: SaveState
  lastSaveAt: number | null
  errors: number
  onSave: () => void
  undoCount: number
  onUndo: () => void
  /** Steps an undo took back. Kept in memory only, like the undo steps. */
  redoCount: number
  onRedo: () => void
  onShowCheck: () => void
}) {
  return (
    <>
      <ToolButton label="되돌리기" disabled={undoCount === 0} onPress={onUndo} hint={`${undoCount}단계 되돌릴 수 있어요`} />
      <ToolButton label="다시" disabled={redoCount === 0} onPress={onRedo} hint={`되돌리기 취소, ${redoCount}단계`} />
      <ToolButton label={`오류 ${errors}`} danger={errors > 0} onPress={onShowCheck} />
      <ToolButton label={state === 'saved' && lastSaveAt ? `저장됨 ${clockText(lastSaveAt)}` : '저장'} primary={state !== 'saved'} onPress={onSave} hint="이 브라우저에 저장 지점 남기기" />
    </>
  )
}
