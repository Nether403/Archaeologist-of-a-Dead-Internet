import type { Rng } from '../rng'
import type { CastBundle } from '../truthGraph'
import type { Clue, Contradiction, LocationId, TruthGraph } from '../schemas'

function allClaims(truth: TruthGraph) {
  return truth.nodes.flatMap((n) => n.claims.map((c) => ({ claim: c, node: n })))
}

function claimByAbout(truth: TruthGraph, about: string) {
  return allClaims(truth).filter((c) => c.claim.about === about || c.node.id === about)
}

function spineSet(truth: TruthGraph) {
  return new Set(truth.spineClaimIds)
}

function contradictionForClaims(
  truth: TruthGraph,
  claimIds: string[],
): string | undefined {
  for (const claimId of claimIds) {
    const claim = allClaims(truth).find((c) => c.claim.id === claimId)?.claim
    if (claim?.polarity !== 'false_but_explained') continue
    const contra = truth.contradictions.find((c) => c.claimIds.includes(claimId))
    if (contra) return contra.id
  }
  return undefined
}

function makeClue(
  rng: Rng,
  truth: TruthGraph,
  partial: Omit<Clue, 'id' | 'tags' | 'payload'> & {
    tags?: string[]
    payload?: Record<string, unknown>
  },
): Clue {
  const contradictsVia =
    partial.contradictsVia ?? contradictionForClaims(truth, partial.supports)
  return {
    id: rng.id('clue'),
    tags: partial.tags ?? [],
    payload: partial.payload ?? {},
    ...partial,
    contradictsVia,
  }
}

