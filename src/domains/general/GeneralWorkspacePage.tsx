import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { LogoMark } from '../../assets/Logo'
import { ICONS } from '../../lib/icons'
import { useGeneralChatMutation } from '../../services/mutations/ai'
import { getApiErrorMessage } from '../../services/utils'
import { useGeneralChatStore } from '../../state/useGeneralChatStore'
import { usePlatformStore } from '../../state/usePlatformStore'
import { showPoseidonToast } from '../../utils/toast'
import { GeneralAnswerCard } from './GeneralAnswerCard'

const GENERAL_PROMPTS = [
  {
    domain: 'General',
    prompt: 'What can Poseidon investigate across Marine and Cyber?',
  },
  {
    domain: 'Marine',
    prompt: 'Which vessels switched off AIS inside Nigerian waters in the last 90 days?',
  },
  {
    domain: 'Cyber',
    prompt: 'Check a suspicious WhatsApp or SMS message for scam warning signs.',
  },
  {
    domain: 'Cyber',
    prompt: 'I lost access to an account — guide me through safe recovery steps.',
  },
]

const AIRSPACE_KEYWORDS = ['airspace', 'drone', 'aircraft', 'aviation', 'uav', 'flight']

/**
 * Ask Poseidon (Phase 3): Default conversational home with intelligent domain routing,
 * conversation history, follow-up context, cancellation, retry, and entitlement guards.
 */
