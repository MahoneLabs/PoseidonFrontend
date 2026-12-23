import { AiService } from './ai.services'
import { AuthService } from './auth.services'
import { CyberService } from './cyber.services'
import { MapService } from './map.services'

export const aiService = new AiService()
export const authService = new AuthService()
export const cyberService = new CyberService()
export const mapService = new MapService()

export * from './types'
