import { useGameStore } from '../state/store'

const ENDING_TITLES: Record<string, string> = {
  correct: 'History Restored',
  partial: 'Partial Reconstruction',
  seduced_by_lie: 'Seduced by a Lie',
  incomplete: 'Case Unsolved',
}

export function EndingScreen() {
  const endingKind = useGameStore((s) => s.endingKind)
  const endingSummary = useGameStore((s) => s.endingSummary)
  const seed = useGameStore((s) => s.seed)
  const world = useGameStore((s) => s.world)
  const newGame = useGameStore((s) => s.newGame)
  const goToTitle = useGameStore((s) => s.goToTitle)

  return (
    <section className="ending-screen">
      <div className="ending-card">
        <p className="title-brand">Dead Link</p>
        <h1>{ENDING_TITLES[endingKind ?? 'incomplete']}</h1>
        <p>{endingSummary}</p>
        <p className="muted">
          Archetype: {world?.truth.archetype} · Seed:{' '}
          <code
            className="seed-copy"
            onClick={() => navigator.clipboard?.writeText(seed)}
            title="Copy seed"
          >
            {seed}
          </code>
        </p>
        <div className="title-actions">
          <button type="button" className="btn primary" onClick={() => newGame()}>
            New history
          </button>
          <button type="button" className="btn" onClick={() => newGame(seed)}>
            Replay seed
          </button>
          <button type="button" className="btn ghost" onClick={goToTitle}>
            Title
          </button>
        </div>
      </div>
    </section>
  )
}
