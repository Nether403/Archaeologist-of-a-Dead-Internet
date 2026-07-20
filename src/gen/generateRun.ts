import { createRng } from './rng'
import { generateTruthGraph } from './truthGraph'
import { projectAllEvidence } from './projectors'
import { validateConsistency } from './validator'
import { buildReconstructionSlots, tagCluesForSlots } from './slots'
import { buildAiDialogue } from '../dialogue/aiDialogue'
import type { GeneratedWorld, LocationId } from './schemas'
import { GeneratedWorldSchema } from './schemas'

const LOCATION_META: Array<{
  id: LocationId
  name: string
  description: string
  portalLabel: string
}> = [
  {
    id: 'hub',
    name: 'Backbone Corridor',
    description: 'A dead ISP spine. Portals hum with leftover routing tables.',
    portalLabel: 'Hub',
  },
  {
    id: 'site_a',
    name: 'Corrupted Site A',
    description: 'A public site missing half its DOM.',
    portalLabel: 'Site A',
  },
  {
    id: 'site_b',
    name: 'Corrupted Site B',
    description: 'Admin crumbs behind a cracked login wall.',
    portalLabel: 'Site B',
  },
  {
    id: 'chatroom',
    name: 'Broken Chatroom',
    description: 'Frozen threads. Ghost typing. Timestamp skew.',
    portalLabel: 'Chat',
  },
  {
    id: 'profiles',
    name: 'Abandoned Profiles',
    description: 'Bios disagree with friend lists and status caches.',
    portalLabel: 'Profiles',
  },
  {
    id: 'game',
    name: 'Unfinished Game',
    description: 'A playable fragment that remembers a keycard path.',
    portalLabel: 'Game',
  },
  {
    id: 'ai_terminal',
    name: 'Fragmented AI',
    description: 'Two memory loci sharing one damaged host.',
    portalLabel: 'AI',
  },
]

export function generateWorld(seed: string): GeneratedWorld {
  const rng = createRng(seed)
  const { truth, cast } = generateTruthGraph(seed, rng)
  const { clues, contradictions } = projectAllEvidence(truth, cast, rng)
  const truthWithContra = { ...truth, contradictions }
  const validation = validateConsistency(truthWithContra, clues, contradictions)
  if (!validation.ok) {
    throw new Error(
      `Inconsistent world for seed ${seed}: ${validation.issues.map((i) => i.message).join('; ')}`,
    )
  }

  const slots = buildReconstructionSlots(truthWithContra, cast)
  const taggedClues = tagCluesForSlots(clues, slots)
  const dialogue = buildAiDialogue(truthWithContra, cast, taggedClues)

  const locations = LOCATION_META.map((loc) => {
    if (loc.id === 'site_a') {
      return {
        ...loc,
        name: cast.sites[0]!.title,
        description: `Corrupted mirror of ${cast.sites[0]!.domain}`,
        portalLabel: cast.sites[0]!.domain,
      }
    }
    if (loc.id === 'site_b') {
      return {
        ...loc,
        name: cast.sites[1]!.title,
        description: `Admin residue on ${cast.sites[1]!.domain}`,
        portalLabel: cast.sites[1]!.domain,
      }
    }
    if (loc.id === 'chatroom') {
      return {
        ...loc,
        name: cast.chatroom.name,
        portalLabel: cast.chatroom.name,
      }
    }
    if (loc.id === 'game') {
      return {
        ...loc,
        name: cast.game.title,
        portalLabel: 'Prototype',
      }
    }
    if (loc.id === 'ai_terminal') {
      return {
        ...loc,
        name: cast.ai.name,
        portalLabel: cast.ai.name,
      }
    }
    return loc
  })

  const world: GeneratedWorld = {
    truth: truthWithContra,
    clues: taggedClues,
    slots,
    locations,
    dialogue,
    cast,
  }

  return GeneratedWorldSchema.parse(world)
}
