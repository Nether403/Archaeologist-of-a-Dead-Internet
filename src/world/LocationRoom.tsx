import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import type { Group, Mesh } from 'three'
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

function StuckLoadingBar() {
  const bar = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (!bar.current) return
    // Stuck near 47%, with a tiny jitter
    const t = clock.elapsedTime
    const w = 1.8 + Math.sin(t * 0.4) * 0.04
    bar.current.scale.x = w
  })
  return (
    <group position={[0, 0.15, -3.55]}>
      <mesh position={[0, 0, 0]}>
        <planeGeometry args={[2.4, 0.12]} />
        <meshStandardMaterial color="#0a1210" />
      </mesh>
      <mesh ref={bar} position={[-0.3, 0, 0.01]}>
        <planeGeometry args={[1, 0.08]} />
        <meshStandardMaterial color="#7cffc4" emissive="#245c45" emissiveIntensity={0.6} />
      </mesh>
    </group>
  )
}

function GhostCursor() {
  const ref = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    if (!ref.current) return
    const t = clock.elapsedTime
    ref.current.position.x = Math.sin(t * 0.7) * 1.2
    ref.current.position.y = 1.2 + Math.cos(t * 0.9) * 0.35
    ref.current.position.z = -2.8 + Math.sin(t * 0.5) * 0.2
  })
  return (
    <mesh ref={ref}>
      <coneGeometry args={[0.08, 0.22, 3]} />
      <meshStandardMaterial
        color="#c9e8d8"
        emissive="#7cffc4"
        emissiveIntensity={0.8}
        transparent
        opacity={0.55}
      />
    </mesh>
  )
}

function DualAvatars() {
  const a = useRef<Mesh>(null)
  const b = useRef<Mesh>(null)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (a.current) a.current.position.x = -0.55 + Math.sin(t * 0.6) * 0.08
    if (b.current) b.current.position.x = 0.55 + Math.cos(t * 0.75) * 0.08
  })
  return (
    <group position={[0, 1.8, -3.4]}>
      <mesh ref={a}>
        <circleGeometry args={[0.35, 16]} />
        <meshStandardMaterial color="#3a5a48" transparent opacity={0.7} />
      </mesh>
      <mesh ref={b}>
        <circleGeometry args={[0.35, 16]} />
        <meshStandardMaterial color="#5a3a38" transparent opacity={0.55} />
      </mesh>
    </group>
  )
}

function MissingFloor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[2.2, 0.02, 1.5]}>
      <planeGeometry args={[2.2, 2.2]} />
      <meshStandardMaterial color="#050808" wireframe />
    </mesh>
  )
}

function IncompleteBoxes() {
  return (
    <group position={[3.5, 0.6, -1]}>
      <mesh position={[0, 0, 0]}>
        <boxGeometry args={[0.8, 0.8, 0.8]} />
        <meshStandardMaterial color="#3a2828" wireframe />
      </mesh>
      <mesh position={[0.9, 0.2, 0.2]} rotation={[0.2, 0.4, 0]}>
        <boxGeometry args={[0.5, 0.5, 0.5]} />
        <meshStandardMaterial color="#4a3030" transparent opacity={0.4} />
      </mesh>
    </group>
  )
}

function AiShards() {
  const group = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (!group.current) return
    const t = clock.elapsedTime
    group.current.children.forEach((child, i) => {
      child.position.y = Math.sin(t * 2 + i) * 0.15
      const mat = (child as Mesh).material as { emissiveIntensity?: number }
      if (mat && 'emissiveIntensity' in mat) {
        mat.emissiveIntensity = 0.4 + (Math.sin(t * 8 + i) > 0.7 ? 0.8 : 0)
      }
    })
  })
  return (
    <group ref={group} position={[0, 1.6, -3.5]}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[(i - 2) * 0.55, (i % 2) * 0.3, 0.05]}>
          <planeGeometry args={[0.4, 0.55]} />
          <meshStandardMaterial
            color="#0b1a16"
            emissive="#7cffc4"
            emissiveIntensity={0.5}
            transparent
            opacity={0.85}
          />
        </mesh>
      ))}
    </group>
  )
}

function SkewedWall({ color }: { color: string }) {
  return (
    <mesh position={[0.4, 1.5, -4]} rotation={[0, 0, 0.08]}>
      <boxGeometry args={[10, 3.2, 0.3]} />
      <meshStandardMaterial color={color} />
    </mesh>
  )
}

export function LocationRoom({ locationId }: { locationId: Exclude<LocationId, 'hub'> }) {
  const world = useGameStore((s) => s.world)
  const setLocation = useGameStore((s) => s.setLocation)
  const openOverlay = useGameStore((s) => s.openOverlay)
  const loc = world?.locations.find((l) => l.id === locationId)
  const isSite = locationId === 'site_a' || locationId === 'site_b'

  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[16, 16]} />
        <meshStandardMaterial color="#090e10" />
      </mesh>

      {isSite ? (
        <SkewedWall color={ROOM_COLORS[locationId]} />
      ) : (
        <mesh position={[0, 1.5, -4]}>
          <boxGeometry args={[10, 3.2, 0.3]} />
          <meshStandardMaterial color={ROOM_COLORS[locationId]} />
        </mesh>
      )}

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

      {isSite && <StuckLoadingBar />}
      {locationId === 'chatroom' && <GhostCursor />}
      {locationId === 'profiles' && <DualAvatars />}
      {locationId === 'game' && (
        <>
          <MissingFloor />
          <IncompleteBoxes />
        </>
      )}
      {locationId === 'ai_terminal' && <AiShards />}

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
