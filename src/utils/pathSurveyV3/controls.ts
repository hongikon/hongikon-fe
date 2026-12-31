import { floorChipLabel, shortBuildingName, type BuildingIndex } from './buildings'
import type { LevelRef } from './types'

export const levelName = (index: BuildingIndex, level: LevelRef) => `${shortBuildingName(index.byCode.get(level.building), level.building)} ${floorChipLabel(level.floor)}층`

/** Tablets and phones: no keys to hold, and fingers need larger targets. */
export const isTouchDevice = (): boolean => !!(globalThis as any).matchMedia?.('(pointer: coarse)').matches

/** Smallest height of a control in the panel. */
export const PRESS = isTouchDevice() ? 44 : 34
