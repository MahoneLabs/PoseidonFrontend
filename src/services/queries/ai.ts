import { useQuery } from '@tanstack/react-query'
import { aiService } from '../index'

export const AI_QUERY_KEYS = {
  GET_ANSWER_EVENTS: 'getAnswerEvents',
  GET_LIVE_FEED: 'getLiveFeed',
} as const

export const UseGetLiveFeedQuery = (enabled: boolean = true) => {
  const {
    data: liveFeedData,
    isLoading: liveFeedIsLoading,
    isError: liveFeedIsError,
  } = useQuery({
    queryKey: [AI_QUERY_KEYS.GET_LIVE_FEED],
    queryFn: async ({ signal }) =>
      await aiService.askService(
        { question: 'Which vessels switched off AIS inside our EEZ in the last 90 days?' },
        signal,
      ),
    enabled,
    staleTime: 1000 * 60 * 10,
    retry: 1,
  })

  return {
    liveFeedData,
    liveFeedIsLoading,
    liveFeedIsError,
  }
}

export const UseGetAnswerEventsQuery = (
  answerId: string | null | undefined,
  cursor?: string | null,
  enabled: boolean = true,
) => {
  const {
    data: answerEventsData,
    isLoading: answerEventsIsLoading,
    isFetching: answerEventsIsFetching,
    isError: answerEventsIsError,
    refetch: refetchAnswerEvents,
  } = useQuery({
    queryKey: [AI_QUERY_KEYS.GET_ANSWER_EVENTS, answerId, cursor ?? 'initial'],
    queryFn: async ({ signal }) =>
      await aiService.getAnswerEventsService(answerId as string, cursor, signal),
    enabled: Boolean(answerId) && enabled,
  })

  return {
    answerEventsData,
    answerEventsIsLoading,
    answerEventsIsFetching,
    answerEventsIsError,
    refetchAnswerEvents,
  }
}
