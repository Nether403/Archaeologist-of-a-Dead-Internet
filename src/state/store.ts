import { create } from 'zustand'
import { generateWorld } from '../gen/generateRun'
import { randomSeed } from '../gen/rng'
import { scoreTheory } from '../gen/caseboard'
import type {
  CaseLink,
  CaseLinkKind,
  EndingKind,
  GeneratedWorld,
  LocationId,
} from '../gen/schemas'
import {
  clearRun,
  loadRun,
  saveRun,
  type PersistedRun,
} from './persistence'

export type Screen = 'title' | 'game' | 'ending'

type SiteAdminOpen = { site_a: boolean; site_b: boolean }

type GameState = {
  screen: Screen
  seed: string
  world: GeneratedWorld | null
  location: LocationId
  activeOverlay: LocationId | null
  discoveredClueIds: string[]
  pinnedClueIds: string[]
  caseLinks: CaseLink[]
  slotFills: Record<string, string>
  flags: string[]
  dialogueNodeId: string
  visitedLocations: LocationId[]
  gameSolved: boolean
  siteAdminOpen: SiteAdminOpen
  chatUnscrambled: boolean
  profilesReconciled: boolean
  revealedContradictionIds: string[]
  contradictionFlash: string | null
  notebookOpen: boolean
  caseboardOpen: boolean
  endingKind?: EndingKind
  endingSummary?: string
  error?: string

  newGame: (seed?: string) => void
  continueGame: () => boolean
  goToTitle: () => void
  setLocation: (id: LocationId) => void
  openOverlay: (id: LocationId | null) => void
  discoverClue: (id: string) => void
  togglePin: (id: string) => void
  addLink: (from: string, to: string, kind: CaseLinkKind) => void
  removeLink: (id: string) => void
  setSlotFill: (slotId: string, clueId: string | null) => void
  setFlag: (flag: string) => void
  setDialogueNode: (id: string) => void
  setGameSolved: (v: boolean) => void
  setSiteAdminOpen: (site: 'site_a' | 'site_b', v: boolean) => void
  setChatUnscrambled: (v: boolean) => void
  setProfilesReconciled: (v: boolean) => void
  revealContradiction: (id: string) => void
  clearContradictionFlash: () => void
  setNotebookOpen: (v: boolean) => void
  setCaseboardOpen: (v: boolean) => void
  submitTheory: () => void
  persist: () => void
}

function recomputeFlags(
  discoveredClueIds: string[],
  world: GeneratedWorld,
  baseFlags: string[],
): string[] {
  const flags = new Set(baseFlags)
  const discovered = world.clues.filter((c) => discoveredClueIds.includes(c.id))
  const spineFound = discovered.filter((c) => c.isSpine).length
  if (spineFound >= Math.ceil(world.truth.spineClaimIds.length / 2)) {
    flags.add('has_spine_half')
  }
  if (spineFound >= world.truth.spineClaimIds.length - 1) {
    flags.add('has_spine_most')
  }
  for (const clue of discovered) {
    flags.add(`has:${clue.id}`)
    for (const claimId of clue.supports) {
      flags.add(`knows:${claimId}`)
    }
  }
  return Array.from(flags)
}

function freshPuzzles() {
  return {
    gameSolved: false,
    siteAdminOpen: { site_a: false, site_b: false } as SiteAdminOpen,
    chatUnscrambled: false,
    profilesReconciled: false,
    revealedContradictionIds: [] as string[],
    slotFills: {} as Record<string, string>,
    contradictionFlash: null as string | null,
  }
}

