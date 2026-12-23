import { useQuery } from '@tanstack/react-query'
import { cyberService } from '../index'

export const CYBER_QUERY_KEYS = {
  PREVIEW: 'cyberPreview',
  SKILLS: 'cyberSkills',
  OBSERVATIONS: 'cyberOpsObservations',
  INCIDENTS: 'cyberOpsIncidents',
} as const

// ── Guided Cyber Preview (GET /skills/cyber/preview) ──────────────────────────
export const useCyberPreviewQuery = (enabled: boolean = true) => {
  const {
    data: cyberPreviewData,
    isLoading: cyberPreviewIsLoading,
    isError: cyberPreviewIsError,
    refetch: refetchCyberPreview,
  } = useQuery({
    queryKey: [CYBER_QUERY_KEYS.PREVIEW],
    queryFn: async ({ signal }) => await cyberService.getPreviewService(signal),
    enabled,
    retry: false,
    staleTime: 1000 * 60 * 5,
  })

  return {
    cyberPreviewData,
    cyberPreviewIsLoading,
    cyberPreviewIsError,
    refetchCyberPreview,
  }
}

// ── Cyber Skill Registry (GET /skills/cyber) ──────────────────────────────────
export const useCyberSkillsQuery = (enabled: boolean = true) => {
  const {
    data: cyberSkillsData,
    isLoading: cyberSkillsIsLoading,
    isError: cyberSkillsIsError,
    refetch: refetchCyberSkills,
  } = useQuery({
    queryKey: [CYBER_QUERY_KEYS.SKILLS],
    queryFn: async ({ signal }) => await cyberService.listSkillsService(signal),
    enabled,
    retry: false,
    staleTime: 1000 * 60 * 5,
  })

  return {
    cyberSkillsData,
    cyberSkillsIsLoading,
    cyberSkillsIsError,
    refetchCyberSkills,
  }
}

// ── Cyber Ops Observations (GET /cyber/ops/observations) ──────────────────────
export const useCyberObservationsQuery = (enabled: boolean = false) => {
  const {
    data: cyberObservationsData,
    isLoading: cyberObservationsIsLoading,
    isError: cyberObservationsIsError,
    refetch: refetchCyberObservations,
  } = useQuery({
    queryKey: [CYBER_QUERY_KEYS.OBSERVATIONS],
    queryFn: async ({ signal }) => await cyberService.getObservationsService(signal),
    enabled,
    retry: false,
  })

  return {
    cyberObservationsData,
    cyberObservationsIsLoading,
    cyberObservationsIsError,
    refetchCyberObservations,
  }
}

// ── Cyber Ops Incidents (GET /cyber/ops/incidents) ────────────────────────────
export const useCyberIncidentsQuery = (enabled: boolean = false) => {
  const {
    data: cyberIncidentsData,
    isLoading: cyberIncidentsIsLoading,
    isError: cyberIncidentsIsError,
    refetch: refetchCyberIncidents,
  } = useQuery({
    queryKey: [CYBER_QUERY_KEYS.INCIDENTS],
    queryFn: async ({ signal }) => await cyberService.getIncidentsService(signal),
    enabled,
    retry: false,
  })

  return {
    cyberIncidentsData,
    cyberIncidentsIsLoading,
    cyberIncidentsIsError,
    refetchCyberIncidents,
  }
}
