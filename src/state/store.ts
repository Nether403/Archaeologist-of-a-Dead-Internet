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

type GameState = {
  screen: Screen
  seed: string
  world: GeneratedWorld | null
  location: LocationId
  activeOverlay: LocationId | null
  discoveredClueIds: string[]
  pinnedClueIds: string[]
  caseLinks: CaseLink[]
  flags: string[]
  dialogueNodeId: string
  visitedLocations: LocationId[]
  gameSolved: boolean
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
  setFlag: (flag: string) => void
  setDialogueNode: (id: string) => void
  setGameSolved: (v: boolean) => void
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

function toPersisted(state: GameState): PersistedRun | null {
  if (!state.world) return null
  return {
    version: 1,
    seed: state.seed,
    location: state.location,
    discoveredClueIds: state.discoveredClueIds,
    pinnedClueIds: state.pinnedClueIds,
    caseLinks: state.caseLinks,
    flags: state.flags,
    dialogueNodeId: state.dialogueNodeId,
    visitedLocations: state.visitedLocations,
    gameSolved: state.gameSolved,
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
  flags: [],
  dialogueNodeId: 'ai_boot',
  visitedLocations: ['hub'],
  gameSolved: false,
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
        gameSolved: false,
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
        flags: saved.flags,
        dialogueNodeId: saved.dialogueNodeId,
        visitedLocations: saved.visitedLocations,
        gameSolved: saved.gameSolved,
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

  setNotebookOpen: (v) => set({ notebookOpen: v, caseboardOpen: v ? false : get().caseboardOpen }),
  setCaseboardOpen: (v) => set({ caseboardOpen: v, notebookOpen: v ? false : get().notebookOpen }),

  submitTheory: () => {
    const state = get()
    if (!state.world) return
    const result = scoreTheory(
      state.world.truth,
      state.world.clues,
      state.discoveredClueIds,
      state.caseLinks,
    )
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
