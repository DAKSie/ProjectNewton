import { create } from 'zustand'

export type ToastVariant = 'info' | 'success' | 'warning' | 'error'

export interface ToastData {
  id: number
  variant: ToastVariant
  title: string
  description?: string
}

interface ToastState {
  toasts: ToastData[]
  push: (toast: Omit<ToastData, 'id'>) => void
  dismiss: (id: number) => void
}

const TOAST_DURATION_MS = 4500
let nextId = 0

export const useToastStore = create<ToastState>()((set) => ({
  toasts: [],
  push: (data) => {
    const id = nextId++
    set((s) => ({ toasts: [...s.toasts, { ...data, id }] }))
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }))
    }, TOAST_DURATION_MS)
  },
  dismiss: (id) => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}))

/**
 * Imperative API usable from anywhere (components, stores, async handlers):
 *   toast.success('Experiment saved')
 *   toast.error('Could not load simulation', 'Check your connection')
 */
function makeToast(variant: ToastVariant) {
  return (title: string, description?: string) =>
    useToastStore
      .getState()
      .push(description ? { variant, title, description } : { variant, title })
}

export const toast = {
  info: makeToast('info'),
  success: makeToast('success'),
  warning: makeToast('warning'),
  error: makeToast('error'),
}
