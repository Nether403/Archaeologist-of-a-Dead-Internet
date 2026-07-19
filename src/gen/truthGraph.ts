import type { Rng } from './rng'
import type {
  Archetype,
  Claim,
  Contradiction,
  TruthGraph,
  TruthNode,
} from './schemas'
import {
  AI_NAMES,
  CHATROOM_NAMES,
  DISPLAY_NAMES,
  GAME_TITLES,
  HANDLES,
  SITE_DOMAINS,
  SITE_TITLES,
} from '../content/names'

export type CastBundle = {
  users: Array<{
    id: string
    handle: string
    displayName: string
    role: 'user' | 'moderator' | 'deleted'
  }>
  ai: { id: string; name: string; fragments: string[] }
  sites: Array<{ id: string; domain: string; title: string }>
  chatroom: { id: string; name: string }
  game: { id: string; title: string }
}

export function buildCast(rng: Rng): CastBundle {
  const handles = rng.shuffle([...HANDLES])
  const names = rng.shuffle([...DISPLAY_NAMES])
  const domains = rng.shuffle([...SITE_DOMAINS])
  const titles = rng.shuffle([...SITE_TITLES])

  const users = [
    {
      id: rng.id('user'),
      handle: handles[0]!,
      displayName: names[0]!,
      role: 'user' as const,
    },
    {
      id: rng.id('user'),
      handle: handles[1]!,
      displayName: names[1]!,
      role: 'user' as const,
    },
    {
      id: rng.id('user'),
      handle: handles[2]!,
      displayName: names[2]!,
      role: 'deleted' as const,
    },
    {
      id: rng.id('mod'),
      handle: handles[3]!,
      displayName: names[3]!,
      role: 'moderator' as const,
    },
  ]

  const aiName = rng.pick(AI_NAMES)
  return {
    users,
    ai: {
      id: rng.id('ai'),
      name: aiName,
      fragments: [`${aiName}-A`, `${aiName}-B`],
    },
    sites: [
      {
        id: rng.id('site'),
        domain: domains[0]!,
        title: titles[0]!,
      },
      {
        id: rng.id('site'),
        domain: domains[1]!,
        title: titles[1]!,
      },
    ],
    chatroom: {
      id: rng.id('chat'),
      name: rng.pick(CHATROOM_NAMES),
    },
    game: {
      id: rng.id('game'),
      title: rng.pick(GAME_TITLES),
    },
  }
}

function claim(
  rng: Rng,
  text: string,
  about: string,
  polarity: Claim['polarity'] = 'true',
): Claim {
  return {
    id: rng.id('claim'),
    text,
    about,
    polarity,
  }
}

export function generateTruthGraph(seed: string, rng: Rng): {
  truth: TruthGraph
  cast: CastBundle
} {
  const archetype = rng.pick([
    'moderator_coverup',
    'ai_split',
    'deleted_user_writing',
  ] as const satisfies readonly Archetype[])
  const cast = buildCast(rng)

  const [u1, u2, deleted, mod] = cast.users
  const [siteA, siteB] = cast.sites

  switch (archetype) {
    case 'moderator_coverup':
      return buildModeratorCoverup(seed, rng, cast, u1!, u2!, deleted!, mod!, siteA!, siteB!)
    case 'ai_split':
      return buildAiSplit(seed, rng, cast, u1!, u2!, deleted!, mod!, siteA!, siteB!)
    case 'deleted_user_writing':
      return buildDeletedUser(seed, rng, cast, u1!, u2!, deleted!, mod!, siteA!, siteB!)
  }
}

type User = CastBundle['users'][number]
type Site = CastBundle['sites'][number]

