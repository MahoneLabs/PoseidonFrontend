import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { scrollUniformRef } from '../state/useLandingStore'
import { getCssTokenColor } from './waveMath'

interface OceanProps {
  segments: number
  reducedMotion: boolean
}

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveScale;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vCrest;

  void main() {
    vec3 pos = position;
    // Plane lies in XZ after -PI/2 X rotation; use local x and -y as world x, z
    float wx = pos.x;
    float wz = -pos.y;

    float h = 0.0;
    float dHdX = 0.0;
    float dHdZ = 0.0;

    // 4 layered Gerstner-inspired waves matching waveMath.ts
    float p1 = (wx * 0.82 + wz * 0.57) * 0.14 + uTime * 0.58;
    h += sin(p1) * 0.42;
    dHdX += cos(p1) * 0.42 * 0.14 * 0.82;
    dHdZ += cos(p1) * 0.42 * 0.14 * 0.57;

    float p2 = (wx * -0.45 + wz * 0.89) * 0.22 + uTime * 0.72;
    h += sin(p2) * 0.26;
    dHdX += cos(p2) * 0.26 * 0.22 * -0.45;
    dHdZ += cos(p2) * 0.26 * 0.22 * 0.89;

    float p3 = (wx * 0.25 + wz * -0.96) * 0.34 + uTime * 0.94;
    h += sin(p3) * 0.16;
    dHdX += cos(p3) * 0.16 * 0.34 * 0.25;
    dHdZ += cos(p3) * 0.16 * 0.34 * -0.96;

    float p4 = (wx * -0.91 + wz * -0.41) * 0.52 + uTime * 1.18;
    h += sin(p4) * 0.09;
    dHdX += cos(p4) * 0.09 * 0.52 * -0.91;
    dHdZ += cos(p4) * 0.09 * 0.52 * -0.41;

    h *= uWaveScale;
    dHdX *= uWaveScale;
    dHdZ *= uWaveScale;

    pos.z += h;
    vCrest = clamp((h + 0.55) / 1.25, 0.0, 1.0);

    vec3 computedNormal = normalize(vec3(-dHdX, 1.0, -dHdZ));
    vNormal = computedNormal;

    vec4 worldPosition = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPosition.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPosition;
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uDeepColor;
  uniform vec3 uMidColor;
  uniform vec3 uAccentColor;
  uniform vec3 uCrestColor;
  uniform vec3 uLightBgColor;
  uniform float uTransition;
  uniform float uOpacity;
  uniform float uCtaEcho;

  varying vec3 vWorldPos;
  varying vec3 vNormal;
  varying float vCrest;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(cameraPosition - vWorldPos);

    // Fresnel term for realistic glancing ocean reflections
    float fresnel = pow(1.0 - max(dot(N, V), 0.0), 3.2);

    // Base deep-navy to blue-500 blend
    vec3 water = mix(uDeepColor, uMidColor, smoothstep(0.15, 0.85, vCrest));
    water = mix(water, uAccentColor, fresnel * 0.62);

    // Soft sun specular glint toward upper-right horizon
    vec3 sunDir = normalize(vec3(0.42, 0.32, -0.85));
    vec3 H = normalize(sunDir + V);
    float spec = pow(max(dot(N, H), 0.0), 96.0);
    water += uCrestColor * spec * 0.58 * (1.0 - uTransition * 0.8);

    // Subtle foam shimmer on steep wave crests
    float foam = smoothstep(0.76, 0.98, vCrest) * 0.22;
    water = mix(water, uCrestColor, foam * (1.0 - uTransition * 0.7));

    // Distance fog into horizon haze
    float dist = length(vWorldPos.xz - cameraPosition.xz * 0.3);
    float fogFactor = smoothstep(26.0, 105.0, dist);
    vec3 fogColor = mix(uDeepColor, uLightBgColor, uTransition);
    water = mix(water, fogColor, fogFactor * 0.88);

    // Scroll-driven transition: desaturate/brighten water into blue-50 chart surface
    vec3 chartSurface = mix(uLightBgColor, uCrestColor, 0.12);
    water = mix(water, chartSurface, smoothstep(0.25, 0.95, uTransition));

    // When echoing behind the dark navy-900 CTA section, restore calm deep navy mood
    if (uCtaEcho > 0.01) {
      vec3 ctaWater = mix(uDeepColor, uMidColor, vCrest * 0.55) + uAccentColor * fresnel * 0.25;
      water = mix(water, ctaWater, uCtaEcho);
    }

    gl_FragColor = vec4(water, uOpacity);
  }
`

export function Ocean({ segments, reducedMotion }: OceanProps) {
  const matRef = useRef<THREE.ShaderMaterial | null>(null)

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
      uWaveScale: { value: 1 },
      uDeepColor: { value: new THREE.Color(getCssTokenColor('--navy-900', 'rgb(6,40,92)')) },
      uMidColor: { value: new THREE.Color(getCssTokenColor('--navy-700', 'rgb(11,61,145)')) },
      uAccentColor: { value: new THREE.Color(getCssTokenColor('--blue-500', 'rgb(30,144,255)')) },
      uCrestColor: { value: new THREE.Color(getCssTokenColor('--blue-300', 'rgb(140,196,255)')) },
      uLightBgColor: { value: new THREE.Color(getCssTokenColor('--blue-50', 'rgb(243,248,254)')) },
      uTransition: { value: 0 },
      uOpacity: { value: 1 },
      uCtaEcho: { value: 0 },
    }),
    []
  )

  useFrame((_, delta) => {
    const mat = matRef.current
    if (!mat) return

    const dt = Math.min(delta, 0.05)
    // Gentle slow loop in reduced-motion mode
    mat.uniforms.uTime.value += dt * (reducedMotion ? 0.18 : 0.85)

    const hp = scrollUniformRef.heroProgress
    const cta = scrollUniformRef.ctaProgress

    // Flatten waves smoothly as camera climbs to top-down chart view
    mat.uniforms.uTransition.value = hp
    mat.uniforms.uWaveScale.value = cta > 0.05 ? 0.6 : Math.max(0.15, 1 - hp * 0.85)
    mat.uniforms.uCtaEcho.value = cta
    mat.uniforms.uOpacity.value = cta > 0.05 ? cta * 0.55 : Math.max(0, 1 - Math.max(0, (hp - 0.72) / 0.28))
  })

  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -14]}>
      <planeGeometry args={[220, 220, segments, segments]} />
      <shaderMaterial
        ref={matRef}
        vertexShader={VERTEX_SHADER}
        fragmentShader={FRAGMENT_SHADER}
        uniforms={uniforms}
        transparent
      />
    </mesh>
  )
}
