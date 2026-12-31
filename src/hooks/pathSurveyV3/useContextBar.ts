import { useEffect, useState } from 'react'
import { floorChipLabel, shortBuildingName, type BuildingIndex } from '../../utils/pathSurveyV3/buildings'
import { updateWorkContext, type WorkContext } from '../../utils/pathSurveyV3/transfer'

interface Options {
  index: BuildingIndex
  context: WorkContext
  /** The picker folds away when this changes, so it does not cover the map while working. */
  closeSignal: string | null
  onChange: (next: WorkContext) => void
}

/** Where new points go: the popover state and the one line shown on its button. */
export function useContextBar({ index, context, closeSignal, onChange }: Options) {
  const { scope, building, floors } = context
  const missing = scope === 'indoor' && (!building || floors.length === 0)
  const [open, setOpen] = useState(missing)
  useEffect(() => {
    if (closeSignal) setOpen(false)
  }, [closeSignal])
  // The type is not part of this setting any more. An older stored one would keep the floors to a single one.
  const set = (patch: Partial<WorkContext>) => onChange(updateWorkContext({ ...context, type: 'basic' }, patch))
  const name = building ? shortBuildingName(index.byCode.get(building), building) : ''
  const floorText = floors.length ? `${[...floors].sort((x, y) => x - y).map((f) => floorChipLabel(f)).join(', ')}층` : '층을 고르세요'
  const summary = scope === 'outdoor' ? '외부' : building ? `${name} ${floorText}` : '건물을 고르세요'
  return { open, setOpen, set, missing, summary }
}

export type ContextBarState = ReturnType<typeof useContextBar>
