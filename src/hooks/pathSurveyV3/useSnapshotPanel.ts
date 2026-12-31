import { useDeferredValue, useMemo, useState } from 'react'
import { downloadText, pickTextFile } from '../../utils/pathSurvey/files'
import { createSnapshot, deleteSnapshot, loadSnapshots, KEPT_LIMIT, renameSnapshot, storageUsage, type Snapshot } from '../../utils/pathSurveyV3/snapshots'
import type { StoreV3 } from '../../utils/pathSurveyV3/store'
import { diffStores } from '../../utils/pathSurveyV3/changes'
import { checkpointMarkdown, parseBackupText, snapshotFileName } from '../../utils/pathSurveyV3/transfer'
import { confirmAction } from '../../utils/pathSurvey/ui'

/** State, effects and handlers of SnapshotPanel. The screen file only renders. */
export function useSnapshotPanel({ store, tick, onRestoreFile, onChanged, onNotice }: Pick<{
  store: StoreV3
  tick: number
  onRestore: (snapshot: Snapshot) => void
  onRestoreFile: (next: StoreV3) => void
  onChanged: () => void
  onNotice: (message: string) => void
}, 'store' | 'tick' | 'onRestoreFile' | 'onChanged' | 'onNotice'>) {
  const [name, setName] = useState('')
  const [renaming, setRenaming] = useState<string | null>(null)
  const [renameText, setRenameText] = useState('')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const list = useMemo(() => loadSnapshots().sort((x, y) => y.createdAt - x.createdAt), [tick])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const usage = useMemo(() => storageUsage(), [tick])
  const rolling = list.filter((s) => s.kind === 'rolling').length
  const kept = list.length - rolling
  const full = kept >= KEPT_LIMIT

  // What was done after each point, so it is clear what going back would undo.
  const deferred = useDeferredValue(store)
  const since = useMemo(() => new Map(list.map((s) => [s.id, diffStores(s, deferred).total])), [list, deferred])

  const create = () => {
    const { error } = createSnapshot(store, name, 'manual')
    if (error) return onNotice(error === 'limit' ? `보호 칸 ${KEPT_LIMIT}개가 가득 찼어요. 필요 없는 것을 지워 주세요.` : '저장 공간이 부족해요. 필요 없는 저장 지점을 지워 주세요.')
    setName('')
    onChanged()
    onNotice('저장 지점을 만들었어요.')
  }

  const remove = (snapshot: Snapshot) => {
    if (!confirmAction(`저장 지점 "${snapshot.name}" 을 지울까요? 되돌릴 수 없어요.`)) return
    deleteSnapshot(snapshot.id)
    onChanged()
    onNotice('저장 지점을 지웠어요.')
  }

  const applyRename = (snapshot: Snapshot) => {
    const after = renameSnapshot(snapshot.id, renameText).find((s) => s.id === snapshot.id)
    setRenaming(null)
    onChanged()
    if (after?.kind === 'rolling') onNotice(`이름은 바꿨지만 보호 칸 ${KEPT_LIMIT}개가 가득 차 있어 오래되면 지워져요. 보호하려면 다른 것을 지우고 다시 이름을 붙여 주세요.`)
  }

  const download = (snapshot: Snapshot) => {
    const done = downloadText(snapshotFileName(snapshot.createdAt), checkpointMarkdown(snapshot, list[list.indexOf(snapshot) + 1] ?? null))
    onNotice(done ? '저장 지점을 md 파일로 내려받았어요.' : '이 브라우저에서는 파일을 내려받지 못해요.')
  }

  const restoreFile = async () => {
    const text = await pickTextFile()
    if (!text) return
    try {
      onRestoreFile(parseBackupText(text))
    } catch (e) {
      onNotice(`불러오지 못했어요. ${(e as Error).message}`)
    }
  }
  return {
    since,
    restoreFile,
    name,
    setName,
    renaming,
    setRenaming,
    renameText,
    setRenameText,
    list,
    usage,
    rolling,
    kept,
    full,
    create,
    remove,
    applyRename,
    download,
  }
}
