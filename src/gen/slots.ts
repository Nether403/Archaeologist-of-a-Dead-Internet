import type { CastBundle } from './truthGraph'
import type {
  Claim,
  Clue,
  ReconstructionSlot,
  TruthGraph,
  TruthNode,
} from './schemas'

function allClaims(truth: TruthGraph): Array<{ claim: Claim; node: TruthNode }> {
  return truth.nodes.flatMap((n) => n.claims.map((c) => ({ claim: c, node: n })))
}

function findFalseLie(
  truth: TruthGraph,
): { claim: Claim; contradictionId: string } | null {
  for (const { claim } of allClaims(truth)) {
    if (claim.polarity !== 'false_but_explained') continue
    const contra = truth.contradictions.find((c) => c.claimIds.includes(claim.id))
    if (contra) return { claim, contradictionId: contra.id }
  }
  return null
}

/** Build exactly four reconstruction slots from the truth graph + cast. */
export function buildReconstructionSlots(
  truth: TruthGraph,
  cast: CastBundle,
): ReconstructionSlot[] {
  const deleted = cast.users.find((u) => u.role === 'deleted')!
  const mod = cast.users.find((u) => u.role === 'moderator')!
  const claims = allClaims(truth)
  const spine = new Set(truth.spineClaimIds)

  const whoCandidates = claims.filter(
    ({ claim, node }) =>
      spine.has(claim.id) &&
      claim.polarity === 'true' &&
      (claim.text.toLowerCase().includes('deleted') ||
        claim.text.toLowerCase().includes('impersonat')) &&
      (node.type === 'person' || node.type === 'ai' || node.type === 'event'),
  )
  const who =
    whoCandidates.find(
      ({ claim }) => claim.about === mod.id || claim.about === cast.ai.id,
    ) ?? whoCandidates[0]

  const whyNode = truth.nodes.find((n) => n.type === 'motive')
  const whyClaimIds =
    whyNode?.claims.filter((c) => c.polarity === 'true').map((c) => c.id) ?? []

  const collapseNode = truth.nodes.find((n) => n.type === 'collapse')
  const collapseIds = collapseNode?.claims.map((c) => c.id) ?? []

  const lie = findFalseLie(truth)

  return [
    {
      id: 'slot_who',
      kind: 'who',
      prompt: `Who deleted ${deleted.handle}?`,
      acceptedTags: ['who'],
      correctClaimIds: who
        ? [who.claim.id]
        : truth.spineClaimIds.slice(0, 1),
    },
    {
      id: 'slot_why',
      kind: 'why',
      prompt: 'Why?',
      acceptedTags: ['why'],
      correctClaimIds:
        whyClaimIds.length > 0
          ? whyClaimIds
          : truth.spineClaimIds.slice(1, 2),
    },
    {
      id: 'slot_collapse',
      kind: 'collapse',
      prompt: 'What broke the network?',
      acceptedTags: ['collapse'],
      correctClaimIds:
        collapseIds.length > 0
          ? collapseIds
          : truth.spineClaimIds.slice(-1),
    },
    {
      id: 'slot_lie',
      kind: 'lie',
      prompt: 'Which memory is a lie?',
      acceptedTags: ['lie'],
      correctClaimIds: lie ? [lie.claim.id] : [],
      contradictionId: lie?.contradictionId,
    },
  ]
}

/** Attach who/why/collapse/lie tags to clues that support slot claims. */
export function tagCluesForSlots(
  clues: Clue[],
  slots: ReconstructionSlot[],
): Clue[] {
  const claimToTags = new Map<string, Set<string>>()
  for (const slot of slots) {
    for (const claimId of slot.correctClaimIds) {
      const set = claimToTags.get(claimId) ?? new Set<string>()
      set.add(slot.kind)
      claimToTags.set(claimId, set)
    }
  }

  return clues.map((clue) => {
    const extra = new Set<string>()
    for (const claimId of clue.supports) {
      const tags = claimToTags.get(claimId)
      if (tags) for (const t of tags) extra.add(t)
    }
    if (clue.contradictsVia) {
      const lieSlot = slots.find((s) => s.kind === 'lie')
      if (
        lieSlot &&
        (lieSlot.contradictionId === clue.contradictsVia ||
          clue.supports.some((id) => lieSlot.correctClaimIds.includes(id)))
      ) {
        extra.add('lie')
      }
    }
    if (extra.size === 0) return clue
    return {
      ...clue,
      tags: Array.from(new Set([...clue.tags, ...extra])),
    }
  })
}

export function clueFitsSlot(clue: Clue, slot: ReconstructionSlot): boolean {
  return slot.acceptedTags.some((t) => clue.tags.includes(t))
}

export function slotFillIsCorrect(
  clue: Clue,
  slot: ReconstructionSlot,
): boolean {
  if (slot.kind === 'lie') {
    if (slot.contradictionId && clue.contradictsVia === slot.contradictionId) {
      return true
    }
    return clue.supports.some((id) => slot.correctClaimIds.includes(id))
  }
  return clue.supports.some((id) => slot.correctClaimIds.includes(id))
}
