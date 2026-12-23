const ALLOWED_RETURN_PREFIXES = ['/workspace', '/marine', '/cyber', '/app', '/plans', '/onboarding']

/**
 * Validates a post-authentication return route against a strict internal allowlist
 * to prevent open redirects or forced navigation to locked domains like /airspace.
 */
export function validateReturnRoute(raw?: string | null, fallback = '/workspace'): string {
  if (!raw) return fallback
  const trimmed = raw.trim()

  // Reject protocol-relative, absolute URLs, or non-slash paths
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return fallback
  }

  const pathOnly = trimmed.split('?')[0].split('#')[0]
  const isAllowed = ALLOWED_RETURN_PREFIXES.some(
    (prefix) => pathOnly === prefix || pathOnly.startsWith(`${prefix}/`),
  )

  return isAllowed ? trimmed : fallback
}

/**
 * Returns true when the return path targets the public Cyber campaign flow,
 * which skips plan selection and the first-visit tour after sign-in.
 */
export function isCyberCampaignReturn(returnTo: string): boolean {
  const pathOnly = returnTo.split('?')[0].split('#')[0]
  return pathOnly === '/cyber' || pathOnly.startsWith('/cyber/')
}
