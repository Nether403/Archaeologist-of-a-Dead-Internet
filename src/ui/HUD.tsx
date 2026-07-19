import { useGameStore } from '../state/store'

export function HUD() {
  const seed = useGameStore((s) => s.seed)
  const location = useGameStore((s) => s.location)
  const world = useGameStore((s) => s.world)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const setNotebookOpen = useGameStore((s) => s.setNotebookOpen)
  const setCaseboardOpen = useGameStore((s) => s.setCaseboardOpen)
  const setLocation = useGameStore((s) => s.setLocation)
  const goToTitle = useGameStore((s) => s.goToTitle)

  const locName =
    world?.locations.find((l) => l.id === location)?.name ?? location

  return (
    <header className="hud">
      <div className="hud-left">
        <strong>Dead Link</strong>
        <span className="hud-sep">/</span>
        <span>{locName}</span>
        <span className="hud-meta">seed {seed}</span>
      </div>
      <div className="hud-right">
        <span className="hud-meta">{discovered.length} clues</span>
        {location !== 'hub' && (
          <button type="button" className="btn tiny" onClick={() => setLocation('hub')}>
            Hub
          </button>
        )}
        <button type="button" className="btn tiny" onClick={() => setNotebookOpen(true)}>
          Notebook
        </button>
        <button type="button" className="btn tiny" onClick={() => setCaseboardOpen(true)}>
          Caseboard
        </button>
        <button type="button" className="btn tiny ghost" onClick={goToTitle}>
          Title
        </button>
      </div>
    </header>
  )
}
