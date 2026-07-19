import { useGameStore } from '../state/store'

export function DiegeticProfile() {
  const world = useGameStore((s) => s.world)
  const discoverClue = useGameStore((s) => s.discoverClue)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const openOverlay = useGameStore((s) => s.openOverlay)

  if (!world) return null
  const clues = world.clues.filter((c) => c.locationId === 'profiles')

  return (
    <div className="overlay-shell scanline-boot">
      <header className="panel-header">
        <div>
          <strong>User Directory</strong>
          <span className="muted"> — cache / live mismatch</span>
        </div>
        <button type="button" className="btn tiny" onClick={() => openOverlay(null)}>
          Unjack
        </button>
      </header>
      <div className="profile-grid">
        {clues.map((clue) => {
          const found = discovered.includes(clue.id)
          return (
            <article
              key={clue.id}
              className={`profile-card ${found ? 'found' : ''}`}
              onClick={() => discoverClue(clue.id)}
            >
              <div className="avatar" aria-hidden>
                {(String(clue.payload.handle ?? '?')[0] ?? '?').toUpperCase()}
              </div>
              <div>
                <h3>{clue.title}</h3>
                <p className="status-pill">{String(clue.payload.status ?? 'UNKNOWN')}</p>
                <pre>{clue.body}</pre>
                <footer>{found ? 'In notebook' : 'Archive profile residue'}</footer>
              </div>
            </article>
          )
        })}
      </div>
    </div>
  )
}
