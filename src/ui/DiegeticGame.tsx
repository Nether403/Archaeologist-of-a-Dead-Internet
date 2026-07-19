import { useMemo, useState } from 'react'
import { useGameStore } from '../state/store'

export function DiegeticGame() {
  const world = useGameStore((s) => s.world)
  const discoverClue = useGameStore((s) => s.discoverClue)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const gameSolved = useGameStore((s) => s.gameSolved)
  const setGameSolved = useGameStore((s) => s.setGameSolved)
  const openOverlay = useGameStore((s) => s.openOverlay)
  const [path, setPath] = useState<string[]>([])
  const [message, setMessage] = useState('Select keycards in order.')

  const clues = useMemo(
    () => world?.clues.filter((c) => c.locationId === 'game') ?? [],
    [world],
  )
  const sequence = (clues[0]?.payload.sequence as string[] | undefined) ?? [
    'red',
    'red',
    'blue',
  ]

  const press = (color: string) => {
    if (gameSolved) return
    const next = [...path, color]
    setPath(next)
    if (next.length < sequence.length) {
      setMessage(next.join(' → '))
      return
    }
    const ok = next.every((c, i) => c === sequence[i])
    if (ok) {
      setGameSolved(true)
      setMessage('Path accepted. Design notes unlocked.')
      for (const clue of clues) discoverClue(clue.id)
    } else {
      setPath([])
      setMessage('Wrong path. Prototype resets.')
    }
  }

  if (!world) return null

  return (
    <div className="overlay-shell scanline-boot game-shell">
      <header className="panel-header">
        <div>
          <strong>{world.cast.game.title}</strong>
          <span className="muted"> — unfinished build</span>
        </div>
        <button type="button" className="btn tiny" onClick={() => openOverlay(null)}>
          Unjack
        </button>
      </header>
      <div className="game-stage">
        <p className="game-brief">
          The only finished room is a keycard lock. A corrupted comment in the source
          reads: <code>keycard_path = ["r██","r██","b███"]</code>
        </p>
        <div className="keycard-row">
          {(['red', 'blue', 'green'] as const).map((color) => (
            <button
              key={color}
              type="button"
              className={`keycard ${color}`}
              onClick={() => press(color)}
            >
              {color}
            </button>
          ))}
        </div>
        <p className="game-message">{message}</p>
        {(gameSolved || discovered.some((id) => clues.some((c) => c.id === id))) && (
          <div className="game-notes">
            {clues.map((clue) => (
              <article key={clue.id} className="clue-block found">
                <strong>{clue.title}</strong>
                <pre>{clue.body}</pre>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
