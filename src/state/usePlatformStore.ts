import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type PoseidonDomain = 'general' | 'marine' | 'cyber' | 'airspace'
export type PoseidonPlan = 'explorer' | 'advanced' | 'professional' | 'enterprise'
export type AuthProvider = 'google' | 'apple' | 'email'

export interface PlatformUser {
  id: string
  name: string
  email: string
  provider: AuthProvider
}

export interface DomainEntitlements {
  general: boolean
  marine: boolean
  cyberPreview: boolean
  airspace: boolean
}

interface PlatformState {
  activeDomain: PoseidonDomain
  user: PlatformUser | null
  plan: PoseidonPlan
  entitlements: DomainEntitlements
  waitlistedPlans: PoseidonPlan[]
  tourCompleted: boolean
  settingsOpen: boolean

  setActiveDomain: (domain: PoseidonDomain) => void
  setUser: (user: PlatformUser | null) => void
  setEntitlements: (entitlements: Partial<DomainEntitlements>) => void
  joinWaitlist: (plan: PoseidonPlan) => void
  completeTour: () => void
  resetTour: () => void
  setSettingsOpen: (open: boolean) => void
  signOut: () => void
}

const DEFAULT_ENTITLEMENTS: DomainEntitlements = {
  general: true,
  marine: true,
  cyberPreview: true,
  airspace: false,
}

export const usePlatformStore = create<PlatformState>()(
  persist(
    (set) => ({
      activeDomain: 'general',
      user: null,
      plan: 'explorer',
      entitlements: DEFAULT_ENTITLEMENTS,
      waitlistedPlans: [],
      tourCompleted: false,
      settingsOpen: false,

      setActiveDomain: (activeDomain) =>
        set((state) => {
          if (activeDomain === 'airspace' && !state.entitlements.airspace) {
            return state
          }
          return { activeDomain }
        }),

      setUser: (user) => set({ user }),

      setEntitlements: (partial) =>
        set((state) => ({
          entitlements: {
            ...state.entitlements,
            ...partial,
            airspace: false,
          },
        })),

      joinWaitlist: (plan) =>
        set((state) => {
          if (plan === 'explorer' || state.waitlistedPlans.includes(plan)) {
            return state
          }
          return { waitlistedPlans: [...state.waitlistedPlans, plan] }
        }),

      completeTour: () => set({ tourCompleted: true }),
      resetTour: () => set({ tourCompleted: false }),
      setSettingsOpen: (settingsOpen) => set({ settingsOpen }),

      signOut: () =>
        set({
          user: null,
          plan: 'explorer',
          entitlements: DEFAULT_ENTITLEMENTS,
          settingsOpen: false,
        }),
    }),
    {
      name: 'poseidon-platform-v1',
      partialize: (state) => ({
        activeDomain: state.activeDomain,
        user: state.user,
        plan: state.plan,
        waitlistedPlans: state.waitlistedPlans,
        tourCompleted: state.tourCompleted,
      }),
    },
  ),
)
