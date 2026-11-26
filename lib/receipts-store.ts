'use client'

import { useCallback, useSyncExternalStore } from 'react'
import type { Receipt } from './receipt'

const STORAGE_KEY = 'settle-up:receipts:v1'
const MAX_RECEIPTS = 30

const EMPTY: Receipt[] = []
const listeners = new Set<() => void>()
let cachedRaw: string | null | undefined
let cachedReceipts: Receipt[] = EMPTY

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

function getSnapshot(): Receipt[] {
  let raw: string | null = null
  try {
    raw = window.localStorage.getItem(STORAGE_KEY)
  } catch {
    raw = null
  }
  if (raw === cachedRaw) return cachedReceipts

  cachedRaw = raw
  cachedReceipts = EMPTY
  if (raw) {
    try {
      const parsed: unknown = JSON.parse(raw)
      if (Array.isArray(parsed)) cachedReceipts = parsed as Receipt[]
    } catch {
      // Corrupt data: start with an empty list.
    }
  }
  return cachedReceipts
}

function getServerSnapshot(): Receipt[] {
  return EMPTY
}

function write(receipts: Receipt[]) {
  const raw = JSON.stringify(receipts)
  try {
    window.localStorage.setItem(STORAGE_KEY, raw)
  } catch {
    // Storage may be unavailable (private mode); keep state in memory.
  }
  cachedRaw = raw
  cachedReceipts = receipts
  emit()
}

export function useReceipts() {
  const receipts = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  )

  const add = useCallback((receipt: Receipt) => {
    write([receipt, ...getSnapshot()].slice(0, MAX_RECEIPTS))
  }, [])

  const remove = useCallback((id: string) => {
    write(getSnapshot().filter((r) => r.id !== id))
  }, [])

  return { receipts, add, remove }
}
