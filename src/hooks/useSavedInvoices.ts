import { useCallback } from "react"
import { normalizeInvoice, type Invoice } from "@/types/invoice"
import { type SavedInvoice, createSavedInvoice } from "@/types/savedInvoice"
import { deepCopy, releaseDeletedNumbers, rememberDeletedNumber, useStoredList } from "@/hooks/useStoredList"

function parse(data: unknown[]): SavedInvoice[] {
  return data
    .filter((s): s is SavedInvoice => s !== null && typeof s === "object" && "invoice" in s)
    .map((s) => ({ ...s, invoice: normalizeInvoice(s.invoice) }))
}

export function useSavedInvoices() {
  const { items: savedInvoices, update, rename: renameInvoice, countUse } = useStoredList("invoice-history", parse)

  const saveInvoice = useCallback((title: string, invoice: Invoice): boolean => {
    const isSaved = update((current) => [createSavedInvoice(title, deepCopy(invoice)), ...current])
    if (isSaved) releaseDeletedNumbers(invoice.number)
    return isSaved
  }, [update])

  const removeInvoice = useCallback((id: string) => {
    let removedNumber: string | undefined
    const isRemoved = update((current) => {
      removedNumber = current.find((s) => s.id === id)?.invoice.number
      return current.filter((s) => s.id !== id)
    })
    if (isRemoved && removedNumber) rememberDeletedNumber(removedNumber)
  }, [update])

  const duplicateInvoice = useCallback((id: string): Invoice | null => {
    const found = savedInvoices.find((s) => s.id === id)
    if (!found) return null
    countUse(id)
    return deepCopy(found.invoice)
  }, [savedInvoices, countUse])

  return {
    savedInvoices,
    saveInvoice,
    renameInvoice,
    removeInvoice,
    duplicateInvoice,
  }
}
