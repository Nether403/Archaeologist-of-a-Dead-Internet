import { describe, expect, it } from 'vitest'
import { generateWorld } from './generateRun'
import { validateConsistency } from './validator'
import { createRng } from './rng'
import { generateTruthGraph } from './truthGraph'
import { projectAllEvidence } from './projectors'
import { scoreTheory } from './caseboard'
import type { CaseLink } from './schemas'

describe('truth-first generation', () => {
  it('produces consistent worlds for many seeds', () => {
    const seeds = Array.from({ length: 40 }, (_, i) => `prop-${i}-deadlink`)
    for (const seed of seeds) {
      const world = generateWorld(seed)
      const result = validateConsistency(world.truth, world.clues, world.truth.contradictions)
      expect(result.ok, `${seed}: ${result.issues.map((i) => i.message).join('; ')}`).toBe(
        true,
      )
      expect(world.clues.length).toBeGreaterThan(8)
      expect(world.truth.spineClaimIds.length).toBeGreaterThan(4)
      // every clue supports known claims
      const claimIds = new Set(
        world.truth.nodes.flatMap((n) => n.claims.map((c) => c.id)),
      )
      for (const clue of world.clues) {
        expect(clue.supports.every((id) => claimIds.has(id))).toBe(true)
      }
    }
  })

  it('same seed yields identical archetype and summary', () => {
    const a = generateWorld('lantern07')
    const b = generateWorld('lantern07')
    expect(a.truth.archetype).toBe(b.truth.archetype)
    expect(a.truth.summary).toBe(b.truth.summary)
    expect(a.clues.map((c) => c.title)).toEqual(b.clues.map((c) => c.title))
  })

  it('different seeds can produce different histories', () => {
    const worlds = ['alpha', 'beta', 'gamma', 'delta', 'epsilon'].map(generateWorld)
    const summaries = new Set(worlds.map((w) => w.truth.summary))
    const archetypes = new Set(worlds.map((w) => w.truth.archetype))
    expect(summaries.size).toBeGreaterThan(1)
    expect(archetypes.size).toBeGreaterThan(0)
  })

  it('flags orphan clues', () => {
    const rng = createRng('orphan-test')
    const { truth, cast } = generateTruthGraph('orphan-test', rng)
    const { clues, contradictions } = projectAllEvidence(truth, cast, rng)
    const broken = [
      ...clues,
      {
        id: 'bad',
        title: 'orphan',
        body: 'no support',
        locationId: 'hub' as const,
        surface: 'browser' as const,
        supports: [],
        isSpine: false,
        tags: [],
        payload: {},
      },
    ]
    const result = validateConsistency(
      { ...truth, contradictions },
      broken,
      contradictions,
    )
    expect(result.ok).toBe(false)
    expect(result.issues.some((i) => i.code === 'orphan_clue')).toBe(true)
  })

  it('scores a fully discovered linked theory as correct or partial', () => {
    const world = generateWorld('score-seed-9')
    const discovered = world.clues.filter((c) => c.isSpine).map((c) => c.id)
    const links: CaseLink[] = discovered.slice(0, -1).map((id, i) => ({
      id: `l${i}`,
      fromClueId: id,
      toClueId: discovered[i + 1]!,
      kind: 'supports',
    }))
    // add a conflict between deceptive and true if available
    const deceptive = world.clues.find((c) => c.contradictsVia)
    const honest = world.clues.find((c) => c.isSpine && !c.contradictsVia)
    if (deceptive && honest) {
      links.push({
        id: 'conflict',
        fromClueId: deceptive.id,
        toClueId: honest.id,
        kind: 'conflicts',
      })
      if (!discovered.includes(deceptive.id)) discovered.push(deceptive.id)
    }
    const score = scoreTheory(world.truth, world.clues, discovered, links)
    expect(['correct', 'partial']).toContain(score.ending)
    expect(score.spineCoverage).toBeGreaterThan(0.5)
  })
})