export function projectAllEvidence(
  truth: TruthGraph,
  cast: CastBundle,
  rng: Rng,
): { clues: Clue[]; contradictions: Contradiction[] } {
  const spine = spineSet(truth)
  const clues: Clue[] = []
  const [siteA, siteB] = cast.sites
  const users = cast.users
  const mod = users.find((u) => u.role === 'moderator')!
  const deleted = users.find((u) => u.role === 'deleted')!
  const witnesses = users.filter((u) => u.role === 'user')

  // Website A — corrupted public site
  const siteAClaims = claimByAbout(truth, siteA!.id)
  for (const { claim } of siteAClaims) {
    clues.push(
      makeClue(rng, truth, {
        title: `Cached page // ${siteA!.domain}`,
        body: glitch(claim.text, rng),
        locationId: 'site_a',
        surface: 'browser',
        supports: [claim.id],
        isSpine: spine.has(claim.id),
        tags: ['website', siteA!.domain],
        payload: {
          url: `https://${siteA!.domain}/archive/${rng.int(100, 999)}`,
          status: rng.pick(['404', 'PARTIAL', 'CORRUPT']),
          requiresAdmin: true,
        },
      }),
    )
  }

  // Website B — admin crumbs
  const siteBClaims = claimByAbout(truth, siteB!.id)
  for (const { claim } of siteBClaims) {
    clues.push(
      makeClue(rng, truth, {
        title: `/admin crumb // ${siteB!.domain}`,
        body: `ACCESS LOG FRAGMENT\n${claim.text}\n-- end --`,
        locationId: 'site_b',
        surface: 'browser',
        supports: [claim.id],
        isSpine: spine.has(claim.id),
        tags: ['admin', siteB!.domain],
        payload: {
          url: `https://${siteB!.domain}/admin/ghost`,
          status: '403-bypass',
          requiresAdmin: true,
        },
      }),
    )
  }

  // Chatroom
  const chatClaims = claimByAbout(truth, cast.chatroom.id)
  for (const { claim } of chatClaims) {
    const speaker = rng.pick(witnesses)
    clues.push(
      makeClue(rng, truth, {
        title: `${cast.chatroom.name} // frozen thread`,
        body: `[${padTime(rng)}] ${speaker!.handle}: ${claim.text}\n[${padTime(rng)}] ${mod.handle}: ...\n* connection lost`,
        locationId: 'chatroom',
        surface: 'chat',
        supports: [claim.id],
        isSpine: spine.has(claim.id),
        tags: ['chat'],
        payload: {
          channel: cast.chatroom.name,
          skewMinutes: rng.int(3, 47),
          baseMinute: rng.int(0, 50),
        },
      }),
    )
  }

  // Also project witness-related claims into chat color
  const extraChat = allClaims(truth).filter(
    (c) =>
      c.claim.text.toLowerCase().includes('chat') ||
      c.claim.text.includes(cast.chatroom.name),
  )
  for (const { claim } of extraChat) {
    if (clues.some((cl) => cl.supports.includes(claim.id) && cl.surface === 'chat')) continue
    clues.push(
      makeClue(rng, truth, {
        title: `${cast.chatroom.name} // ghost typing`,
        body: `> someone is typing…\n> buffer: "${claim.text.slice(0, 80)}"`,
        locationId: 'chatroom',
        surface: 'chat',
        supports: [claim.id],
        isSpine: spine.has(claim.id),
        tags: ['chat', 'ghost'],
        payload: {
          channel: cast.chatroom.name,
          skewMinutes: rng.int(3, 47),
          baseMinute: rng.int(0, 50),
        },
      }),
    )
  }

  // Profiles
  const deletedClaims = claimByAbout(truth, deleted.id)
  for (const { claim } of deletedClaims) {
    const isFalse = claim.polarity === 'false_but_explained'
    const contra = truth.contradictions.find((c) => c.claimIds.includes(claim.id))
    clues.push(
      makeClue(rng, truth, {
        title: `Profile // ${deleted.handle}`,
        body: isFalse
          ? `Status: ACTIVE (cached)\nBio: still here, still writing.\nNote: ${claim.text}`
          : `Status: DELETED\nLast edit: redacted\nNote: ${claim.text}`,
        locationId: 'profiles',
        surface: 'profile',
        supports: [claim.id],
        contradictsVia: isFalse ? contra?.id : undefined,
        isSpine: spine.has(claim.id),
        tags: ['profile', deleted.handle],
        payload: {
          handle: deleted.handle,
          displayName: deleted.displayName,
          status: isFalse ? 'ACTIVE_CACHE' : 'DELETED',
          reconcilePair: true,
          liveTruth: 'DELETED',
        },
      }),
    )
  }

  const modClaims = claimByAbout(truth, mod.id)
  for (const { claim } of modClaims.slice(0, 3)) {
    const isFalse = claim.polarity === 'false_but_explained'
    const contra = truth.contradictions.find((c) => c.claimIds.includes(claim.id))
    clues.push(
      makeClue(rng, truth, {
        title: `Profile // ${mod.handle}`,
        body: `Role: MODERATOR\nPublic statement: ${claim.text}`,
        locationId: 'profiles',
        surface: 'profile',
        supports: [claim.id],
        contradictsVia: isFalse ? contra?.id : undefined,
        isSpine: spine.has(claim.id),
        tags: ['profile', mod.handle],
        payload: {
          handle: mod.handle,
          displayName: mod.displayName,
          status: 'MOD',
        },
      }),
    )
  }

  // Friend-list contradiction color
  clues.push(
    makeClue(rng, truth, {
      title: `Friend graph drift`,
      body: `${deleted.handle} lists ${witnesses[0]!.handle} as friend.\n${witnesses[0]!.handle}'s list omits ${deleted.handle}.\nDelta matches purge window.`,
      locationId: 'profiles',
      surface: 'profile',
      supports: deletedClaims[0] ? [deletedClaims[0].claim.id] : truth.spineClaimIds.slice(0, 1),
      isSpine: false,
      tags: ['profile', 'friends'],
      payload: { handle: deleted.handle },
    }),
  )

  // Unfinished game
  const gameClaims = claimByAbout(truth, cast.game.id)
  for (const { claim } of gameClaims) {
    clues.push(
      makeClue(rng, truth, {
        title: `${cast.game.title} // design note`,
        body: `// TODO: remove before ship\n${claim.text}\nkeycard_path = ["red","red","blue"]`,
        locationId: 'game',
        surface: 'game',
        supports: [claim.id],
        isSpine: spine.has(claim.id),
        tags: ['game'],
        payload: {
          puzzle: 'keycard',
          sequence: ['red', 'red', 'blue'],
        },
      }),
    )
  }

  // AI terminal
  const aiClaims = claimByAbout(truth, cast.ai.id)
  for (const { claim } of aiClaims) {
    const isFalse = claim.polarity === 'false_but_explained'
    const contra = truth.contradictions.find((c) => c.claimIds.includes(claim.id))
    const fragment = isFalse ? cast.ai.fragments[1]! : cast.ai.fragments[0]!
    clues.push(
      makeClue(rng, truth, {
        title: `${fragment} memory cell`,
        body: isFalse
          ? `${fragment}: "That never happened. Trust the index."\n(Internal: ${claim.text})`
          : `${fragment}: "${claim.text}"`,
        locationId: 'ai_terminal',
        surface: 'ai',
        supports: [claim.id],
        contradictsVia: isFalse ? contra?.id : undefined,
        isSpine: spine.has(claim.id),
        tags: ['ai', fragment],
        payload: { fragment, deceptive: isFalse },
      }),
    )
  }

  // Collapse / motive claims projected to site_b and ai
  for (const { claim, node } of allClaims(truth)) {
    if (clues.some((c) => c.supports.includes(claim.id))) continue
    const locationId: LocationId =
      node.type === 'collapse'
        ? 'site_b'
        : node.type === 'motive'
          ? 'site_a'
          : node.type === 'event'
            ? 'chatroom'
            : 'profiles'
    const surface =
      locationId === 'chatroom'
        ? 'chat'
        : locationId === 'profiles'
          ? 'profile'
          : 'browser'
    clues.push(
      makeClue(rng, truth, {
        title: `${node.label} // residue`,
        body: claim.text,
        locationId,
        surface,
        supports: [claim.id],
        contradictsVia:
          claim.polarity === 'false_but_explained'
            ? truth.contradictions.find((c) => c.claimIds.includes(claim.id))?.id
            : undefined,
        isSpine: spine.has(claim.id),
        tags: [node.type],
        payload:
          locationId === 'site_a' || locationId === 'site_b'
            ? { requiresAdmin: true }
            : locationId === 'chatroom'
              ? { skewMinutes: rng.int(3, 47), baseMinute: rng.int(0, 50) }
              : {},
      }),
    )
  }

  // Attach revelation clue ids to contradictions
  const contradictions = truth.contradictions.map((contra) => {
    const revealers = clues
      .filter(
        (c) =>
          c.contradictsVia === contra.id ||
          c.supports.some((s) => contra.claimIds.includes(s)),
      )
      .map((c) => c.id)
    // Prefer a non-deceptive clue as the explainer when possible
    const explainer = clues.find(
      (c) =>
        c.supports.some((s) => {
          const claim = allClaims(truth).find((x) => x.claim.id === s)
          return claim && claim.claim.polarity === 'true' && contra.claimIds.length
        }) && !c.contradictsVia,
    )
    const revealedBy = Array.from(
      new Set([...(explainer ? [explainer.id] : []), ...revealers.slice(0, 2)]),
    )
    return { ...contra, revealedByClueIds: revealedBy }
  })

  return { clues, contradictions }
}

function glitch(text: string, rng: Rng): string {
  const parts = text.split(' ')
  if (parts.length < 3) return text
  const i = rng.int(0, parts.length - 1)
  parts[i] = '█'.repeat(Math.min(parts[i]!.length, 6))
  return parts.join(' ')
}

function padTime(rng: Rng): string {
  const h = rng.int(0, 23).toString().padStart(2, '0')
  const m = rng.int(0, 59).toString().padStart(2, '0')
  return `${h}:${m}`
}
