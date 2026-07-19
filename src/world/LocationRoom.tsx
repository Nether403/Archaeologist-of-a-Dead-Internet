import { Text } from '@react-three/drei'
import type { LocationId } from '../gen/schemas'
import { useGameStore } from '../state/store'

const ROOM_COLORS: Record<Exclude<LocationId, 'hub'>, string> = {
  site_a: '#143028',
  site_b: '#142430',
  chatroom: '#2a2414',
  profiles: '#1e2818',
  game: '#281818',
  ai_terminal: '#102820',
}

export function LocationRoom({ locationId }: { locationId: Exclude<LocationId, 'hub'> }) {
  const world = useGameStore((s) => s.world)
  const setLocation = useGameStore((s) => s.setLocation)
  const openOverlay = useGameStore((s) => s.openOverlay)
  const loc = world?.locations.find((l) => l.id === locationId)

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial color="#090e10" />
      </mesh>
      <mesh position={[0, 1.5, -4]}>
        <boxGeometry args={[10, 3.2, 0.3]} />
        <meshStandardMaterial color={ROOM_COLORS[locationId]} />
      </mesh>

      {/* diegetic screen */}
      <mesh
        position={[0, 1.6, -3.7]}
        onClick={(e) => {
          e.stopPropagation()
          openOverlay(locationId)
        }}
        onPointerOver={() => {
          document.body.style.cursor = 'pointer'
        }}
        onPointerOut={() => {
          document.body.style.cursor = 'default'
        }}
      >
        <planeGeometry args={[5.2, 2.6]} />
        <meshStandardMaterial
          color="#0b1a16"
          emissive="#245c45"
          emissiveIntensity={0.55}
        />
      </mesh>

      <Text position={[0, 3.3, -3.5]} fontSize={0.28} color="#b8e0ce" anchorX="center">
        {loc?.name ?? locationId}
      </Text>
      <Text position={[0, 0.5, -3.5]} fontSize={0.16} color="#7fa894" anchorX="center" maxWidth={5}>
        Click the screen to jack in · [Esc] returns to hub
      </Text>

      <mesh
        position={[-5.5, 1, 2]}
        onClick={(e) => {
          e.stopPropagation()
          setLocation('hub')
        }}
      >
        <boxGeometry args={[1.2, 2, 0.2]} />
        <meshStandardMaterial color="#2a3a34" emissive="#163028" emissiveIntensity={0.4} />
      </mesh>
      <Text position={[-5.5, 2.3, 2]} fontSize={0.16} color="#9fd6c0" anchorX="center">
        ← Hub
      </Text>
    </group>
  )
}