function toPersisted(state: GameState): PersistedRun | null {
  if (!state.world) return null
  return {
    version: 1,
    seed: state.seed,
    location: state.location,
    discoveredClueIds: state.discoveredClueIds,
    pinnedClueIds: state.pinnedClueIds,
    caseLinks: state.caseLinks,
    slotFills: state.slotFills,
    flags: state.flags,
    dialogueNodeId: state.dialogueNodeId,
    visitedLocations: state.visitedLocations,
    gameSolved: state.gameSolved,
    siteAdminOpen: state.siteAdminOpen,
    chatUnscrambled: state.chatUnscrambled,
    profilesReconciled: state.profilesReconciled,
    revealedContradictionIds: state.revealedContradictionIds,
    ended: state.screen === 'ending',
    endingKind: state.endingKind,
    endingSummary: state.endingSummary,
    savedAt: new Date().toISOString(),
  }
}

export const useGameStore = create<GameState>((set, get) => ({
  screen: 'title',
  seed: '',
  world: null,
  location: 'hub',
  activeOverlay: null,
  discoveredClueIds: [],
  pinnedClueIds: [],
  caseLinks: [],
  slotFills: {},
  flags: [],
  dialogueNodeId: 'ai_boot',
  visitedLocations: ['hub'],
  gameSolved: false,
  siteAdminOpen: { site_a: false, site_b: false },
  chatUnscrambled: false,
  profilesReconciled: false,
  revealedContradictionIds: [],
  contradictionFlash: null,
  notebookOpen: false,
  caseboardOpen: false,

  newGame: (seed) => {
    const nextSeed = (seed ?? randomSeed()).trim().toLowerCase()
    try {
      const world = generateWorld(nextSeed)
      clearRun()
      set({
        screen: 'game',
        seed: nextSeed,
        world,
        location: 'hub',
        activeOverlay: null,
        discoveredClueIds: [],
        pinnedClueIds: [],
        caseLinks: [],
        flags: [],
        dialogueNodeId: 'ai_boot',
        visitedLocations: ['hub'],
        ...freshPuzzles(),
        notebookOpen: false,
        caseboardOpen: false,
        endingKind: undefined,
        endingSummary: undefined,
        error: undefined,
      })
      get().persist()
    } catch (e) {
      set({
        error: e instanceof Error ? e.message : 'Failed to generate world',
      })
    }
  },

  continueGame: () => {
    const saved = loadRun()
    if (!saved) return false
    try {
      const world = generateWorld(saved.seed)
      set({
        screen: saved.ended ? 'ending' : 'game',
        seed: saved.seed,
        world,
        location: saved.location,
        activeOverlay: null,
        discoveredClueIds: saved.discoveredClueIds,
        pinnedClueIds: saved.pinnedClueIds,
        caseLinks: saved.caseLinks,
        slotFills: saved.slotFills,
        flags: saved.flags,
        dialogueNodeId: saved.dialogueNodeId,
        visitedLocations: saved.visitedLocations,
        gameSolved: saved.gameSolved,
        siteAdminOpen: saved.siteAdminOpen,
        chatUnscrambled: saved.chatUnscrambled,
        profilesReconciled: saved.profilesReconciled,
        revealedContradictionIds: saved.revealedContradictionIds,
        contradictionFlash: null,
        notebookOpen: false,
        caseboardOpen: false,
        endingKind: saved.endingKind as EndingKind | undefined,
        endingSummary: saved.endingSummary,
        error: undefined,
      })
      return true
    } catch {
      clearRun()
      return false
    }
  },

  goToTitle: () => set({ screen: 'title', activeOverlay: null }),

  setLocation: (id) => {
    const visited = new Set(get().visitedLocations)
    visited.add(id)
    set({
      location: id,
      visitedLocations: Array.from(visited),
      activeOverlay: id === 'hub' ? null : id,
    })
    get().persist()
  },

  openOverlay: (id) => set({ activeOverlay: id }),

  discoverClue: (id) => {
    const state = get()
    if (!state.world || state.discoveredClueIds.includes(id)) return
    const discoveredClueIds = [...state.discoveredClueIds, id]
    const flags = recomputeFlags(discoveredClueIds, state.world, state.flags)
    set({ discoveredClueIds, flags })
    get().persist()
  },

  togglePin: (id) => {
    const pinned = new Set(get().pinnedClueIds)
    if (pinned.has(id)) pinned.delete(id)
    else pinned.add(id)
    set({ pinnedClueIds: Array.from(pinned) })
    get().persist()
  },

  addLink: (from, to, kind) => {
    if (from === to) return
    const id = `link_${from}_${to}_${kind}`
    const exists = get().caseLinks.some((l) => l.id === id)
    if (exists) return
    set({
      caseLinks: [
        ...get().caseLinks,
        { id, fromClueId: from, toClueId: to, kind },
      ],
    })
    get().persist()
  },

  removeLink: (id) => {
    set({ caseLinks: get().caseLinks.filter((l) => l.id !== id) })
    get().persist()
  },

  setSlotFill: (slotId, clueId) => {
    const state = get()
    const next = { ...state.slotFills }
    if (!clueId) {
      delete next[slotId]
    } else {
      // Remove clue from any other slot
      for (const [sid, cid] of Object.entries(next)) {
        if (cid === clueId) delete next[sid]
      }
      next[slotId] = clueId

      // Diegetic contradiction payoff when lie slot filled correctly
      const slot = state.world?.slots.find((s) => s.id === slotId)
      const clue = state.world?.clues.find((c) => c.id === clueId)
      if (slot?.kind === 'lie' && clue && slot.contradictionId) {
        const matches =
          clue.contradictsVia === slot.contradictionId ||
          clue.supports.some((id) => slot.correctClaimIds.includes(id))
        if (matches) {
          get().revealContradiction(slot.contradictionId)
        }
      }
    }
    set({ slotFills: next })
    get().persist()
  },

  setFlag: (flag) => {
    const flags = new Set(get().flags)
    flags.add(flag)
    set({ flags: Array.from(flags) })
    get().persist()
  },

  setDialogueNode: (id) => {
    set({ dialogueNodeId: id })
    get().persist()
  },

  setGameSolved: (v) => {
    set({ gameSolved: v })
    if (v) get().setFlag('game_solved')
    get().persist()
  },

  setSiteAdminOpen: (site, v) => {
    set({
      siteAdminOpen: { ...get().siteAdminOpen, [site]: v },
    })
    if (v) get().setFlag(`admin_${site}`)
    get().persist()
  },

  setChatUnscrambled: (v) => {
    set({ chatUnscrambled: v })
    if (v) get().setFlag('chat_unscrambled')
    get().persist()
  },

  setProfilesReconciled: (v) => {
    set({ profilesReconciled: v })
    if (v) get().setFlag('profiles_reconciled')
    get().persist()
  },

  revealContradiction: (id) => {
    const ids = new Set(get().revealedContradictionIds)
    ids.add(id)
    set({
      revealedContradictionIds: Array.from(ids),
      contradictionFlash: id,
    })
    get().persist()
  },

  clearContradictionFlash: () => set({ contradictionFlash: null }),

  setNotebookOpen: (v) => set({ notebookOpen: v, caseboardOpen: v ? false : get().caseboardOpen }),
  setCaseboardOpen: (v) => set({ caseboardOpen: v, notebookOpen: v ? false : get().notebookOpen }),

  submitTheory: () => {
    const state = get()
    if (!state.world) return
    const result = scoreTheory(
      state.world.truth,
      state.world.clues,
      state.world.slots,
      state.slotFills,
      state.discoveredClueIds,
      state.caseLinks,
    )
    if (result.revealedContradictionId) {
      get().revealContradiction(result.revealedContradictionId)
    }
    set({
      screen: 'ending',
      endingKind: result.ending,
      endingSummary: result.summary,
      caseboardOpen: false,
      activeOverlay: null,
    })
    get().persist()
  },

  persist: () => {
    const data = toPersisted(get())
    if (data) saveRun(data)
  },
}))
