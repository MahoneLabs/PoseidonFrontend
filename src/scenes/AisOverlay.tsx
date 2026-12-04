import { useMemo } from 'react'
import { Html, Line } from '@react-three/drei'
import { EVENT_STYLES } from '../lib/eventStyles'
import { getCssTokenColor } from './waveMath'
import type { ShipConfig } from './CargoShip'

interface AisOverlayProps {
  ships: ShipConfig[]
  isDarkPhase: boolean
  heroVisible: boolean
}

/**
 * Thin AIS intelligence layer floating over the 3D ocean:
 * - Tracked blue-500 path lines
 * - Monospace MMSI + speed tags (marked illustrative)
 * - Dashed amber AIS-gap line + "For review" chip when ship-1 goes dark
 */
export function AisOverlay({ ships, isDarkPhase, heroVisible }: AisOverlayProps) {
  const trackColor = useMemo(() => getCssTokenColor('--blue-500', 'rgb(30,144,255)'), [])
  const gapColor = EVENT_STYLES.ais_gap.colour

  const ship1 = ships[0]
  if (!ship1) return null

  return (
    <group visible={heroVisible}>
      {/* Blue-500 AIS track lines for active vessels */}
      {ships.map((ship) => {
        const points: [number, number, number][] = [
          [ship.baseX - 4.2, 0.35, ship.baseZ + 5.5],
          [ship.baseX - 1.8, 0.35, ship.baseZ + 2.5],
          [ship.baseX, 0.35, ship.baseZ],
        ]
        return (
          <Line
            key={`track-${ship.id}`}
            points={points}
            color={trackColor}
            lineWidth={1.6}
            transparent
            opacity={ship.goesDark && isDarkPhase ? 0.32 : 0.72}
          />
        )
      })}

      {/* Dashed amber AIS gap line for Ship 1 when it goes dark */}
      {isDarkPhase && (
        <Line
          points={[
            [ship1.baseX, 0.45, ship1.baseZ],
            [ship1.baseX + 3.6, 0.45, ship1.baseZ - 4.2],
            [ship1.baseX + 6.8, 0.45, ship1.baseZ - 7.5],
          ]}
          color={gapColor}
          lineWidth={2.2}
          dashed
          dashSize={0.55}
          gapSize={0.35}
        />
      )}

      {/* Projected DOM AIS tag on the primary hero vessel (Ship 1) */}
      {heroVisible && (
        <Html
          position={[ship1.baseX + 0.6, 2.35, ship1.baseZ - 0.5]}
          center
          distanceFactor={26}
          zIndexRange={[10, 0]}
        >
          <div className="pointer-events-none select-none w-[264px]">
            <div
              className={`rounded-[10px] border px-3 py-2 backdrop-blur-md transition-all duration-300 ${
                isDarkPhase
                  ? 'border-[var(--event-ais-gap)] bg-[var(--navy-900-card)]'
                  : 'border-[var(--blue-500)]/50 bg-[var(--navy-900-glass)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[12px] font-bold text-[var(--white)] tabular-nums">
                  MMSI {ship1.mmsi}
                </span>
                <span
                  className={`font-mono text-[12px] font-semibold tabular-nums ${
                    isDarkPhase ? 'text-[var(--event-ais-gap)]' : 'text-[var(--blue-300)]'
                  }`}
                >
                  {isDarkPhase ? 'AIS OFF' : `${ship1.speedKn} kn`}
                </span>
              </div>

              {isDarkPhase ? (
                <div className="mt-2 space-y-1.5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--blue-100)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--navy-700)]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[var(--navy-700)]" />
                    For review
                  </span>
                  <p className="text-[12px] leading-snug text-[var(--blue-100)]">
                    AIS off for 14 h, began 63 NM offshore (rule: 12 h or more, 50 NM or more)
                  </p>
                </div>
              ) : (
                <p className="mt-1 text-[12px] text-[var(--blue-300)]">
                  {ship1.name} • 04.612°N, 004.840°E
                </p>
              )}
            </div>
          </div>
        </Html>
      )}

      {/* Secondary vessel subtle tag */}
      {heroVisible && ships[1] && (
        <Html
          position={[ships[1].baseX, 2.0, ships[1].baseZ]}
          center
          distanceFactor={30}
          zIndexRange={[8, 0]}
        >
          <div className="pointer-events-none select-none rounded-lg border border-[var(--blue-500)]/40 bg-[var(--navy-900-glass)] px-2.5 py-1 backdrop-blur-sm">
            <span className="font-mono text-[12px] text-[var(--blue-100)] whitespace-nowrap tabular-nums">
              {ships[1].mmsi} • {ships[1].speedKn} kn
            </span>
          </div>
        </Html>
      )}
    </group>
  )
}
