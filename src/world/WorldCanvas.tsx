import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { HubScene } from './Hub'
import { LocationRoom } from './LocationRoom'
import { useGameStore } from '../state/store'
import { useEffect } from 'react'

export function WorldCanvas() {
  const location = useGameStore((s) => s.location)
  const openOverlay = useGameStore((s) => s.openOverlay)
  const setLocation = useGameStore((s) => s.setLocation)
  const activeOverlay = useGameStore((s) => s.activeOverlay)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeOverlay) openOverlay(null)
        else if (location !== 'hub') setLocation('hub')
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [activeOverlay, location, openOverlay, setLocation])

  return (
    <div className="world-canvas">
      <Canvas camera={{ position: [0, 3.2, 8], fov: 55 }} dpr={[1, 1.5]}>
        <color attach="background" args={['#070b0d']} />
        <fog attach="fog" args={['#070b0d', 8, 28]} />
        <ambientLight intensity={0.35} />
        <directionalLight position={[4, 8, 2]} intensity={0.7} color="#cfe7dc" />
        <pointLight position={[0, 3, 0]} intensity={1.1} color="#5cffb0" distance={18} />
        {location === 'hub' ? (
          <HubScene />
        ) : (
          <LocationRoom locationId={location} />
        )}
        <OrbitControls
          enablePan={false}
          minPolarAngle={Math.PI / 4}
          maxPolarAngle={Math.PI / 2.1}
          minDistance={4}
          maxDistance={14}
        />
      </Canvas>
    </div>
  )
}
