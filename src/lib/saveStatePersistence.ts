import { createStore, del, entries, get, set } from 'idb-keyval'

export interface StoredSaveState {
  romId: string
  /** Display name for the settings list — the rom's title or file name. */
  label: string
  data: Uint8Array
  savedAt: number
}

/** Metadata without the (potentially multi-MB) state bytes. */
export type SaveStateSummary = Omit<StoredSaveState, 'data'>

const saveStateStore = createStore('openmgba-savestates', 'states')

export async function writeSaveState(
  romId: string,
  label: string,
  data: Uint8Array,
): Promise<StoredSaveState> {
  const entry: StoredSaveState = { romId, label, data, savedAt: Date.now() }
  await set(romId, entry, saveStateStore)
  return entry
}

export async function readSaveState(romId: string): Promise<StoredSaveState | null> {
  const entry = await get<StoredSaveState>(romId, saveStateStore)
  return entry ?? null
}

export async function deleteSaveState(romId: string): Promise<void> {
  await del(romId, saveStateStore)
}

export async function listSaveStates(): Promise<SaveStateSummary[]> {
  const stored = await entries<string, StoredSaveState>(saveStateStore)
  return stored
    .map(([, { romId, label, savedAt }]) => ({ romId, label, savedAt }))
    .sort((a, b) => b.savedAt - a.savedAt)
}
