import { useMemo } from 'react'
import * as THREE from 'three'
import { getCssTokenColor } from './waveMath'

interface WakeProps {
  dimmed?: boolean
}

const WAKE_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const WAKE_FRAGMENT = /* glsl */ `
  uniform vec3 uColor;
  uniform float uOpacity;
  varying vec2 vUv;

  void main() {
    // Taper into V-shaped wake behind the stern (vUv.y = 0 at stern, 1 at tail)
    float spread = mix(0.18, 0.48, vUv.y);
    float distCenter = abs(vUv.x - 0.5);
    float edge = 1.0 - smoothstep(spread * 0.45, spread, distCenter);
    float fadeTail = pow(1.0 - vUv.y, 1.7);
    float alpha = edge * fadeTail * uOpacity;
    gl_FragColor = vec4(uColor, alpha);
  }
`

/**
 * Translucent foam wake ribbon trailing behind a cargo ship.
 */
export function Wake({ dimmed = false }: WakeProps) {
  const uniforms = useMemo(
    () => ({
      uColor: { value: new THREE.Color(getCssTokenColor('--blue-300', 'rgb(140,196,255)')) },
      uOpacity: { value: dimmed ? 0.14 : 0.34 },
    }),
    [dimmed]
  )

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 5.8]}>
      <planeGeometry args={[2.6, 7.2, 1, 1]} />
      <shaderMaterial
        vertexShader={WAKE_VERTEX}
        fragmentShader={WAKE_FRAGMENT}
        uniforms={uniforms}
        transparent
        depthWrite={false}
      />
    </mesh>
  )
}
