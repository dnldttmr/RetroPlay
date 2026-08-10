import { create } from 'zustand'

const STORAGE_KEY = 'openmgba:audio'
const DEFAULT_VOLUME = 1

interface PersistedAudio {
  volume: number
  isMuted: boolean
}

function loadInitial(): PersistedAudio {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return { volume: DEFAULT_VOLUME, isMuted: false }
    const parsed = JSON.parse(raw) as Partial<PersistedAudio>
    return {
      volume: typeof parsed.volume === 'number' ? clampVolume(parsed.volume) : DEFAULT_VOLUME,
      isMuted: parsed.isMuted === true,
    }
  } catch {
    return { volume: DEFAULT_VOLUME, isMuted: false }
  }
}

function clampVolume(volume: number): number {
  return Math.min(1, Math.max(0, volume))
}

function persist(state: PersistedAudio) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

interface AudioState extends PersistedAudio {
  setVolume: (volume: number) => void
  toggleMuted: (muted?: boolean) => void
}

export const useAudioStore = create<AudioState>((set, get) => ({
  ...loadInitial(),
  setVolume: (volume) => {
    // Dragging the slider up is an implicit unmute, which is what every other
    // player does — otherwise the slider appears to do nothing while muted.
    const next = { volume: clampVolume(volume), isMuted: volume === 0 ? get().isMuted : false }
    set(next)
    persist(next)
  },
  toggleMuted: (muted) => {
    const next = { volume: get().volume, isMuted: muted ?? !get().isMuted }
    set(next)
    persist(next)
  },
}))

/** Volume the emulator should actually play at, muting folded in. */
export function selectEffectiveVolume(state: AudioState): number {
  return state.isMuted ? 0 : state.volume
}
