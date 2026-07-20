import { useMemo, useState } from 'react'
import { useGameStore } from '../state/store'

type Verdict = 'cache' | 'live' | null

export function DiegeticProfile() {
  const world = useGameStore((s) => s.world)
  const discoverClue = useGameStore((s) => s.discoverClue)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const openOverlay = useGameStore((s) => s.openOverlay)
  const reconciled = useGameStore((s) => s.profilesReconciled)
  const setProfilesReconciled = useGameStore((s) => s.setProfilesReconciled)
  const [verdicts, setVerdicts] = useState<Record<string, Verdict>>({})
  const [message, setMessage] = useState(
    'Two versions disagree. Mark each as cache residue or live truth.',
  )

  const clues = useMemo(
    () => world?.clues.filter((c) => c.locationId === 'profiles') ?? [],
    [world],
  )

  const pairs = useMemo(() => {
    const cacheClues = clues.filter((c) => c.payload.status === 'ACTIVE_CACHE')
    const liveClues = clues.filter((c) => c.payload.status === 'DELETED')
    const pairIds: string[] = []
    if (cacheClues[0]) pairIds.push(cacheClues[0].id)
    if (liveClues[0]) pairIds.push(liveClues[0].id)
    if (pairIds.length < 2) {
      return clues.slice(0, 2).map((c) => c.id)
    }
    return pairIds
  }, [clues])

  const expected = useMemo(() => {
    const map: Record<string, Verdict> = {}
    for (const id of pairs) {
      const clue = clues.find((c) => c.id === id)
      if (!clue) continue
      if (clue.payload.status === 'ACTIVE_CACHE' || clue.contradictsVia) {
        map[id] = 'cache'
      } else {
        map[id] = 'live'
      }
    }
    return map
  }, [pairs, clues])

  if (!world) return null

  const tryReconcile = () => {
    const ok = pairs.every((id) => verdicts[id] && verdicts[id] === expected[id])
    if (ok && pairs.length >= 1) {
      setProfilesReconciled(true)
      setMessage('Versions reconciled. Profile residue unlocked.')
    } else {
      setMessage('Mismatch — one pane is still lying. Try again.')
    }
  }

  const canArchive = reconciled

  return (
    <div className="overlay-shell scanline-boot">
      <header className="panel-header">
        <div>
          <strong>User Directory</strong>
          <span className="muted">
            {' '}
            — {reconciled ? 'cache / live reconciled' : 'cache / live mismatch'}
          </span>
        </div>
        <button type="button" className="btn tiny" onClick={() => openOverlay(null)}>
          Unjack
        </button>
      </header>

      {!reconciled && (
        <div className="reconcile-panel">
          <p className="muted">{message}</p>
          <div className="reconcile-grid">
            {pairs.map((id) => {
              const clue = clues.find((c) => c.id === id)
              if (!clue) return null
              return (
                <div key={id} className="reconcile-pane">
                  <h4>{clue.title}</h4>
                  <p className="status-pill">{String(clue.payload.status ?? 'UNKNOWN')}</p>
                  <pre className="reconcile-snippet">{clue.body.slice(0, 120)}</pre>
                  <div className="reconcile-actions">
                    <button
                      type="button"
                      className={`btn tiny ${verdicts[id] === 'cache' ? 'primary' : ''}`}
                      onClick={() => setVerdicts((v) => ({ ...v, [id]: 'cache' }))}
                    >
                      Outdated cache
                    </button>
                    <button
                      type="button"
                      className={`btn tiny ${verdicts[id] === 'live' ? 'primary' : ''}`}
                      onClick={() => setVerdicts((v) => ({ ...v, [id]: 'live' }))}
                    >
                      Live truth
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
          <button
            type="button"
            className="btn primary"
            disabled={pairs.some((id) => !verdicts[id])}
            onClick={tryReconcile}
          >
            Confirm reconcile
          </button>
        </div>
      )}

      <div className={`profile-grid ${!canArchive ? 'dimmed' : ''}`}>
        {canArchive ? (
          clues.map((clue) => {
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
          })
        ) : (
          <p className="muted pad">Archive locked until versions agree.</p>
        )}
      </div>
    </div>
  )
}
