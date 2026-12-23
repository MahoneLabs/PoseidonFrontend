import { useCallback, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Icon } from '@iconify/react'
import { LogoLockup, LogoMark } from '../assets/Logo'
import { ICONS } from '../lib/icons'
import {
  speak,
  stopSpeaking,
  switchVoiceGender,
  useIsSpeaking,
  useTapToSpeak,
} from '../hooks/useTapToSpeak'
import { buildFullExplanationSpeech } from '../lib/voiceNarrator'
import {
  UseAskMutation,
  UseCreateBriefingMutation,
  UseTranscribeMutation,
} from '../services/mutations/ai'
import { getApiErrorMessage } from '../services/utils'
import { showPoseidonToast } from '../utils/toast'
import { useWorkspaceStore } from '../state/useWorkspaceStore'
import { AnswerCard } from './AnswerCard'
import { BriefingModal } from './BriefingModal'
import { VoiceHelpModal } from './VoiceHelpModal'
import { VoiceWaveformBar } from '../components/VoiceWaveformBar'

const STARTER_PROMPTS = [
  {
    icon: ICONS.ship,
    label: 'Which vessels switched off AIS inside our EEZ in the last 90 days?',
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
    label: 'Which vessels were loitering far offshore in the last 30 days?',
  },
]

export function WorkspacePage({ embedded = false }: { embedded?: boolean } = {}) {
  const sidebarOpen = useWorkspaceStore((s) => s.sidebarOpen)
  const toggleSidebar = useWorkspaceStore((s) => s.toggleSidebar)
  const setSidebarOpen = useWorkspaceStore((s) => s.setSidebarOpen)
  const sessions = useWorkspaceStore((s) => s.sessions)
  const activeSessionId = useWorkspaceStore((s) => s.activeSessionId)
  const startNewChat = useWorkspaceStore((s) => s.startNewChat)
  const selectSession = useWorkspaceStore((s) => s.selectSession)
  const deleteSession = useWorkspaceStore((s) => s.deleteSession)
  const clearAllSessions = useWorkspaceStore((s) => s.clearAllSessions)
  const setActiveTab = useWorkspaceStore((s) => s.setActiveTab)
  const appendPendingTurn = useWorkspaceStore((s) => s.appendPendingTurn)
  const resolveTurnSuccess = useWorkspaceStore((s) => s.resolveTurnSuccess)
  const resolveTurnError = useWorkspaceStore((s) => s.resolveTurnError)
  const openBriefing = useWorkspaceStore((s) => s.openBriefing)
  const setVoiceHelpOpen = useWorkspaceStore((s) => s.setVoiceHelpOpen)
  const dispatchMapCommand = useWorkspaceStore((s) => s.dispatchMapCommand)
  const triggerLoadMore = useWorkspaceStore((s) => s.triggerLoadMore)
  const selectedEventId = useWorkspaceStore((s) => s.selectedEventId)
  const voiceGender = useWorkspaceStore((s) => s.voiceGender)
  const isSpeaking = useIsSpeaking()

  const [input, setInput] = useState('')
  const inputRef = useRef<HTMLInputElement | null>(null)
  const threadEndRef = useRef<HTMLDivElement | null>(null)
  const { askMutationAsync, askIsPending } = UseAskMutation()
  const { transcribeMutationAsync, transcribeIsPending } = UseTranscribeMutation()
  const { createBriefingMutationAsync } = UseCreateBriefingMutation()

  const activeSession = sessions.find((s) => s.id === activeSessionId) ?? null
  const lastAnswer = activeSession?.turns
    .slice()
    .reverse()
    .find((t) => t.answer?.id)?.answer
  const lastAnswerId = lastAnswer?.id
  const hasResults = Boolean(
    lastAnswer &&
      lastAnswer.status !== 'error' &&
      ((lastAnswer.events?.length ?? 0) > 0 || Boolean(lastAnswer.sources)),
  )

  // Handle completed voice recording via POST /api/transcribe
  const handleVoiceAudio = useCallback(
    async (audioBlob: Blob) => {
      try {
        const res = await transcribeMutationAsync(audioBlob)
        const payload = res?.data
        if (!payload) return

        const cmd = payload.command
        if (cmd?.action) {
          switch (cmd.action) {
            case 'zoom_to':
              setActiveTab('map')
              dispatchMapCommand({
                type: 'zoom_to',
                placeId: cmd.placeId,
                placeKind: cmd.placeKind,
                placeName: cmd.placeName,
              })
              showPoseidonToast('info', `Zooming to ${cmd.placeName || cmd.placeId || 'location'}`)
              return
            case 'zoom_in':
              setActiveTab('map')
              dispatchMapCommand({ type: 'zoom_in' })
              return
            case 'zoom_out':
              setActiveTab('map')
              dispatchMapCommand({ type: 'zoom_out' })
              return
            case 'show_map':
              setActiveTab('map')
              return
            case 'show_results':
              setActiveTab('table')
              return
            case 'show_sources':
              setActiveTab('sources')
              return
            case 'make_briefing':
              if (lastAnswer?.id) {
                try {
                  const briefRes = await createBriefingMutationAsync({ answerId: lastAnswer.id })
                  if (briefRes?.data) openBriefing(briefRes.data)
                } catch {
                  // Toast handled by mutation
                }
              } else {
                showPoseidonToast('info', 'Ask a question first to generate a briefing.')
              }
              return
            case 'load_more':
              setActiveTab('table')
              triggerLoadMore()
              return
            case 'read_summary':
              if (lastAnswer) {
                speak(buildFullExplanationSpeech(lastAnswer, selectedEventId))
              } else {
                showPoseidonToast('info', 'No answer to read aloud yet.')
              }
              return
            case 'stop':
              stopSpeaking()
              return
            case 'new_chat':
              stopSpeaking()
              startNewChat()
              return
            case 'help':
              setVoiceHelpOpen(true)
              return
            default:
              break
          }
        }

        const spokenText = (payload.text || '').trim()
        if (!spokenText) {
          // Silence or accidental tap: do nothing
          return
        }

        // Put spoken question into the input box so user can review/edit before tapping Send
        setInput(spokenText)
        window.requestAnimationFrame(() => inputRef.current?.focus())
      } catch {
        // Error toast already handled by UseTranscribeMutation
      }
    },
    [
      createBriefingMutationAsync,
      dispatchMapCommand,
      lastAnswer,
      openBriefing,
      selectedEventId,
      setActiveTab,
      setVoiceHelpOpen,
      startNewChat,
      transcribeMutationAsync,
      triggerLoadMore,
    ],
  )

  const voice = useTapToSpeak({
    onAudioReady: handleVoiceAudio,
  })

  // Start collapsed into icon rail on narrow screens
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
        getApiErrorMessage(
          err,
          'Could not reach the Poseidon server. Check your connection and retry.',
        ),
      )
    }
  }

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    void submitQuestion(input)
  }

  const handleSelectSession = (id: string) => {
    selectSession(id)
    if (window.innerWidth < 768) {
      setSidebarOpen(false)
    }
  }

  const handleStartNewChat = () => {
    startNewChat()
    if (window.innerWidth < 768) {
      setSidebarOpen(false)
    }
  }

  return (
    <div
      className={`${
        embedded ? 'relative h-full' : 'fixed inset-0'
      } flex w-full overflow-hidden overscroll-none bg-[var(--blue-50)] text-[var(--ink-900)]`}
    >
      {/* Mobile-only subtle tap-to-close scrim when sidebar is expanded (no blur) */}
      {sidebarOpen && (
        <div
          aria-hidden="true"
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-[var(--navy-900)]/25 md:hidden"
        />
      )}

      {/* LEFT COLLAPSIBLE RAIL / SIDEBAR — overlays cleanly on phones, shifts whole app on tablet/desktop */}
      <aside
        aria-label="Workspace navigation"
        className={`flex h-full shrink-0 flex-col justify-between border-r border-[var(--white)]/12 bg-[var(--navy-900)] text-[var(--blue-100)] transition-[width] duration-200 ease-out ${
          sidebarOpen
            ? 'fixed inset-y-0 left-0 z-40 w-[264px] max-w-[82vw] shadow-[var(--shadow-float)] md:static md:z-auto md:w-[256px] md:shadow-none'
            : 'w-[48px] sm:w-[60px]'
        }`}
      >
        <div className="flex flex-1 flex-col overflow-hidden">
          {/* Top Brand + Sidebar Toggle Row */}
          <div
            className={`flex h-14 items-center ${
              sidebarOpen ? 'justify-between px-3.5' : 'justify-center px-2'
            }`}
          >
            {sidebarOpen ? (
              <>
                <Link to="/" aria-label="Poseidon home" className="rounded-lg">
                  <LogoLockup variant="dark" size={23} />
                </Link>
                <button
                  type="button"
                  onClick={toggleSidebar}
                  title="Close sidebar"
                  aria-label="Close sidebar"
                  className="cursor-pointer rounded-lg p-1.5 text-[var(--blue-300)] transition-colors hover:bg-[var(--white)]/10 hover:text-[var(--white)]"
                >
                  <Icon icon={ICONS.x} width={18} height={18} aria-hidden="true" />
                </button>
              </>
            ) : (
              <Link
                to="/"
                title="Poseidon home"
                aria-label="Poseidon home"
                className="flex h-10 w-10 items-center justify-center rounded-xl transition-colors hover:bg-[var(--white)]/10"
              >
                <LogoMark size={24} variant="white" />
              </Link>
            )}
          </div>

          {/* Primary Navigation Icons / Labels */}
          <nav aria-label="Workspace actions" className="mt-1 flex flex-col gap-1 px-1.5 sm:px-2">
            {!sidebarOpen && (
              <button
                type="button"
                onClick={toggleSidebar}
                title="Open sidebar"
                aria-label="Open sidebar"
                className="flex h-9 w-9 cursor-pointer items-center justify-center self-center rounded-[10px] text-[var(--blue-300)] transition-colors hover:bg-[var(--white)]/10 hover:text-[var(--white)] sm:h-10 sm:w-10"
              >
                <Icon icon={ICONS.menu} width={18} height={18} aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={handleStartNewChat}
              title="New chat"
              aria-label="New chat"
              className={`flex cursor-pointer items-center rounded-[10px] bg-[var(--white)]/12 text-[14px] font-semibold text-[var(--white)] transition-colors hover:bg-[var(--white)]/20 ${
                sidebarOpen ? 'gap-3 px-3 py-2.5' : 'h-9 w-9 justify-center self-center sm:h-10 sm:w-10'
              }`}
            >
              <Icon icon={ICONS.search} width={17} height={17} className="shrink-0" aria-hidden="true" />
              {sidebarOpen && <span className="truncate">New chat</span>}
            </button>

            {hasResults && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('map')
                    if (window.innerWidth < 768) setSidebarOpen(false)
                  }}
                  title="Map view"
                  aria-label="Map view"
                  className={`flex cursor-pointer items-center rounded-[10px] text-[13px] font-semibold text-[var(--blue-100)]/85 transition-colors hover:bg-[var(--white)]/10 hover:text-[var(--white)] ${
                    sidebarOpen ? 'gap-3 px-3 py-2' : 'h-9 w-9 justify-center self-center sm:h-10 sm:w-10'
                  }`}
                >
                  <Icon icon={ICONS.mapPin} width={17} height={17} className="shrink-0" aria-hidden="true" />
                  {sidebarOpen && <span className="truncate">Map view</span>}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('table')
                    if (window.innerWidth < 768) setSidebarOpen(false)
                  }}
                  title="Vessel results"
                  aria-label="Vessel results"
                  className={`flex cursor-pointer items-center rounded-[10px] text-[13px] font-semibold text-[var(--blue-100)]/85 transition-colors hover:bg-[var(--white)]/10 hover:text-[var(--white)] ${
                    sidebarOpen ? 'gap-3 px-3 py-2' : 'h-9 w-9 justify-center self-center sm:h-10 sm:w-10'
                  }`}
                >
                  <Icon icon={ICONS.ship} width={17} height={17} className="shrink-0" aria-hidden="true" />
                  {sidebarOpen && <span className="truncate">Vessel results</span>}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('sources')
                    if (window.innerWidth < 768) setSidebarOpen(false)
                  }}
                  title="Sources & rules"
                  aria-label="Sources & rules"
                  className={`flex cursor-pointer items-center rounded-[10px] text-[13px] font-semibold text-[var(--blue-100)]/85 transition-colors hover:bg-[var(--white)]/10 hover:text-[var(--white)] ${
                    sidebarOpen ? 'gap-3 px-3 py-2' : 'h-9 w-9 justify-center self-center sm:h-10 sm:w-10'
                  }`}
                >
                  <Icon icon={ICONS.database} width={17} height={17} className="shrink-0" aria-hidden="true" />
                  {sidebarOpen && <span className="truncate">Sources &amp; rules</span>}
                </button>
              </>
            )}
          </nav>

          {/* Recent Chats (visible when sidebar is expanded) */}
          {sidebarOpen && (
            <div className="mt-6 flex-1 overflow-y-auto px-2.5 pb-4">
              <div className="flex items-center justify-between gap-2 px-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--blue-300)]/70">
                  Recent chats
                </p>
                {sessions.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      stopSpeaking()
                      clearAllSessions()
                    }}
                    className="cursor-pointer rounded px-1.5 py-0.5 text-[11px] font-semibold text-[var(--blue-300)]/80 transition-colors hover:bg-[var(--white)]/10 hover:text-[var(--white)]"
                  >
                    Clear all
                  </button>
                )}
              </div>
              {sessions.length === 0 ? (
                <p className="mt-2 px-2.5 text-[12px] text-[var(--blue-300)]/60">
                  Your recent chats will appear here.
                </p>
              ) : (
                <ul className="mt-2 space-y-1">
                  {sessions.map((session) => {
                    const isActive = session.id === activeSessionId
                    return (
                      <li key={session.id} className="group relative flex items-center">
                        <button
                          type="button"
                          onClick={() => handleSelectSession(session.id)}
                          className={`w-full cursor-pointer truncate rounded-[10px] py-2 pl-2.5 pr-8 text-left text-[13px] font-medium transition-colors ${
                            isActive
                              ? 'bg-[var(--blue-600)] text-[var(--white)]'
                              : 'text-[var(--blue-100)]/85 hover:bg-[var(--white)]/10 hover:text-[var(--white)]'
                          }`}
                        >
                          {session.title}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteSession(session.id)
                          }}
                          title="Delete chat"
                          aria-label={`Delete chat ${session.title}`}
                          className="absolute right-1.5 cursor-pointer rounded p-1 text-[var(--blue-300)] opacity-0 transition-opacity hover:bg-[var(--white)]/15 hover:text-[var(--white)] group-hover:opacity-100 focus:opacity-100"
                        >
                          <Icon icon={ICONS.x} width={13} height={13} aria-hidden="true" />
                        </button>
                      </li>
                    )
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Bottom Profile / Status Pill */}
        <div className="border-t border-[var(--white)]/12 p-2.5">
          <div
            className={`flex items-center rounded-[10px] ${
              sidebarOpen ? 'gap-2.5 px-2 py-1.5' : 'justify-center py-1'
            }`}
            title="Open Access · All times UTC"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--blue-600)] text-[11px] font-extrabold text-[var(--white)]">
              PO
            </span>
            {sidebarOpen && (
              <div className="min-w-0">
                <p className="truncate text-[13px] font-bold text-[var(--white)]">Open Access</p>
                <p className="truncate font-mono text-[11px] text-[var(--blue-300)]">
                  All times UTC
                </p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* MAIN CHAT AREA (shifts cleanly beside the rail/sidebar) */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar */}
        <header
          className={`flex h-14 shrink-0 items-center border-b border-[var(--blue-200)] bg-[var(--white)] px-3 sm:justify-between sm:px-4 ${
            lastAnswer ? 'justify-center' : 'justify-between'
          }`}
        >
          <div
            className={`min-w-0 items-center gap-2 ${
              lastAnswer ? 'hidden sm:flex' : 'flex'
            }`}
          >
            <span className="truncate text-[15px] font-bold text-[var(--navy-900)]">Poseidon</span>
            <span className="hidden rounded-full bg-[var(--blue-100)] px-2.5 py-0.5 text-[12px] font-semibold text-[var(--navy-700)] sm:inline-flex">
              Nigerian Waters
            </span>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {lastAnswer && (
              <div className="flex items-center gap-1.5">
                <div
                  role="group"
                  aria-label="Reading voice gender"
                  className="inline-flex rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] p-0.5 text-[11px] font-semibold"
                >
                  <button
                    type="button"
                    onClick={() => switchVoiceGender('female')}
                    aria-pressed={voiceGender === 'female'}
                    className={`cursor-pointer rounded-full px-2 py-1 transition-colors ${
                      voiceGender === 'female'
                        ? 'bg-[var(--white)] text-[var(--navy-900)] shadow-xs'
                        : 'text-[var(--ink-600)] hover:text-[var(--navy-900)]'
                    }`}
                  >
                    Female
                  </button>
                  <button
                    type="button"
                    onClick={() => switchVoiceGender('male')}
                    aria-pressed={voiceGender === 'male'}
                    className={`cursor-pointer rounded-full px-2 py-1 transition-colors ${
                      voiceGender === 'male'
                        ? 'bg-[var(--white)] text-[var(--navy-900)] shadow-xs'
                        : 'text-[var(--ink-600)] hover:text-[var(--navy-900)]'
                    }`}
                  >
                    Male
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => speak(buildFullExplanationSpeech(lastAnswer, selectedEventId))}
                  title={`Read latest answer aloud (${voiceGender} voice)`}
                  aria-label="Read latest answer aloud"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-[var(--blue-200)] bg-[var(--white)] px-2.5 py-1.5 text-[12px] font-semibold text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-50)] sm:px-3"
                >
                  <Icon icon={ICONS.volume2} width={14} height={14} aria-hidden="true" />
                  <span className="hidden sm:inline">Read aloud</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => setVoiceHelpOpen(true)}
              title="Voice commands"
              aria-label="Show voice commands"
              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--white)] text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-50)]"
            >
              <Icon icon={ICONS.info} width={15} height={15} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleStartNewChat}
              className="cursor-pointer rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] px-3 py-1.5 text-[12px] font-semibold text-[var(--navy-700)] hover:bg-[var(--blue-100)] sm:px-3.5"
            >
              New chat
            </button>
          </div>
        </header>

        {/* Empty ChatGPT-Style Welcome Stage OR Active Conversation */}
        {!activeSession ? (
          <main className="flex flex-1 flex-col items-center justify-center overflow-y-auto px-3 py-6 sm:px-6 sm:py-10">
            <div className="w-full max-w-2xl">
              <div className="text-center">
                <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-2xl border border-[var(--blue-200)] bg-[var(--white)] shadow-[var(--shadow-card)] sm:mb-4 sm:h-12 sm:w-12">
                  <LogoMark size={26} variant="blue" />
                </div>
                <h1 className="text-[22px] font-extrabold tracking-[-0.02em] text-[var(--navy-900)] sm:text-[34px]">
                  Where should we begin?
                </h1>
              </div>

              {/* Centered ChatGPT-Style Pill Composer */}
              <form
                onSubmit={handleFormSubmit}
                className={`mt-5 flex items-center gap-1 rounded-full border border-[var(--blue-200)] bg-[var(--white)] p-1.5 shadow-[var(--shadow-float)] focus-within:border-[var(--blue-500)] sm:mt-7 sm:gap-2 sm:p-2 ${
                  voice.isRecording ? '' : 'pl-3 sm:pl-5'
                }`}
              >
                {voice.isRecording ? (
                  <VoiceWaveformBar
                    levels={voice.levels}
                    onCancel={voice.cancel}
                    onStop={voice.stop}
                  />
                ) : (
                  <>
                    <input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={
                        transcribeIsPending
                          ? 'Transcribing voice note…'
                          : 'Ask Poseidon about ships, ports, or coastal activity…'
                      }
                      aria-label="Ask Poseidon a question"
                      className="min-w-0 flex-1 bg-transparent text-[13px] text-[var(--ink-900)] placeholder:text-[10.5px] placeholder:tracking-[-0.01em] placeholder:text-[var(--ink-500)] focus:outline-none sm:text-[15px] sm:placeholder:text-[15px] sm:placeholder:tracking-normal"
                    />
                    <button
                      type="button"
                      onClick={voice.toggle}
                      disabled={transcribeIsPending}
                      title="Speak a question or voice command"
                      aria-label="Start voice recording"
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-100)] disabled:cursor-not-allowed disabled:opacity-50 sm:h-10 sm:w-10"
                    >
                      <Icon icon={ICONS.mic} width={17} height={17} aria-hidden="true" />
                    </button>
                    <button
                      type="submit"
                      disabled={!input.trim() || askIsPending}
                      aria-label="Send question"
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-40 sm:h-10 sm:w-10"
                    >
                      <Icon icon={ICONS.arrowRight} width={18} height={18} aria-hidden="true" />
                    </button>
                  </>
                )}
              </form>

              {/* Starter Prompt List */}
              <ul className="mt-5 space-y-1 sm:mt-6 sm:space-y-1.5">
                {STARTER_PROMPTS.map((prompt) => (
                  <li key={prompt.label}>
                    <button
                      type="button"
                      onClick={() => void submitQuestion(prompt.label)}
                      className="flex w-full cursor-pointer items-start gap-2.5 rounded-[12px] px-3 py-2.5 text-left text-[13px] font-medium text-[var(--ink-600)] transition-colors hover:bg-[var(--white)] hover:text-[var(--navy-900)] sm:items-center sm:gap-3 sm:px-4 sm:py-3 sm:text-[14px]"
                    >
                      <Icon
                        icon={prompt.icon}
                        width={17}
                        height={17}
                        className="mt-0.5 shrink-0 text-[var(--blue-600)] sm:mt-0"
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
            <main className="flex-1 overflow-y-auto px-3 py-4 sm:px-6 sm:py-6">
              <div className="mx-auto max-w-5xl space-y-6 sm:space-y-8">
                {activeSession.turns.map((turn) => (
                  <div key={turn.id} className="space-y-4 sm:space-y-5">
                    {/* User Question Bubble */}
                    <div className="flex justify-end">
                      <div className="max-w-[92%] break-words rounded-[18px] rounded-tr-[6px] bg-[var(--navy-900)] px-4 py-2.5 text-[14px] font-medium text-[var(--white)] shadow-[var(--shadow-card)] sm:max-w-2xl sm:rounded-[20px] sm:px-5 sm:py-3 sm:text-[15px]">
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
            <div className="shrink-0 border-t border-[var(--blue-200)] bg-[var(--blue-50)] px-3 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] sm:px-6 sm:py-3">
              <form
                onSubmit={handleFormSubmit}
                className={`mx-auto flex max-w-4xl items-center gap-1 rounded-full border border-[var(--blue-200)] bg-[var(--white)] p-1.5 shadow-[var(--shadow-card)] focus-within:border-[var(--blue-500)] sm:gap-2 ${
                  voice.isRecording ? '' : 'pl-3 sm:pl-5'
                }`}
              >
                {voice.isRecording ? (
                  <VoiceWaveformBar
                    levels={voice.levels}
                    onCancel={voice.cancel}
                    onStop={voice.stop}
                  />
                ) : (
                  <>
                    <input
                      ref={inputRef}
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      placeholder={
                        transcribeIsPending
                          ? 'Transcribing voice note…'
                          : 'Ask a follow-up question or say a command…'
                      }
                      aria-label="Ask a follow-up question"
                      className="min-w-0 flex-1 bg-transparent text-[13px] text-[var(--ink-900)] placeholder:text-[11px] placeholder:tracking-[-0.01em] placeholder:text-[var(--ink-500)] focus:outline-none sm:text-[14px] sm:placeholder:text-[14px] sm:placeholder:tracking-normal"
                    />
                    <button
                      type="button"
                      onClick={voice.toggle}
                      disabled={transcribeIsPending}
                      title="Speak a question or voice command"
                      aria-label="Start voice recording"
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[var(--blue-200)] bg-[var(--blue-50)] text-[var(--navy-700)] transition-colors hover:bg-[var(--blue-100)] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Icon icon={ICONS.mic} width={16} height={16} aria-hidden="true" />
                    </button>
                    <button
                      type="submit"
                      disabled={!input.trim() || askIsPending}
                      aria-label="Send follow-up question"
                      className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[var(--blue-600)] text-[var(--white)] transition-colors hover:bg-[var(--navy-700)] disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Icon icon={ICONS.arrowRight} width={16} height={16} aria-hidden="true" />
                    </button>
                  </>
                )}
              </form>
              <p className="mt-1.5 text-center text-[11px] text-[var(--ink-500)]">
                Data from Global Fishing Watch (CC BY-NC 4.0) &middot; All times UTC
              </p>
            </div>
          </>
        )}
      </div>

      {/* Always-accessible floating Stop Reading bar while Poseidon is speaking */}
      {isSpeaking && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 right-4 z-[60] flex items-center gap-2.5 rounded-full border border-[var(--navy-700)] bg-[var(--navy-900)] py-2 pl-3.5 pr-2 text-[12px] font-semibold text-[var(--white)] shadow-[var(--shadow-float)] sm:bottom-6 sm:right-6 print:hidden"
        >
          <span className="inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
            <span className="h-2 w-[2.5px] animate-pulse rounded-full bg-[var(--blue-300)]" />
            <span className="h-3.5 w-[2.5px] animate-bounce rounded-full bg-[var(--blue-300)]" />
            <span className="h-2.5 w-[2.5px] animate-pulse rounded-full bg-[var(--blue-300)]" />
          </span>
          <span className="hidden sm:inline">Reading aloud…</span>
          <div
            role="group"
            aria-label="Switch active voice gender"
            className="inline-flex rounded-full border border-[var(--white)]/20 bg-[var(--white)]/10 p-0.5 text-[11px] font-semibold"
          >
            <button
              type="button"
              onClick={() => switchVoiceGender('female')}
              aria-pressed={voiceGender === 'female'}
              className={`cursor-pointer rounded-full px-2 py-0.5 transition-colors ${
                voiceGender === 'female'
                  ? 'bg-[var(--white)] text-[var(--navy-900)]'
                  : 'text-[var(--blue-100)] hover:text-[var(--white)]'
              }`}
            >
              Female
            </button>
            <button
              type="button"
              onClick={() => switchVoiceGender('male')}
              aria-pressed={voiceGender === 'male'}
              className={`cursor-pointer rounded-full px-2 py-0.5 transition-colors ${
                voiceGender === 'male'
                  ? 'bg-[var(--white)] text-[var(--navy-900)]'
                  : 'text-[var(--blue-100)] hover:text-[var(--white)]'
              }`}
            >
              Male
            </button>
          </div>
          <button
            type="button"
            onClick={stopSpeaking}
            aria-label="Stop reading aloud"
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[var(--danger)] px-3 py-1 text-[12px] font-bold text-[var(--white)] transition-opacity hover:opacity-90"
          >
            <Icon icon={ICONS.square} width={10} height={10} aria-hidden="true" />
            Stop
          </button>
        </div>
      )}

      <BriefingModal />
      <VoiceHelpModal />
    </div>
  )
}
