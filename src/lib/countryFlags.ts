/**
 * Maps ISO-3166-1 alpha-3 maritime flag codes (from Global Fishing Watch / AIS)
 * to ISO-3166-1 alpha-2 codes and readable country names, and renders Unicode flag icons.
 */
const ISO3_TO_INFO: Record<string, { alpha2: string; name: string }> = {
  // West & Central Africa
  NGA: { alpha2: 'NG', name: 'Nigeria' },
  GHA: { alpha2: 'GH', name: 'Ghana' },
  BEN: { alpha2: 'BJ', name: 'Benin' },
  TGO: { alpha2: 'TG', name: 'Togo' },
  CMR: { alpha2: 'CM', name: 'Cameroon' },
  CIV: { alpha2: 'CI', name: "Côte d'Ivoire" },
  SEN: { alpha2: 'SN', name: 'Senegal' },
  SLE: { alpha2: 'SL', name: 'Sierra Leone' },
  LBR: { alpha2: 'LR', name: 'Liberia' },
  GIN: { alpha2: 'GN', name: 'Guinea' },
  GNB: { alpha2: 'GW', name: 'Guinea-Bissau' },
  GNQ: { alpha2: 'GQ', name: 'Equatorial Guinea' },
  GAB: { alpha2: 'GA', name: 'Gabon' },
  COG: { alpha2: 'CG', name: 'Republic of the Congo' },
  COD: { alpha2: 'CD', name: 'DR Congo' },
  AGO: { alpha2: 'AO', name: 'Angola' },
  STP: { alpha2: 'ST', name: 'São Tomé and Príncipe' },
  CPV: { alpha2: 'CV', name: 'Cabo Verde' },
  GMB: { alpha2: 'GM', name: 'Gambia' },
  MRT: { alpha2: 'MR', name: 'Mauritania' },
  ZAF: { alpha2: 'ZA', name: 'South Africa' },
  NAM: { alpha2: 'NA', name: 'Namibia' },
  MAR: { alpha2: 'MA', name: 'Morocco' },
  EGY: { alpha2: 'EG', name: 'Egypt' },
  TZA: { alpha2: 'TZ', name: 'Tanzania' },
  KEN: { alpha2: 'KE', name: 'Kenya' },
  COM: { alpha2: 'KM', name: 'Comoros' },
  SYC: { alpha2: 'SC', name: 'Seychelles' },
  MUS: { alpha2: 'MU', name: 'Mauritius' },

  // Major Global Maritime & Open-Registry Flag States
  PAN: { alpha2: 'PA', name: 'Panama' },
  MHL: { alpha2: 'MH', name: 'Marshall Islands' },
  BHS: { alpha2: 'BS', name: 'Bahamas' },
  MLT: { alpha2: 'MT', name: 'Malta' },
  CYP: { alpha2: 'CY', name: 'Cyprus' },
  SGP: { alpha2: 'SG', name: 'Singapore' },
  HKG: { alpha2: 'HK', name: 'Hong Kong' },
  CHN: { alpha2: 'CN', name: 'China' },
  TWN: { alpha2: 'TW', name: 'Taiwan' },
  KOR: { alpha2: 'KR', name: 'South Korea' },
  JPN: { alpha2: 'JP', name: 'Japan' },
  GRC: { alpha2: 'GR', name: 'Greece' },
  GBR: { alpha2: 'GB', name: 'United Kingdom' },
  NOR: { alpha2: 'NO', name: 'Norway' },
  DNK: { alpha2: 'DK', name: 'Denmark' },
  SWE: { alpha2: 'SE', name: 'Sweden' },
  FIN: { alpha2: 'FI', name: 'Finland' },
  NLD: { alpha2: 'NL', name: 'Netherlands' },
  BEL: { alpha2: 'BE', name: 'Belgium' },
  DEU: { alpha2: 'DE', name: 'Germany' },
  FRA: { alpha2: 'FR', name: 'France' },
  ESP: { alpha2: 'ES', name: 'Spain' },
  PRT: { alpha2: 'PT', name: 'Portugal' },
  ITA: { alpha2: 'IT', name: 'Italy' },
  IRL: { alpha2: 'IE', name: 'Ireland' },
  POL: { alpha2: 'PL', name: 'Poland' },
  RUS: { alpha2: 'RU', name: 'Russia' },
  TUR: { alpha2: 'TR', name: 'Turkey' },
  USA: { alpha2: 'US', name: 'United States' },
  CAN: { alpha2: 'CA', name: 'Canada' },
  BRA: { alpha2: 'BR', name: 'Brazil' },
  MEX: { alpha2: 'MX', name: 'Mexico' },
  IND: { alpha2: 'IN', name: 'India' },
  IDN: { alpha2: 'ID', name: 'Indonesia' },
  MYS: { alpha2: 'MY', name: 'Malaysia' },
  PHL: { alpha2: 'PH', name: 'Philippines' },
  VNM: { alpha2: 'VN', name: 'Vietnam' },
  THA: { alpha2: 'TH', name: 'Thailand' },
  ARE: { alpha2: 'AE', name: 'United Arab Emirates' },
  SAU: { alpha2: 'SA', name: 'Saudi Arabia' },
  QAT: { alpha2: 'QA', name: 'Qatar' },
  KWT: { alpha2: 'KW', name: 'Kuwait' },
  OMN: { alpha2: 'OM', name: 'Oman' },
  AUS: { alpha2: 'AU', name: 'Australia' },
  NZL: { alpha2: 'NZ', name: 'New Zealand' },
  ATG: { alpha2: 'AG', name: 'Antigua and Barbuda' },
  VCT: { alpha2: 'VC', name: 'Saint Vincent and the Grenadines' },
  KNA: { alpha2: 'KN', name: 'Saint Kitts and Nevis' },
  BRB: { alpha2: 'BB', name: 'Barbados' },
  BLZ: { alpha2: 'BZ', name: 'Belize' },
  BMD: { alpha2: 'BM', name: 'Bermuda' },
  CYM: { alpha2: 'KY', name: 'Cayman Islands' },
  VGB: { alpha2: 'VG', name: 'British Virgin Islands' },
  GIB: { alpha2: 'GI', name: 'Gibraltar' },
  IMN: { alpha2: 'IM', name: 'Isle of Man' },
  VUT: { alpha2: 'VU', name: 'Vanuatu' },
  PLW: { alpha2: 'PW', name: 'Palau' },
  COK: { alpha2: 'CK', name: 'Cook Islands' },
  TUV: { alpha2: 'TV', name: 'Tuvalu' },
  KIR: { alpha2: 'KI', name: 'Kiribati' },
  FSM: { alpha2: 'FM', name: 'Micronesia' },
  DMA: { alpha2: 'DM', name: 'Dominica' },
  GRD: { alpha2: 'GD', name: 'Grenada' },
  JAM: { alpha2: 'JM', name: 'Jamaica' },
  TTO: { alpha2: 'TT', name: 'Trinidad and Tobago' },
  CUW: { alpha2: 'CW', name: 'Curaçao' },
  LUX: { alpha2: 'LU', name: 'Luxembourg' },
  CHE: { alpha2: 'CH', name: 'Switzerland' },
  ISR: { alpha2: 'IL', name: 'Israel' },
  LBN: { alpha2: 'LB', name: 'Lebanon' },
}