export function GeneralWorkspacePage() {
  const navigate = useNavigate()
  const sidebarOpen = useGeneralChatStore((s) => s.sidebarOpen)
  const toggleSidebar = useGeneralChatStore((s) => s.toggleSidebar)
  const setSidebarOpen = useGeneralChatStore((s) => s.setSidebarOpen)
  const sessions = useGeneralChatStore((s) => s.sessions)
  const activeSessionId = useGeneralChatStore((s) => s.activeSessionId)
  const startNewChat = useGeneralChatStore((s) => s.startNewChat)
  const selectSession = useGeneralChatStore((s) => s.selectSession)
  const deleteSession = useGeneralChatStore((s) => s.deleteSession)
  const clearAllSessions = useGeneralChatStore((s) => s.clearAllSessions)
  const appendPendingTurn = useGeneralChatStore((s) => s.appendPendingTurn)
  const resolveTurnSuccess = useGeneralChatStore((s) => s.resolveTurnSuccess)
  const resolveTurnError = useGeneralChatStore((s) => s.resolveTurnError)
  const markTurnCancelled = useGeneralChatStore((s) => s.markTurnCancelled)

  const entitlements = usePlatformStore((s) => s.entitlements)

  const [draft, setDraft] = useState('')
  const abortRef = useRef<AbortController | null>(null)
  const activeTurnRef = useRef<{ sessionId: string; turnId: string } | null>(null)
  const threadEndRef = useRef<HTMLDivElement | null>(null)

  const { generalChatMutationAsync, generalChatIsPending } = useGeneralChatMutation()

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null
  const lastAnswerId = activeSession?.turns
    .slice()
    .reverse()
    .find((t) => t.response?.id)?.response?.id

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [activeSession?.turns.length])

  const submitQuestion = async (questionText: string) => {
    const trimmed = questionText.trim()
    if (!trimmed || generalChatIsPending) return

    setDraft('')
    const { sessionId, turnId } = appendPendingTurn(trimmed)
    activeTurnRef.current = { sessionId, turnId }

    // Enforce locked Airspace boundary immediately without invoking specialist tools
    const lower = trimmed.toLowerCase()
    if (AIRSPACE_KEYWORDS.some((kw) => lower.includes(kw)) && !entitlements.airspace) {
      resolveTurnSuccess(sessionId, turnId, {
        id: `locked-${turnId}`,
        conversationId: activeSession?.conversationId ?? sessionId,
        routedDomain: 'airspace',
        routingReason: 'Detected aerial / aviation request; Airspace is currently locked.',
        accessStatus: 'locked',
        summary:
          'Poseidon Airspace is not yet enabled for your account and is coming later. I cannot invoke aerial or drone intelligence tools. You can continue using Ask Poseidon, Marine, or Cyber.',
        limitations: ['Airspace tools are disabled until future release and explicit entitlement.'],
      })
      return
    }

    const controller = new AbortController()
    abortRef.current = controller

    try {
      const res = await generalChatMutationAsync({
        payload: {
          message: trimmed,
          conversationId: activeSession?.conversationId,
          previousAnswerId: lastAnswerId,
        },
        signal: controller.signal,
      })
      if (res?.data) {
        resolveTurnSuccess(sessionId, turnId, res.data)
      } else {
        resolveTurnError(sessionId, turnId, 'Poseidon returned an empty response. Please retry.')
      }
    } catch (err) {
      if (controller.signal.aborted) {
        markTurnCancelled(sessionId, turnId)
        return
      }
      resolveTurnError(
        sessionId,
        turnId,
        getApiErrorMessage(
          err,
          'General AI gateway (/api/v1/chat) is not reachable yet. You can retry or open Marine / Cyber directly.',
        ),
      )
    } finally {
      if (abortRef.current === controller) {
        abortRef.current = null
      }
      activeTurnRef.current = null
    }
  }

  const handleCancel = () => {
    abortRef.current?.abort()
    if (activeTurnRef.current) {
      markTurnCancelled(activeTurnRef.current.sessionId, activeTurnRef.current.turnId)
    }
    showPoseidonToast('info', 'Request cancelled.')
  }

  return (
    <div className="flex h-full w-full overflow-hidden bg-[var(--blue-50)]">
      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-20 bg-[var(--navy-900)]/25 md:hidden"
        />
      )}

      {/* Left Collapsible Conversation History Sidebar */}
      <aside
        aria-label="Ask Poseidon conversations"
        className={`flex h-full shrink-0 flex-col justify-between border-r border-[var(--blue-200)] bg-[var(--white)] transition-[width] duration-200 ${
          sidebarOpen
            ? 'fixed inset-y-0 left-0 z-30 w-[250px] shadow-[var(--shadow-float)] md:static md:z-auto md:shadow-none'
            : 'w-[48px]'
        }`}
      >
        <div className="flex flex-1 flex-col overflow-hidden p-2">
          <div className="flex items-center justify-between gap-2 pb-2">
            {sidebarOpen && (
              <span className="px-1.5 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--ink-500)]">
                Conversations
              </span>
            )}
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarOpen ? 'Collapse conversations' : 'Expand conversations'}
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[var(--navy-700)] hover:bg-[var(--blue-50)]"
            >
              <Icon
                icon={sidebarOpen ? ICONS.x : ICONS.menu}
                width={16}
                height={16}
                aria-hidden="true"
              />
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              startNewChat()
              if (window.innerWidth < 768) setSidebarOpen(false)
            }}
            className={`flex cursor-pointer items-center gap-2 rounded-xl bg-[var(--navy-900)] px-2.5 py-2 text-[12.5px] font-semibold text-[var(--white)] hover:bg-[var(--navy-700)] ${
              sidebarOpen ? 'justify-start' : 'justify-center'
            }`}
          >
            <Icon icon={ICONS.search} width={14} height={14} aria-hidden="true" />
            {sidebarOpen && <span>New chat</span>}
          </button>

          {sidebarOpen && (
            <div className="mt-4 flex-1 overflow-y-auto">
              <div className="flex items-center justify-between px-1 pb-1.5 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--ink-500)]">
                <span>Recent</span>
                {sessions.length > 0 && (
                  <button
                    type="button"
                    onClick={clearAllSessions}
                    className="cursor-pointer font-semibold normal-case tracking-normal text-[var(--blue-600)] hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>
              {sessions.length === 0 ? (
                <p className="px-1.5 py-2 text-[12px] text-[var(--ink-500)]">
                  No Ask Poseidon chats yet.
                </p>
              ) : (
                <ul className="space-y-1">
                  {sessions.map((session) => {
                    const active = session.id === activeSessionId
                    return (
                      <li key={session.id} className="group flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            selectSession(session.id)
                            if (window.innerWidth < 768) setSidebarOpen(false)
                          }}
                          className={`min-w-0 flex-1 cursor-pointer truncate rounded-lg px-2.5 py-1.5 text-left text-[12.5px] font-medium transition-colors ${
                            active
                              ? 'bg-[var(--blue-100)] font-semibold text-[var(--navy-900)]'
                              : 'text-[var(--ink-600)] hover:bg-[var(--blue-50)]'
                          }`}
                        >
                          {session.title}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${session.title}`}
                          onClick={() => deleteSession(session.id)}
                          className="hidden h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded text-[var(--ink-500)] hover:text-[var(--danger)] group-hover:inline-flex"
                        >
                          <Icon icon={ICONS.x} width={12} height={12} aria-hidden="true" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </aside>

      {/* Main Conversation Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6">
          <div className="mx-auto max-w-3xl space-y-5">
            {!activeSession ? (
              <div className="rounded-[20px] border border-[var(--blue-200)] bg-[var(--white)] p-5 shadow-[var(--shadow-card)] sm:p-7">
                <div className="flex items-start gap-3.5">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--blue-200)] bg-[var(--blue-50)]">
                    <LogoMark size={24} variant="blue" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--blue-600)]">
                      Ask Poseidon · Explorer Home
                    </p>
                    <h1 className="mt-1 text-[20px] font-extrabold tracking-[-0.02em] text-[var(--navy-900)] sm:text-[24px]">
                      Intelligence across every domain.
                    </h1>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-[var(--ink-600)]">
                      Ask naturally in plain English. Poseidon routes authorised questions across
                      General AI,{' '}
                      <button
                        type="button"
                        onClick={() => navigate('/marine')}
                        className="cursor-pointer font-semibold text-[var(--blue-600)] hover:underline"
                      >
                        Marine
                      </button>
                      , and{' '}
                      <button
                        type="button"
                        onClick={() => navigate('/cyber')}
                        className="cursor-pointer font-semibold text-[var(--blue-600)] hover:underline"
                      >
                        Cyber
                      </button>
                      .
                    </p>
                  </div>
                </div>

                <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {GENERAL_PROMPTS.map((item) => (
                    <button
                      key={item.prompt}
                      type="button"
                      onClick={() => void submitQuestion(item.prompt)}
                      className="flex cursor-pointer flex-col justify-between gap-2 rounded-[14px] border border-[var(--blue-200)] bg-[var(--blue-50)]/60 p-3.5 text-left transition-colors hover:border-[var(--blue-500)] hover:bg-[var(--white)]"
                    >
                      <span className="inline-flex w-fit rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-2.5 py-0.5 text-[10.5px] font-bold text-[var(--navy-700)]">
                        {item.domain}
                      </span>
                      <span className="text-[13px] font-medium leading-snug text-[var(--ink-900)]">
                        {item.prompt}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeSession.turns.map((turn, idx) => (
                <GeneralAnswerCard
                  key={turn.id}
                  turn={turn}
                  isLatest={idx === activeSession.turns.length - 1}
                  isPending={generalChatIsPending}
                  onCancel={handleCancel}
                  onRetry={(q) => void submitQuestion(q)}
                />
              ))
            )}
            <div ref={threadEndRef} />
          </div>
        </div>

        {/* Bottom Composer */}
        <div className="shrink-0 border-t border-[var(--blue-200)] bg-[var(--white)] px-3 py-2.5 sm:px-6 sm:py-3">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void submitQuestion(draft)
            }}
            className="mx-auto flex max-w-3xl items-center gap-2 rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)]/60 py-1.5 pl-4 pr-1.5 focus-within:border-[var(--blue-500)] focus-within:bg-[var(--white)]"
          >
            <input
              type="text"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Ask Poseidon anything, or describe a Marine or Cyber check…"
              aria-label="Ask Poseidon"
              className="min-w-0 flex-1 bg-transparent text-[13.5px] text-[var(--ink-900)] placeholder:text-[var(--ink-500)] focus:outline-none sm:text-[14.5px]"
            />
            {generalChatIsPending ? (
              <button
                type="button"
                onClick={handleCancel}
                aria-label="Cancel request"
                className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 rounded-full bg-[var(--danger)] px-3 text-[12px] font-semibold text-[var(--white)]"
              >
                <Icon icon={ICONS.square} width={11} height={11} aria-hidden="true" />
                Stop
              </button>
            ) : (
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label="Send question"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <Icon icon={ICONS.arrowRight} width={15} height={15} aria-hidden="true" />
              </button>
            )}
          </form>
        </div>
      </div>
    </div>
  )
}
