import { useGameStore } from '../state/store'
import { findDialogueNode, getAvailableOptions } from '../dialogue/runner'

export function DiegeticAI() {
  const world = useGameStore((s) => s.world)
  const dialogueNodeId = useGameStore((s) => s.dialogueNodeId)
  const flags = useGameStore((s) => s.flags)
  const setDialogueNode = useGameStore((s) => s.setDialogueNode)
  const setFlag = useGameStore((s) => s.setFlag)
  const discoverClue = useGameStore((s) => s.discoverClue)
  const openOverlay = useGameStore((s) => s.openOverlay)

  if (!world) return null
  const node = findDialogueNode(world.dialogue, dialogueNodeId) ?? world.dialogue[0]
  if (!node) return null
  const options = getAvailableOptions(node, new Set(flags))

  return (
    <div className="overlay-shell scanline-boot ai-shell">
      <header className="panel-header">
        <div>
          <strong>{world.cast.ai.name}</strong>
          <span className="muted">
            {' '}
            — fragments {world.cast.ai.fragments.join(' / ')}
          </span>
        </div>
        <button type="button" className="btn tiny" onClick={() => openOverlay(null)}>
          Unjack
        </button>
      </header>
      <div className="ai-body">
        <p className="ai-speaker">{node.speaker}</p>
        <p className="ai-text">{node.text}</p>
        <div className="ai-options">
          {options.map((opt) => (
            <button
              key={opt.id}
              type="button"
              className="btn"
              onClick={() => {
                for (const f of opt.setsFlags) setFlag(f)
                if (opt.revealsClueId) discoverClue(opt.revealsClueId)
                if (opt.next) setDialogueNode(opt.next)
              }}
            >
              {opt.text}
            </button>
          ))}
          {options.length === 0 && (
            <p className="muted">No branches open. Discover more spine clues.</p>
          )}
        </div>
      </div>
    </div>
  )
}
