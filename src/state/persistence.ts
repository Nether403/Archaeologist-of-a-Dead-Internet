import type { CaseLink, LocationId } from '../gen/schemas'

export type PersistedRun = {
  version: 1
  seed: string
  location: LocationId
  discoveredClueIds: string[]
  pinnedClueIds: string[]
  caseLinks: CaseLink[]
  slotFills: Record<string, string>
  flags: string[]
  dialogueNodeId: string
  visitedLocations: LocationId[]
  gameSolved: boolean
  siteAdminOpen: { site_a: boolean; site_b: boolean }
  chatUnscrambled: boolean
  profilesReconciled: boolean
  revealedContradictionIds: string[]
  ended: boolean
  endingKind?: string
  endingSummary?: string
  savedAt: string
}

const KEY = 'dead-link-save-v1'

const defaultSiteAdmin = () => ({ site_a: false, site_b: false })

export function saveRun(run: PersistedRun): void {
  localStorage.setItem(KEY, JSON.stringify(run))
}

export function loadRun(): PersistedRun | null {
  const raw = localStorage.getItem(KEY)
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<PersistedRun> & {
      version: number
      seed: string
    }
    if (parsed.version !== 1 || !parsed.seed) return null
    return {
      version: 1,
      seed: parsed.seed,
      location: (parsed.location as LocationId) ?? 'hub',
      discoveredClueIds: parsed.discoveredClueIds ?? [],
      pinnedClueIds: parsed.pinnedClueIds ?? [],
      caseLinks: parsed.caseLinks ?? [],
      slotFills: parsed.slotFills ?? {},
      flags: parsed.flags ?? [],
      dialogueNodeId: parsed.dialogueNodeId ?? 'ai_boot',
      visitedLocations: parsed.visitedLocations ?? ['hub'],
      gameSolved: parsed.gameSolved ?? false,
      siteAdminOpen: parsed.siteAdminOpen ?? defaultSiteAdmin(),
      chatUnscrambled: parsed.chatUnscrambled ?? false,
      profilesReconciled: parsed.profilesReconciled ?? false,
      revealedContradictionIds: parsed.revealedContradictionIds ?? [],
      ended: parsed.ended ?? false,
      endingKind: parsed.endingKind,
      endingSummary: parsed.endingSummary,
      savedAt: parsed.savedAt ?? new Date().toISOString(),
    }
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
