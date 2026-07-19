import { TitleScreen } from './ui/TitleScreen'
import { EndingScreen } from './ui/EndingScreen'
import { HUD } from './ui/HUD'
import { Notebook } from './ui/Notebook'
import { Caseboard } from './ui/Caseboard'
import { OverlayHost } from './ui/OverlayHost'
import { WorldCanvas } from './world/WorldCanvas'
import { useGameStore } from './state/store'

export default function App() {
  const screen = useGameStore((s) => s.screen)

  if (screen === 'title') return <TitleScreen />
  if (screen === 'ending') return <EndingScreen />

  return (
    <div className="game-root">
      <WorldCanvas />
      <HUD />
      <OverlayHost />
      <Notebook />
      <Caseboard />
    </div>
  )
}
