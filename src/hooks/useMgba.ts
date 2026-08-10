import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import mGBA, { type mGBAEmulator } from '@thenick775/mgba-wasm'
import { readSaveState, writeSaveState } from '../lib/saveStatePersistence'
import { useSaveStateStore } from '../store/saveStateStore'
import { selectEffectiveVolume, useAudioStore } from '../store/audioStore'

const DEFAULT_SAVE_SLOT = 0

export interface UseMgbaOptions {
  fileName?: string
  autoPlay?: boolean
  /**
   * Stable id the emulator's save state is stored under. The core names its
   * own auto save state after the rom's file name alone, which would collide
   * between identically named roms in different folders — so states are kept
   * in our own IndexedDB store keyed by this id instead.
   */
  saveStateId?: string
  /** Human readable name shown for the save state in the settings drawer. */
  saveStateLabel?: string
}

export interface UseMgbaControls {
  isReady: boolean
  isPlaying: boolean
  error: string | null
  play: () => void
  pause: () => void
  reset: () => void
  setSpeed: (multiplier: number) => void
  saveState: (slot?: number) => boolean
  loadState: (slot?: number) => boolean
}

export function useMgba(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  romBuffer: ArrayBuffer | null,
  options: UseMgbaOptions = {},
): UseMgbaControls {
  const { fileName = 'game.gba', autoPlay = true, saveStateId, saveStateLabel } = options
  const moduleRef = useRef<mGBAEmulator | null>(null)
  const [isReady, setIsReady] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const buffer = romBuffer
    if (!canvas || !buffer) return

    let cancelled = false
    setIsReady(false)
    setIsPlaying(false)
    setError(null)

    // Reading the state out of the core is synchronous, so this stays safe to
    // call while tearing down: the bytes are copied out before the module is
    // quit, and only the IndexedDB write (which outlives this component)
    // happens asynchronously.
    function captureSaveState() {
      const emulator = moduleRef.current
      if (!emulator || !saveStateId) return

      try {
        emulator.forceAutoSaveState()
        const captured = emulator.getAutoSaveState()
        if (!captured) return

        const data = captured.data.slice()
        void writeSaveState(saveStateId, saveStateLabel ?? fileName, data)
          .then(({ romId, label, savedAt }) =>
            useSaveStateStore.getState().upsertSaveState({ romId, label, savedAt }),
          )
          .catch((err) => console.error('Failed to persist the save state', err))
      } catch (err) {
        console.error('Failed to capture the save state', err)
      }
    }

    async function boot(canvas: HTMLCanvasElement, buffer: ArrayBuffer) {
      try {
        const emulator = await mGBA({ canvas })
        if (cancelled) {
          emulator.quitMgba()
          return
        }
        await emulator.FSInit()

        // The core's own auto save state is keyed by file name only, so letting
        // it restore automatically could resume a same-named rom from another
        // folder. We restore from our own store below instead.
        emulator.setCoreSettings({ restoreAutoSaveStateOnLoad: false })

        const file = new File([buffer], fileName)
        await new Promise<void>((resolve) => emulator.uploadRom(file, () => resolve()))
        if (cancelled) {
          emulator.quitMgba()
          return
        }

        const loaded = emulator.loadGame(`${emulator.filePaths().gamePath}/${file.name}`)
        if (!loaded) throw new Error('Failed to load ROM into the mGBA core.')

        const stored = saveStateId ? await readSaveState(saveStateId) : null
        if (cancelled) {
          emulator.quitMgba()
          return
        }
        if (stored && emulator.autoSaveStateName) {
          await emulator.uploadAutoSaveState(emulator.autoSaveStateName, stored.data)
          emulator.loadAutoSaveState()
        }

        // Read straight from the store so the starting volume is current
        // without the volume becoming a dependency of this boot effect —
        // changing it must not restart the emulator.
        emulator.setVolume(selectEffectiveVolume(useAudioStore.getState()))

        if (autoPlay) {
          emulator.resumeGame()
          setIsPlaying(true)
        } else {
          emulator.pauseGame()
        }

        moduleRef.current = emulator
        setIsReady(true)
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to start the emulator.')
        }
      }
    }

    boot(canvas, buffer)

    // Closing the tab tears the page down without running React cleanups.
    window.addEventListener('pagehide', captureSaveState)

    return () => {
      cancelled = true
      window.removeEventListener('pagehide', captureSaveState)
      captureSaveState()
      try {
        // The Emscripten runtime unwinds its C stack by throwing on exit;
        // left uncaught, that exception surfaces during this unmount and
        // takes the whole React tree down with it (blank screen on navigating
        // away from the player, even though the route itself is fine).
        moduleRef.current?.quitMgba()
      } catch (err) {
        console.error('Failed to cleanly shut down the mGBA core', err)
      }
      moduleRef.current = null
      setIsReady(false)
      setIsPlaying(false)
    }
  }, [canvasRef, romBuffer, fileName, autoPlay, saveStateId, saveStateLabel])

  // Volume changes apply to the running core right away.
  const effectiveVolume = useAudioStore(selectEffectiveVolume)
  useEffect(() => {
    moduleRef.current?.setVolume(effectiveVolume)
  }, [effectiveVolume])

  const play = useCallback(() => {
    if (!moduleRef.current) return
    moduleRef.current.resumeGame()
    setIsPlaying(true)
  }, [])

  const pause = useCallback(() => {
    if (!moduleRef.current) return
    moduleRef.current.pauseGame()
    setIsPlaying(false)
  }, [])

  const reset = useCallback(() => {
    if (!moduleRef.current) return
    moduleRef.current.quickReload()
    setIsPlaying(true)
  }, [])

  const setSpeed = useCallback((multiplier: number) => {
    moduleRef.current?.setFastForwardMultiplier(multiplier)
  }, [])

  const saveState = useCallback((slot: number = DEFAULT_SAVE_SLOT) => {
    return moduleRef.current?.saveState(slot) ?? false
  }, [])

  const loadState = useCallback((slot: number = DEFAULT_SAVE_SLOT) => {
    return moduleRef.current?.loadState(slot) ?? false
  }, [])

  return { isReady, isPlaying, error, play, pause, reset, setSpeed, saveState, loadState }
}
