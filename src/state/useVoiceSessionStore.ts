import { create } from 'zustand'
import type { PoseidonDomain } from '../state/usePlatformStore'

export type SharedVoiceStatus =
  | 'idle'
  | 'listening'
  | 'checking'
  | 'speaking'
  | 'interrupted'
  | 'muted'
  | 'ended'
  | 'unavailable'

interface VoiceSessionState {
  panelOpen: boolean
  status: SharedVoiceStatus
  activeDomain: PoseidonDomain | null
  sessionId: string | null
  muted: boolean
  userCaption: string
  assistantCaption: string
  errorMessage: string | null

  openPanel: (domain: PoseidonDomain) => void
  closePanel: () => void
  setStatus: (status: SharedVoiceStatus) => void
  setSessionId: (sessionId: string | null) => void
  setMuted: (muted: boolean) => void
  setUserCaption: (text: string) => void
  setAssistantCaption: (text: string) => void
  setUnavailable: (message: string) => void
  resetForDomainSwitch: (nextDomain: PoseidonDomain) => void
}

export const useVoiceSessionStore = create<VoiceSessionState>()((set) => ({
  panelOpen: false,
  status: 'idle',
  activeDomain: null,
  sessionId: null,
  muted: false,
  userCaption: '',
  assistantCaption: '',
  errorMessage: null,

  openPanel: (domain) =>
    set({
      panelOpen: true,
      activeDomain: domain,
      status: 'idle',
      muted: false,
      errorMessage: null,
    }),

  closePanel: () =>
    set({
      panelOpen: false,
      status: 'ended',
      muted: false,
    }),

  setStatus: (status) => set({ status }),
  setSessionId: (sessionId) => set({ sessionId }),
  setMuted: (muted) => set({ muted, status: muted ? 'muted' : 'idle' }),
  setUserCaption: (userCaption) => set({ userCaption }),
  setAssistantCaption: (assistantCaption) => set({ assistantCaption }),
  setUnavailable: (errorMessage) => set({ status: 'unavailable', errorMessage }),

  resetForDomainSwitch: (nextDomain) =>
    set((state) => ({
      activeDomain: nextDomain,
      sessionId: null,
      status: state.panelOpen ? 'idle' : state.status,
      muted: false,
      userCaption: '',
      assistantCaption: '',
      errorMessage: null,
    })),
}))
