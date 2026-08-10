import { useEffect, useMemo, useRef } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useLibraryStore } from '../store/libraryStore'
import { useRecentlyPlayedStore } from '../store/recentlyPlayedStore'
import { useMgba } from '../hooks/useMgba'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { CanvasContainer } from '../components/layout/CanvasContainer'
import { ControlOverlay } from '../components/layout/ControlOverlay'
import { VolumeControl } from '../components/layout/VolumeControl'

export function PlayerScreen() {
  const { romId } = useParams<{ romId: string }>()
  const activeRomId = romId ? decodeURIComponent(romId) : null
  const roms = useLibraryStore((state) => state.roms)
  const recordPlayed = useRecentlyPlayedStore((state) => state.recordPlayed)
  const navigate = useNavigate()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  const rom = useMemo(() => roms.find((r) => r.id === activeRomId) ?? null, [roms, activeRomId])

  const { isReady, isPlaying, error, play, pause, reset } = useMgba(canvasRef, rom?.data ?? null, {
    fileName: rom?.fileName,
    saveStateId: rom?.id,
    saveStateLabel: rom?.header.title || rom?.fileName,
  })

  useDocumentTitle(`${rom?.header.title || rom?.fileName || 'Bibliothek'} · OpenmGBA`)

  useEffect(() => {
    if (isReady && rom) recordPlayed(rom.id)
  }, [isReady, rom, recordPlayed])

  return (
    <div className="flex h-screen flex-col bg-neutral-950 text-neutral-100">
      <header className="flex h-14 shrink-0 items-center gap-4 border-b border-neutral-800 bg-neutral-950 px-4">
        <button
          type="button"
          onClick={() => navigate('/game-boy-advance')}
          className="rounded-md px-3 py-1.5 font-mono text-sm text-neutral-300 hover:bg-neutral-800 hover:text-neutral-100"
        >
          ← Bibliothek
        </button>
        <span className="truncate text-sm text-neutral-400">
          {rom?.header.title || rom?.fileName}
        </span>
        <div className="ml-auto">
          <VolumeControl />
        </div>
      </header>
      {rom ? (
        <>
          <CanvasContainer canvasRef={canvasRef} isReady={isReady} error={error} />
          <ControlOverlay
            isReady={isReady}
            isPlaying={isPlaying}
            onPlayPause={() => (isPlaying ? pause() : play())}
            onReset={reset}
          />
        </>
      ) : (
        <div className="flex flex-1 items-center justify-center">
          <p className="text-sm text-neutral-500">ROM nicht gefunden.</p>
        </div>
      )}
    </div>
  )
}
