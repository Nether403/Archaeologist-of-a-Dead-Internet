import type { CastBundle } from '../gen/truthGraph'
import type { Clue, DialogueNode, TruthGraph } from '../gen/schemas'

export function buildAiDialogue(
  truth: TruthGraph,
  cast: CastBundle,
  clues: Clue[],
): DialogueNode[] {
  const [fragA, fragB] = cast.ai.fragments
  const aiClues = clues.filter((c) => c.surface === 'ai')
  const deceptive = aiClues.find((c) => c.payload.deceptive === true)
  const honest = aiClues.find((c) => c.payload.deceptive !== true)
  const mod = cast.users.find((u) => u.role === 'moderator')!
  const deleted = cast.users.find((u) => u.role === 'deleted')!

  return [
    {
      id: 'ai_boot',
      speaker: cast.ai.name,
      text: `Process ${cast.ai.name} degraded. Two memory loci respond: ${fragA}, ${fragB}. Query?`,
      options: [
        {
          id: 'ask_a',
          text: `Address ${fragA}`,
          next: 'frag_a',
          requires: [],
          setsFlags: ['talked_frag_a'],
        },
        {
          id: 'ask_b',
          text: `Address ${fragB}`,
          next: 'frag_b',
          requires: [],
          setsFlags: ['talked_frag_b'],
        },
        {
          id: 'ask_delete',
          text: `Who deleted ${deleted.handle}?`,
          next: 'ask_delete',
          requires: [],
          setsFlags: ['asked_delete'],
        },
      ],
    },
    {
      id: 'frag_a',
      speaker: fragA!,
      text: honest
        ? `I retain a clean cell: ${honest.body.replace(/\n/g, ' ')}`
        : `I remember the index screaming. Something was removed that should not have been.`,
      options: [
        {
          id: 'back_a',
          text: 'Return to host',
          next: 'ai_boot',
          requires: [],
          setsFlags: [],
          revealsClueId: honest?.id,
        },
      ],
    },
    {
      id: 'frag_b',
      speaker: fragB!,
      text: deceptive
        ? `Denial script active. ${deceptive.body.replace(/\n/g, ' ')}`
        : `No deletion occurred. ${mod.handle} kept perfect order.`,
      options: [
        {
          id: 'confront',
          text: 'I found contradictory files.',
          next: 'frag_b_cracked',
          requires: ['has_spine_half'],
          setsFlags: ['cracked_lie'],
        },
        {
          id: 'back_b',
          text: 'Return to host',
          next: 'ai_boot',
          requires: [],
          setsFlags: [],
          revealsClueId: deceptive?.id,
        },
      ],
    },
    {
      id: 'frag_b_cracked',
      speaker: fragB!,
      text: `Script integrity failing. Motive cluster: ${truth.summary}`,
      options: [
        {
          id: 'back_cracked',
          text: 'Log the confession',
          next: 'ai_boot',
          requires: [],
          setsFlags: ['ai_confessed'],
          revealsClueId: deceptive?.id,
        },
      ],
    },
    {
      id: 'ask_delete',
      speaker: cast.ai.name,
      text:
        truth.archetype === 'ai_split'
          ? `Records conflict. One locus blames ${mod.handle}. Another blames itself.`
          : truth.archetype === 'moderator_coverup'
            ? `Public answer: nobody. Private answer: ask ${mod.handle}'s payment trail.`
            : `${deleted.handle} is deleted. And still writing. Both statements are filed.`,
      options: [
        {
          id: 'back_delete',
          text: 'File that away',
          next: 'ai_boot',
          requires: [],
          setsFlags: ['asked_delete'],
        },
      ],
    },
  ]
}
