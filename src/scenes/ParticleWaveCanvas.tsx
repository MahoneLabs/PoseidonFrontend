import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { useLandingStore } from '../state/useLandingStore'
import { getCssTokenColor } from './waveMath'

const VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uPointSize;
  uniform vec2 uMouseWorld;
  uniform float uMouseStrength;

  varying float vElevation;
  varying float vDepthFade;
  varying float vMouseGlow;

  void main() {
    vec3 pos = position;

    // Sculptural rolling ocean swells (layered directional waves)
    float w1 = sin(pos.x * 0.24 + uTime * 0.65) * 1.65;
    float w2 = cos(pos.z * 0.22 + uTime * 0.52) * 1.45;
    float w3 = sin((pos.x * 0.16 - pos.z * 0.18) + uTime * 0.42) * 0.95;

    // Interactive mouse wave lift + concentric ocean ripple
    float dMouse = length(pos.xz - uMouseWorld);
    float mouseFalloff = exp(-dMouse * 0.11);
    float mouseWave = (2.6 + cos(dMouse * 0.72 - uTime * 4.2) * 1.15) * mouseFalloff * uMouseStrength;

    pos.y += w1 + w2 + w3 + mouseWave;
    vElevation = clamp((pos.y + 3.6) / 7.8, 0.0, 1.0);
    vMouseGlow = clamp(mouseFalloff * uMouseStrength, 0.0, 1.0);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;

    // Perspective point attenuation + slight emphasis near pointer
    float dist = max(1.0, -mvPosition.z);
    gl_PointSize = uPointSize * (52.0 / dist) * (1.0 + vMouseGlow * 0.45);

    // Keep particles visible across the entire container from bottom to top edge
    vDepthFade = mix(0.32, 1.0, smoothstep(98.0, 14.0, dist));
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform vec3 uColorLow;
  uniform vec3 uColorHigh;
  uniform vec3 uColorHighlight;

  varying float vElevation;
  varying float vDepthFade;
  varying float vMouseGlow;

  void main() {
    vec2 center = gl_PointCoord - vec2(0.5);
    float d = length(center);
    if (d > 0.5) discard;

    // Crisp circular dot with subtle soft edge
    float circle = 1.0 - smoothstep(0.32, 0.5, d);
    vec3 col = mix(uColorLow, uColorHigh, smoothstep(0.25, 0.92, vElevation));
    col = mix(col, uColorHighlight, vMouseGlow * 0.7);
    float alpha = circle * vDepthFade * (0.28 + vElevation * 0.62 + vMouseGlow * 0.25);

    gl_FragColor = vec4(col, min(1.0, alpha));
  }
`

/**
 * Three.js 3D undulating particle-wave ocean background (inspired by usedrova.app's product tour).
 * - Uses THREE.Points with custom GLSL wave shaders
 * - Responds interactively to mouse movement with localized wave ripples + gentle camera parallax
 * - Pauses RAF automatically when off-screen via IntersectionObserver
 * - Respects prefers-reduced-motion and caps DPR at 1.75
 */
export default function ParticleWaveCanvas() {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const isMobile = useLandingStore((s) => s.isMobile)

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
    const camera = new THREE.PerspectiveCamera(52, 1, 0.5, 220)
    camera.position.set(0, 24, 24)
    camera.lookAt(0, -1, -2)

    // Wide & deep particle grid filling 100% of the container edge-to-edge and top-to-bottom
    const cols = isMobile ? 72 : 140
    const rows = isMobile ? 58 : 104
    const spacingX = isMobile ? 1.2 : 0.92
    const spacingZ = isMobile ? 1.15 : 0.92
    const positions = new Float32Array(cols * rows * 3)

    let idx = 0
    for (let iz = 0; iz < rows; iz++) {
      for (let ix = 0; ix < cols; ix++) {
        positions[idx++] = (ix - cols / 2) * spacingX
        positions[idx++] = -2.0
        positions[idx++] = (iz - rows / 2) * spacingZ - 4
      }
    }

    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))

    const uniforms = {
      uTime: { value: 0 },
      uPointSize: { value: (isMobile ? 3.2 : 3.6) * dpr },
      uColorLow: { value: new THREE.Color(getCssTokenColor('--blue-500', 'rgb(30,144,255)')) },
      uColorHigh: { value: new THREE.Color(getCssTokenColor('--blue-300', 'rgb(140,196,255)')) },
      uColorHighlight: { value: new THREE.Color(getCssTokenColor('--white', 'rgb(255,255,255)')) },
      uMouseWorld: { value: new THREE.Vector2(0, 0) },
      uMouseStrength: { value: 0 },
    }

    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      transparent: true,
      depthWrite: false,
    })

    const points = new THREE.Points(geometry, material)
    scene.add(points)

    const resize = () => {
      const rect = container.getBoundingClientRect()
      const w = Math.max(1, rect.width)
      const h = Math.max(1, rect.height)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }

    resize()
    window.addEventListener('resize', resize, { passive: true })

    // Track mouse position relative to the section without blocking clicks on UI elements
    const targetMouseWorld = new THREE.Vector2(0, 0)
    const targetNdc = new THREE.Vector2(0, 0)
    let targetStrength = 0

    const onPointerMove = (e: PointerEvent) => {
      if (reducedMotion || isMobile) return
      const rect = container.getBoundingClientRect()
      const inside =
        e.clientX >= rect.left &&
        e.clientX <= rect.right &&
        e.clientY >= rect.top &&
        e.clientY <= rect.bottom

      if (!inside) {
        targetStrength = 0
        return
      }

      const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1
      const ny = ((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1
      targetNdc.set(nx, ny)
      // Map normalized section coordinates onto the full-container 3D ocean plane
      targetMouseWorld.set(nx * 46, ny * 34 - 4)
      targetStrength = 1
    }

    const onPointerLeave = () => {
      targetStrength = 0
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    document.addEventListener('pointerleave', onPointerLeave)

    let isVisible = true
    const observer = new IntersectionObserver(
      ([entry]) => {
        isVisible = entry?.isIntersecting ?? true
      },
      { threshold: 0.02 }
    )
    observer.observe(container)

    let rafId = 0
    let lastTime = performance.now()

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate)
      if (!isVisible) return

      const dt = Math.min((now - lastTime) / 1000, 0.05)
      lastTime = now

      if (!reducedMotion) {
        uniforms.uTime.value += dt * 0.72

        // Smoothly damp mouse ripple position, intensity, and subtle camera parallax
        const damp = 1 - Math.exp(-7.5 * dt)
        uniforms.uMouseWorld.value.lerp(targetMouseWorld, damp)
        uniforms.uMouseStrength.value += (targetStrength - uniforms.uMouseStrength.value) * damp

        const camTargetX = targetNdc.x * 2.8 * uniforms.uMouseStrength.value
        const camTargetY = 24 - targetNdc.y * 1.4 * uniforms.uMouseStrength.value
        camera.position.x += (camTargetX - camera.position.x) * damp
        camera.position.y += (camTargetY - camera.position.y) * damp
        camera.lookAt(0, -1, -2)
      }

      renderer.render(scene, camera)
    }

    renderer.render(scene, camera)
    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      document.removeEventListener('pointerleave', onPointerLeave)
      geometry.dispose()
      material.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [reducedMotion, isMobile])

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full"
    />
  )
}
