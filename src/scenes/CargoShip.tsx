import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { getCssTokenColor, sampleOceanWave } from './waveMath'
import { scrollUniformRef } from '../state/useLandingStore'
import { Wake } from './Wake'
import { EVENT_STYLES, type EventType } from '../lib/eventStyles'

export interface ShipConfig {
  id: string
  mmsi: string
  name: string
  speedKn: number
  baseX: number
  baseZ: number
  heading: number
  speedWorld: number
  curveAmp: number
  scale: number
  goesDark?: boolean
  markerType: EventType
}

export const HERO_SHIPS: ShipConfig[] = [
  {
    id: 'ship-1',
    mmsi: '657204810',
    name: 'MV LAGOS TRADER',
    speedKn: 11.4,
    baseX: 3.5,
    baseZ: -4.5,
    heading: -0.22,
    speedWorld: 0.42,
    curveAmp: 1.4,
    scale: 1.08,
    goesDark: true,
    markerType: 'ais_gap',
  },
  {
    id: 'ship-2',
    mmsi: '657819204',
    name: 'MT BONNY CREST',
    speedKn: 9.8,
    baseX: -11.5,
    baseZ: -13.0,
    heading: 0.14,
    speedWorld: 0.34,
    curveAmp: 1.1,
    scale: 0.94,
    markerType: 'loitering',
  },
  {
    id: 'ship-3',
    mmsi: '636091422',
    name: 'MV ESCRAVOS STAR',
    speedKn: 13.1,
    baseX: 15.0,
    baseZ: -18.5,
    heading: -0.35,
    speedWorld: 0.48,
    curveAmp: 1.8,
    scale: 0.88,
    markerType: 'encounter',
  },
  {
    id: 'ship-4',
    mmsi: '657441098',
    name: 'FV LEKKI HARVEST',
    speedKn: 6.2,
    baseX: -5.0,
    baseZ: -25.0,
    heading: 0.08,
    speedWorld: 0.26,
    curveAmp: 0.9,
    scale: 0.82,
    markerType: 'inshore_fishing',
  },
]

interface CargoShipProps {
  config: ShipConfig
  reducedMotion: boolean
  isDarkPhase: boolean
  onPositionUpdate?: (id: string, pos: THREE.Vector3) => void
}

/**
 * Procedural low-poly cargo vessel with instanced shipping containers,
 * wave-synced buoyancy/pitch/roll, wake ribbon, and smooth scroll-driven
 * morph into a top-down chart marker.
 */
