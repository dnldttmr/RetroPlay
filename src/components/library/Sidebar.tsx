import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useLibraryStore } from '../../store/libraryStore'
import { useRecentlyPlayedStore } from '../../store/recentlyPlayedStore'
import { FlameIcon, FolderPlusIcon, GridIcon, PlayCircleIcon, PlusIcon } from '../icons/Icons'
import gameBoyAdvanceIcon from '../../assets/platforms/game-boy-advance.png'
import gameBoyColorIcon from '../../assets/platforms/game-boy-color.png'
import gameBoyIcon from '../../assets/platforms/game-boy.png'

function PlatformIcon({ src }: { src: string }) {
  // Decorative — the adjacent label already names the platform.
  return <img src={src} alt="" className="h-4 w-4 shrink-0" />
}

interface SidebarProps {
  onPickFolder: () => void
  isScanning: boolean
}

export function Sidebar({ onPickFolder, isScanning }: SidebarProps) {
  const roms = useLibraryStore((state) => state.roms)
  const hasRoms = roms.length > 0
  const lastPlayedByRomId = useRecentlyPlayedStore((state) => state.lastPlayedByRomId)
  const hasRecentlyPlayed = roms.some((rom) => lastPlayedByRomId[rom.id] != null)

  return (
    <aside className="flex w-64 shrink-0 flex-col gap-6 overflow-y-auto border-r border-neutral-800 px-4 py-6">
      <button
        type="button"
        onClick={onPickFolder}
        disabled={isScanning}
        className="flex items-center justify-center gap-2 rounded-lg bg-violet-600 px-4 py-3 font-mono text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <PlusIcon className="h-4 w-4" />
        {isScanning ? 'Wird gescannt…' : 'Spiel hinzufügen'}
      </button>

      <nav className="flex flex-col gap-1 font-mono text-sm">
        <SidebarItem
          icon={<PlayCircleIcon className="h-4 w-4" />}
          label="Kürzlich gespielt"
          to="/recently-played"
          disabled={!hasRecentlyPlayed}
        />
        <SidebarItem icon={<FolderPlusIcon className="h-4 w-4" />} label="Kürzlich hinzugefügt" disabled />
        <SidebarItem icon={<FlameIcon className="h-4 w-4" />} label="Meistgespielt" disabled />
        <SidebarItem icon={<GridIcon className="h-4 w-4" />} label="Alle Spiele" to="/" end />
      </nav>

      <div className="flex flex-col gap-1">
        <span className="px-3 font-mono text-xs tracking-widest text-neutral-500">PLATTFORMEN</span>
        <SidebarItem
          icon={<PlatformIcon src={gameBoyAdvanceIcon} />}
          label="Game Boy Advance"
          to="/game-boy-advance"
          disabled={!hasRoms}
        />
        <SidebarItem icon={<PlatformIcon src={gameBoyColorIcon} />} label="Game Boy Color" disabled />
        <SidebarItem icon={<PlatformIcon src={gameBoyIcon} />} label="Game Boy" disabled />
      </div>
    </aside>
  )
}

interface SidebarItemProps {
  icon: ReactNode
  label: string
  to?: string
  end?: boolean
  disabled?: boolean
}

function SidebarItem({ icon, label, to, end, disabled }: SidebarItemProps) {
  const baseClasses =
    'flex items-center gap-2 rounded-md border-l-2 px-3 py-2 text-left transition-colors'

  if (to && !disabled) {
    return (
      <NavLink
        to={to}
        end={end}
        className={({ isActive }) =>
          `${baseClasses} ${
            isActive
              ? 'border-violet-500 bg-violet-500/10 text-violet-300'
              : 'border-transparent text-neutral-400 hover:bg-neutral-900 hover:text-neutral-100'
          }`
        }
      >
        {icon}
        <span>{label}</span>
      </NavLink>
    )
  }

  return (
    <button
      type="button"
      disabled
      className={`${baseClasses} cursor-not-allowed border-transparent text-neutral-400 opacity-40`}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}
