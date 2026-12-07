import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { AskAnswerData, BriefingData } from '../services/types'

export interface ChatTurn {
  id: string
  question: string
  answer?: AskAnswerData
  error?: string
  createdAt: string
}

export interface ChatSession {
  id: string
  title: string
  updatedAt: string
  turns: ChatTurn[]
}

export type AnswerViewTab = 'map' | 'table' | 'sources'
export type VoiceGender = 'female' | 'male'

export interface MapVoiceCommand {
  id: number
  type: 'zoom_to' | 'zoom_in' | 'zoom_out' | 'focus_event'
  placeId?: string | null
  placeKind?: string | null
  placeName?: string | null
  eventId?: string | null
}

interface WorkspaceState {
  sidebarOpen: boolean
  sessions: ChatSession[]
  activeSessionId: string | null
  selectedEventId: string | null
  hoveredEventId: string | null
  activeTab: AnswerViewTab
  eventTypeFilter: string
  activeBriefing: BriefingData | null
  briefingModalOpen: boolean
  readAloud: boolean
  voiceGender: VoiceGender
  voiceHelpOpen: boolean
  mapCommand: MapVoiceCommand | null
  loadMoreTrigger: number

  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  startNewChat: () => void
  selectSession: (sessionId: string) => void
  deleteSession: (sessionId: string) => void
  clearAllSessions: () => void
  appendPendingTurn: (question: string) => { sessionId: string; turnId: string }
  resolveTurnSuccess: (sessionId: string, turnId: string, answer: AskAnswerData) => void
  resolveTurnError: (sessionId: string, turnId: string, errorMessage: string) => void
  setSelectedEventId: (eventId: string | null) => void
  setHoveredEventId: (eventId: string | null) => void
  setActiveTab: (tab: AnswerViewTab) => void
  setEventTypeFilter: (type: string) => void
  openBriefing: (briefing: BriefingData) => void
  setBriefingModalOpen: (open: boolean) => void
  toggleReadAloud: () => void
  setVoiceGender: (gender: VoiceGender) => void
  setVoiceHelpOpen: (open: boolean) => void
  dispatchMapCommand: (cmd: Omit<MapVoiceCommand, 'id'>) => void
  triggerLoadMore: () => void
}

const MAX_STORED_SESSIONS = 25

export const useWorkspaceStore = create<WorkspaceState>()(
  persist(
    (set, get) => ({
      sidebarOpen: true,
      sessions: [],
      activeSessionId: null,
      selectedEventId: null,
      hoveredEventId: null,
      activeTab: 'map',
      eventTypeFilter: 'all',
      activeBriefing: null,
      briefingModalOpen: false,
      readAloud: false,
      voiceGender: 'female',
      voiceHelpOpen: false,
      mapCommand: null,
      loadMoreTrigger: 0,

      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),

      startNewChat: () =>
        set({
          activeSessionId: null,
          selectedEventId: null,
          hoveredEventId: null,
          eventTypeFilter: 'all',
          activeTab: 'map',
        }),

      selectSession: (sessionId) =>
        set({
          activeSessionId: sessionId,
          selectedEventId: null,
          hoveredEventId: null,
          eventTypeFilter: 'all',
        }),

      deleteSession: (sessionId) =>
        set((state) => ({
          sessions: state.sessions.filter((s) => s.id !== sessionId),
          activeSessionId:
            state.activeSessionId === sessionId ? null : state.activeSessionId,
        })),

      clearAllSessions: () =>
        set({
          sessions: [],
          activeSessionId: null,
          selectedEventId: null,
          hoveredEventId: null,
          eventTypeFilter: 'all',
          activeTab: 'map',
        }),

      appendPendingTurn: (question) => {
        const now = new Date().toISOString()
        const turnId = `turn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        const existingId = get().activeSessionId

        if (existingId) {
          set((state) => ({
            sessions: state.sessions.map((s) =>
              s.id === existingId
                ? {
                    ...s,
                    updatedAt: now,
                    turns: [...s.turns, { id: turnId, question, createdAt: now }],
                  }
                : s,
            ),
          }))
          return { sessionId: existingId, turnId }
        }

        const sessionId = `chat-${Date.now()}`
        const title = question.length > 44 ? `${question.slice(0, 44).trim()}…` : question
        const newSession: ChatSession = {
          id: sessionId,
          title,
          updatedAt: now,
          turns: [{ id: turnId, question, createdAt: now }],
        }

        set((state) => ({
          activeSessionId: sessionId,
          sessions: [newSession, ...state.sessions].slice(0, MAX_STORED_SESSIONS),
        }))

        return { sessionId, turnId }
      },

      resolveTurnSuccess: (sessionId, turnId, answer) =>
        set((state) => ({
          selectedEventId: answer.events?.[0]?.id ?? null,
          sessions: state.sessions.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  updatedAt: new Date().toISOString(),
                  turns: s.turns.map((t) =>
                    t.id === turnId ? { ...t, answer, error: undefined } : t,
                  ),
                }
              : s,
          ),
        })),

      resolveTurnError: (sessionId, turnId, errorMessage) =>
        set((state) => ({
          sessions: state.sessions.map((s) =>
            s.id === sessionId
              ? {
                  ...s,
                  turns: s.turns.map((t) =>
                    t.id === turnId ? { ...t, error: errorMessage } : t,
                  ),
                }
              : s,
          ),
        })),

      setSelectedEventId: (selectedEventId) => set({ selectedEventId }),
      setHoveredEventId: (hoveredEventId) => set({ hoveredEventId }),
      setActiveTab: (activeTab) => set({ activeTab }),
      setEventTypeFilter: (eventTypeFilter) => set({ eventTypeFilter }),
      openBriefing: (activeBriefing) => set({ activeBriefing, briefingModalOpen: true }),
      setBriefingModalOpen: (briefingModalOpen) => set({ briefingModalOpen }),
      toggleReadAloud: () => set((s) => ({ readAloud: !s.readAloud })),
      setVoiceGender: (voiceGender) => set({ voiceGender }),
      setVoiceHelpOpen: (voiceHelpOpen) => set({ voiceHelpOpen }),
      dispatchMapCommand: (cmd) =>
        set({
          mapCommand: { ...cmd, id: Date.now() + Math.random() },
        }),
      triggerLoadMore: () => set((s) => ({ loadMoreTrigger: s.loadMoreTrigger + 1 })),
    }),
    {
      name: 'poseidon-recent-chats',
      partialize: (state) => ({
        sessions: state.sessions,
        activeSessionId: state.activeSessionId,
        readAloud: state.readAloud,
        voiceGender: state.voiceGender,
      }),
    },
  ),
)
