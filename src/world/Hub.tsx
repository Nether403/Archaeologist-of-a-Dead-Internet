import { Text, Billboard } from '@react-three/drei'
import type { LocationId } from '../gen/schemas'
import { useGameStore } from '../state/store'

const PORTAL_LAYOUT: Array<{
  id: LocationId
  position: [number, number, number]
  color: string
}> = [
  { id: 'site_a', position: [-6, 1.2, -4], color: '#3d6b5a' },
  { id: 'site_b', position: [-3, 1.2, -6], color: '#4a6a7a' },
  { id: 'chatroom', position: [0, 1.2, -7], color: '#6a5a3d' },
  { id: 'profiles', position: [3, 1.2, -6], color: '#5a6a4a' },
  { id: 'game', position: [6, 1.2, -4], color: '#6a4a4a' },
  { id: 'ai_terminal', position: [0, 1.2, 4], color: '#2f5f4f' },
]

export function HubScene() {
  const world = useGameStore((s) => s.world)
  const setLocation = useGameStore((s) => s.setLocation)
  const visited = useGameStore((s) => s.visitedLocations)

  if (!world) return null

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#0c1214" roughness={0.95} metalness={0.05} />
      </mesh>

      {/* corridor ribs */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={i} position={[-12 + i * 3.2, 2.2, -2]}>
          <boxGeometry args={[0.2, 4.2, 8]} />
          <meshStandardMaterial color="#152022" roughness={0.8} />
        </mesh>
      ))}

      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.6, 0.6, 0.05, 24]} />
        <meshStandardMaterial
          color="#7cffc4"
          emissive="#245c45"
          emissiveIntensity={0.8}
        />
      </mesh>

      <Text
        position={[0, 3.2, 0]}
        fontSize={0.45}
        color="#9fd6c0"
        anchorX="center"
        anchorY="middle"
      >
        BACKBONE // DEAD LINK
      </Text>

      {PORTAL_LAYOUT.map((portal) => {
        const loc = world.locations.find((l) => l.id === portal.id)
        const seen = visited.includes(portal.id)
        return (
          <group key={portal.id} position={portal.position}>
            <mesh
              onClick={(e) => {
                e.stopPropagation()
                setLocation(portal.id)
              }}
              onPointerOver={() => {
                document.body.style.cursor = 'pointer'
              }}
              onPointerOut={() => {
                document.body.style.cursor = 'default'
              }}
            >
              <boxGeometry args={[1.6, 2.4, 0.25]} />
              <meshStandardMaterial
                color={portal.color}
                emissive={seen ? '#1a4030' : '#0a1814'}
                emissiveIntensity={seen ? 0.6 : 0.25}
                roughness={0.55}
              />
            </mesh>
            <Billboard position={[0, 1.6, 0.2]}>
              <Text fontSize={0.18} color="#d7efe4" anchorX="center">
                {loc?.portalLabel ?? portal.id}
              </Text>
            </Billboard>
          </group>
        )
      })}
    </group>
  )
}