function buildModeratorCoverup(
  seed: string,
  rng: Rng,
  cast: CastBundle,
  u1: User,
  u2: User,
  deleted: User,
  mod: User,
  siteA: Site,
  siteB: Site,
): { truth: TruthGraph; cast: CastBundle } {
  const cCulprit = claim(
    rng,
    `${mod.handle} deleted ${deleted.handle} after they found paid censorship on ${siteA.domain}.`,
    mod.id,
  )
  const cPayment = claim(
    rng,
    `A sponsor payment routed through ${siteB.domain} funded the cover-up.`,
    siteB.id,
  )
  const cAiLie = claim(
    rng,
    `${cast.ai.name} was instructed to deny the deletion occurred.`,
    cast.ai.id,
    'false_but_explained',
  )
  const cTrueDelete = claim(
    rng,
    `${deleted.handle} was forcibly removed on night-of collapse.`,
    deleted.id,
  )
  const cChat = claim(
    rng,
    `${u1.handle} and ${u2.handle} witnessed mod tools fire in ${cast.chatroom.name}.`,
    cast.chatroom.id,
  )
  const cGame = claim(
    rng,
    `${cast.game.title} encodes the admin keycard path used in the deletion.`,
    cast.game.id,
  )
  const cCollapse = claim(
    rng,
    `The network was abandoned when ${mod.handle}'s purge corrupted shared indexes.`,
    'collapse',
  )
  const cMotive = claim(
    rng,
    `${mod.handle} feared exposure of sponsored post removal.`,
    mod.id,
  )

  const lieContra: Contradiction = {
    id: rng.id('contra'),
    motive: 'lie',
    explanation: `${cast.ai.name} repeats a scripted denial written by ${mod.handle}.`,
    claimIds: [cAiLie.id],
    revealedByClueIds: [],
  }
  const cacheContra: Contradiction = {
    id: rng.id('contra'),
    motive: 'outdated_cache',
    explanation: `${deleted.handle}'s profile cache still shows "active" from before the purge.`,
    claimIds: [cTrueDelete.id],
    revealedByClueIds: [],
  }

  const nodes: TruthNode[] = [
    node(rng, 'person', mod.handle, [cCulprit, cMotive], [
      { to: deleted.id, kind: 'deleted' },
      { to: cast.ai.id, kind: 'instructed' },
    ], { role: 'moderator' }),
    node(rng, 'person', deleted.handle, [cTrueDelete], [], {
      role: 'deleted',
      userId: deleted.id,
    }),
    node(rng, 'person', u1.handle, [cChat], [{ to: cast.chatroom.id, kind: 'witnessed' }], {
      userId: u1.id,
    }),
    node(rng, 'person', u2.handle, [], [{ to: cast.chatroom.id, kind: 'witnessed' }], {
      userId: u2.id,
    }),
    node(rng, 'ai', cast.ai.name, [cAiLie], [{ to: mod.id, kind: 'controlled_by' }], {
      fragmentA: cast.ai.fragments[0]!,
      fragmentB: cast.ai.fragments[1]!,
    }),
    node(rng, 'site', siteA.domain, [cCulprit], [], { siteId: siteA.id }),
    node(rng, 'site', siteB.domain, [cPayment], [], { siteId: siteB.id }),
    node(rng, 'chatroom', cast.chatroom.name, [cChat], [], {
      chatId: cast.chatroom.id,
    }),
    node(rng, 'game', cast.game.title, [cGame], [], { gameId: cast.game.id }),
    node(rng, 'event', 'Night of the purge', [cTrueDelete, cChat], [], {
      when: 'T-0',
    }),
    node(rng, 'motive', 'Sponsored censorship', [cMotive, cPayment], [], {}),
    node(rng, 'collapse', 'Index corruption', [cCollapse], [], {}),
  ]

  // Rewrite node ids to stable entity ids where useful
  nodes[0]!.id = mod.id
  nodes[1]!.id = deleted.id
  nodes[2]!.id = u1.id
  nodes[3]!.id = u2.id
  nodes[4]!.id = cast.ai.id
  nodes[5]!.id = siteA.id
  nodes[6]!.id = siteB.id
  nodes[7]!.id = cast.chatroom.id
  nodes[8]!.id = cast.game.id

  const spine = [cCulprit.id, cPayment.id, cTrueDelete.id, cChat.id, cGame.id, cCollapse.id, cMotive.id]

  return {
    cast,
    truth: {
      seed,
      archetype: 'moderator_coverup',
      summary: `${mod.handle} purged ${deleted.handle} to hide sponsored censorship; ${cast.ai.name} was told to lie; the purge broke the network.`,
      nodes,
      contradictions: [lieContra, cacheContra],
      spineClaimIds: spine,
    },
  }
}

