import { z } from 'zod'
import { ICONS } from '../../lib/icons'
import type { CyberWorkflowId } from '../../services/types'

export interface CyberWorkflowConfig {
  id: Exclude<CyberWorkflowId, 'recovery'>
  defaultSkillName: string
  icon: (typeof ICONS)[keyof typeof ICONS]
  title: string
  summary: string
  inputsHint: string
  requiresAuthorisation?: boolean
  authorisationLabel?: string
  limitationsNotice: string
}

export const CYBER_WORKFLOWS: CyberWorkflowConfig[] = [
  {
    id: 'website-vulnerability',
    defaultSkillName: 'website_vulnerability_assessment',
    icon: ICONS.shieldCheck,
    title: 'Website Vulnerability Assessment',
    summary:
      'Authorised, non-destructive checks for externally observable weaknesses with severity, confidence, and remediation.',
    inputsHint: 'Website URL · Authorisation confirmation',
    requiresAuthorisation: true,
    authorisationLabel:
      'I confirm I am authorised to run non-destructive external checks on this website.',
    limitationsNotice:
      'Checks only externally observable configuration and headers. "No finding" or "Not observable" does not mean a site is fully secure or penetration-tested.',
  },
  {
    id: 'breach-exposure',
    defaultSkillName: 'email_domain_breach_exposure',
    icon: ICONS.database,
    title: 'Email & Domain Breach Exposure',
    summary:
      'Check whether an email address or verified domain appears in supported exposure sources, with protective steps.',
    inputsHint: 'Email address or verified domain',
    limitationsNotice:
      'Results depend on supported breach-source providers and verification rules. Absence from a source does not guarantee no exposure occurred.',
  },
  {
    id: 'website-compromise',
    defaultSkillName: 'website_compromise_investigation',
    icon: ICONS.radar,
    title: 'Website Compromise Investigation',
    summary:
      'Review public indicators and owner-authorised logs or hosting evidence with a practical remediation checklist.',
    inputsHint: 'Website URL · Optional owner-authorised evidence',
    requiresAuthorisation: true,
    authorisationLabel:
      'I confirm I own or am authorised to submit this site and any attached log/hosting evidence.',
    limitationsNotice:
      'External checks cannot inspect private server files. Definitive compromise or clean status requires server-side log and file review.',
  },
  {
    id: 'scam-fraud',
    defaultSkillName: 'scam_fraud_detection',
    icon: ICONS.fileText,
    title: 'Scam & Fraud Detection',
    summary:
      'Assess screenshots, SMS, emails, WhatsApp/social messages, URLs, or phone numbers with clear warning signs.',
    inputsHint: 'Message text, screenshot, URL, or phone/email',
    limitationsNotice:
      'A risk score is an indicator, not proof of fraud. Poseidon never opens submitted links, contacts suspicious parties, or changes your accounts.',
  },
]

export const urlSchema = z
  .string()
  .trim()
  .refine((val) => {
    try {
      const normalized = val.startsWith('http://') || val.startsWith('https://') ? val : `https://${val}`
      const parsed = new URL(normalized)
      return Boolean(parsed.hostname && parsed.hostname.includes('.'))
    } catch {
      return false
    }
  }, 'Enter a valid public website URL or domain (e.g. https://example.com).')

export function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  return trimmed.startsWith('http://') || trimmed.startsWith('https://')
    ? trimmed
    : `https://${trimmed}`
}

export function maskEmailForSummary(email: string): string {
  const trimmed = email.trim()
  const [local, domain] = trimmed.split('@')
  if (!local || !domain) return trimmed
  const visible = local.length <= 2 ? local[0] : `${local.slice(0, 2)}***`
  return `${visible}@${domain}`
}
