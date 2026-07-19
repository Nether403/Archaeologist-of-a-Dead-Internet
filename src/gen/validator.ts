import type { Clue, Contradiction, TruthGraph } from './schemas'

export type ValidationIssue = {
  code: string
  message: string
}

export type ValidationResult = {
  ok: boolean
  issues: ValidationIssue[]
}

/** Every clue must support a real claim, and false claims need a contradiction motive. */
export function validateConsistency(
  truth: TruthGraph,
  clues: Clue[],
  contradictions: Contradiction[] = truth.contradictions,
): ValidationResult {
  const issues: ValidationIssue[] = []
  const claimMap = new Map(
    truth.nodes.flatMap((n) => n.claims.map((c) => [c.id, c] as const)),
  )
  const contraMap = new Map(contradictions.map((c) => [c.id, c] as const))

  if (clues.length === 0) {
    issues.push({ code: 'no_clues', message: 'No clues projected' })
  }

  for (const spineId of truth.spineClaimIds) {
    if (!claimMap.has(spineId)) {
      issues.push({
        code: 'missing_spine_claim',
        message: `Spine claim ${spineId} not in truth graph`,
      })
    }
    const supported = clues.some((c) => c.supports.includes(spineId))
    if (!supported) {
      issues.push({
        code: 'spine_without_clue',
        message: `Spine claim ${spineId} has no supporting clue`,
      })
    }
  }

  for (const clue of clues) {
    if (clue.supports.length === 0) {
      issues.push({
        code: 'orphan_clue',
        message: `Clue ${clue.id} supports no claims`,
      })
      continue
    }
    for (const claimId of clue.supports) {
      const claim = claimMap.get(claimId)
      if (!claim) {
        issues.push({
          code: 'unknown_claim',
          message: `Clue ${clue.id} supports unknown claim ${claimId}`,
        })
        continue
      }
      if (claim.polarity === 'false_but_explained') {
        if (!clue.contradictsVia) {
          issues.push({
            code: 'false_without_motive',
            message: `Clue ${clue.id} supports false claim ${claimId} without contradictsVia`,
          })
        } else if (!contraMap.has(clue.contradictsVia)) {
          issues.push({
            code: 'unknown_contradiction',
            message: `Clue ${clue.id} references missing contradiction ${clue.contradictsVia}`,
          })
        } else {
          const contra = contraMap.get(clue.contradictsVia)!
          if (!contra.claimIds.includes(claimId)) {
            issues.push({
              code: 'motive_mismatch',
              message: `Contradiction ${contra.id} does not cover claim ${claimId}`,
            })
          }
        }
      }
    }
  }

  for (const contra of contradictions) {
    if (contra.claimIds.length === 0) {
      issues.push({
        code: 'empty_contradiction',
        message: `Contradiction ${contra.id} has no claims`,
      })
    }
    for (const claimId of contra.claimIds) {
      if (!claimMap.has(claimId)) {
        issues.push({
          code: 'contra_unknown_claim',
          message: `Contradiction ${contra.id} references unknown claim ${claimId}`,
        })
      }
    }
  }

  // No clue may assert a true claim while also marking contradictsVia incorrectly
  for (const clue of clues) {
    if (!clue.contradictsVia) continue
    const allTrue = clue.supports.every(
      (id) => claimMap.get(id)?.polarity === 'true',
    )
    if (allTrue) {
      // Allowed only if the contradiction is explanatory color for related false cluster
      const contra = contraMap.get(clue.contradictsVia)
      if (!contra) continue
      const overlaps = clue.supports.some((id) => contra.claimIds.includes(id))
      if (!overlaps) {
        issues.push({
          code: 'spurious_contradiction_link',
          message: `Clue ${clue.id} links contradiction without shared claims`,
        })
      }
    }
  }

  return { ok: issues.length === 0, issues }
}
