import { create } from 'zustand'

/**
 * Ephemeral UI state that multiple layout components need to coordinate on
 * (e.g. the navbar hamburger toggles the sidebar rendered elsewhere).
 * Deliberately not persisted.
 */
interface UiState {
  sidebarOpen: boolean
  setSidebarOpen: (open: boolean) => void
  toggleSidebar: () => void
}

export const useUiStore = create<UiState>()((set) => ({
  sidebarOpen: false,
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
}))
