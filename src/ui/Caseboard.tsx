import { useMemo, useState } from 'react'
import { useGameStore } from '../state/store'
import type { CaseLinkKind } from '../gen/schemas'
import { scoreTheory } from '../gen/caseboard'

export function Caseboard() {
  const world = useGameStore((s) => s.world)
  const open = useGameStore((s) => s.caseboardOpen)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const pinned = useGameStore((s) => s.pinnedClueIds)
  const links = useGameStore((s) => s.caseLinks)
  const addLink = useGameStore((s) => s.addLink)
  const removeLink = useGameStore((s) => s.removeLink)
  const setCaseboardOpen = useGameStore((s) => s.setCaseboardOpen)
  const submitTheory = useGameStore((s) => s.submitTheory)

  const [fromId, setFromId] = useState('')
  const [toId, setToId] = useState('')
  const [kind, setKind] = useState<CaseLinkKind>('supports')

  const clues = useMemo(() => {
    if (!world) return []
    const ids = pinned.length ? pinned : discovered
    return world.clues.filter((c) => ids.includes(c.id))
  }, [world, pinned, discovered])

  const preview = useMemo(() => {
    if (!world) return null
    return scoreTheory(world.truth, world.clues, discovered, links)
  }, [world, discovered, links])

  if (!open || !world) return null

  return (
    <div className="modal-backdrop" onClick={() => setCaseboardOpen(false)}>
      <div className="modal panel wide caseboard" onClick={(e) => e.stopPropagation()}>
        <header className="panel-header">
          <strong>Caseboard</strong>
          <button type="button" className="btn tiny" onClick={() => setCaseboardOpen(false)}>
            Close
          </button>
        </header>

        <div className="caseboard-grid">
          <section>
            <h3>Pinned / discovered clues</h3>
            <ul className="case-clues">
              {clues.map((c) => (
                <li key={c.id}>
                  <button type="button" className="btn tiny ghost" onClick={() => setFromId(c.id)}>
                    From
                  </button>
                  <button type="button" className="btn tiny ghost" onClick={() => setToId(c.id)}>
                    To
                  </button>
                  <span>{c.title}</span>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3>Draw link</h3>
            <div className="link-form">
              <label>
                From
                <select value={fromId} onChange={(e) => setFromId(e.target.value)}>
                  <option value="">—</option>
                  {clues.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                To
                <select value={toId} onChange={(e) => setToId(e.target.value)}>
                  <option value="">—</option>
                  {clues.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Kind
                <select
                  value={kind}
                  onChange={(e) => setKind(e.target.value as CaseLinkKind)}
                >
                  <option value="supports">supports</option>
                  <option value="conflicts">conflicts</option>
                  <option value="same_person">same person</option>
                </select>
              </label>
              <button
                type="button"
                className="btn primary"
                disabled={!fromId || !toId}
                onClick={() => addLink(fromId, toId, kind)}
              >
                Link
              </button>
            </div>

            <ul className="link-list">
              {links.map((link) => {
                const a = world.clues.find((c) => c.id === link.fromClueId)
                const b = world.clues.find((c) => c.id === link.toClueId)
                return (
                  <li key={link.id} className="link-draw">
                    <span>
                      {a?.title ?? '?'} <em>{link.kind}</em> {b?.title ?? '?'}
                    </span>
                    <button
                      type="button"
                      className="btn tiny"
                      onClick={() => removeLink(link.id)}
                    >
                      Remove
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>
        </div>

        <footer className="caseboard-footer">
          <div className="score-preview">
            <span>Spine {Math.round((preview?.spineCoverage ?? 0) * 100)}%</span>
            <span>Links scored {Math.round((preview?.conflictAccuracy ?? 0) * 100)}%</span>
            <span>{links.length} links</span>
          </div>
          <button type="button" className="btn primary" onClick={submitTheory}>
            Submit reconstruction
          </button>
        </footer>
      </div>
    </div>
  )
}
