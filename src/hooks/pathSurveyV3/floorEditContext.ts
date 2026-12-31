import { createContext, useContext } from 'react'

export interface FloorEditActions {
  add: (building: string, floors: readonly number[]) => void
  hide: (building: string, floor: number) => void
}

/** The floor pickers sit in several sheets. They all change the same floor list, so it comes from a context. */
export const FloorEditContext = createContext<FloorEditActions | null>(null)
export const useFloorEdits = () => useContext(FloorEditContext)
