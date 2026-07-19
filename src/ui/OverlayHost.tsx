import { useGameStore } from '../state/store'
import { DiegeticBrowser } from './DiegeticBrowser'
import { DiegeticChat } from './DiegeticChat'
import { DiegeticProfile } from './DiegeticProfile'
import { DiegeticGame } from './DiegeticGame'
import { DiegeticAI } from './DiegeticAI'

export function OverlayHost() {
  const activeOverlay = useGameStore((s) => s.activeOverlay)
  if (!activeOverlay || activeOverlay === 'hub') return null

  return (
    <div className="overlay-layer">
      {(activeOverlay === 'site_a' || activeOverlay === 'site_b') && (
        <DiegeticBrowser locationId={activeOverlay} />
      )}
      {activeOverlay === 'chatroom' && <DiegeticChat />}
      {activeOverlay === 'profiles' && <DiegeticProfile />}
      {activeOverlay === 'game' && <DiegeticGame />}
      {activeOverlay === 'ai_terminal' && <DiegeticAI />}
    </div>
  )
}
