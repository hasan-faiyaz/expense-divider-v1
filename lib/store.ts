'use client'

import { useCallback, useSyncExternalStore } from 'react'
import { createSampleTrip } from './sample'
import type { Trip } from './types'

const STORAGE_KEY = 'settle-up:trip:v1'

const listeners = new Set<() => void>()
let cachedRaw: string | null | undefined
let cachedTrip: Trip | null = null

function emit() {
  listeners.forEach((listener) => listener())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) listener()
  }
  window.addEventListener('storage', onStorage)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
  }
}

function getSnapshot(): Trip | null {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    raw = null
  }
  if (cachedTrip && raw === cachedRaw) return cachedTrip

  cachedRaw = raw
  if (raw) {
    try {
      cachedTrip = JSON.parse(raw) as Trip
      return cachedTrip
    } catch {
      // Corrupt data: fall through to the sample trip.
    }
  }
  cachedTrip = createSampleTrip()
  return cachedTrip
}

function getServerSnapshot(): Trip | null {
  return null
}

function write(trip: Trip) {
  const raw = JSON.stringify(trip)
  try {
    window.localStorage.setItem(STORAGE_KEY, raw)
  } catch {
    // Storage may be unavailable (private mode); keep state in memory.
  }
  cachedRaw = raw
  cachedTrip = trip
  emit()
}

export function useTrip() {
  const trip = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot)

  const update = useCallback((updater: (trip: Trip) => Trip) => {
    const current = getSnapshot()
    if (!current) return
    write({ ...updater(current), isSample: undefined })
  }, [])

  const replace = useCallback((next: Trip) => write(next), [])

  return { trip, update, replace }
}
