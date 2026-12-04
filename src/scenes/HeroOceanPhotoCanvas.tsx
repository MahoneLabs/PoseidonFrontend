import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import heroCargoOcean from '../assets/images/hero-cargo-ocean.jpg'
import { useLandingStore } from '../state/useLandingStore'

const VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform vec2 uImageRes;
  uniform vec2 uPointer;
  uniform float uHasShip;
  uniform float uHorizonY;
  uniform float uAnchorX;

  varying vec2 vUv;

  void main() {
    float screenAspect = uResolution.x / max(1.0, uResolution.y);
    float imgAspect = uImageRes.x / max(1.0, uImageRes.y);
    vec2 uv = vUv;

    if (screenAspect > imgAspect) {
      float scale = imgAspect / screenAspect;
      uv.y = (uv.y - 0.5) * scale + 0.5;
    } else {
      float scale = screenAspect / imgAspect;
      uv.x = (uv.x - uAnchorX) * scale + uAnchorX;
    }

    // Subtle zoom + smooth pointer parallax + gentle ocean drift
    uv = (uv - 0.5) * 0.94 + 0.5;
    uv.x += uPointer.x * 0.012 + sin(uTime * 0.22) * 0.008;
    uv.y += uPointer.y * 0.008;

    float waterMask = smoothstep(uHorizonY + 0.04, uHorizonY - 0.06, uv.y);
    float depthScale = mix(0.30, 1.0, smoothstep(uHorizonY, 0.0, uv.y));

    vec2 shipDelta = vec2((uv.x - 0.66) / 0.20, (uv.y - 0.50) / 0.30);
    float shipMask = (1.0 - smoothstep(0.65, 1.15, length(shipDelta))) * uHasShip;

    // 1. Multi-layered rolling ocean wave displacement on the water pixels
    float w1 = sin(uv.x * 26.0 + uv.y * 16.0 - uTime * 2.1) * 0.0052;
    float w2 = cos(uv.x * 44.0 - uv.y * 30.0 - uTime * 2.7) * 0.0030;
    float w3 = sin(uv.y * 62.0 - uTime * 3.3 + uv.x * 12.0) * 0.0022;

    // 2. Gentle coherent ocean-swell heave on the cargo ship (when present)
    float shipHeaveY = sin(uTime * 1.15) * 0.0045;
    float shipRollX = cos(uTime * 0.85) * 0.0025;

    float oceanOnly = waterMask * (1.0 - shipMask * 0.82);

    vec2 displacedUv = uv;
    displacedUv.x += (w1 + w2) * oceanOnly * depthScale + shipRollX * shipMask;
    displacedUv.y += (w2 + w3) * oceanOnly * depthScale + shipHeaveY * shipMask;
    displacedUv = clamp(displacedUv, 0.002, 0.998);

    vec4 tex = texture2D(uTexture, displacedUv);

    // Subtle moving sunlit/moonlit wave crest glints across the ocean water
    float glintWave = sin(uv.x * 40.0 - uTime * 2.4 + sin(uv.y * 22.0 + uTime)) *
                      cos(uv.y * 55.0 - uTime * 3.1);
    float glint = smoothstep(0.72, 0.99, glintWave) * oceanOnly * depthScale * 0.14;
    tex.rgb += vec3(0.55, 0.77, 1.0) * glint;

    gl_FragColor = tex;
  }
`

interface HeroOceanPhotoCanvasProps {
  imageSrc?: string
  hasShip?: boolean
  horizonY?: number
  anchorX?: number
  className?: string
}

/**
 * Three.js WebGL shader canvas that brings real ocean photographs to life:
 * - Animates rolling ocean waves and water refraction directly on the ocean pixels
 * - Gently heaves and rolls the cargo ship when `hasShip` is true
 * - Pauses automatically when scrolled off-screen via IntersectionObserver
 */
export default function HeroOceanPhotoCanvas({
  imageSrc = heroCargoOcean,
  hasShip = true,
  horizonY = 0.78,
  anchorX = 0.64,
  className = '',
}: HeroOceanPhotoCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const isMobile = useLandingStore((s) => s.isMobile)

  useEffect(() => {
    const container = containerRef.current
    if (!container || reducedMotion) return

    const renderer = new THREE.WebGLRenderer({
      antialias: false,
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
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)

    const uniforms = {
      uTexture: { value: null as THREE.Texture | null },
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uImageRes: { value: new THREE.Vector2(1600, 900) },
      uPointer: { value: new THREE.Vector2(0, 0) },
      uHasShip: { value: hasShip ? 1.0 : 0.0 },
      uHorizonY: { value: horizonY },
      uAnchorX: { value: anchorX },
    }

    const loader = new THREE.TextureLoader()
    const texture = loader.load(imageSrc, (loaded) => {
      const img = loaded.image as HTMLImageElement | undefined
      if (img?.naturalWidth && img?.naturalHeight) {
        uniforms.uImageRes.value.set(img.naturalWidth, img.naturalHeight)
      }
    })
    texture.minFilter = THREE.LinearFilter
    texture.magFilter = THREE.LinearFilter
    texture.colorSpace = THREE.SRGBColorSpace
    uniforms.uTexture.value = texture

    const geometry = new THREE.PlaneGeometry(2, 2)
    const material = new THREE.ShaderMaterial({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms,
      depthWrite: false,
      depthTest: false,
    })

    const quad = new THREE.Mesh(geometry, material)
    scene.add(quad)

    const resize = () => {
      const rect = container.getBoundingClientRect()
      const w = Math.max(1, rect.width)
      const h = Math.max(1, rect.height)
      renderer.setSize(w, h, false)
      uniforms.uResolution.value.set(w, h)
    }

    resize()
    window.addEventListener('resize', resize, { passive: true })

    const targetPointer = new THREE.Vector2(0, 0)
    const onPointerMove = (e: PointerEvent) => {
      if (isMobile) return
      targetPointer.set(
        (e.clientX / window.innerWidth) * 2 - 1,
        (e.clientY / window.innerHeight) * 2 - 1
      )
    }
    window.addEventListener('pointermove', onPointerMove, { passive: true })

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

      uniforms.uTime.value += dt
      const damp = 1 - Math.exp(-5 * dt)
      uniforms.uPointer.value.lerp(targetPointer, damp)

      renderer.render(scene, camera)
    }

    rafId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(rafId)
      observer.disconnect()
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onPointerMove)
      geometry.dispose()
      material.dispose()
      texture.dispose()
      renderer.dispose()
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement)
      }
    }
  }, [reducedMotion, isMobile, imageSrc, hasShip, horizonY, anchorX])

  if (reducedMotion) return null

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
    />
  )
}
