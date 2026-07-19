import type { CaseLink, LocationId } from '../gen/schemas'

export type PersistedRun = {
  version: 1
  seed: string
  location: LocationId
  discoveredClueIds: string[]
  pinnedClueIds: string[]
  caseLinks: CaseLink[]
  flags: string[]
  dialogueNodeId: string
  visitedLocations: LocationId[]
  gameSolved: boolean
  ended: boolean
  endingKind?: string
  endingSummary?: string
  savedAt: string
}

const KEY = 'dead-link-save-v1'

export function saveRun(run: PersistedRun): void {
  localStorage.setItem(KEY, JSON.stringify(run))
}

export function loadRun(): PersistedRun | null {
  const raw = localStorage.getItem(KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as PersistedRun
    if (parsed.version !== 1 || !parsed.seed) return null
    return parsed
  } catch {
    return null
  }
}

export function clearRun(): void {
  localStorage.removeItem(KEY)
}

export function hasSave(): boolean {
  return loadRun() !== null
}
