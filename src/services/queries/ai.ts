import { useQuery } from '@tanstack/react-query'
import { aiService } from '../index'

export const AI_QUERY_KEYS = {
  GET_ANSWER_EVENTS: 'getAnswerEvents',
} as const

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
