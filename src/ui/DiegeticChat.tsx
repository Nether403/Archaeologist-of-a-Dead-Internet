import { useMemo, useState } from 'react'
import { useGameStore } from '../state/store'

function formatStamp(baseMinute: number, skew: number, correction: number): string {
  const total = ((baseMinute + skew - correction) % 60 + 60) % 60
  const hour = String(10 + Math.floor(baseMinute / 15)).padStart(2, '0')
  return `${hour}:${String(Math.floor(total)).padStart(2, '0')}`
}

export function DiegeticChat() {
  const world = useGameStore((s) => s.world)
  const discoverClue = useGameStore((s) => s.discoverClue)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const openOverlay = useGameStore((s) => s.openOverlay)
  const unscrambled = useGameStore((s) => s.chatUnscrambled)
  const setChatUnscrambled = useGameStore((s) => s.setChatUnscrambled)
  const [correction, setCorrection] = useState(0)
  const [hint, setHint] = useState('Skew is active. Undo the drift to unlock the buffer.')

  const clues = useMemo(
    () => world?.clues.filter((c) => c.locationId === 'chatroom') ?? [],
    [world],
  )

  const targetSkew = useMemo(() => {
    const withSkew = clues.find((c) => typeof c.payload.skewMinutes === 'number')
    return typeof withSkew?.payload.skewMinutes === 'number'
      ? (withSkew.payload.skewMinutes as number)
      : 17
  }, [clues])

  const ordered = useMemo(() => {
    return [...clues].sort((a, b) => {
      const aBase = Number(a.payload.baseMinute ?? 0)
      const bBase = Number(b.payload.baseMinute ?? 0)
      const aSkew = Number(a.payload.skewMinutes ?? targetSkew)
      const bSkew = Number(b.payload.skewMinutes ?? targetSkew)
      if (unscrambled || correction === targetSkew) {
        return aBase - bBase
      }
      return aBase + aSkew - correction - (bBase + bSkew - correction)
    })
  }, [clues, correction, targetSkew, unscrambled])

  if (!world) return null
  const channel = world.cast.chatroom.name
  const canArchive = unscrambled

  const tryApply = () => {
    if (correction === targetSkew) {
      setChatUnscrambled(true)
      setHint('Clock reconciled. Buffer unlocked — archive messages.')
    } else {
      setHint(`Still drifting by ${Math.abs(correction - targetSkew)}m. Try again.`)
    }
  }

  return (
    <div className="overlay-shell scanline-boot chat-shell">
      <header className="chat-header">
        <div>
          <strong>{channel}</strong>
          <span className="muted">
            {' '}
            · frozen · {unscrambled ? 'skew cleared' : 'skew active'}
          </span>
        </div>
        <button type="button" className="btn tiny" onClick={() => openOverlay(null)}>
          Unjack
        </button>
      </header>

      {!unscrambled && (
        <div className="skew-panel">
          <label>
            Timestamp correction (−min)
            <input
              type="range"
              min={0}
              max={50}
              value={correction}
              onChange={(e) => setCorrection(Number(e.target.value))}
            />
            <span className="skew-value">{correction}m</span>
          </label>
          <button type="button" className="btn primary tiny" onClick={tryApply}>
            Reconcile clock
          </button>
          <p className="muted skew-hint">{hint}</p>
        </div>
      )}

      <div className="chat-stream">
        <p className="system-line">
          {unscrambled
            ? 'connection interrupted — local buffer restored'
            : 'connection interrupted — timestamps scrambled'}
        </p>
        {ordered.map((clue) => {
          const found = discovered.includes(clue.id)
          const skew = Number(clue.payload.skewMinutes ?? targetSkew)
          const base = Number(clue.payload.baseMinute ?? 0)
          const stamp = formatStamp(base, skew, unscrambled ? targetSkew : correction)
          return (
            <button
              key={clue.id}
              type="button"
              className={`chat-message ${found ? 'found' : ''} ${!canArchive ? 'locked' : ''}`}
              disabled={!canArchive}
              onClick={() => {
                if (canArchive) discoverClue(clue.id)
              }}
            >
              <div className="chat-meta">
                <span>{clue.title}</span>
                <span className={unscrambled ? '' : 'skewed-stamp'}>{stamp}</span>
              </div>
              <pre>{clue.body}</pre>
              <span className="chat-hint">
                {!canArchive
                  ? 'locked until clock reconciles'
                  : found
                    ? 'archived'
                    : 'click to keep'}
              </span>
            </button>
          )
        })}
        <p className="ghost-typing">
          ghost_user is typing<span className="ellipsis">...</span>
        </p>
      </div>
    </div>
  )
}
