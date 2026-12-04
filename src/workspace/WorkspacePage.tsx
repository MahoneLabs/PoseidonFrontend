import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { LogoLockup, LogoMark } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import { UseAskMutation } from '../services/mutations/ai'
import { getApiErrorMessage } from '../services/utils'
import { useWorkspaceStore } from '../state/useWorkspaceStore'
import { AnswerCard } from './AnswerCard'
import { BriefingModal } from './BriefingModal'

const STARTER_PROMPTS = [
  {
    icon: ICONS.ship,
    label: 'Which ships turned off their tracker in Nigerian waters in the last 90 days?',
  },
  {
    icon: ICONS.radar,
    label: 'Which trawlers fished within 5 nautical miles of the coast in October?',
  },
  {
    icon: ICONS.compass,
    label: 'Which vessels met at sea off Escravos or Bonny last month?',
  },
  {
    icon: ICONS.anchor,
    label: 'Which vessels were stopping far offshore in the last 30 days?',
  },
]

export function WorkspacePage() {
  const sidebarOpen = useWorkspaceStore((s) => s.sidebarOpen)
  const toggleSidebar = useWorkspaceStore((s) => s.toggleSidebar)
  const setSidebarOpen = useWorkspaceStore((s) => s.setSidebarOpen)
  const sessions = useWorkspaceStore((s) => s.sessions)
  const activeSessionId = useWorkspaceStore((s) => s.activeSessionId)
  const startNewChat = useWorkspaceStore((s) => s.startNewChat)
  const selectSession = useWorkspaceStore((s) => s.selectSession)
  const appendPendingTurn = useWorkspaceStore((s) => s.appendPendingTurn)
  const resolveTurnSuccess = useWorkspaceStore((s) => s.resolveTurnSuccess)
  const resolveTurnError = useWorkspaceStore((s) => s.resolveTurnError)

  const [input, setInput] = useState('')
  const threadEndRef = useRef<HTMLDivElement | null>(null)
  const { askMutationAsync, askIsPending } = UseAskMutation()

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null
  const lastAnswerId = activeSession?.turns
    .slice()
    .reverse()
    .find((t) => t.answer?.id)?.answer?.id

  // Auto-collapse sidebar on mobile viewports
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setSidebarOpen(false)
    }
  }, [setSidebarOpen])

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeSession?.turns.length, askIsPending])

  const submitQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim()
    if (!question || askIsPending) return
    setInput('')

    const { sessionId, turnId } = appendPendingTurn(question)
    try {
      const res = await askMutationAsync({
        question,
        previousAnswerId: lastAnswerId,
      })
      if (res?.data) {
        resolveTurnSuccess(sessionId, turnId, res.data)
      } else {
        resolveTurnError(sessionId, turnId, 'No answer data was returned by the server.')
      }
    } catch (err) {
      resolveTurnError(
        sessionId,
        turnId,
        getApiErrorMessage(err, 'Could not reach the Poseidon server. Check your connection and retry.'),
      )
    }
  }

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void submitQuestion(input)
  }

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-[var(--blue-50)] text-[var(--ink-900)]">
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-[var(--navy-900)]/55 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* LEFT CHATGPT-STYLE SIDEBAR (Poseidon Deep Navy) */}
      <aside
        aria-label="Workspace navigation"
        className={`fixed inset-y-0 left-0 z-40 flex w-[268px] shrink-0 flex-col justify-between border-r border-[var(--white)]/12 bg-[var(--navy-900)] text-[var(--blue-100)] transition-transform duration-200 lg:static ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:hidden'
        }`}
      >
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Sidebar Header */}
          <div className="flex h-14 items-center justify-between px-4">
            <Link to="/" aria-label="Poseidon home" className="rounded-lg">
              <LogoLockup variant="dark" size={24} />
            </Link>
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label="Close sidebar"
              className="cursor-pointer rounded-lg p-1.5 text-[var(--blue-300)] hover:bg-[var(--white)]/10 hover:text-[var(--white)]"
            >
              <Icon icon={ICONS.x} width={18} height={18} aria-hidden="true" />
            </button>
          </div>

          {/* Primary Sidebar Actions */}
          <div className="space-y-1 px-3 pt-2">
            <button
              type="button"
              onClick={() => {
                startNewChat()
                if (window.innerWidth < 1024) setSidebarOpen(false)
              }}
              className="flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] bg-[var(--white)]/10 px-3 py-2.5 text-[14px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--white)]/18"
            >
              <Icon icon={ICONS.search} width={16} height={16} aria-hidden="true" />
              New chat
            </button>

            <Link
              to="/"
              className="flex w-full items-center gap-2.5 rounded-[10px] px-3 py-2 text-[13px] font-semibold text-[var(--blue-100)]/85 transition-colors hover:bg-[var(--white)]/10 hover:text-[var(--white)]"
            >
              <Icon icon={ICONS.compass} width={16} height={16} aria-hidden="true" />
              Landing page
            </Link>
          </div>

          {/* Recent Chats List */}
          <div className="mt-6 flex-1 overflow-y-auto px-3 pb-4">
            <p className="px-3 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--blue-300)]/70">
              Recent chats
            </p>
            {sessions.length === 0 ? (
              <p className="mt-2 px-3 text-[12px] text-[var(--blue-300)]/60">
                Your maritime questions will appear here.
              </p>
            ) : (
              <ul className="mt-2 space-y-1">
                {sessions.map((session) => {
                  const isActive = session.id === activeSessionId
                  return (
                    <li key={session.id}>
                      <button
                        type="button"
                        onClick={() => {
                          selectSession(session.id)
                          if (window.innerWidth < 1024) setSidebarOpen(false)
                        }}
                        className={`w-full cursor-pointer truncate rounded-[10px] px-3 py-2 text-left text-[13px] font-medium transition-colors ${
                          isActive
                            ? 'bg-[var(--blue-600)] text-[var(--white)]'
                            : 'text-[var(--blue-100)]/85 hover:bg-[var(--white)]/10 hover:text-[var(--white)]'
                        }`}
                      >
                        {session.title}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        </div>

        {/* Sidebar Footer (Open Access — No Auth Required) */}
        <div className="border-t border-[var(--white)]/12 p-3">
          <div className="flex items-center gap-2.5 rounded-[10px] px-2.5 py-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-[var(--blue-600)] text-[12px] font-bold text-[var(--white)]">
              <LogoMark size={18} variant="white" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-bold text-[var(--white)]">Open Access</p>
              <p className="truncate font-mono text-[11px] text-[var(--blue-300)]">
                All times UTC
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CHAT AREA */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-[var(--blue-200)] bg-[var(--white)] px-4">
          <div className="flex items-center gap-2.5">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label="Open sidebar"
                className="cursor-pointer rounded-lg p-2 text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
              >
                <Icon icon={ICONS.menu} width={20} height={20} aria-hidden="true" />
              </button>
            )}
            <span className="text-[15px] font-bold text-[var(--navy-900)]">Poseidon</span>
            <span className="hidden rounded-full bg-[var(--blue-100)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--navy-700)] sm:inline-flex">
              Nigerian Waters
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={startNewChat}
              className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-3.5 py-1.5 text-[12px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)]"
            >
              New chat
            </button>
          </div>
        </header>

        {/* Empty ChatGPT-Style Welcome Stage OR Active Conversation */}
        {!activeSession ? (
          <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-4 py-10">
            <div className="w-full max-w-2xl">
              <div className="text-center">
                <div className="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-card)]">
                  <LogoMark size={28} variant="blue" />
                </div>
                <h1 className="text-[28px] font-extrabold tracking-[-0.02em] text-[var(--navy-900)] sm:text-[34px]">
                  Where should we begin?
                </h1>
              </div>

              {/* Centered ChatGPT-Style Pill Composer */}
              <form
                onSubmit={handleFormSubmit}
                className="mt-7 flex items-center gap-2 rounded-full border border-[var(--blue-200)] bg-[var(--white)] p-2 pl-5 shadow-[var(--shadow-float)] focus-within:border-[var(--blue-500)]"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask Poseidon about ships, ports, or coastal activity…"
                  aria-label="Ask Poseidon a question"
                  className="min-w-0 flex-1 bg-transparent text-[15px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || askIsPending}
                  aria-label="Send question"
                  className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon icon={ICONS.arrowRight} width={18} height={18} aria-hidden="true" />
                </button>
              </form>

              {/* Starter Prompt List (matching ChatGPT screenshot layout) */}
              <ul className="mt-6 space-y-1.5">
                {STARTER_PROMPTS.map((prompt) => (
                  <li key={prompt.label}>
                    <button
                      type="button"
                      onClick={() => void submitQuestion(prompt.label)}
                      className="flex w-full cursor-pointer items-center gap-3 rounded-[12px] px-4 py-3 text-left text-[14px] font-medium text-[var(--ink-600)] transition-colors hover:bg-[var(--white)] hover:text-[var(--navy-900)]"
                    >
                      <Icon
                        icon={prompt.icon}
                        width={17}
                        height={17}
                        className="shrink-0 text-[var(--blue-600)]"
                        aria-hidden="true"
                      />
                      <span>{prompt.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          </main>
        ) : (
          <>
            <main className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
              <div className="mx-auto max-w-5xl space-y-8">
                {activeSession.turns.map((turn) => (
                  <div key={turn.id} className="space-y-5">
                    {/* User Question Bubble */}
                    <div className="flex justify-end">
                      <div className="max-w-2xl rounded-[20px] rounded-tr-[6px] bg-[var(--navy-900)] px-5 py-3 text-[15px] font-medium text-[var(--white)] shadow-[var(--shadow-card)]">
                        {turn.question}
                      </div>
                    </div>

                    {/* Poseidon Answer / Loading / Error */}
                    {turn.answer ? (
                      <AnswerCard
                        answer={turn.answer}
                        onFollowUp={(q) => void submitQuestion(q)}
                      />
                    ) : turn.error ? (
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--danger)]/30 bg-[var(--white)] text-[var(--danger)]">
                          <Icon icon={ICONS.info} width={16} height={16} aria-hidden="true" />
                        </span>
                        <div className="rounded-[14px] border border-[var(--danger)]/30 bg-[var(--white)] p-4">
                          <p className="text-[14px] font-bold text-[var(--navy-900)]">
                            Could not load answer
                          </p>
                          <p className="mt-1 text-[13px] text-[var(--ink-600)]">{turn.error}</p>
                          <button
                            type="button"
                            onClick={() => void submitQuestion(turn.question)}
                            className="mt-3 cursor-pointer rounded-full bg-[var(--blue-600)] px-4 py-1.5 text-[12px] font-semibold text-[var(--white)] hover:bg-[var(--navy-700)]"
                          >
                            Retry question
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--white)]">
                          <LogoMark size={20} variant="blue" />
                        </span>
                        <div className="w-full max-w-2xl space-y-2.5 rounded-[14px] border border-[var(--blue-200)] bg-[var(--white)] p-4">
                          <p className="text-[13px] font-semibold text-[var(--navy-700)]">
                            Checking vessel records across Nigerian waters…
                          </p>
                          <div className="h-3 w-3/4 animate-pulse rounded bg-[var(--blue-100)]" />
                          <div className="h-3 w-1/2 animate-pulse rounded bg-[var(--blue-100)]" />
                          <div className="h-28 w-full animate-pulse rounded-[10px] bg-[var(--blue-50)]" />
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                <div ref={threadEndRef} />
              </div>
            </main>

            {/* Sticky Bottom Composer */}
            <div className="shrink-0 border-t border-[var(--blue-200)] bg-[var(--blue-50)] px-4 py-3 sm:px-6">
              <form
                onSubmit={handleFormSubmit}
                className="mx-auto flex max-w-4xl items-center gap-2 rounded-full border border-[var(--blue-200)] bg-[var(--white)] p-1.5 pl-5 shadow-[var(--shadow-card)] focus-within:border-[var(--blue-500)]"
              >
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask a follow-up question…"
                  aria-label="Ask a follow-up question"
                  className="min-w-0 flex-1 bg-transparent text-[14px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!input.trim() || askIsPending}
                  aria-label="Send follow-up question"
                  className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Icon icon={ICONS.arrowRight} width={16} height={16} aria-hidden="true" />
                </button>
              </form>
              <p className="mt-1.5 text-center text-[11px] text-[var(--ink-500)]">
                Data from Global Fishing Watch (CC BY-NC 4.0) &middot; All times UTC
              </p>
            </div>
          </>
        )}
      </div>

      <BriefingModal />
    </div>
  )
}
