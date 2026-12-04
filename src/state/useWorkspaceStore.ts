import { create } from 'zustand'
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

  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  startNewChat: () => void
  selectSession: (sessionId: string) => void
  appendPendingTurn: (question: string) => { sessionId: string; turnId: string }
  resolveTurnSuccess: (sessionId: string, turnId: string, answer: AskAnswerData) => void
  resolveTurnError: (sessionId: string, turnId: string, errorMessage: string) => void
  setSelectedEventId: (eventId: string | null) => void
  setHoveredEventId: (eventId: string | null) => void
  setActiveTab: (tab: AnswerViewTab) => void
  setEventTypeFilter: (type: string) => void
  openBriefing: (briefing: BriefingData) => void
  setBriefingModalOpen: (open: boolean) => void
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  sidebarOpen: true,
  sessions: [],
  activeSessionId: null,
  selectedEventId: null,
  hoveredEventId: null,
  activeTab: 'map',
  eventTypeFilter: 'all',
  activeBriefing: null,
  briefingModalOpen: false,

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
      sessions: [newSession, ...state.sessions],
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
}))
