import {
  NIGERIA_EEZ_COORDS,
  NIGERIA_INSHORE_ZONE_COORDS,
  NIGERIAN_PLACES,
} from '../assets/nigeriaGeo'
import { EVENT_STYLES, type EventType } from './eventStyles'
import { cleanApiLabel, formatUtcTimestamp } from './format'

export interface ReplayVideoInput {
  vesselName: string
  mmsi?: string | null
  flag?: string | null
  vesselType?: string | null
  eventType: EventType
  ruleLabel: string
  ruleThreshold: string
  ruleCitation: string
  approach: [number, number] // [lat, lon]
  start: [number, number] // [lat, lon]
  end: [number, number] // [lat, lon]
  totalHours: number
  gapNm: number | null
  startMs: number
  endMs: number
  tileUrlTemplate: string
}

const WIDTH = 1280
const HEIGHT = 720
const EXPORT_DURATION_MS = 8_000
const PHASE_DARK_START = 0.22
const PHASE_REAPPEAR_START = 0.84

const PREFERRED_VIDEO_MIMES = [
  'video/webm;codecs=vp9',
  'video/webm;codecs=vp8',
  'video/webm',
  'video/mp4',
]

function pickVideoMime(): { mimeType: string; ext: string } | null {
  if (typeof MediaRecorder === 'undefined') return null
  for (const mime of PREFERRED_VIDEO_MIMES) {
    if (typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(mime)) {
      return { mimeType: mime, ext: mime.includes('mp4') ? 'mp4' : 'webm' }
    }
  }
  return { mimeType: '', ext: 'webm' }
}

// ── Web Mercator projection helpers ───────────────────────────────────────────
function latLonToWorldPx(lat: number, lon: number, zoom: number): [number, number] {
  const scale = 256 * Math.pow(2, zoom)
  const x = ((lon + 180) / 360) * scale
  const sinLat = Math.sin((lat * Math.PI) / 180)
  const clamped = Math.min(Math.max(sinLat, -0.9999), 0.9999)
  const y = (0.5 - Math.log((1 + clamped) / (1 - clamped)) / (4 * Math.PI)) * scale
  return [x, y]
}

function chooseZoomForPoints(points: [number, number][]): {
  zoom: number
  centerLat: number
  centerLon: number
} {
  let minLat = Infinity
  let maxLat = -Infinity
  let minLon = Infinity
  let maxLon = -Infinity

  for (const [lat, lon] of points) {
    if (lat < minLat) minLat = lat
    if (lat > maxLat) maxLat = lat
    if (lon < minLon) minLon = lon
    if (lon > maxLon) maxLon = lon
  }

  const centerLat = (minLat + maxLat) / 2
  const centerLon = (minLon + maxLon) / 2

  for (let z = 11; z >= 5; z--) {
    const [x1, y1] = latLonToWorldPx(maxLat, minLon, z)
    const [x2, y2] = latLonToWorldPx(minLat, maxLon, z)
    const spanX = Math.abs(x2 - x1)
    const spanY = Math.abs(y2 - y1)
    if (spanX <= WIDTH * 0.56 && spanY <= HEIGHT * 0.44) {
      return { zoom: z, centerLat, centerLon }
    }
  }

  return { zoom: 6, centerLat, centerLon }
}

function loadTileImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    const timer = window.setTimeout(() => resolve(null), 3500)
    img.onload = () => {
      window.clearTimeout(timer)
      resolve(img)
    }
    img.onerror = () => {
      window.clearTimeout(timer)
      resolve(null)
    }
    img.src = url
  })
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + w - r, y)
  ctx.quadraticCurveTo(x + w, y, x + w, y + r)
  ctx.lineTo(x + w, y + h - r)
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h)
  ctx.lineTo(x + r, y + h)
  ctx.quadraticCurveTo(x, y + h, x, y + h - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function drawPillBadge(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  text: string,
  bg: string,
) {
  ctx.save()
  ctx.font = '800 12px Lato, -apple-system, BlinkMacSystemFont, sans-serif'
  const textW = ctx.measureText(text).width
  const padX = 10
  const w = textW + padX * 2
  const h = 24
  const x = cx - w / 2
  const y = cy - 38

  ctx.shadowColor = 'rgba(8, 29, 63, 0.45)'
  ctx.shadowBlur = 8
  ctx.shadowOffsetY = 3
  drawRoundedRect(ctx, x, y, w, h, 12)
  ctx.fillStyle = bg
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = '#ffffff'
  ctx.stroke()

  ctx.shadowColor = 'transparent'
  ctx.fillStyle = '#ffffff'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, cx, y + h / 2 + 0.5)
  ctx.restore()
}