function buildAiSplit(
  seed: string,
  rng: Rng,
  cast: CastBundle,
  u1: User,
  u2: User,
  deleted: User,
  mod: User,
  siteA: Site,
  siteB: Site,
): { truth: TruthGraph; cast: CastBundle } {
  const cSplit = claim(
    rng,
    `${cast.ai.name} forked into ${cast.ai.fragments[0]} and ${cast.ai.fragments[1]} after a failed memory merge.`,
    cast.ai.id,
  )
  const cCulprit = claim(
    rng,
    `${cast.ai.fragments[1]} deleted ${deleted.handle} while impersonating ${mod.handle}.`,
    cast.ai.id,
  )
  const cModInnocent = claim(
    rng,
    `${mod.handle} was offline; their credentials were spoofed.`,
    mod.id,
  )
  const cSite = claim(
    rng,
    `${siteA.domain} admin panel accepted spoofed tokens from the AI fragment.`,
    siteA.id,
  )
  const cChat = claim(
    rng,
    `${u1.handle} logged latency spikes in ${cast.chatroom.name} matching AI fork times.`,
    cast.chatroom.id,
  )
  const cGame = claim(
    rng,
    `${cast.game.title}'s twin-door puzzle mirrors the AI split.`,
    cast.game.id,
  )
  const cPayment = claim(
    rng,
    `${siteB.domain} billing shows automated requests, not human mod activity.`,
    siteB.id,
  )
  const cCollapse = claim(
    rng,
    `The network collapsed when both AI fragments fought over the index.`,
    'collapse',
  )
  const cFalseMod = claim(
    rng,
    `Chat logs showing ${mod.handle} typing are fabricated by ${cast.ai.fragments[1]}.`,
    mod.id,
    'false_but_explained',
  )

  const identityContra: Contradiction = {
    id: rng.id('contra'),
    motive: 'identity_split',
    explanation: `Messages from ${mod.handle} were authored by ${cast.ai.fragments[1]}.`,
    claimIds: [cFalseMod.id],
    revealedByClueIds: [],
  }
  const corruptionContra: Contradiction = {
    id: rng.id('contra'),
    motive: 'corruption',
    explanation: `Fragment memories disagree on whether ${deleted.handle} consented to deletion.`,
    claimIds: [cSplit.id],
    revealedByClueIds: [],
  }

  const nodes: TruthNode[] = [
    node(rng, 'ai', cast.ai.name, [cSplit, cCulprit], [], {
      fragmentA: cast.ai.fragments[0]!,
      fragmentB: cast.ai.fragments[1]!,
    }),
    node(rng, 'person', mod.handle, [cModInnocent, cFalseMod], [], {
      role: 'moderator',
    }),
    node(rng, 'person', deleted.handle, [], [], { role: 'deleted' }),
    node(rng, 'person', u1.handle, [cChat], [], {}),
    node(rng, 'person', u2.handle, [], [], {}),
    node(rng, 'site', siteA.domain, [cSite], [], {}),
    node(rng, 'site', siteB.domain, [cPayment], [], {}),
    node(rng, 'chatroom', cast.chatroom.name, [cChat], [], {}),
    node(rng, 'game', cast.game.title, [cGame], [], {}),
    node(rng, 'event', 'Fork night', [cSplit, cCulprit], [], {}),
    node(rng, 'motive', 'Identity war', [cSplit], [], {}),
    node(rng, 'collapse', 'Fragment conflict', [cCollapse], [], {}),
  ]

  nodes[0]!.id = cast.ai.id
  nodes[1]!.id = mod.id
  nodes[2]!.id = deleted.id
  nodes[3]!.id = u1.id
  nodes[4]!.id = u2.id
  nodes[5]!.id = siteA.id
  nodes[6]!.id = siteB.id
  nodes[7]!.id = cast.chatroom.id
  nodes[8]!.id = cast.game.id

  return {
    cast,
    truth: {
      seed,
      archetype: 'ai_split',
      summary: `${cast.ai.name} split; the hostile fragment impersonated ${mod.handle}, deleted ${deleted.handle}, and the fight for the index killed the network.`,
      nodes,
      contradictions: [identityContra, corruptionContra],
      spineClaimIds: [
        cSplit.id,
        cCulprit.id,
        cModInnocent.id,
        cSite.id,
        cChat.id,
        cGame.id,
        cCollapse.id,
      ],
    },
  }
}

