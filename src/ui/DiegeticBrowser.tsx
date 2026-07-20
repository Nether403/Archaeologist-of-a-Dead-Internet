import { useState } from 'react'
import { useGameStore } from '../state/store'

export function DiegeticBrowser({ locationId }: { locationId: 'site_a' | 'site_b' }) {
  const world = useGameStore((s) => s.world)
  const discoverClue = useGameStore((s) => s.discoverClue)
  const discovered = useGameStore((s) => s.discoveredClueIds)
  const openOverlay = useGameStore((s) => s.openOverlay)
  const adminOpen = useGameStore((s) => s.siteAdminOpen[locationId])
  const setSiteAdminOpen = useGameStore((s) => s.setSiteAdminOpen)
  const [pathInput, setPathInput] = useState('')
  const [pathError, setPathError] = useState('')

  if (!world) return null
  const loc = world.locations.find((l) => l.id === locationId)
  const clues = world.clues.filter((c) => c.locationId === locationId)
  const domain =
    String(clues[0]?.payload.url ?? '').replace(/^https?:\/\//, '').split('/')[0] ||
    loc?.portalLabel ||
    'dead.link'

  const tryOpenAdmin = (path: string) => {
    const cleaned = path.trim().toLowerCase()
    if (cleaned === '/admin' || cleaned === 'admin' || cleaned.endsWith('/admin')) {
      setSiteAdminOpen(locationId, true)
      setPathError('')
      setPathInput('/admin')
    } else {
      setPathError('404 — path not found in residual index')
    }
  }

  return (
    <div className="overlay-shell scanline-boot">
      <div className="browser-chrome">
        <div className="browser-dots" aria-hidden>
          <span />
          <span />
          <span />
        </div>
        <form
          className="browser-url-form"
          onSubmit={(e) => {
            e.preventDefault()
            tryOpenAdmin(pathInput || '/admin')
          }}
        >
          <span className="browser-scheme">https://{domain}</span>
          <input
            className="browser-path"
            value={pathInput}
            placeholder={adminOpen ? '/admin' : '/…'}
            onChange={(e) => setPathInput(e.target.value)}
            aria-label="URL path"
          />
          <button type="submit" className="btn tiny">
            Go
          </button>
        </form>
        <button type="button" className="btn tiny" onClick={() => openOverlay(null)}>
          Unjack
        </button>
      </div>
      <div className="browser-body">
        <h2 className="glitch-title">{loc?.name}</h2>
        <p className="muted">{loc?.description}</p>
        <div className="broken-layout">
          <aside className="broken-nav">
            <div className="dead-link">home</div>
            <div className="dead-link">about</div>
            <div className="dead-link">login</div>
            <button
              type="button"
              className={`dead-link highlight admin-link ${adminOpen ? 'open' : ''}`}
              onClick={() => tryOpenAdmin('/admin')}
            >
              /admin
            </button>
          </aside>
          <div className="broken-main">
            {!adminOpen ? (
              <div className="admin-gate">
                <p className="system-line">Public mirror only. Residual DOM is hollow.</p>
                <p className="muted">
                  Open the hidden <code>/admin</code> path — click the dead link or type it in the
                  address bar — then archive the crumbs.
                </p>
                {pathError && <p className="path-error">{pathError}</p>}
                <div className="stuck-loader" aria-hidden>
                  <div className="stuck-loader-bar" />
                  <span>loading… 47%</span>
                </div>
              </div>
            ) : (
              <>
                <p className="system-line admin-unlocked">/admin — residual access granted</p>
                {clues.map((clue) => {
                  const found = discovered.includes(clue.id)
                  return (
                    <article
                      key={clue.id}
                      className={`clue-block ${found ? 'found' : ''}`}
                      onClick={() => discoverClue(clue.id)}
                    >
                      <header>
                        <strong>{clue.title}</strong>
                        <em>{String(clue.payload.status ?? 'OK')}</em>
                      </header>
                      <pre>{clue.body}</pre>
                      <footer>{found ? 'Filed in notebook' : 'Click to archive clue'}</footer>
                    </article>
                  )
                })}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
