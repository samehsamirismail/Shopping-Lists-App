import { useSyncExternalStore } from 'react'
import { emptyState } from './core/lists'
import { State } from './core/schema'

const KEY = 'grocery-budget'

interface Snack {
  id: number
  text: string
  undo?: () => void
}

interface Snapshot {
  data: State
  /** 'save' = the browser refused to save. 'read' = saved data was damaged. */
  problem: 'save' | 'read' | null
  snack: Snack | null
}

const fresh = () => emptyState(navigator.language.startsWith('ar') ? 'ar' : 'en')

function read(): { data: State; problem: Snapshot['problem'] } {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(KEY)
    if (raw === null) return { data: fresh(), problem: null }
    return { data: State.parse(JSON.parse(raw)), problem: null }
  } catch {
    // Keep the damaged copy, because the next save replaces the original.
    try {
      if (raw !== null) localStorage.setItem(`${KEY}-damaged`, raw)
    } catch {
      /* storage is not available */
    }
    return { data: fresh(), problem: raw === null ? 'save' : 'read' }
  }
}

let snapshot: Snapshot = { ...read(), snack: null }
const listeners = new Set<() => void>()

function set(change: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...change }
  for (const listener of listeners) listener()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

// Another tab changed the data.
window.addEventListener('storage', (event) => {
  if (event.key === KEY || event.key === null) set(read())
})

export const useStore = () => useSyncExternalStore(subscribe, () => snapshot)
export const getData = () => snapshot.data

export function update(change: (state: State) => State) {
  const data = change(snapshot.data)
  let problem = snapshot.problem
  try {
    localStorage.setItem(KEY, JSON.stringify(data))
    if (problem === 'save') problem = null
  } catch {
    problem = 'save'
  }
  set({ data, problem })
}

let snackId = 0
export const showSnack = (text: string, undo?: () => void) => set({ snack: { id: ++snackId, text, undo } })
export const hideSnack = () => set({ snack: null })
export const dismissProblem = () => set({ problem: null })

/** Makes a change to one list and offers to undo it. */
export function updateWithUndo(listId: string, change: (state: State) => State, text: string) {
  const before = snapshot.data.lists.find((l) => l.id === listId)
  update(change)
  showSnack(text, () => {
    if (!before) return
    update((state) =>
      state.lists.some((l) => l.id === listId)
        ? { ...state, lists: state.lists.map((l) => (l.id === listId ? before : l)) }
        : { ...state, lists: [before, ...state.lists] },
    )
  })
}