export function CargoShip({
  config,
  reducedMotion,
  isDarkPhase,
  onPositionUpdate,
}: CargoShipProps) {
  const groupRef = useRef<THREE.Group | null>(null)
  const hullGroupRef = useRef<THREE.Group | null>(null)
  const markerRef = useRef<THREE.Mesh | null>(null)
  const containersRef = useRef<THREE.InstancedMesh | null>(null)
  const timeRef = useRef(0)
  const posVec = useMemo(() => new THREE.Vector3(), [])

  const palette = useMemo(
    () => ({
      hull: new THREE.Color(getCssTokenColor('--navy-900', 'rgb(6,40,92)')),
      deck: new THREE.Color(getCssTokenColor('--ink-600', 'rgb(74,91,120)')),
      bridge: new THREE.Color(getCssTokenColor('--blue-100', 'rgb(232,241,252)')),
      trim: new THREE.Color(getCssTokenColor('--blue-500', 'rgb(30,144,255)')),
      marker: new THREE.Color(EVENT_STYLES[config.markerType].colour),
    }),
    [config.markerType]
  )

  // 18 instanced containers arranged in 3 rows x 2 columns x 2-3 tiers
  const containerCount = 18
  useEffect(() => {
    const mesh = containersRef.current
    if (!mesh) return

    const dummy = new THREE.Object3D()
    const colorChoices = [
      new THREE.Color(getCssTokenColor('--blue-600', 'rgb(20,112,214)')),
      new THREE.Color(getCssTokenColor('--navy-700', 'rgb(11,61,145)')),
      new THREE.Color(getCssTokenColor('--blue-300', 'rgb(140,196,255)')),
      new THREE.Color(getCssTokenColor('--ink-500', 'rgb(107,122,148)')),
    ]

    let idx = 0
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        for (let tier = 0; tier < 3; tier++) {
          if (idx >= containerCount) break
          dummy.position.set(
            (col - 0.5) * 0.44,
            0.46 + tier * 0.28,
            -0.55 + row * 0.98
          )
          dummy.scale.set(0.38, 0.25, 0.86)
          dummy.updateMatrix()
          mesh.setMatrixAt(idx, dummy.matrix)
          mesh.setColorAt(idx, colorChoices[(idx + row * 2) % colorChoices.length])
          idx++
        }
      }
    }
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [])

  useFrame((_, delta) => {
    const group = groupRef.current
    if (!group) return

    const dt = Math.min(delta, 0.05)
    timeRef.current += dt * (reducedMotion ? 0.18 : 0.85)
    const t = timeRef.current

    // Gentle curved sailing path that loops subtly within viewport
    const travel = reducedMotion ? 0 : ((t * config.speedWorld) % 18) - 6
    const x = config.baseX + Math.sin(config.heading) * travel + Math.sin(t * 0.16) * config.curveAmp
    const z = config.baseZ - Math.cos(config.heading) * travel * 0.55

    const wave = sampleOceanWave(x, z, t)
    const hp = scrollUniformRef.heroProgress
    const waveWeight = Math.max(0.15, 1 - hp * 0.85)

    group.position.set(
      x + scrollUniformRef.pointerX * 0.35,
      wave.height * waveWeight + 0.12,
      z
    )
    group.rotation.set(
      wave.pitch * waveWeight,
      config.heading + Math.cos(t * 0.16) * 0.05,
      wave.roll * waveWeight
    )

    // Morph 3D ship into flat chart marker as camera rises to top-down view
    if (hullGroupRef.current && markerRef.current) {
      const shipScale = config.scale * Math.max(0.001, 1 - Math.max(0, (hp - 0.38) / 0.42))
      hullGroupRef.current.scale.setScalar(shipScale)
      hullGroupRef.current.visible = shipScale > 0.02

      const markerOpacity = Math.min(1, Math.max(0, (hp - 0.42) / 0.32)) * (1 - Math.max(0, (hp - 0.78) / 0.22))
      markerRef.current.visible = markerOpacity > 0.02
      const mat = markerRef.current.material as THREE.MeshBasicMaterial
      mat.opacity = markerOpacity
    }

    if (onPositionUpdate) {
      posVec.copy(group.position)
      onPositionUpdate(config.id, posVec)
    }
  })

  const dimFactor = config.goesDark && isDarkPhase ? 0.42 : 1

  return (
    <group ref={groupRef}>
      <group ref={hullGroupRef} scale={config.scale}>
        {/* Main hull */}
        <mesh position={[0, 0.15, 0.2]} castShadow>
          <boxGeometry args={[1.15, 0.45, 4.4]} />
          <meshStandardMaterial
            color={palette.hull}
            roughness={0.65}
            metalness={0.18}
            transparent={dimFactor < 1}
            opacity={dimFactor}
          />
        </mesh>

        {/* Tapered bow */}
        <mesh position={[0, 0.16, -2.35]} rotation={[0, Math.PI / 4, 0]}>
          <cylinderGeometry args={[0.1, 0.82, 0.46, 4]} />
          <meshStandardMaterial
            color={palette.hull}
            roughness={0.65}
            metalness={0.18}
            transparent={dimFactor < 1}
            opacity={dimFactor}
          />
        </mesh>

        {/* Deck plate */}
        <mesh position={[0, 0.39, 0.15]}>
          <boxGeometry args={[1.08, 0.05, 4.2]} />
          <meshStandardMaterial color={palette.deck} roughness={0.8} />
        </mesh>

        {/* Stern bridge superstructure */}
        <mesh position={[0, 0.82, 1.85]}>
          <boxGeometry args={[0.92, 0.86, 0.72]} />
          <meshStandardMaterial
            color={palette.bridge}
            roughness={0.45}
            transparent={dimFactor < 1}
            opacity={dimFactor}
          />
        </mesh>

        {/* Bridge navigation window band */}
        <mesh position={[0, 1.06, 1.52]}>
          <boxGeometry args={[0.84, 0.16, 0.12]} />
          <meshStandardMaterial color={palette.hull} roughness={0.2} metalness={0.6} />
        </mesh>

        {/* Radar mast */}
        <mesh position={[0, 1.48, 1.85]}>
          <cylinderGeometry args={[0.03, 0.04, 0.52, 6]} />
          <meshStandardMaterial color={palette.trim} emissive={palette.trim} emissiveIntensity={dimFactor < 1 ? 0.05 : 0.4} />
        </mesh>

        {/* Instanced shipping containers */}
        <instancedMesh
          ref={containersRef}
          args={[undefined, undefined, containerCount]}
          frustumCulled={false}
        >
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial
            roughness={0.55}
            metalness={0.15}
            transparent={dimFactor < 1}
            opacity={dimFactor}
          />
        </instancedMesh>

        {/* Fading wake ribbon trailing stern */}
        <Wake dimmed={dimFactor < 1} />
      </group>

      {/* Top-down chart marker that emerges as camera ascends */}
      <mesh ref={markerRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.25, 0]} visible={false}>
        <ringGeometry args={[0.55, 1.15, 24]} />
        <meshBasicMaterial color={palette.marker} transparent opacity={0} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}
