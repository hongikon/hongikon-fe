import { defaultStorage, type StorageLike } from './store'

/**
 * Floors a person added to or took out of a building's floor list, because the server list can be wrong or old.
 * Kept in this browser. A floor that a point uses is always listed, so an added floor reaches others with its points.
 */
export interface FloorEdit {
  added: number[]
  hidden: number[]
}
export type FloorEdits = Record<string, FloorEdit>

export const FLOOR_EDITS_KEY = 'hongikon.pathSurvey.v3.floors'

const EMPTY: FloorEdit = { added: [], hidden: [] }
const floorsOf = (raw: unknown): number[] => (Array.isArray(raw) ? raw.filter((f): f is number => typeof f === 'number' && Number.isFinite(f)) : [])

export function addFloors(edits: FloorEdits, building: string, floors: readonly number[]): FloorEdits {
  const old = edits[building] ?? EMPTY
  return { ...edits, [building]: { added: [...new Set([...old.added, ...floors])], hidden: old.hidden.filter((f) => !floors.includes(f)) } }
}

export function hideFloor(edits: FloorEdits, building: string, floor: number): FloorEdits {
  const old = edits[building] ?? EMPTY
  return { ...edits, [building]: { added: old.added.filter((f) => f !== floor), hidden: [...new Set([...old.hidden, floor])] } }
}

export function loadFloorEdits(storage: StorageLike | null = defaultStorage()): FloorEdits {
  try {
    const raw = JSON.parse(storage?.getItem(FLOOR_EDITS_KEY) ?? '{}')
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {}
    return Object.fromEntries(Object.entries(raw as Record<string, any>).map(([code, e]) => [code, { added: floorsOf(e?.added), hidden: floorsOf(e?.hidden) }]))
  } catch {
    return {}
  }
}

export function saveFloorEdits(edits: FloorEdits, storage: StorageLike | null = defaultStorage()): void {
  try {
    storage?.setItem(FLOOR_EDITS_KEY, JSON.stringify(edits))
  } catch {
    // Applies to this tab only then.
  }
}
