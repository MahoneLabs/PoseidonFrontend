import { EVENT_STYLES, type EventType } from '../lib/eventStyles'

interface EventMarkerIconProps {
  type: EventType
  size?: number
  className?: string
}

/**
 * Renders the distinct geometric marker + colour for each Poseidon event type (§4.3).
 * Never relies on colour alone.
 */
export function EventMarkerIcon({
  type,
  size = 20,
  className = '',
}: EventMarkerIconProps) {
  const style = EVENT_STYLES[type]
  const color = style.cssVar

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-label={`${style.label} marker (${style.shapeName})`}
      role="img"
      className={`shrink-0 ${className}`}
    >
      {type === 'ais_gap' && (
        <>
          <line
            x1="2"
            y1="12"
            x2="22"
            y2="12"
            stroke={color}
            strokeWidth="2"
            strokeDasharray="3 2.5"
          />
          <circle cx="12" cy="12" r="6" fill="var(--white)" stroke={color} strokeWidth="2.5" />
        </>
      )}
      {type === 'loitering' && (
        <polygon points="12,3 21,12 12,21 3,12" fill={color} />
      )}
      {type === 'encounter' && (
        <>
          <line x1="7" y1="12" x2="17" y2="12" stroke={color} strokeWidth="2.5" />
          <circle cx="7" cy="12" r="4" fill={color} />
          <circle cx="17" cy="12" r="4" fill={color} />
        </>
      )}
      {type === 'inshore_fishing' && (
        <polygon points="12,4 21,19 3,19" fill={color} />
      )}
      {type === 'port_visit' && (
        <rect x="5" y="5" width="14" height="14" rx="2" fill={color} />
      )}
      {type === 'dark_vessel' && (
        <path
          d="M6 6L18 18M18 6L6 18"
          stroke={color}
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </svg>
  )
}
