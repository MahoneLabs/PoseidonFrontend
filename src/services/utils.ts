/**
 * Extracts a readable message from Axios / API / Error rejections.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  if (!error) return fallback
  if (typeof error === 'string') return error
  if (typeof error === 'object') {
    const rec = error as Record<string, unknown>
    if (typeof rec.message === 'string' && rec.message.trim()) return rec.message
    if (typeof rec.detail === 'string' && rec.detail.trim()) return rec.detail
    const nested = rec.response as Record<string, unknown> | undefined
    const nestedData = nested?.data as Record<string, unknown> | undefined
    if (typeof nestedData?.message === 'string' && nestedData.message.trim()) {
      return nestedData.message
    }
    if (typeof nestedData?.detail === 'string' && nestedData.detail.trim()) {
      return nestedData.detail
    }
  }
  return fallback
}
