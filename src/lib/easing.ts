/**
 * Calm, deliberate easing curves and math helpers shared between
 * GSAP scroll choreography and Three.js uniform interpolation.
 */

export const EASE_REVEAL = 'power4.out'
export const EASE_CALM = 'power2.out'
export const EASE_IN_OUT = 'power2.inOut'

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function lerp(start: number, end: number, t: number): number {
  return start + (end - start) * t
}

export function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1)
  return t * t * (3 - 2 * t)
}
