/**
 * Shared 4-octave Gerstner/sine wave parameters used by BOTH:
 * 1. The Ocean GLSL vertex shader (Ocean.tsx)
 * 2. CPU-side ship buoyancy & pitch/roll sampling (CargoShip.tsx)
 *
 * Keeping the math identical ensures cargo ships ride the exact wave surface.
 */

export interface WaveOctave {
  dirX: number
  dirZ: number
  amplitude: number
  frequency: number
  speed: number
}

export const OCEAN_WAVES: readonly WaveOctave[] = [
  { dirX: 0.82, dirZ: 0.57, amplitude: 0.42, frequency: 0.14, speed: 0.58 },
  { dirX: -0.45, dirZ: 0.89, amplitude: 0.26, frequency: 0.22, speed: 0.72 },
  { dirX: 0.25, dirZ: -0.96, amplitude: 0.16, frequency: 0.34, speed: 0.94 },
  { dirX: -0.91, dirZ: -0.41, amplitude: 0.09, frequency: 0.52, speed: 1.18 },
] as const

export interface WaveSample {
  height: number
  pitch: number
  roll: number
}

export function sampleOceanWave(x: number, z: number, time: number): WaveSample {
  let height = 0
  let dHdX = 0
  let dHdZ = 0

  for (let i = 0; i < OCEAN_WAVES.length; i++) {
    const w = OCEAN_WAVES[i]
    const phase = (x * w.dirX + z * w.dirZ) * w.frequency + time * w.speed
    const s = Math.sin(phase)
    const c = Math.cos(phase)
    height += s * w.amplitude
    dHdX += c * w.amplitude * w.frequency * w.dirX
    dHdZ += c * w.amplitude * w.frequency * w.dirZ
  }

  return {
    height,
    pitch: Math.atan2(dHdZ, 1) * 0.65,
    roll: -Math.atan2(dHdX, 1) * 0.65,
  }
}

/**
 * Helper to read a CSS custom property colour from :root so Three.js materials
 * never hard-code hex values in component files.
 */
export function getCssTokenColor(varName: string, fallback: string): string {
  if (typeof window === 'undefined') return fallback
  const value = getComputedStyle(document.documentElement).getPropertyValue(varName).trim()
  return value || fallback
}
