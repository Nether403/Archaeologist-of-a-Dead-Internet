import { useGameStore } from '../state/store'

const MOTIVE_LABEL: Record<string, string> = {
  lie: 'AI denial script',
  corruption: 'corrupted merge',
  outdated_cache: 'cache from T−1',
  identity_split: 'identity fork residue',
  censorship: 'scrubbed index',
}

export function Notebook() {
  const world = useGameStore((s) => s.world)
  const open = useGameStore((s) => s.notebookOpen)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const pinned = useGameStore((s) => s.pinnedClueIds)
  const togglePin = useGameStore((s) => s.togglePin)
  const setNotebookOpen = useGameStore((s) => s.setNotebookOpen)
  const setCaseboardOpen = useGameStore((s) => s.setCaseboardOpen)
  const revealedContradictionIds = useGameStore((s) => s.revealedContradictionIds)

  if (!open || !world) return null
  const clues = world.clues.filter((c) => discovered.includes(c.id))
  const revealed = world.truth.contradictions.filter((c) =>
    revealedContradictionIds.includes(c.id),
  )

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
        {revealed.length > 0 && (
          <section className="notebook-motives">
            <h3>Unlocked motives</h3>
            <ul>
              {revealed.map((c) => (
                <li key={c.id}>
                  <strong>{MOTIVE_LABEL[c.motive] ?? c.motive}</strong>
                  <p>{c.explanation}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  )
}
