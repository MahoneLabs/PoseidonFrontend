import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useLandingStore } from '../state/useLandingStore'

gsap.registerPlugin(ScrollTrigger)

interface CounterProps {
  from?: number
  to: number
  decimals?: number
  prefix?: string
  suffix?: string
  /** Optional second animated value for ranges like "$70M to $450M+" */
  rangeTo?: number
  rangePrefix?: string
  rangeSuffix?: string
  className?: string
}

/**
 * Animated tabular-numeral counter driven by gsap.to on a plain object.
 * Renders final value immediately when prefers-reduced-motion is active.
 */
export function Counter({
  from = 0,
  to,
  decimals = 0,
  prefix = '',
  suffix = '',
  rangeTo,
  rangePrefix = ' to ',
  rangeSuffix = '',
  className = '',
}: CounterProps) {
  const elRef = useRef<HTMLSpanElement | null>(null)
  const reducedMotion = useLandingStore((s) => s.reducedMotion)
  const [display, setDisplay] = useState(() =>
    formatValue(reducedMotion ? to : from, decimals, prefix, suffix, rangeTo !== undefined ? (reducedMotion ? rangeTo : 0) : undefined, rangePrefix, rangeSuffix)
  )

  useEffect(() => {
    const el = elRef.current
    if (!el) return

    if (reducedMotion) {
      setDisplay(formatValue(to, decimals, prefix, suffix, rangeTo, rangePrefix, rangeSuffix))
      return
    }

    const state = { val: from, second: 0 }
    const ctx = gsap.context(() => {
      gsap.to(state, {
        val: to,
        second: rangeTo ?? 0,
        duration: 1.4,
        ease: 'power3.out',
        scrollTrigger: {
          trigger: el,
          start: 'top 85%',
          once: true,
        },
        onUpdate: () => {
          setDisplay(
            formatValue(
              state.val,
              decimals,
              prefix,
              suffix,
              rangeTo !== undefined ? state.second : undefined,
              rangePrefix,
              rangeSuffix
            )
          )
        },
      })
    }, el)

    return () => ctx.revert()
  }, [from, to, decimals, prefix, suffix, rangeTo, rangePrefix, rangeSuffix, reducedMotion])

  return (
    <span ref={elRef} className={`tabular-nums ${className}`}>
      {display}
    </span>
  )
}

function formatValue(
  val: number,
  decimals: number,
  prefix: string,
  suffix: string,
  second: number | undefined,
  rangePrefix: string,
  rangeSuffix: string
): string {
  const firstStr = `${prefix}${val.toFixed(decimals)}${suffix}`
  if (second === undefined) return firstStr
  return `${firstStr}${rangePrefix}${second.toFixed(0)}${rangeSuffix}`
}
