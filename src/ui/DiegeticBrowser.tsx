import { useGameStore } from '../state/store'

export function DiegeticBrowser({ locationId }: { locationId: 'site_a' | 'site_b' }) {
  const world = useGameStore((s) => s.world)
  const discoverClue = useGameStore((s) => s.discoverClue)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const openOverlay = useGameStore((s) => s.openOverlay)

  if (!world) return null
  const loc = world.locations.find((l) => l.id === locationId)
  const clues = world.clues.filter((c) => c.locationId === locationId)

  return (
    <div className="overlay-shell scanline-boot">
      <div className="browser-chrome">
        <div className="browser-dots" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <div className="browser-url">
          {String(clues[0]?.payload.url ?? `https://${loc?.portalLabel ?? 'dead.link'}`)}
        </div>
        <button type="button" className="btn tiny" onClick={() => openOverlay(null)}>
          Unjack
        </button>
      </div>
      <div className="browser-body">
        <h2 className="glitch-title">{loc?.name}</h2>
        <p className="muted">{loc?.description}</p>
        <div className="broken-layout">
          <aside className="broken-nav">
            <div className="dead-link">home</div>
            <div className="dead-link">about</div>
            <div className="dead-link">login</div>
            <div className="dead-link highlight">/admin</div>
          </aside>
          <div className="broken-main">
            {clues.map((clue) => {
              const found = discovered.includes(clue.id)
              return (
                <article
                  key={clue.id}
                  className={`clue-block ${found ? 'found' : ''}`}
                  onClick={() => discoverClue(clue.id)}
                >
                  <header>
                    <strong>{clue.title}</strong>
                    <em>{String(clue.payload.status ?? 'OK')}</em>
                  </header>
                  <pre>{clue.body}</pre>
                  <footer>{found ? 'Filed in notebook' : 'Click to archive clue'}</footer>
                </article>
              )
            })}
          </div>
        </div>
      </div>
    </div>
  )
}
