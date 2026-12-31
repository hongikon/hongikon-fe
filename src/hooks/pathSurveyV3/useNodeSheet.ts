import { useMemo } from 'react'
import { nodesNear } from '../../utils/pathSurveyV3/levels'
import type { StoreV3 } from '../../utils/pathSurveyV3/store'
import type { SurveyNodeV3 } from '../../utils/pathSurveyV3/types'

/** Values NodeSheet shows about its point. The screen file only renders. */
export function useNodeSheet({ node, store }: { node: SurveyNodeV3; store: StoreV3 }) {
  const levels = node.levels ?? []
  const buildingCount = new Set(levels.map((l) => l.building)).size
  const near = useMemo(() => nodesNear(store.nodes, node), [store.nodes, node])
  return { levels, buildingCount, near }
}
