import type {
  CaseLink,
  Clue,
  EndingKind,
  ReconstructionSlot,
  TruthGraph,
} from './schemas'
import { slotFillIsCorrect } from './slots'

export type TheoryScore = {
  coverage: number
  spineCoverage: number
  conflictAccuracy: number
  samePersonHits: number
  slotsFilled: number
  slotsCorrect: number
  lieSlotCorrect: boolean
  seducedByLie: boolean
  ending: EndingKind
  summary: string
  revealedContradictionId?: string
}

export type SlotFills = Record<string, string>

/** Score a reconstruction from filled claim slots. */
export function scoreTheory(
  truth: TruthGraph,
  clues: Clue[],
  slots: ReconstructionSlot[],
  fills: SlotFills,
  _discoveredClueIds?: string[],
  _links?: CaseLink[],
): TheoryScore {
  const clueById = new Map(clues.map((c) => [c.id, c]))
  let slotsFilled = 0
  let slotsCorrect = 0
  let lieSlotCorrect = false
  let seducedByLie = false
  let revealedContradictionId: string | undefined

  for (const slot of slots) {
    const clueId = fills[slot.id]
    if (!clueId) continue
    slotsFilled += 1
    const clue = clueById.get(clueId)
    if (!clue) continue

    const correct = slotFillIsCorrect(clue, slot)
    if (correct) {
      slotsCorrect += 1
      if (slot.kind === 'lie') {
        lieSlotCorrect = true
        revealedContradictionId = slot.contradictionId
      }
    } else if (slot.kind === 'lie') {
      // Treated a deceptive memory as unrelated / wrong fill, or filled with a true clue
      const isDeceptive =
        Boolean(clue.contradictsVia) || clue.payload.deceptive === true
      if (!isDeceptive || !slotFillIsCorrect(clue, slot)) {
        // Filling lie slot with a truthful spine clue = seduced (missed the lie)
        // Filling with wrong deceptive clue also counts as seduced
        seducedByLie = true
      }
    }
  }

  // Seduced: lie slot filled incorrectly with a non-lie clue, or with wrong evidence
  const lieSlot = slots.find((s) => s.kind === 'lie')
  if (lieSlot) {
    const fillId = fills[lieSlot.id]
    if (fillId) {
      const clue = clueById.get(fillId)
      if (clue && !slotFillIsCorrect(clue, lieSlot)) {
        seducedByLie = true
        lieSlotCorrect = false
      }
    }
  }

  const slotRatio = slots.length === 0 ? 0 : slotsCorrect / slots.length

  let ending: EndingKind = 'incomplete'
  if (seducedByLie && slotsCorrect < 2) {
    ending = 'seduced_by_lie'
  } else if (slotsCorrect >= 3 && lieSlotCorrect) {
    ending = 'correct'
  } else if (slotsCorrect >= 2) {
    ending = 'partial'
  } else if (seducedByLie) {
    ending = 'seduced_by_lie'
  } else {
    ending = 'incomplete'
  }

  const summary =
    ending === 'correct'
      ? `You reconstructed the history: ${truth.summary}`
      : ending === 'partial'
        ? `You recovered fragments of the truth, but gaps remain. ${truth.summary}`
        : ending === 'seduced_by_lie'
          ? `A motivated lie shaped your theory. The index still hides: ${truth.summary}`
          : 'Too few linked claims to close the case. Keep exploring.'

  return {
    coverage: slotRatio,
    spineCoverage: slotRatio,
    conflictAccuracy: slotRatio,
    samePersonHits: 0,
    slotsFilled,
    slotsCorrect,
    lieSlotCorrect,
    seducedByLie,
    ending,
    summary,
    revealedContradictionId,
  }
}