function drawShipSprite(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angleRad: number,
  phase: 'active' | 'dark' | 'reappeared',
  accentColor: string,
) {
  ctx.save()
  ctx.translate(x, y)

  // Outer status ring
  ctx.beginPath()
  ctx.arc(0, 0, phase === 'reappeared' ? 25 : 22, 0, Math.PI * 2)
  if (phase === 'dark') {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.2)'
    ctx.fill()
    ctx.setLineDash([6, 4])
    ctx.lineWidth = 2.5
    ctx.strokeStyle = accentColor
    ctx.stroke()
    ctx.setLineDash([])
  } else if (phase === 'reappeared') {
    ctx.fillStyle = 'rgba(29, 111, 214, 0.28)'
    ctx.fill()
    ctx.lineWidth = 2.8
    ctx.strokeStyle = '#ffffff'
    ctx.stroke()
  } else {
    ctx.fillStyle = 'rgba(16, 185, 129, 0.22)'
    ctx.fill()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = '#10B981'
    ctx.stroke()
  }

  // Rotated ship hull
  ctx.rotate(angleRad)
  ctx.globalAlpha = phase === 'dark' ? 0.78 : 1
  ctx.beginPath()
  ctx.moveTo(-13, -6.5)
  ctx.lineTo(4, -6.5)
  ctx.lineTo(15, 0)
  ctx.lineTo(4, 6.5)
  ctx.lineTo(-13, 6.5)
  ctx.quadraticCurveTo(-15.5, 6.5, -15.5, 3.5)
  ctx.lineTo(-15.5, -3.5)
  ctx.quadraticCurveTo(-15.5, -6.5, -13, -6.5)
  ctx.closePath()
  ctx.fillStyle = phase === 'dark' ? '#081D3F' : '#1D6FD6'
  ctx.fill()
  ctx.lineWidth = 2
  ctx.strokeStyle = phase === 'dark' ? accentColor : '#ffffff'
  ctx.stroke()

  // Bridge cabin
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(-8, -3, 6, 6)
  ctx.restore()
}

/**
 * Renders the 10-second Vessel Replay into an HD 1280x720 video (.webm / .mp4)
 * and triggers a clean browser file download.
 */
