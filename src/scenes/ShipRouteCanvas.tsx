import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useLandingStore } from '../state/useLandingStore'
import { getCssTokenColor } from './waveMath'

interface ShipRouteCanvasProps {
  /** Active stage index 0..(totalStages - 1) */
  activeStage: number
  totalStages: number
  /** Optional callback when the cruising ship reaches a new waypoint */
  onStageReach?: (stageIndex: number) => void
}

const WATER_RIBBON_VERTEX = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying float vWave;

  void main() {
    vUv = uv;
    vec3 pos = position;

    // Gentle living water swell along the ribbon
    float swell =
      sin(uv.x * 26.0 - uTime * 2.4) * 0.08 +
      cos(uv.x * 14.0 + uv.y * 5.0 - uTime * 1.6) * 0.05;
    pos.y += swell;
    vWave = swell;

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`

const WATER_RIBBON_FRAGMENT = /* glsl */ `
  uniform float uTime;
  uniform float uShipT;
  uniform vec3 uDeepWater;
  uniform vec3 uMidWater;
  uniform vec3 uLightWater;
  uniform vec3 uFoamColor;

  varying vec2 vUv;
  varying float vWave;

  void main() {
    // Soft feathered edges across ribbon width (vUv.y = 0..1)
    float edgeDist = abs(vUv.y - 0.5) * 2.0;
    float edgeAlpha = 1.0 - smoothstep(0.68, 1.0, edgeDist);

    // Animated flowing water current streaks
    float ripple1 = sin(vUv.x * 58.0 - uTime * 3.1 + vUv.y * 8.0) * 0.5 + 0.5;
    float ripple2 = sin(vUv.x * 32.0 - uTime * 1.9 - vUv.y * 6.0) * 0.5 + 0.5;
    float waterPattern = ripple1 * 0.6 + ripple2 * 0.4;

    bool behindShip = vUv.x <= uShipT;

    vec3 col;
    float alpha = edgeAlpha;

    if (behindShip) {
      // Rich flowing ocean water behind the ship
      col = mix(uDeepWater, uMidWater, waterPattern);
      col = mix(col, uLightWater, smoothstep(0.65, 0.98, waterPattern) * 0.65);

      // White foaming wake immediately trailing behind the cargo ship's stern
      float distBehind = uShipT - vUv.x;
      float wakeLen = smoothstep(0.12, 0.0, distBehind);
      float wakeSpread = 1.0 - smoothstep(0.0, 0.65, edgeDist);
      float wakeNoise = sin(vUv.x * 120.0 - uTime * 6.0) * 0.3 + 0.7;
      float wakeFoam = wakeLen * wakeSpread * wakeNoise * 0.85;
      col = mix(col, uFoamColor, wakeFoam);
      alpha *= 0.94;
    } else {
      // Lighter translucent rippling water current ahead of the ship (subtle dashed wave crests)
      float dash = smoothstep(0.32, 0.55, sin(vUv.x * 95.0 - uTime * 1.4) * 0.5 + 0.5);
      col = mix(uMidWater, uLightWater, waterPattern * 0.75 + 0.25);
      alpha *= (0.28 + dash * 0.42);
    }

    gl_FragColor = vec4(col, alpha);
  }
`

/**
 * Builds a flat ribbon BufferGeometry following a 3D CatmullRomCurve3 so it can
 * be shaded as a full-bleed flowing ocean-water stream.
 */
function createWaterRibbonGeometry(
  curve: THREE.CatmullRomCurve3,
  lengthSegments: number,
  ribbonWidth: number
): THREE.BufferGeometry {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const up = new THREE.Vector3(0, 1, 0)
  const side = new THREE.Vector3()

  for (let i = 0; i <= lengthSegments; i++) {
    const t = i / lengthSegments
    const pt = curve.getPointAt(t)
    const tan = curve.getTangentAt(t).normalize()
    side.crossVectors(up, tan).normalize().multiplyScalar(ribbonWidth * 0.5)

    // Left bank vertex
    positions.push(pt.x - side.x, pt.y, pt.z - side.z)
    uvs.push(t, 0)

    // Right bank vertex
    positions.push(pt.x + side.x, pt.y, pt.z + side.z)
    uvs.push(t, 1)

    if (i < lengthSegments) {
      const base = i * 2
      indices.push(base, base + 1, base + 2)
      indices.push(base + 1, base + 3, base + 2)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

/**
 * Full-bleed Three.js 3D flowing ocean-water route with an autonomously sailing cargo ship:
 * - Dynamically spans 100% edge-to-edge across any viewport width
 * - Custom GLSL water shader with flowing currents and white foam wake behind the ship
 * - 3D cargo ship cruises continuously on its own and jumps cleanly when a stage is clicked
 */
export default function ShipRouteCanvas({
  activeStage,
  totalStages,
}: ShipRouteCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const jumpRequestRef = useRef<number | null>(null)
  const prevStageRef = useRef(activeStage)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)

  // If the user explicitly clicks a stage tab, nudge the ship smoothly toward that waypoint
  useEffect(() => {
    if (prevStageRef.current !== activeStage) {
      prevStageRef.current = activeStage
      const denom = Math.max(1, totalStages - 1)
      jumpRequestRef.current = 0.14 + (activeStage / denom) * 0.72
    }
  }, [activeStage, totalStages])

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    })
    const dpr = Math.min(window.devicePixelRatio || 1, 1.75)
    renderer.setPixelRatio(dpr)
    renderer.domElement.style.display = 'block'
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(34, 1, 0.5, 160)
    camera.position.set(0, 7.6, 16.5)
    camera.lookAt(0, -0.2, 0)

    scene.add(new THREE.AmbientLight(0xffffff, 1.15))
    const dirLight = new THREE.DirectionalLight(0xffffff, 1.1)
    dirLight.position.set(8, 16, 10)
    scene.add(dirLight)

    const blue500 = new THREE.Color(getCssTokenColor('--blue-500', 'rgb(30,144,255)'))
    const blue600 = new THREE.Color(getCssTokenColor('--blue-600', 'rgb(20,112,214)'))
    const blue300 = new THREE.Color(getCssTokenColor('--blue-300', 'rgb(140,196,255)'))
    const navy900 = new THREE.Color(getCssTokenColor('--navy-900', 'rgb(6,40,92)'))
    const navy700 = new THREE.Color(getCssTokenColor('--navy-700', 'rgb(11,61,145)'))
    const white = new THREE.Color(getCssTokenColor('--white', 'rgb(255,255,255)'))

    const waterUniforms = {
      uTime: { value: 0 },
      uShipT: { value: 0.25 },
      uDeepWater: { value: navy700.clone() },
      uMidWater: { value: blue500.clone() },
      uLightWater: { value: blue300.clone() },
      uFoamColor: { value: white.clone() },
    }

    const waterMaterial = new THREE.ShaderMaterial({
      vertexShader: WATER_RIBBON_VERTEX,
      fragmentShader: WATER_RIBBON_FRAGMENT,
      uniforms: waterUniforms,
      transparent: true,
      side: THREE.DoubleSide,
      depthWrite: false,
    })

    let routeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-24, 0, 0.8),
      new THREE.Vector3(24, 0, -0.8),
    ])
    let ribbonMesh: THREE.Mesh | null = null

    // 3D Waypoint beacon pins
    const pinGroups: { group: THREE.Group; head: THREE.Mesh; ring: THREE.Mesh; t: number }[] = []
    const stemGeo = new THREE.CylinderGeometry(0.045, 0.045, 1.3, 8)
    const headGeo = new THREE.SphereGeometry(0.28, 20, 20)
    const ringGeo = new THREE.RingGeometry(0.42, 0.56, 28)

    for (let i = 0; i < totalStages; i++) {
      const t = 0.14 + (i / Math.max(1, totalStages - 1)) * 0.72
      const pinGroup = new THREE.Group()

      const stem = new THREE.Mesh(
        stemGeo,
        new THREE.MeshStandardMaterial({ color: navy700, roughness: 0.5 })
      )
      stem.position.y = 0.65
      pinGroup.add(stem)

      const head = new THREE.Mesh(
        headGeo,
        new THREE.MeshStandardMaterial({ color: blue300, roughness: 0.3, metalness: 0.1 })
      )
      head.position.y = 1.38
      pinGroup.add(head)

      const ring = new THREE.Mesh(
        ringGeo,
        new THREE.MeshBasicMaterial({
          color: blue500,
          transparent: true,
          opacity: 0.38,
          side: THREE.DoubleSide,
        })
      )
      ring.rotation.x = -Math.PI / 2
      ring.position.y = 0.04
      pinGroup.add(ring)

      scene.add(pinGroup)
      pinGroups.push({ group: pinGroup, head, ring, t })
    }

    // 3D Miniature Cargo Ship
    const shipGroup = new THREE.Group()

    const hull = new THREE.Mesh(
      new THREE.BoxGeometry(1.85, 0.38, 0.72),
      new THREE.MeshStandardMaterial({ color: navy900, roughness: 0.5, metalness: 0.15 })
    )
    hull.position.set(0, 0.25, 0)
    shipGroup.add(hull)

    const bow = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.51, 0.38, 4),
      new THREE.MeshStandardMaterial({ color: navy900, roughness: 0.5, metalness: 0.15 })
    )
    bow.position.set(1.12, 0.25, 0)
    bow.rotation.y = Math.PI / 4
    shipGroup.add(bow)

    const bridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.54, 0.56),
      new THREE.MeshStandardMaterial({ color: white, roughness: 0.35 })
    )
    bridge.position.set(-0.66, 0.64, 0)
    shipGroup.add(bridge)

    const windows = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.1, 0.5),
      new THREE.MeshStandardMaterial({ color: navy900, roughness: 0.2 })
    )
    windows.position.set(-0.46, 0.76, 0)
    shipGroup.add(windows)

    const containerSpecs: { x: number; y: number; z: number; col: THREE.Color }[] = [
      { x: -0.08, y: 0.56, z: -0.15, col: blue600 },
      { x: -0.08, y: 0.56, z: 0.15, col: blue300 },
      { x: 0.46, y: 0.56, z: -0.15, col: navy700 },
      { x: 0.46, y: 0.56, z: 0.15, col: blue500 },
      { x: 0.19, y: 0.79, z: 0, col: blue500 },
    ]
    const containerGeo = new THREE.BoxGeometry(0.48, 0.21, 0.25)
    for (const c of containerSpecs) {
      const box = new THREE.Mesh(
        containerGeo,
        new THREE.MeshStandardMaterial({ color: c.col, roughness: 0.45 })
      )
      box.position.set(c.x, c.y, c.z)
      shipGroup.add(box)
    }

    scene.add(shipGroup)

    // Rebuild the ocean water curve to span 100% edge-to-edge on any screen width
    const buildFullWidthRoute = () => {
      const rect = container.getBoundingClientRect()
      const w = Math.max(1, rect.width)
      const h = Math.max(1, rect.height)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()

      // Exact visible frustum half-width at z = 0, padded 14% beyond both screen edges
      const camDist = camera.position.length()
      const vFovRad = THREE.MathUtils.degToRad(camera.fov)
      const visibleHeight = 2 * Math.tan(vFovRad / 2) * camDist
      const halfSpan = (visibleHeight * camera.aspect) * 0.5 * 1.14

      const pts = [
        new THREE.Vector3(-halfSpan, 0, 0.85),
        new THREE.Vector3(-halfSpan * 0.62, 0, -0.75),
        new THREE.Vector3(-halfSpan * 0.22, 0, 1.15),
        new THREE.Vector3(halfSpan * 0.22, 0, -1.05),
        new THREE.Vector3(halfSpan * 0.62, 0, 0.9),
        new THREE.Vector3(halfSpan, 0, -0.55),
      ]
      routeCurve = new THREE.CatmullRomCurve3(pts)

      if (ribbonMesh) {
        scene.remove(ribbonMesh)
        ribbonMesh.geometry.dispose()
      }
      const ribbonGeo = createWaterRibbonGeometry(routeCurve, 160, 1.65)
      ribbonMesh = new THREE.Mesh(ribbonGeo, waterMaterial)
      ribbonMesh.position.y = 0.04
      scene.add(ribbonMesh)

      for (const pin of pinGroups) {
        const pt = routeCurve.getPointAt(pin.t)
        pin.group.position.set(pt.x, 0, pt.z)
      }
    }

    buildFullWidthRoute()
    window.addEventListener('resize', buildFullWidthRoute, { passive: true })

    let isVisible = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry?.isIntersecting ?? true
      },
      { threshold: 0.02 }
    )
    observer.observe(container)

    let shipT = 0.14
    let rafId = 0
    let lastTime = performance.now()
    const startTime = lastTime

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      if (!isVisible) return

      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now
      const elapsed = (now - startTime) / 1000

      if (!reducedMotion) {
        waterUniforms.uTime.value = elapsed

        if (jumpRequestRef.current !== null) {
          // Smoothly glide toward clicked waypoint, then resume autonomous sailing
          const diff = jumpRequestRef.current - shipT
          shipT += diff * 0.08
          if (Math.abs(diff) < 0.008) {
            jumpRequestRef.current = null
          }
        } else {
          // Autonomous continuous sailing across the full-width ocean ribbon
          shipT += dt * 0.048
          if (shipT > 1.0) shipT = 0.0
        }
      } else {
        const denom = Math.max(1, totalStages - 1)
        shipT = 0.14 + (prevStageRef.current / denom) * 0.72
      }

      waterUniforms.uShipT.value = shipT

      // Update ship position, heading tangent, and gentle wave bobbing
      const clampedT = Math.min(0.999, Math.max(0.001, shipT))
      const shipPos = routeCurve.getPointAt(clampedT)
      const shipTan = routeCurve.getTangentAt(clampedT)
      shipGroup.position.set(
        shipPos.x,
        reducedMotion ? 0.08 : Math.sin(elapsed * 2.4) * 0.06 + 0.09,
        shipPos.z
      )
      shipGroup.rotation.y = -Math.atan2(shipTan.z, shipTan.x)
      shipGroup.rotation.z = reducedMotion ? 0 : Math.sin(elapsed * 1.9) * 0.04

      // Highlight reached vs upcoming waypoint beacons
      for (let i = 0; i < pinGroups.length; i++) {
        const pin = pinGroups[i]
        const reached = pin.t <= shipT + 0.02
        const headMat = pin.head.material as THREE.MeshStandardMaterial
        headMat.color.copy(reached ? blue600 : blue300)
        const pulse = reached && !reducedMotion ? 1 + Math.sin(elapsed * 2.4 + i) * 0.16 : 1
        pin.ring.scale.setScalar(pulse)
      }

      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', buildFullWidthRoute)
      if (ribbonMesh) ribbonMesh.geometry.dispose()
      waterMaterial.dispose()
      stemGeo.dispose()
      headGeo.dispose()
      ringGeo.dispose()
      containerGeo.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [reducedMotion, totalStages])

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none h-[165px] w-full sm:h-[220px] lg:h-[260px]"
    />
  )
}
