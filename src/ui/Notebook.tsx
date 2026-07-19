import { useGameStore } from '../state/store'

export function Notebook() {
  const world = useGameStore((s) => s.world)
  const open = useGameStore((s) => s.notebookOpen)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const pinned = useGameStore((s) => s.pinnedClueIds)
  const togglePin = useGameStore((s) => s.togglePin)
  const setNotebookOpen = useGameStore((s) => s.setNotebookOpen)
  const setCaseboardOpen = useGameStore((s) => s.setCaseboardOpen)

  if (!open || !world) return null
  const clues = world.clues.filter((c) => discovered.includes(c.id))

  return (
    <div className="modal-backdrop" onClick={() => setNotebookOpen(false)}>
      <div className="modal panel" onClick={(e) => e.stopPropagation()}>
        <header className="panel-header">
          <strong>Notebook</strong>
          <div className="row-actions">
            <button type="button" className="btn tiny" onClick={() => setCaseboardOpen(true)}>
              Open Caseboard
            </button>
            <button type="button" className="btn tiny" onClick={() => setNotebookOpen(false)}>
              Close
            </button>
          </div>
        </header>
        {clues.length === 0 ? (
          <p className="muted pad">No clues archived yet. Jack into a portal screen.</p>
        ) : (
          <ul className="notebook-list">
            {clues.map((clue) => (
              <li key={clue.id}>
                <div>
                  <strong>{clue.title}</strong>
                  <pre>{clue.body}</pre>
                </div>
                <button
                  type="button"
                  className={`btn tiny ${pinned.includes(clue.id) ? 'primary' : ''}`}
                  onClick={() => togglePin(clue.id)}
                >
                  {pinned.includes(clue.id) ? 'Pinned' : 'Pin'}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
