import { useCallback } from "react"
import { normalizeReceipt, type Receipt } from "@/types/receipt"
import { type SavedReceipt, createSavedReceipt } from "@/types/savedReceipt"
import { deepCopy, releaseDeletedNumbers, rememberDeletedNumber, useStoredList } from "@/hooks/useStoredList"

function parse(data: unknown[]): SavedReceipt[] {
  return data
    .filter((s): s is SavedReceipt => s !== null && typeof s === "object" && "receipt" in s)
    .map((s) => ({ ...s, receipt: normalizeReceipt(s.receipt) }))
}

export function useSavedReceipts() {
  const { items: savedReceipts, update, rename: renameReceipt, countUse } = useStoredList("receipt-history", parse)

  const saveReceipt = useCallback((title: string, receipt: Receipt): boolean => {
    const isSaved = update((current) => [createSavedReceipt(title, deepCopy(receipt)), ...current])
    if (isSaved) releaseDeletedNumbers(receipt.number)
    return isSaved
  }, [update])

  const removeReceipt = useCallback((id: string) => {
    let removedNumber: string | undefined
    const isRemoved = update((current) => {
      removedNumber = current.find((s) => s.id === id)?.receipt.number
      return current.filter((s) => s.id !== id)
    })
    if (isRemoved && removedNumber) rememberDeletedNumber(removedNumber)
  }, [update])

  const duplicateReceipt = useCallback((id: string): Receipt | null => {
    const found = savedReceipts.find((s) => s.id === id)
    if (!found) return null
    countUse(id)
    return deepCopy(found.receipt)
  }, [savedReceipts, countUse])

  return {
    savedReceipts,
    saveReceipt,
    renameReceipt,
    removeReceipt,
    duplicateReceipt,
  }
}
