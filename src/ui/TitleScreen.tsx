import { useState } from 'react'
import { useGameStore } from '../state/store'
import { hasSave } from '../state/persistence'

export function TitleScreen() {
  const newGame = useGameStore((s) => s.newGame)
  const continueGame = useGameStore((s) => s.continueGame)
  const error = useGameStore((s) => s.error)
  const [seed, setSeed] = useState('')
  const [saveExists] = useState(() => hasSave())

  return (
    <section className="title-screen">
      <div className="title-atmosphere" aria-hidden />
      <div className="title-grain" aria-hidden />
      <div className="title-content">
        <p className="title-brand">Dead Link</p>
        <h1 className="title-line">The network emptied itself.</h1>
        <p className="title-sub">
          Walk the ruins. Connect the files. Reconstruct a history that never repeats.
        </p>
        <div className="title-actions">
          <button type="button" className="btn primary" onClick={() => newGame()}>
            New Excavation
          </button>
          {saveExists && (
            <button type="button" className="btn" onClick={() => continueGame()}>
              Continue
            </button>
          )}
        </div>
        <label className="seed-field">
          <span>Seed (optional)</span>
          <input
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            placeholder="e.g. lantern07"
            spellCheck={false}
          />
          <button
            type="button"
            className="btn ghost"
            onClick={() => newGame(seed || undefined)}
            disabled={!seed.trim()}
          >
            Start with seed
          </button>
        </label>
        {error && <p className="error-line">{error}</p>}
      </div>
    </section>
  )
}
