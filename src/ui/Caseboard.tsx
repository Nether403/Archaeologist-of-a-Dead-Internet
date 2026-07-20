import { useMemo, useState } from 'react'
import { useGameStore } from '../state/store'
import { scoreTheory } from '../gen/caseboard'
import { clueFitsSlot } from '../gen/slots'
import type { ReconstructionSlot } from '../gen/schemas'

const MOTIVE_LABEL: Record<string, string> = {
  lie: 'AI denial script',
  corruption: 'corrupted merge',
  outdated_cache: 'cache from T−1',
  identity_split: 'identity fork residue',
  censorship: 'scrubbed index',
}

export function Caseboard() {
  const world = useGameStore((s) => s.world)
  const open = useGameStore((s) => s.caseboardOpen)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const pinned = useGameStore((s) => s.pinnedClueIds)
  const slotFills = useGameStore((s) => s.slotFills)
  const setSlotFill = useGameStore((s) => s.setSlotFill)
  const setCaseboardOpen = useGameStore((s) => s.setCaseboardOpen)
  const submitTheory = useGameStore((s) => s.submitTheory)
  const contradictionFlash = useGameStore((s) => s.contradictionFlash)
  const clearContradictionFlash = useGameStore((s) => s.clearContradictionFlash)
  const revealedContradictionIds = useGameStore((s) => s.revealedContradictionIds)

  const [selectedClueId, setSelectedClueId] = useState('')
  const [rejectMsg, setRejectMsg] = useState('')

  const clues = useMemo(() => {
    if (!world) return []
    const ids = pinned.length ? pinned : discovered
    return world.clues.filter((c) => ids.includes(c.id))
  }, [world, pinned, discovered])

  const preview = useMemo(() => {
    if (!world) return null
    return scoreTheory(world.truth, world.clues, world.slots, slotFills)
  }, [world, slotFills])

  const flashContra = world?.truth.contradictions.find(
    (c) => c.id === contradictionFlash,
  )

  if (!open || !world) return null

  const assignToSlot = (slot: ReconstructionSlot) => {
    if (!selectedClueId) {
      setRejectMsg('Select a clue from the palette first.')
      return
    }
    const clue = world.clues.find((c) => c.id === selectedClueId)
    if (!clue) return
    if (!clueFitsSlot(clue, slot)) {
      setRejectMsg(`That clue doesn’t fit “${slot.prompt}” — wrong tag.`)
      return
    }
    setRejectMsg('')
    setSlotFill(slot.id, selectedClueId)
    setSelectedClueId('')
  }

  const usedClueIds = new Set(Object.values(slotFills))

  return (
    <div className="modal-backdrop" onClick={() => setCaseboardOpen(false)}>
      <div className="modal panel wide caseboard" onClick={(e) => e.stopPropagation()}>
        <header className="panel-header">
          <strong>Caseboard — Reconstruction</strong>
          <button type="button" className="btn tiny" onClick={() => setCaseboardOpen(false)}>
            Close
          </button>
        </header>

        {flashContra && (
          <div className="contra-flash" role="status">
            <div>
              <strong className="contra-motive">
                {MOTIVE_LABEL[flashContra.motive] ?? flashContra.motive}
              </strong>
              <p>{flashContra.explanation}</p>
            </div>
            <button type="button" className="btn tiny" onClick={clearContradictionFlash}>
              Dismiss
            </button>
          </div>
        )}

        <div className="caseboard-grid slots-layout">
          <section>
            <h3>Claim slots</h3>
            <ul className="slot-list">
              {world.slots.map((slot) => {
                const fillId = slotFills[slot.id]
                const filled = fillId
                  ? world.clues.find((c) => c.id === fillId)
                  : undefined
                const revealed =
                  slot.contradictionId &&
                  revealedContradictionIds.includes(slot.contradictionId)
                return (
                  <li key={slot.id} className={`claim-slot ${filled ? 'filled' : ''}`}>
                    <div className="slot-prompt">{slot.prompt}</div>
                    <div className="slot-tags">
                      accepts: {slot.acceptedTags.join(', ')}
                    </div>
                    {filled ? (
                      <div className="slot-fill">
                        <span>{filled.title}</span>
                        <button
                          type="button"
                          className="btn tiny"
                          onClick={() => setSlotFill(slot.id, null)}
                        >
                          Clear
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="btn tiny primary"
                        onClick={() => assignToSlot(slot)}
                      >
                        Place selected clue
                      </button>
                    )}
                    {revealed && slot.kind === 'lie' && (
                      <p className="slot-revealed muted">Motive index unlocked</p>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>

          <section>
            <h3>Clue palette</h3>
            {rejectMsg && <p className="path-error">{rejectMsg}</p>}
            <ul className="case-clues palette">
              {clues.map((c) => {
                const used = usedClueIds.has(c.id)
                return (
                  <li key={c.id} className={used ? 'used' : ''}>
                    <button
                      type="button"
                      className={`btn tiny ghost ${selectedClueId === c.id ? 'primary' : ''}`}
                      disabled={used}
                      onClick={() => {
                        setSelectedClueId(c.id)
                        setRejectMsg('')
                      }}
                    >
                      Select
                    </button>
                    <div>
                      <span>{c.title}</span>
                      <em className="clue-tags">{c.tags.filter((t) =>
                        ['who', 'why', 'collapse', 'lie'].includes(t),
                      ).join(' · ')}</em>
                    </div>
                  </li>
                )
              })}
              {clues.length === 0 && (
                <li className="muted">Archive clues first, then pin them here.</li>
              )}
            </ul>
          </section>
        </div>

        <footer className="caseboard-footer">
          <div className="score-preview">
            <span>
              Slots {preview?.slotsFilled ?? 0}/{world.slots.length}
            </span>
            <span>Matched {preview?.slotsCorrect ?? 0}</span>
          </div>
          <button type="button" className="btn primary" onClick={submitTheory}>
            Submit reconstruction
          </button>
        </footer>
      </div>
    </div>
  )
}
