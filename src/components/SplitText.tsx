import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLandingStore } from '../state/useLandingStore'
import { EASE_REVEAL } from '../lib/easing'

gsap.registerPlugin(ScrollTrigger)

interface SplitTextProps {
  text: string
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span'
  className?: string
  /** Animate immediately on mount (Hero) vs on ScrollTrigger enter */
  trigger?: 'mount' | 'scroll'
  delay?: number
  stagger?: number
}

/**
 * Masked word/line reveal (translateY 110% -> 0, power4.out, 0.06s stagger).
 * Keeps full accessible text via aria-label and respects prefers-reduced-motion.
 */
export function SplitText({
  text,
  as: Tag = 'h2',
  className = '',
  trigger = 'scroll',
  delay = 0,
  stagger = 0.06,
}: SplitTextProps) {
  const containerRef = useRef<HTMLElement | null>(null)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)

  const words = text.split(' ')

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const targets = el.querySelectorAll<HTMLElement>('.split-line-inner')
    if (reducedMotion) {
      gsap.set(targets, { yPercent: 0, opacity: 1 })
      return
    }

    const ctx = gsap.context(() => {
      if (trigger === 'mount') {
        gsap.fromTo(
          targets,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.95,
            delay,
            stagger,
            ease: EASE_REVEAL,
          }
        )
      } else {
        gsap.fromTo(
          targets,
          { yPercent: 110, opacity: 0 },
          {
            yPercent: 0,
            opacity: 1,
            duration: 0.85,
            stagger,
            ease: EASE_REVEAL,
            scrollTrigger: {
              trigger: el,
              start: 'top 86%',
              once: true,
            },
          }
        )
      }
    }, el)

    return () => ctx.revert()
  }, [reducedMotion, trigger, delay, stagger, text])

  return (
    <Tag
      ref={containerRef as React.RefObject<never>}
      className={className}
      aria-label={text}
    >
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className="split-line-mask mr-[0.26em] last:mr-0"
          aria-hidden="true"
        >
          <span className="split-line-inner">{word}</span>
        </span>
      ))}
    </Tag>
  )
}
