import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { GeneralChatResponseData } from '../services/types'

export interface GeneralChatTurn {
  id: string
  question: string
  response?: GeneralChatResponseData
  error?: string
  cancelled?: boolean
  createdAt: string
}

export interface GeneralChatSession {
  id: string
  conversationId?: string
  title: string
  updatedAt: string
  turns: GeneralChatTurn[]
}

interface GeneralChatState {
  sidebarOpen: boolean
  sessions: GeneralChatSession[]
  activeSessionId: string | null

  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
  startNewChat: () => void
  selectSession: (sessionId: string) => void
  deleteSession: (sessionId: string) => void
  clearAllSessions: () => void
  appendPendingTurn: (question: string) => { sessionId: string; turnId: string }
  resolveTurnSuccess: (
    sessionId: string,
    turnId: string,
    response: GeneralChatResponseData,
  ) => void
  resolveTurnError: (sessionId: string, turnId: string, errorMessage: string) => void
  markTurnCancelled: (sessionId: string, turnId: string) => void
}

const MAX_GENERAL_SESSIONS = 25

export const useGeneralChatStore = create<GeneralChatState>()(
  persist(
    (set, get) => ({
      sidebarOpen: true,
      sessions: [],
      activeSessionId: null,

      setSidebarOpen: (sidebarOpen) => set({ sidebarOpen }),
      toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
      startNewChat: () => set({ activeSessionId: null }),
      selectSession: (sessionId) => set({ activeSessionId: sessionId }),

      deleteSession: (sessionId) =>
        set((state) => ({
          sessions: state.sessions.filter((s) => s.id !== sessionId),
          activeSessionId: state.activeSessionId === sessionId ? null : state.activeSessionId,
        })),

      clearAllSessions: () => set({ sessions: [], activeSessionId: null }),

      appendPendingTurn: (question) => {
        const now = new Date().toISOString()
        const turnId = `gturn-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
        const existingId = get().activeSessionId
        const existing = get().sessions.find((s) => s.id === existingId)

        if (existing) {
          const updated: GeneralChatSession = {
            ...existing,
            updatedAt: now,
            turns: [...existing.turns, { id: turnId, question, createdAt: now }],
          }
          set((state) => ({
            sessions: [updated, ...state.sessions.filter((s) => s.id !== existing.id)],
          }))
          return { sessionId: existing.id, turnId }
        }

        const sessionId = `gchat-${Date.now()}`
        const title = question.length > 52 ? `${question.slice(0, 52)}…` : question
        const created: GeneralChatSession = {
          id: sessionId,
          title,
          updatedAt: now,
          turns: [{ id: turnId, question, createdAt: now }],
        }
        set((state) => ({
          activeSessionId: sessionId,
          sessions: [created, ...state.sessions].slice(0, MAX_GENERAL_SESSIONS),
        }))
        return { sessionId, turnId }
      },

      resolveTurnSuccess: (sessionId, turnId, response) =>
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id !== sessionId
              ? session
              : {
                  ...session,
                  conversationId: response.conversationId || session.conversationId,
                  updatedAt: new Date().toISOString(),
                  turns: session.turns.map((turn) =>
                    turn.id === turnId
                      ? { ...turn, response, error: undefined, cancelled: false }
                      : turn,
                  ),
                },
          ),
        })),

      resolveTurnError: (sessionId, turnId, errorMessage) =>
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id !== sessionId
              ? session
              : {
                  ...session,
                  turns: session.turns.map((turn) =>
                    turn.id === turnId ? { ...turn, error: errorMessage, cancelled: false } : turn,
                  ),
                },
          ),
        })),

      markTurnCancelled: (sessionId, turnId) =>
        set((state) => ({
          sessions: state.sessions.map((session) =>
            session.id !== sessionId
              ? session
              : {
                  ...session,
                  turns: session.turns.map((turn) =>
                    turn.id === turnId ? { ...turn, cancelled: true, error: undefined } : turn,
                  ),
                },
          ),
        })),
    }),
    {
      name: 'poseidon-general-chat-v1',
      partialize: (state) => ({
        sessions: state.sessions,
        activeSessionId: state.activeSessionId,
      }),
    },
  ),
)
