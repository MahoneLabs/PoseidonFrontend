/**
 * Future-stage Airspace domain contracts (Phase 7 foundation).
 * Not operational or exposed in production until core platform stability
 * and explicit backend entitlement are confirmed.
 */
export type AirspaceCapabilityId =
  | 'aerial-imagery-upload'
  | 'image-analysis'
  | 'drone-data-integration'
  | 'ai-image-interpretation'

export interface AirspaceCapabilityPreview {
  id: AirspaceCapabilityId
  title: string
  description: string
  status: 'locked'
}

export const AIRSPACE_FUTURE_CAPABILITIES: AirspaceCapabilityPreview[] = [
  {
    id: 'aerial-imagery-upload',
    title: 'Aerial Imagery Uploads',
    description: 'User-uploaded aerial scenes with geospatial metadata and UTC timestamps.',
    status: 'locked',
  },
  {
    id: 'image-analysis',
    title: 'Image Analysis',
    description: 'Structured review of coastal and offshore aerial observations.',
    status: 'locked',
  },
  {
    id: 'drone-data-integration',
    title: 'Drone-Data Integration',
    description: 'Read-only ingestion of authorised aerial survey feeds (no fleet control).',
    status: 'locked',
  },
  {
    id: 'ai-image-interpretation',
    title: 'AI-Assisted Interpretation',
    description: 'Evidence-linked summaries clearly separated from raw imagery observations.',
    status: 'locked',
  },
]
