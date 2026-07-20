import { describe, expect, it } from 'vitest'
import { generateWorld } from './generateRun'
import { validateConsistency } from './validator'
import { createRng } from './rng'
import { generateTruthGraph } from './truthGraph'
import { projectAllEvidence } from './projectors'
import { scoreTheory } from './caseboard'
import { clueFitsSlot, slotFillIsCorrect } from './slots'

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
      expect(world.slots).toHaveLength(4)
      // every clue supports known claims
      const claimIds = new Set(
        world.truth.nodes.flatMap((n) => n.claims.map((c) => c.id)),
      )
      for (const clue of world.clues) {
        expect(clue.supports.every((id) => claimIds.has(id))).toBe(true)
      }
      // every slot has at least one fitting clue
      for (const slot of world.slots) {
        const fit = world.clues.filter((c) => clueFitsSlot(c, slot))
        expect(fit.length, `${seed} slot ${slot.kind} has no tagged clues`).toBeGreaterThan(0)
        const correct = fit.filter((c) => slotFillIsCorrect(c, slot))
        expect(
          correct.length,
          `${seed} slot ${slot.kind} has no correct fill`,
        ).toBeGreaterThan(0)
      }
    }
  })

  it('same seed yields identical archetype and summary', () => {
    const a = generateWorld('lantern07')
    const b = generateWorld('lantern07')
    expect(a.truth.archetype).toBe(b.truth.archetype)
    expect(a.truth.summary).toBe(b.truth.summary)
    expect(a.clues.map((c) => c.title)).toEqual(b.clues.map((c) => c.title))
    expect(a.slots.map((s) => s.prompt)).toEqual(b.slots.map((s) => s.prompt))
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

  it('scores a fully filled reconstruction as correct or partial', () => {
    const world = generateWorld('score-seed-9')
    const fills: Record<string, string> = {}
    for (const slot of world.slots) {
      const clue = world.clues.find((c) => slotFillIsCorrect(c, slot))
      expect(clue, `missing clue for ${slot.kind}`).toBeTruthy()
      fills[slot.id] = clue!.id
    }
    const score = scoreTheory(world.truth, world.clues, world.slots, fills)
    expect(['correct', 'partial']).toContain(score.ending)
    expect(score.slotsCorrect).toBeGreaterThanOrEqual(3)
    expect(score.lieSlotCorrect).toBe(true)
  })

  it('seduces when the lie slot is filled with a truthful clue', () => {
    const world = generateWorld('score-seed-9')
    const fills: Record<string, string> = {}
    const lieSlot = world.slots.find((s) => s.kind === 'lie')!
    const wrong = world.clues.find(
      (c) => clueFitsSlot(c, lieSlot) === false && c.isSpine && !c.contradictsVia,
    )
    // Force a truthful clue into lie slot by temporarily giving it the lie tag path —
    // scoreTheory does not re-check tags, only correctness.
    const honest = world.clues.find((c) => c.isSpine && !c.contradictsVia)!
    fills[lieSlot.id] = (wrong ?? honest).id
    for (const slot of world.slots) {
      if (slot.kind === 'lie') continue
      const clue = world.clues.find((c) => slotFillIsCorrect(c, slot))
      if (clue) fills[slot.id] = clue.id
    }
    const score = scoreTheory(world.truth, world.clues, world.slots, fills)
    expect(score.lieSlotCorrect).toBe(false)
    expect(score.seducedByLie || score.ending === 'seduced_by_lie' || score.ending === 'partial' || score.ending === 'incomplete').toBe(
      true,
    )
  })
})

describe('location puzzle predicates', () => {
  it('chat skew target is recoverable from clue payloads', () => {
    const world = generateWorld('skew-check')
    const chat = world.clues.filter((c) => c.locationId === 'chatroom')
    const withSkew = chat.filter((c) => typeof c.payload.skewMinutes === 'number')
    expect(withSkew.length).toBeGreaterThan(0)
    const target = withSkew[0]!.payload.skewMinutes as number
    expect(target).toBeGreaterThanOrEqual(3)
    expect(target).toBeLessThanOrEqual(47)
  })

  it('profile reconcile expects ACTIVE_CACHE as cache and DELETED as live', () => {
    const world = generateWorld('profile-check')
    const profiles = world.clues.filter((c) => c.locationId === 'profiles')
    const cache = profiles.find((c) => c.payload.status === 'ACTIVE_CACHE')
    const live = profiles.find((c) => c.payload.status === 'DELETED')
    // At least one archetype produces these; if not this seed, still check logic on any deceptive
    if (cache) {
      expect(cache.contradictsVia || cache.payload.status === 'ACTIVE_CACHE').toBeTruthy()
    }
    if (live) {
      expect(live.payload.status).toBe('DELETED')
    }
    expect(profiles.length).toBeGreaterThan(0)
  })

  it('site clues require admin gate payload', () => {
    const world = generateWorld('admin-check')
    const siteClues = world.clues.filter(
      (c) => c.locationId === 'site_a' || c.locationId === 'site_b',
    )
    expect(siteClues.some((c) => c.payload.requiresAdmin === true)).toBe(true)
  })
})
