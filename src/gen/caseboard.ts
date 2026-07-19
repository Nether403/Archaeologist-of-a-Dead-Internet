import type {
  CaseLink,
  Clue,
  EndingKind,
  TruthGraph,
} from './schemas'

export type TheoryScore = {
  coverage: number
  spineCoverage: number
  conflictAccuracy: number
  samePersonHits: number
  seducedByLie: boolean
  ending: EndingKind
  summary: string
}

export function scoreTheory(
  truth: TruthGraph,
  clues: Clue[],
  discoveredClueIds: string[],
  links: CaseLink[],
): TheoryScore {
  const discovered = new Set(discoveredClueIds)
  const discoveredClues = clues.filter((c) => discovered.has(c.id))
  const supportedClaims = new Set(discoveredClues.flatMap((c) => c.supports))
  const spine = truth.spineClaimIds
  const spineHit = spine.filter((id) => supportedClaims.has(id)).length
  const spineCoverage = spine.length === 0 ? 0 : spineHit / spine.length

  const trueClaims = new Set(
    truth.nodes.flatMap((n) =>
      n.claims.filter((c) => c.polarity === 'true').map((c) => c.id),
    ),
  )
  const falseClaims = new Set(
    truth.nodes.flatMap((n) =>
      n.claims.filter((c) => c.polarity === 'false_but_explained').map((c) => c.id),
    ),
  )

  let goodConflicts = 0
  let badConflicts = 0
  let samePersonHits = 0

  for (const link of links) {
    const a = clues.find((c) => c.id === link.fromClueId)
    const b = clues.find((c) => c.id === link.toClueId)
    if (!a || !b) continue

    if (link.kind === 'supports') {
      const share = a.supports.some((id) => b.supports.includes(id))
      const related = a.supports.some((id) => trueClaims.has(id)) &&
        b.supports.some((id) => trueClaims.has(id))
      if (share || related) goodConflicts += 1
    }

    if (link.kind === 'conflicts') {
      const aFalse = a.supports.some((id) => falseClaims.has(id)) || Boolean(a.contradictsVia)
      const bFalse = b.supports.some((id) => falseClaims.has(id)) || Boolean(b.contradictsVia)
      const aTrue = a.supports.some((id) => trueClaims.has(id))
      const bTrue = b.supports.some((id) => trueClaims.has(id))
      if ((aFalse && bTrue) || (bFalse && aTrue)) goodConflicts += 1
      else badConflicts += 1
    }

    if (link.kind === 'same_person') {
      const handlesA = [
        String(a.payload.handle ?? ''),
        ...a.tags,
      ]
      const handlesB = [
        String(b.payload.handle ?? ''),
        ...b.tags,
      ]
      if (handlesA.some((h) => h && handlesB.includes(h))) samePersonHits += 1
    }
  }

  const conflictAccuracy =
    links.length === 0 ? 0 : goodConflicts / Math.max(links.length, 1)

  const coverage = supportedClaims.size / Math.max(trueClaims.size, 1)

  // Seduced by lie: player linked deceptive clues as supportive of each other / ignored conflicts
  const deceptiveClues = discoveredClues.filter((c) => c.payload.deceptive === true || c.contradictsVia)
  const seducedByLie =
    deceptiveClues.length > 0 &&
    spineCoverage < 0.6 &&
    links.some((l) => {
      const a = deceptiveClues.find((c) => c.id === l.fromClueId)
      const b = deceptiveClues.find((c) => c.id === l.toClueId)
      return Boolean(a && b && l.kind === 'supports')
    })

  let ending: EndingKind = 'incomplete'
  if (seducedByLie && spineCoverage < 0.5) {
    ending = 'seduced_by_lie'
  } else if (spineCoverage >= 0.85 && conflictAccuracy >= 0.4) {
    ending = 'correct'
  } else if (spineCoverage >= 0.5) {
    ending = 'partial'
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
    coverage,
    spineCoverage,
    conflictAccuracy,
    samePersonHits,
    seducedByLie,
    ending,
    summary,
  }
}
