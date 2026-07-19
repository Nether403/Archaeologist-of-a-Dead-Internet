import type { DialogueNode } from '../gen/schemas'

export function getAvailableOptions(
  node: DialogueNode,
  flags: Set<string>,
) {
  return node.options.filter((opt) =>
    opt.requires.every((req) => flags.has(req)),
  )
}

export function findDialogueNode(
  nodes: DialogueNode[],
  id: string,
): DialogueNode | undefined {
  return nodes.find((n) => n.id === id)
}
