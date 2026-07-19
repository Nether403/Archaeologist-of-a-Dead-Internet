import { useGameStore } from '../state/store'

export function DiegeticChat() {
  const world = useGameStore((s) => s.world)
  const discoverClue = useGameStore((s) => s.discoverClue)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const openOverlay = useGameStore((s) => s.openOverlay)

  if (!world) return null
  const clues = world.clues.filter((c) => c.locationId === 'chatroom')
  const channel = world.cast.chatroom.name

  return (
    <div className="overlay-shell scanline-boot chat-shell">
      <header className="chat-header">
        <div>
          <strong>{channel}</strong>
          <span className="muted"> · frozen · skew active</span>
        </div>
        <button type="button" className="btn tiny" onClick={() => openOverlay(null)}>
          Unjack
        </button>
      </header>
      <div className="chat-stream">
        <p className="system-line">connection interrupted — replaying local buffer</p>
        {clues.map((clue) => {
          const found = discovered.includes(clue.id)
          const skew = clue.payload.skewMinutes
          return (
            <button
              key={clue.id}
              type="button"
              className={`chat-message ${found ? 'found' : ''}`}
              onClick={() => discoverClue(clue.id)}
            >
              <div className="chat-meta">
                <span>{clue.title}</span>
                {typeof skew === 'number' && <span>+{skew}m skew</span>}
              </div>
              <pre>{clue.body}</pre>
              <span className="chat-hint">
                {found ? 'archived' : 'click to keep'}
              </span>
            </button>
          )
        })}
        <p className="ghost-typing">ghost_user is typing<span className="ellipsis">...</span></p>
      </div>
    </div>
  )
}
