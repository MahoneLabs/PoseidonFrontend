import { useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollUniformRef } from '../state/useLandingStore'
import { lerp, smoothstep } from '../lib/easing'

interface CameraRigProps {
  reducedMotion: boolean
}

/**
 * Scrubbed camera choreography driven by `scrollUniformRef.heroProgress` (0..1):
 * - At 0: low cinematic horizon angle looking across the Gulf of Guinea ocean
 * - As user scrolls to 1: camera ascends and tilts into a high top-down nautical chart view
 * - Subtle pointer parallax on desktop (disabled under reduced-motion)
 */
export function CameraRig({ reducedMotion }: CameraRigProps) {
  const { camera } = useThree()
  const lookTarget = useRef(new THREE.Vector3(1.5, 1.2, -6))

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const damp = 1 - Math.exp(-6.5 * dt)

    const p = smoothstep(0, 1, scrollUniformRef.heroProgress)
    const cta = scrollUniformRef.ctaProgress
    const px = reducedMotion ? 0 : scrollUniformRef.pointerX
    const py = reducedMotion ? 0 : scrollUniformRef.pointerY

    let targetX: number
    let targetY: number
    let targetZ: number
    let lookX: number
    let lookY: number
    let lookZ: number

    if (cta > 0.05) {
      // Calm low horizon angle for the CTA ocean echo
      targetX = px * 0.8
      targetY = 5.4 + py * 0.3
      targetZ = 24
      lookX = 0
      lookY = 1.6
      lookZ = -12
    } else {
      targetX = lerp(px * 1.4, 0, p)
      targetY = lerp(5.8 + py * 0.45, 38.0, p)
      targetZ = lerp(24.5, 4.5, p)

      lookX = lerp(1.5 + px * 0.6, 0, p)
      lookY = lerp(1.2, 0, p)
      lookZ = lerp(-6.5, -8.0, p)
    }

    camera.position.x = lerp(camera.position.x, targetX, damp)
    camera.position.y = lerp(camera.position.y, targetY, damp)
    camera.position.z = lerp(camera.position.z, targetZ, damp)

    lookTarget.current.x = lerp(lookTarget.current.x, lookX, damp)
    lookTarget.current.y = lerp(lookTarget.current.y, lookY, damp)
    lookTarget.current.z = lerp(lookTarget.current.z, lookZ, damp)

    camera.lookAt(lookTarget.current)
  })

  return null
}
