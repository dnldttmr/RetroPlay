import { useAudioStore } from '../../store/audioStore'
import { SpeakerIcon, SpeakerMutedIcon } from '../icons/Icons'

export function VolumeControl() {
  const volume = useAudioStore((state) => state.volume)
  const isMuted = useAudioStore((state) => state.isMuted)
  const setVolume = useAudioStore((state) => state.setVolume)
  const toggleMuted = useAudioStore((state) => state.toggleMuted)

  const isSilent = isMuted || volume === 0
  const percent = Math.round(volume * 100)

  return (
    <div className="group relative flex items-center">
      <button
        type="button"
        onClick={() => toggleMuted()}
        aria-label={isSilent ? 'Ton einschalten' : 'Stummschalten'}
        aria-pressed={isMuted}
        title={isSilent ? 'Ton einschalten' : 'Stummschalten'}
        className="rounded-md p-1.5 text-neutral-400 hover:bg-neutral-800 hover:text-neutral-100"
      >
        {isSilent ? (
          <SpeakerMutedIcon className="h-4 w-4" />
        ) : (
          <SpeakerIcon className="h-4 w-4" />
        )}
      </button>

      {/* Sits flush under the button (padding, not margin) so moving the
          pointer from the button onto the slider never leaves the hover area. */}
      <div className="invisible absolute top-full right-0 z-30 pt-2 opacity-0 transition-opacity group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
        <div className="flex items-center gap-2 rounded-lg border border-neutral-800 bg-neutral-900 px-3 py-2 shadow-lg">
          <input
            type="range"
            min={0}
            max={100}
            value={isMuted ? 0 : percent}
            onChange={(event) => setVolume(Number(event.target.value) / 100)}
            aria-label="Lautstärke"
            className="h-1 w-28 cursor-pointer accent-violet-500"
          />
          <span className="w-9 shrink-0 text-right font-mono text-xs text-neutral-400">
            {isMuted ? 0 : percent}%
          </span>
        </div>
      </div>
    </div>
  )
}