function alpha2ToFlagEmoji(alpha2: string): string {
  const code = alpha2.toUpperCase()
  if (!/^[A-Z]{2}$/.test(code)) return ''
  return String.fromCodePoint(
    0x1f1e6 + code.charCodeAt(0) - 65,
    0x1f1e6 + code.charCodeAt(1) - 65,
  )
}

export function getCountryFlagInfo(rawCode?: string | null): {
  alpha2: string | null
  emoji: string
  code: string
  name: string
} {
  const clean = (rawCode || '').trim().toUpperCase()
  if (!clean || clean === 'N/A' || clean === 'UNKNOWN') {
    return { alpha2: null, emoji: '🏳️', code: 'N/A', name: 'Unknown flag' }
  }

  const mapped = ISO3_TO_INFO[clean]
  if (mapped) {
    return {
      alpha2: mapped.alpha2.toLowerCase(),
      emoji: alpha2ToFlagEmoji(mapped.alpha2),
      code: clean,
      name: mapped.name,
    }
  }

  // Support direct 2-letter ISO codes as well
  if (/^[A-Z]{2}$/.test(clean)) {
    return {
      alpha2: clean.toLowerCase(),
      emoji: alpha2ToFlagEmoji(clean),
      code: clean,
      name: clean,
    }
  }

  return { alpha2: null, emoji: '🏳️', code: clean, name: clean }
}
