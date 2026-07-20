import { z } from 'zod'

export const ContradictionMotiveSchema = z.enum([
  'lie',
  'corruption',
  'outdated_cache',
  'identity_split',
  'censorship',
])

export type ContradictionMotive = z.infer<typeof ContradictionMotiveSchema>

export const ClaimSchema = z.object({
  id: z.string(),
  text: z.string(),
  about: z.string(),
  polarity: z.enum(['true', 'false_but_explained']),
})

export type Claim = z.infer<typeof ClaimSchema>

export const TruthNodeSchema = z.object({
  id: z.string(),
  type: z.enum([
    'person',
    'ai',
    'site',
    'chatroom',
    'game',
    'event',
    'motive',
    'collapse',
  ]),
  label: z.string(),
  claims: z.array(ClaimSchema),
  relations: z.array(
    z.object({
      to: z.string(),
      kind: z.string(),
    }),
  ),
  meta: z.record(z.string(), z.string()).default({}),
})

export type TruthNode = z.infer<typeof TruthNodeSchema>

export const ContradictionSchema = z.object({
  id: z.string(),
  motive: ContradictionMotiveSchema,
  explanation: z.string(),
  claimIds: z.array(z.string()),
  revealedByClueIds: z.array(z.string()),
})

export type Contradiction = z.infer<typeof ContradictionSchema>

export const ArchetypeSchema = z.enum([
  'moderator_coverup',
  'ai_split',
  'deleted_user_writing',
])

export type Archetype = z.infer<typeof ArchetypeSchema>

export const TruthGraphSchema = z.object({
  seed: z.string(),
  archetype: ArchetypeSchema,
  summary: z.string(),
  nodes: z.array(TruthNodeSchema),
  contradictions: z.array(ContradictionSchema),
  spineClaimIds: z.array(z.string()),
})

export type TruthGraph = z.infer<typeof TruthGraphSchema>

export const ClueSurfaceSchema = z.enum([
  'browser',
  'chat',
  'profile',
  'game',
  'ai',
])

export type ClueSurface = z.infer<typeof ClueSurfaceSchema>

export const LocationIdSchema = z.enum([
  'hub',
  'site_a',
  'site_b',
  'chatroom',
  'profiles',
  'game',
  'ai_terminal',
])

export type LocationId = z.infer<typeof LocationIdSchema>

export const ClueSchema = z.object({
  id: z.string(),
  title: z.string(),
  body: z.string(),
  locationId: LocationIdSchema,
  surface: ClueSurfaceSchema,
  supports: z.array(z.string()),
  contradictsVia: z.string().optional(),
  isSpine: z.boolean().default(false),
  tags: z.array(z.string()).default([]),
  payload: z.record(z.string(), z.unknown()).default({}),
})

export type Clue = z.infer<typeof ClueSchema>

export const DialogueOptionSchema = z.object({
  id: z.string(),
  text: z.string(),
  requires: z.array(z.string()).default([]),
  next: z.string().optional(),
  setsFlags: z.array(z.string()).default([]),
  revealsClueId: z.string().optional(),
})

export const DialogueNodeSchema = z.object({
  id: z.string(),
  speaker: z.string(),
  text: z.string(),
  options: z.array(DialogueOptionSchema).default([]),
})

export type DialogueNode = z.infer<typeof DialogueNodeSchema>

export const ReconstructionSlotKindSchema = z.enum([
  'who',
  'why',
  'collapse',
  'lie',
])

export type ReconstructionSlotKind = z.infer<typeof ReconstructionSlotKindSchema>

export const ReconstructionSlotSchema = z.object({
  id: z.string(),
  kind: ReconstructionSlotKindSchema,
  prompt: z.string(),
  acceptedTags: z.array(z.string()),
  correctClaimIds: z.array(z.string()),
  contradictionId: z.string().optional(),
})

export type ReconstructionSlot = z.infer<typeof ReconstructionSlotSchema>

export const GeneratedWorldSchema = z.object({
  truth: TruthGraphSchema,
  clues: z.array(ClueSchema),
  slots: z.array(ReconstructionSlotSchema),
  locations: z.array(
    z.object({
      id: LocationIdSchema,
      name: z.string(),
      description: z.string(),
      portalLabel: z.string(),
    }),
  ),
  dialogue: z.array(DialogueNodeSchema),
  cast: z.object({
    users: z.array(
      z.object({
        id: z.string(),
        handle: z.string(),
        displayName: z.string(),
        role: z.enum(['user', 'moderator', 'deleted']),
      }),
    ),
    ai: z.object({
      id: z.string(),
      name: z.string(),
      fragments: z.array(z.string()),
    }),
    sites: z.array(
      z.object({
        id: z.string(),
        domain: z.string(),
        title: z.string(),
      }),
    ),
    chatroom: z.object({
      id: z.string(),
      name: z.string(),
    }),
    game: z.object({
      id: z.string(),
      title: z.string(),
    }),
  }),
})

export type GeneratedWorld = z.infer<typeof GeneratedWorldSchema>

export const CaseLinkKindSchema = z.enum([
  'supports',
  'conflicts',
  'same_person',
])

export type CaseLinkKind = z.infer<typeof CaseLinkKindSchema>

export const CaseLinkSchema = z.object({
  id: z.string(),
  fromClueId: z.string(),
  toClueId: z.string(),
  kind: CaseLinkKindSchema,
})

export type CaseLink = z.infer<typeof CaseLinkSchema>

export const EndingKindSchema = z.enum([
  'correct',
  'partial',
  'seduced_by_lie',
  'incomplete',
])

export type EndingKind = z.infer<typeof EndingKindSchema>
