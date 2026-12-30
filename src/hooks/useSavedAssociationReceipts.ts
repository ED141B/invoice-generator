import { useCallback } from "react"
import { normalizeAssociationReceipt, generateNextArNumber, type AssociationReceipt } from "@/types/associationReceipt"
import { type SavedAssociationReceipt, createSavedAssociationReceipt } from "@/types/savedAssociationReceipt"
import { deepCopy, getDeletedNumbers, releaseDeletedNumbers, rememberDeletedNumber, useStoredList } from "@/hooks/useStoredList"

function parse(data: unknown[]): SavedAssociationReceipt[] {
  return data
    .filter((s): s is SavedAssociationReceipt => s !== null && typeof s === "object" && "receipt" in s)
    .map((s) => ({ ...s, receipt: normalizeAssociationReceipt(s.receipt) }))
}

export function useSavedAssociationReceipts() {
  const { items: savedAssociationReceipts, update, rename: renameAssociationReceipt, countUse } = useStoredList("association-receipt-history", parse)

  const saveAssociationReceipt = useCallback((title: string, receipt: AssociationReceipt): boolean => {
    const isSaved = update((current) => [createSavedAssociationReceipt(title, deepCopy(receipt)), ...current])
    if (isSaved) releaseDeletedNumbers(receipt.number)
    return isSaved
  }, [update])

  const removeAssociationReceipt = useCallback((id: string) => {
    let removedNumber: string | undefined
    const isRemoved = update((current) => {
      removedNumber = current.find((s) => s.id === id)?.receipt.number
      return current.filter((s) => s.id !== id)
    })
    if (isRemoved && removedNumber) rememberDeletedNumber(removedNumber)
  }, [update])

  const duplicateAssociationReceipt = useCallback((id: string): AssociationReceipt | null => {
    const found = savedAssociationReceipts.find((s) => s.id === id)
    if (!found) return null
    countUse(id)
    return deepCopy(found.receipt)
  }, [savedAssociationReceipts, countUse])

  const cloneSavedAssociationReceipt = useCallback((id: string, reservedNumber: string) => {
    update((current) => {
      const index = current.findIndex((s) => s.id === id)
      if (index === -1) return current
      const found = current[index]
      const number = generateNextArNumber([reservedNumber, ...getDeletedNumbers(), ...current.map((s) => s.receipt.number)])
      const cloned = createSavedAssociationReceipt(found.title, { ...deepCopy(found.receipt), number })
      return [...current.slice(0, index + 1), cloned, ...current.slice(index + 1)]
    })
  }, [update])

  return {
    savedAssociationReceipts,
    saveAssociationReceipt,
    renameAssociationReceipt,
    removeAssociationReceipt,
    duplicateAssociationReceipt,
    cloneSavedAssociationReceipt,
  }
}
