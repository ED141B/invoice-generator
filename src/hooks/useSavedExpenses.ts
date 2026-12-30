import { useCallback } from "react"
import { normalizeExpenseReport, generateNextExpenseNumber, type ExpenseReport } from "@/types/expense"
import { type SavedExpense, createSavedExpense } from "@/types/savedExpense"
import { deepCopy, getDeletedNumbers, releaseDeletedNumbers, rememberDeletedNumber, useStoredList } from "@/hooks/useStoredList"

function parse(data: unknown[]): SavedExpense[] {
  return data
    .filter((s): s is SavedExpense => s !== null && typeof s === "object" && "expense" in s)
    .map((s) => ({ ...s, expense: normalizeExpenseReport(s.expense) }))
}

export function useSavedExpenses() {
  const { items: savedExpenses, update, rename: renameExpense, countUse } = useStoredList("expense-history", parse)

  const saveExpense = useCallback((title: string, expense: ExpenseReport): boolean => {
    const isSaved = update((current) => [createSavedExpense(title, deepCopy(expense)), ...current])
    if (isSaved) releaseDeletedNumbers(expense.number)
    return isSaved
  }, [update])

  const removeExpense = useCallback((id: string) => {
    let removedNumber: string | undefined
    const isRemoved = update((current) => {
      removedNumber = current.find((s) => s.id === id)?.expense.number
      return current.filter((s) => s.id !== id)
    })
    if (isRemoved && removedNumber) rememberDeletedNumber(removedNumber)
  }, [update])

  const duplicateExpense = useCallback((id: string): ExpenseReport | null => {
    const found = savedExpenses.find((s) => s.id === id)
    if (!found) return null
    countUse(id)
    return deepCopy(found.expense)
  }, [savedExpenses, countUse])

  const cloneSavedExpense = useCallback((id: string, reservedNumber: string) => {
    update((current) => {
      const index = current.findIndex((s) => s.id === id)
      if (index === -1) return current
      const found = current[index]
      const number = generateNextExpenseNumber([reservedNumber, ...getDeletedNumbers(), ...current.map((s) => s.expense.number)])
      const cloned = createSavedExpense(found.title, { ...deepCopy(found.expense), number })
      return [...current.slice(0, index + 1), cloned, ...current.slice(index + 1)]
    })
  }, [update])

  return {
    savedExpenses,
    saveExpense,
    renameExpense,
    removeExpense,
    duplicateExpense,
    cloneSavedExpense,
  }
}
