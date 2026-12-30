import { useCallback, useEffect, useState } from "react"

export const STORAGE_FAILED_EVENT = "invoice-generator:storage-failed"

const DELETED_NUMBERS_KEY = "deleted-numbers"

interface StoredDocument {
  id: string
  title: string
  usageCount: number
}

export function deepCopy<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

// ── Numéros des documents supprimés : ils ne doivent pas resservir ────────────

export function getDeletedNumbers(): string[] {
  try {
    const numbers: unknown = JSON.parse(localStorage.getItem(DELETED_NUMBERS_KEY) ?? "[]")
    return Array.isArray(numbers) ? numbers.filter((n) => typeof n === "string") : []
  } catch {
    return []
  }
}

function setDeletedNumbers(numbers: string[]) {
  try {
    localStorage.setItem(DELETED_NUMBERS_KEY, JSON.stringify(numbers))
  } catch {
    window.dispatchEvent(new Event(STORAGE_FAILED_EVENT))
  }
}

export function rememberDeletedNumber(number: string) {
  setDeletedNumbers([...new Set([...getDeletedNumbers(), number])])
}

// L'utilisateur a repris lui-même un numéro supprimé (ex. après des essais) : la suite repart de là
export function releaseDeletedNumbers(number: string) {
  const deleted = getDeletedNumbers()
  if (!deleted.includes(number)) return
  const prefix = number.slice(0, number.lastIndexOf("-") + 1)
  const sequence = (n: string) => parseInt(n.slice(prefix.length), 10)
  setDeletedNumbers(deleted.filter((n) => !n.startsWith(prefix) || sequence(n) < sequence(number)))
}

// ── Liste sauvegardée dans le navigateur ──────────────────────────────────────

function read<T>(key: string, parse: (data: unknown[]) => T[]): { items: T[]; unreadable?: string } {
  let raw: string | null = null
  try {
    raw = localStorage.getItem(key)
    if (!raw) return { items: [] }
    const data: unknown = JSON.parse(raw)
    if (Array.isArray(data)) return { items: parse(data) }
  } catch {
    // traité ci-dessous
  }
  return { items: [], unreadable: raw ?? undefined }
}

// Chaque modification repart du contenu réel du navigateur : un autre onglet a pu y ajouter un document.
// `parse` doit être une fonction stable (définie hors du composant).
export function useStoredList<T extends StoredDocument>(key: string, parse: (data: unknown[]) => T[]) {
  const [items, setItems] = useState<T[]>(() => read(key, parse).items)

  useEffect(() => {
    function handleStorage(event: StorageEvent) {
      if (event.key === key || event.key === null) setItems(read(key, parse).items)
    }
    window.addEventListener("storage", handleStorage)
    return () => window.removeEventListener("storage", handleStorage)
  }, [key, parse])

  const update = useCallback((change: (current: T[]) => T[]): boolean => {
    const { items: current, unreadable } = read(key, parse)
    const next = change(current)
    try {
      // Contenu illisible : on en garde une copie avant de le remplacer
      if (unreadable) localStorage.setItem(`${key}-illisible`, unreadable)
      localStorage.setItem(key, JSON.stringify(next))
    } catch {
      window.dispatchEvent(new Event(STORAGE_FAILED_EVENT))
      return false
    }
    setItems(next)
    return true
  }, [key, parse])

  const rename = useCallback((id: string, title: string) => {
    update((current) => current.map((s) => (s.id === id ? { ...s, title } : s)))
  }, [update])

  const countUse = useCallback((id: string) => {
    update((current) => current.map((s) => (s.id === id ? { ...s, usageCount: s.usageCount + 1 } : s)))
  }, [update])

  return { items, update, rename, countUse }
}