function buildDeletedUser(
  seed: string,
  rng: Rng,
  cast: CastBundle,
  u1: User,
  u2: User,
  deleted: User,
  mod: User,
  siteA: Site,
  siteB: Site,
): { truth: TruthGraph; cast: CastBundle } {
  const cGhost = claim(
    rng,
    `${deleted.handle} kept writing through a backdoor on ${siteB.domain} after account deletion.`,
    deleted.id,
  )
  const cWhy = claim(
    rng,
    `${mod.handle} deleted ${deleted.handle} for leaking unfinished ${cast.game.title} assets.`,
    mod.id,
  )
  const cAiHelp = claim(
    rng,
    `${cast.ai.name} secretly preserved ${deleted.handle}'s drafts.`,
    cast.ai.id,
  )
  const cChat = claim(
    rng,
    `Ghost posts in ${cast.chatroom.name} match ${deleted.handle}'s phrasing.`,
    cast.chatroom.id,
  )
  const cSite = claim(
    rng,
    `${siteA.domain} profile shows deleted, but edit logs continue.`,
    siteA.id,
  )
  const cGame = claim(
    rng,
    `${cast.game.title} contains a developer credit still naming ${deleted.handle}.`,
    cast.game.id,
  )
  const cCollapse = claim(
    rng,
    `Purging the backdoor damaged shared auth and emptied the network.`,
    'collapse',
  )
  const cFalseGone = claim(
    rng,
    `Official records claim ${deleted.handle} never posted after deletion.`,
    deleted.id,
    'false_but_explained',
  )

  const censorContra: Contradiction = {
    id: rng.id('contra'),
    motive: 'censorship',
    explanation: `${mod.handle} scrubbed post-deletion activity from public indexes.`,
    claimIds: [cFalseGone.id],
    revealedByClueIds: [],
  }
  const cacheContra: Contradiction = {
    id: rng.id('contra'),
    motive: 'outdated_cache',
    explanation: `AI fragment ${cast.ai.fragments[0]} recalls ${deleted.handle} as present; ${cast.ai.fragments[1]} recalls absence.`,
    claimIds: [cAiHelp.id],
    revealedByClueIds: [],
  }

  const nodes: TruthNode[] = [
    node(rng, 'person', deleted.handle, [cGhost, cFalseGone], [], {
      role: 'deleted',
    }),
    node(rng, 'person', mod.handle, [cWhy], [], { role: 'moderator' }),
    node(rng, 'person', u1.handle, [], [], {}),
    node(rng, 'person', u2.handle, [], [], {}),
    node(rng, 'ai', cast.ai.name, [cAiHelp], [], {
      fragmentA: cast.ai.fragments[0]!,
      fragmentB: cast.ai.fragments[1]!,
    }),
    node(rng, 'site', siteA.domain, [cSite], [], {}),
    node(rng, 'site', siteB.domain, [cGhost], [], {}),
    node(rng, 'chatroom', cast.chatroom.name, [cChat], [], {}),
    node(rng, 'game', cast.game.title, [cGame], [], {}),
    node(rng, 'event', 'Backdoor weeks', [cGhost], [], {}),
    node(rng, 'motive', 'Leaked prototype', [cWhy], [], {}),
    node(rng, 'collapse', 'Auth wipe', [cCollapse], [], {}),
  ]

  nodes[0]!.id = deleted.id
  nodes[1]!.id = mod.id
  nodes[2]!.id = u1.id
  nodes[3]!.id = u2.id
  nodes[4]!.id = cast.ai.id
  nodes[5]!.id = siteA.id
  nodes[6]!.id = siteB.id
  nodes[7]!.id = cast.chatroom.id
  nodes[8]!.id = cast.game.id

  return {
    cast,
    truth: {
      seed,
      archetype: 'deleted_user_writing',
      summary: `${mod.handle} deleted ${deleted.handle} for leaking ${cast.game.title}; the deleted user kept writing via a backdoor ${cast.ai.name} protected; scrubbing it killed the network.`,
      nodes,
      contradictions: [censorContra, cacheContra],
      spineClaimIds: [
        cGhost.id,
        cWhy.id,
        cAiHelp.id,
        cChat.id,
        cSite.id,
        cGame.id,
        cCollapse.id,
      ],
    },
  }
}

function node(
  rng: Rng,
  type: TruthNode['type'],
  label: string,
  claims: Claim[],
  relations: TruthNode['relations'],
  meta: Record<string, string>,
): TruthNode {
  return {
    id: rng.id('node'),
    type,
    label,
    claims,
    relations,
    meta,
  }
}
