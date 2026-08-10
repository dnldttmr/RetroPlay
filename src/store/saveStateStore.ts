import { create } from 'zustand'
import type { SaveStateSummary } from '../lib/saveStatePersistence'

interface SaveStateState {
  saveStates: SaveStateSummary[]
  setSaveStates: (saveStates: SaveStateSummary[]) => void
  upsertSaveState: (saveState: SaveStateSummary) => void
  removeSaveState: (romId: string) => void
}

export const useSaveStateStore = create<SaveStateState>((set) => ({
  saveStates: [],
  setSaveStates: (saveStates) => set({ saveStates }),
  upsertSaveState: (saveState) =>
    set((state) => ({
      saveStates: [
        saveState,
        ...state.saveStates.filter((entry) => entry.romId !== saveState.romId),
      ].sort((a, b) => b.savedAt - a.savedAt),
    })),
  removeSaveState: (romId) =>
    set((state) => ({
      saveStates: state.saveStates.filter((entry) => entry.romId !== romId),
    })),
}))