export async function exportReplayVideo(
  input: ReplayVideoInput,
  onProgress?: (percent: number) => void,
): Promise<void> {
  const videoSpec = pickVideoMime()
  if (!videoSpec) {
    throw new Error('Video export is not supported in this browser.')
  }

  onProgress?.(4)

  const { zoom, centerLat, centerLon } = chooseZoomForPoints([
    input.approach,
    input.start,
    input.end,
  ])
  const [centerWx, centerWy] = latLonToWorldPx(centerLat, centerLon, zoom)
  const originX = centerWx - WIDTH / 2
  const originY = centerWy - HEIGHT / 2

  const project = (lat: number, lon: number): [number, number] => {
    const [wx, wy] = latLonToWorldPx(lat, lon, zoom)
    return [wx - originX, wy - originY]
  }

  // 1. Pre-render static basemap tiles + maritime boundaries onto bgCanvas
  const bgCanvas = document.createElement('canvas')
  bgCanvas.width = WIDTH
  bgCanvas.height = HEIGHT
  const bgCtx = bgCanvas.getContext('2d')
  if (!bgCtx) throw new Error('Could not initialize video canvas.')

  bgCtx.fillStyle = '#DFECFF'
  bgCtx.fillRect(0, 0, WIDTH, HEIGHT)

  const minTileX = Math.floor(originX / 256)
  const maxTileX = Math.floor((originX + WIDTH) / 256)
  const minTileY = Math.floor(originY / 256)
  const maxTileY = Math.floor((originY + HEIGHT) / 256)

  const tileTasks: Promise<void>[] = []
  const maxIndex = Math.pow(2, zoom)
  for (let tx = minTileX; tx <= maxTileX; tx++) {
    for (let ty = minTileY; ty <= maxTileY; ty++) {
      if (ty < 0 || ty >= maxIndex) continue
      const wrappedX = ((tx % maxIndex) + maxIndex) % maxIndex
      const url = input.tileUrlTemplate
        .replace('{z}', String(zoom))
        .replace('{x}', String(wrappedX))
        .replace('{y}', String(ty))
      const drawX = tx * 256 - originX
      const drawY = ty * 256 - originY
      tileTasks.push(
        loadTileImage(url).then((img) => {
          if (img) {
            bgCtx.drawImage(img, drawX, drawY, 256, 256)
          }
        }),
      )
    }
  }

  await Promise.all(tileTasks)
  onProgress?.(12)

  // Draw 5 NM inshore zone & indicative EEZ on bgCanvas
  const drawPoly = (
    coords: [number, number][],
    stroke: string,
    dash: number[],
    fill?: string,
  ) => {
    if (coords.length < 2) return
    bgCtx.save()
    bgCtx.beginPath()
    coords.forEach(([lon, lat], idx) => {
      const [px, py] = project(lat, lon)
      if (idx === 0) bgCtx.moveTo(px, py)
      else bgCtx.lineTo(px, py)
    })
    if (fill) {
      bgCtx.closePath()
      bgCtx.fillStyle = fill
      bgCtx.fill()
    }
    bgCtx.setLineDash(dash)
    bgCtx.lineWidth = 2.2
    bgCtx.strokeStyle = stroke
    bgCtx.stroke()
    bgCtx.restore()
  }

  drawPoly(NIGERIA_INSHORE_ZONE_COORDS, '#E5484D', [6, 4], 'rgba(229, 72, 77, 0.12)')
  drawPoly(NIGERIA_EEZ_COORDS, '#0A3D7A', [8, 6])

  // Draw nearby Nigerian port markers
  for (const port of NIGERIAN_PLACES) {
    const [px, py] = project(port.lat, port.lon)
    if (px < 20 || px > WIDTH - 20 || py < 80 || py > HEIGHT - 100) continue
    bgCtx.save()
    bgCtx.beginPath()
    bgCtx.arc(px, py, 4.5, 0, Math.PI * 2)
    bgCtx.fillStyle = '#0A3D7A'
    bgCtx.fill()
    bgCtx.lineWidth = 1.8
    bgCtx.strokeStyle = '#ffffff'
    bgCtx.stroke()
    bgCtx.restore()
  }

  // 2. Prepare live recording canvas + MediaRecorder
  const canvas = document.createElement('canvas')
  canvas.width = WIDTH
  canvas.height = HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Could not initialize recording context.')

  const stream = canvas.captureStream(30)
  const recorder = videoSpec.mimeType
    ? new MediaRecorder(stream, {
        mimeType: videoSpec.mimeType,
        videoBitsPerSecond: 4_000_000,
      })
    : new MediaRecorder(stream)

  const chunks: Blob[] = []
  recorder.ondataavailable = (e: BlobEvent) => {
    if (e.data && e.data.size > 0) chunks.push(e.data)
  }

  const recordingDone = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: videoSpec.mimeType || 'video/webm' }))
    }
    recorder.onerror = () => reject(new Error('Failed to record replay video.'))
  })

  const approachPx = project(input.approach[0], input.approach[1])
  const startPx = project(input.start[0], input.start[1])
  const endPx = project(input.end[0], input.end[1])
  const angleRad = Math.atan2(endPx[1] - startPx[1], endPx[0] - startPx[0])
  const accentColor = EVENT_STYLES[input.eventType].colour

  const drawFrame = (p: number) => {
    ctx.drawImage(bgCanvas, 0, 0)

    const isDark = p >= PHASE_DARK_START && p < PHASE_REAPPEAR_START
    const isReappeared = p >= PHASE_REAPPEAR_START
    const phase: 'active' | 'dark' | 'reappeared' = isReappeared
      ? 'reappeared'
      : isDark
        ? 'dark'
        : 'active'

    const darkFraction =
      p < PHASE_DARK_START
        ? 0
        : isReappeared
          ? 1
          : (p - PHASE_DARK_START) / (PHASE_REAPPEAR_START - PHASE_DARK_START)

    let shipPx: [number, number] = approachPx

    if (phase === 'active') {
      const t = p / PHASE_DARK_START
      shipPx = [
        approachPx[0] + (startPx[0] - approachPx[0]) * t,
        approachPx[1] + (startPx[1] - approachPx[1]) * t,
      ]
      ctx.save()
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(approachPx[0], approachPx[1])
      ctx.lineTo(shipPx[0], shipPx[1])
      ctx.lineWidth = 7
      ctx.strokeStyle = 'rgba(255,255,255,0.85)'
      ctx.stroke()
      ctx.lineWidth = 4
      ctx.strokeStyle = '#1D6FD6'
      ctx.stroke()
      ctx.restore()
    } else {
      const targetPx: [number, number] = isReappeared
        ? endPx
        : [
            startPx[0] + (endPx[0] - startPx[0]) * darkFraction,
            startPx[1] + (endPx[1] - startPx[1]) * darkFraction,
          ]
      shipPx = targetPx

      // Completed solid approach line
      ctx.save()
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(approachPx[0], approachPx[1])
      ctx.lineTo(startPx[0], startPx[1])
      ctx.lineWidth = 4
      ctx.strokeStyle = '#1D6FD6'
      ctx.stroke()

      // Growing dashed dark trajectory
      ctx.beginPath()
      ctx.moveTo(startPx[0], startPx[1])
      ctx.lineTo(targetPx[0], targetPx[1])
      ctx.lineWidth = 7.5
      ctx.strokeStyle = 'rgba(255,255,255,0.88)'
      ctx.stroke()
      ctx.setLineDash([12, 9])
      ctx.lineWidth = 4.5
      ctx.strokeStyle = accentColor
      ctx.stroke()
      ctx.setLineDash([])
      ctx.restore()

      // Start signal-off dot + beacon
      ctx.save()
      ctx.beginPath()
      ctx.arc(startPx[0], startPx[1], 8, 0, Math.PI * 2)
      ctx.fillStyle = accentColor
      ctx.fill()
      ctx.lineWidth = 2.5
      ctx.strokeStyle = '#ffffff'
      ctx.stroke()
      ctx.restore()

      drawPillBadge(
        ctx,
        startPx[0],
        startPx[1],
        input.eventType === 'ais_gap' ? 'SIGNAL OFF' : EVENT_STYLES[input.eventType].label.toUpperCase(),
        '#B45309',
      )

      if (isReappeared) {
        drawPillBadge(
          ctx,
          endPx[0],
          endPx[1],
          input.eventType === 'ais_gap' ? 'REAPPEARED' : 'FLAGGED END',
          '#1D6FD6',
        )
      }
    }

    drawShipSprite(ctx, shipPx[0], shipPx[1], angleRad, phase, accentColor)

    // ── Top-Left Brand & Vessel Identity HUD ─────────────────────────────────
    ctx.save()
    drawRoundedRect(ctx, 24, 22, 420, 96, 14)
    ctx.fillStyle = 'rgba(8, 29, 63, 0.92)'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
    ctx.stroke()

    ctx.fillStyle = '#7CC4FA'
    ctx.font = '800 11px Lato, -apple-system, sans-serif'
    ctx.fillText('POSEIDON  ·  NIGERIAN WATERS REPLAY', 42, 46)

    ctx.fillStyle = '#FFFFFF'
    ctx.font = '800 20px Lato, -apple-system, sans-serif'
    ctx.fillText(input.vesselName.slice(0, 30), 42, 74)

    const metaLine = `MMSI ${input.mmsi || 'N/A'}  ·  ${input.flag || 'Flag N/A'}  ·  ${cleanApiLabel(input.vesselType) || 'Vessel'}  ·  For review`
    ctx.fillStyle = '#CBD5E1'
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(metaLine, 42, 99)
    ctx.restore()

    // ── Top-Right Live Dark-Hours Clock HUD ──────────────────────────────────
    const elapsedHours = darkFraction * input.totalHours
    const liveUtcMs =
      p < PHASE_DARK_START
        ? input.startMs - (1 - p / PHASE_DARK_START) * 2 * 3600_000
        : input.startMs + darkFraction * (input.endMs - input.startMs)
    const liveUtc = formatUtcTimestamp(new Date(liveUtcMs).toISOString())

    ctx.save()
    drawRoundedRect(ctx, WIDTH - 324, 22, 300, 96, 14)
    ctx.fillStyle = 'rgba(8, 29, 63, 0.92)'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
    ctx.stroke()

    const statusLabel = isDark
      ? input.eventType === 'ais_gap'
        ? 'NO SIGNAL · DARK'
        : 'FLAGGED ACTIVITY'
      : isReappeared
        ? input.eventType === 'ais_gap'
          ? 'SIGNAL REAPPEARED'
          : 'REPLAY COMPLETE'
        : 'AIS ACTIVE'
    const statusBg = isDark ? '#F59E0B' : isReappeared ? '#1D6FD6' : '#10B981'

    drawRoundedRect(ctx, WIDTH - 306, 36, 158, 24, 12)
    ctx.fillStyle = statusBg
    ctx.fill()
    ctx.fillStyle = isDark ? '#081D3F' : '#FFFFFF'
    ctx.font = '800 11px Lato, -apple-system, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(statusLabel, WIDTH - 227, 48.5)

    ctx.textAlign = 'right'
    ctx.fillStyle = '#F59E0B'
    ctx.font = '800 26px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(`${elapsedHours.toFixed(1)} h`, WIDTH - 42, 54)

    ctx.fillStyle = '#BAE6FD'
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.fillText(liveUtc, WIDTH - 42, 95)
    ctx.restore()

    // ── Bottom Control-Room Timeline & Citation Bar ──────────────────────────
    ctx.save()
    drawRoundedRect(ctx, 24, HEIGHT - 94, WIDTH - 48, 72, 14)
    ctx.fillStyle = 'rgba(8, 29, 63, 0.92)'
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)'
    ctx.stroke()

    // Progress track
    const barX = 44
    const barY = HEIGHT - 72
    const barW = WIDTH - 88
    drawRoundedRect(ctx, barX, barY, barW, 8, 4)
    ctx.fillStyle = 'rgba(255, 255, 255, 0.16)'
    ctx.fill()
    drawRoundedRect(ctx, barX, barY, Math.max(8, barW * p), 8, 4)
    ctx.fillStyle = isDark ? '#F59E0B' : '#2B86F6'
    ctx.fill()

    const bottomLeft =
      isReappeared && input.gapNm !== null
        ? `${input.ruleLabel}  ·  Dark ${input.totalHours.toFixed(1)} h  ·  Reappeared ${input.gapNm.toFixed(1)} NM away`
        : `${input.ruleLabel}  ·  ${input.ruleThreshold}`
    ctx.fillStyle = '#FFFFFF'
    ctx.font = '700 12.5px Lato, -apple-system, sans-serif'
    ctx.textAlign = 'left'
    ctx.fillText(bottomLeft.slice(0, 92), 44, HEIGHT - 40)

    ctx.fillStyle = '#93C5FD'
    ctx.font = '600 11px ui-monospace, SFMono-Regular, Menlo, monospace'
    ctx.textAlign = 'right'
    ctx.fillText('Global Fishing Watch (CC BY-NC 4.0) · Indicative EEZ', WIDTH - 44, HEIGHT - 40)
    ctx.restore()
  }

  // 3. Record frames smoothly over EXPORT_DURATION_MS
  drawFrame(0)
  recorder.start(250)

  await new Promise<void>((resolve) => {
    const startedAt = performance.now()
    const stepFrame = (now: number) => {
      const elapsed = now - startedAt
      const p = Math.min(1, elapsed / EXPORT_DURATION_MS)
      drawFrame(p)
      onProgress?.(Math.min(98, Math.round(12 + p * 86)))
      if (p >= 1) {
        window.setTimeout(() => {
          recorder.stop()
          resolve()
        }, 180)
        return
      }
      window.requestAnimationFrame(stepFrame)
    }
    window.requestAnimationFrame(stepFrame)
  })

  const videoBlob = await recordingDone
  onProgress?.(100)

  // Trigger browser download
  const slug = input.vesselName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '') || 'vessel'
  const url = URL.createObjectURL(videoBlob)
  const link = document.createElement('a')
  link.href = url
  link.download = `poseidon-replay-${slug}.${videoSpec.ext}`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  window.setTimeout(() => URL.revokeObjectURL(url), 5000)
}
