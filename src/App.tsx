import { useEffect, useState } from "react"
import { FileText, Printer, ArrowLeft, Bookmark, Library, RotateCcw, Eye, EyeOff, PenLine, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LandingPage } from "@/components/LandingPage"
import { InvoicePreview } from "@/components/InvoicePreview"
import { PrintLayout } from "@/components/PrintLayout"
import { InvoiceForm } from "@/components/InvoiceForm"
import { VoiceChatbot } from "@/components/VoiceChatbot"
import { ReceiptEditor } from "@/components/ReceiptEditor"
import { ExpenseEditor } from "@/components/ExpenseEditor"
import { AssociationReceiptEditor } from "@/components/AssociationReceiptEditor"
import { SaveInvoiceDialog } from "@/components/SaveInvoiceDialog"
import { ConfirmDialog } from "@/components/ConfirmDialog"
import { SavedInvoicesPanel } from "@/components/SavedInvoicesPanel"
import { createCreditNote, createEmptyInvoice, createInvoiceFromQuote, DOCUMENT_TYPES, generateNextInvoiceNumber, type DocumentType, type Invoice, type InvoiceCountry } from "@/types/invoice"
import { createEmptyReceipt, generateNextReceiptNumber, type Receipt } from "@/types/receipt"
import { createEmptyExpenseReport, generateNextExpenseNumber, type ExpenseReport } from "@/types/expense"
import { createEmptyAssociationReceipt, generateNextArNumber, type AssociationReceipt } from "@/types/associationReceipt"
import { getDeletedNumbers, STORAGE_FAILED_EVENT } from "@/hooks/useStoredList"
import { useSavedInvoices } from "@/hooks/useSavedInvoices"
import { useSavedReceipts } from "@/hooks/useSavedReceipts"
import { useSavedExpenses } from "@/hooks/useSavedExpenses"
import { useSavedAssociationReceipts } from "@/hooks/useSavedAssociationReceipts"

type Page = "landing" | "editor" | "receipt-editor" | "expense-editor" | "association-receipt-editor"

function isSameDocument<T>(a: T, b: T): boolean {
  return JSON.stringify(a) === JSON.stringify(b)
}

// Un numéro ne sert qu'une fois : renvoie le prochain numéro libre si celui du document est déjà pris.
function replacementNumber<T extends { number: string }>(
  document: T,
  saved: T[],
  generateNext: (existingNumbers: string[]) => string,
): string | undefined {
  const numbers = saved.map((d) => d.number)
  const isTaken = numbers.includes(document.number) && !saved.some((d) => isSameDocument(d, document))
  return isTaken ? generateNext(numbers) : undefined
}

function hasLines(items: { description: string; unitPrice?: number; amountHT?: number }[]) {
  return items.some((item) => item.description || item.unitPrice || item.amountHT)
}

export default function App() {
  const [page, setPage] = useState<Page>("landing")
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [page])
  const { savedInvoices, saveInvoice, renameInvoice, removeInvoice, duplicateInvoice } = useSavedInvoices()
  const { savedReceipts, saveReceipt, renameReceipt, removeReceipt, duplicateReceipt } = useSavedReceipts()
  const { savedExpenses, saveExpense, renameExpense, removeExpense, duplicateExpense, cloneSavedExpense } = useSavedExpenses()
  const { savedAssociationReceipts, saveAssociationReceipt, renameAssociationReceipt, removeAssociationReceipt, duplicateAssociationReceipt, cloneSavedAssociationReceipt } = useSavedAssociationReceipts()

  // Un brouillon par pays et par type : ouvrir un devis n'efface pas la facture en cours
  const [invoiceDrafts, setInvoiceDrafts] = useState<Record<InvoiceCountry, Record<DocumentType, Invoice>>>(() => ({
    FR: newInvoiceDrafts("FR"),
    CH: newInvoiceDrafts("CH"),
  }))
  const [activeDraft, setActiveDraft] = useState<{ country: InvoiceCountry; type: DocumentType }>({ country: "FR", type: "invoice" })
  const invoice = invoiceDrafts[activeDraft.country][activeDraft.type]
  const documentNames = DOCUMENT_TYPES[invoice.documentType]
  const [receipt, setReceipt] = useState<Receipt>(() => newReceipt())
  const [expense, setExpense] = useState<ExpenseReport>(newExpense)
  const [associationReceipt, setAssociationReceipt] = useState<AssociationReceipt>(newAssociationReceipt)
  const [showSaveDialog, setShowSaveDialog] = useState(false)
  const [showReusePanel, setShowReusePanel] = useState(false)
  const [showResetConfirm, setShowResetConfirm] = useState(false)
  const [showPreview, setShowPreview] = useState(false)
  const [showManual, setShowManual] = useState(false)
  const [pendingReplace, setPendingReplace] = useState<(() => void) | null>(null)
  const [storageFailed, setStorageFailed] = useState(false)
  useEffect(() => {
    const handleFailure = () => setStorageFailed(true)
    window.addEventListener(STORAGE_FAILED_EVENT, handleFailure)
    return () => window.removeEventListener(STORAGE_FAILED_EVENT, handleFailure)
  }, [])

  // ── Nouveaux documents : toujours le prochain numéro libre ──────────────────

  function setInvoice(next: Invoice) {
    setInvoiceDrafts((drafts) => ({
      ...drafts,
      [next.country]: { ...drafts[next.country], [next.documentType]: next },
    }))
    setActiveDraft({ country: next.country, type: next.documentType })
  }

  function nextInvoiceNumber(type: DocumentType) {
    return generateNextInvoiceNumber([...getDeletedNumbers(), ...savedInvoices.map((s) => s.invoice.number)], type)
  }

  function newInvoice(country: InvoiceCountry, type: DocumentType): Invoice {
    return { ...createEmptyInvoice(country, type), number: nextInvoiceNumber(type) }
  }

  function newInvoiceDrafts(country: InvoiceCountry): Record<DocumentType, Invoice> {
    return {
      invoice: newInvoice(country, "invoice"),
      quote: newInvoice(country, "quote"),
      creditNote: newInvoice(country, "creditNote"),
    }
  }

  function nextReceiptNumber() {
    return generateNextReceiptNumber([...getDeletedNumbers(), ...savedReceipts.map((s) => s.receipt.number)])
  }

  function nextExpenseNumber() {
    return generateNextExpenseNumber([...getDeletedNumbers(), ...savedExpenses.map((s) => s.expense.number)])
  }

  function nextArNumber() {
    return generateNextArNumber([...getDeletedNumbers(), ...savedAssociationReceipts.map((s) => s.receipt.number)])
  }

  function newReceipt(sender?: Receipt["sender"]): Receipt {
    return { ...createEmptyReceipt(sender), number: nextReceiptNumber() }
  }

  function newExpense(): ExpenseReport {
    return { ...createEmptyExpenseReport(), number: nextExpenseNumber() }
  }

  function newAssociationReceipt(): AssociationReceipt {
    return { ...createEmptyAssociationReceipt(), number: nextArNumber() }
  }

  // ── Brouillon non sauvegardé : demander avant de le remplacer ───────────────

  function confirmReplace(isUnsaved: boolean, replace: () => void) {
    if (isUnsaved) setPendingReplace(() => replace)
    else replace()
  }

  function isUnsavedInvoice(country: InvoiceCountry, type: DocumentType) {
    const draft = invoiceDrafts[country][type]
    const { name, address, postalAddress } = draft.client
    const hasContent = Boolean(name || address || postalAddress.street || postalAddress.city || draft.notes || hasLines(draft.items))
    return hasContent && !savedInvoices.some((s) => isSameDocument(s.invoice, draft))
  }

  const isReceiptFilled = Boolean(receipt.client.name || receipt.client.address || receipt.description || receipt.amountHT)
  const isReceiptSaved = savedReceipts.some((s) => isSameDocument(s.receipt, receipt))
  const isUnsavedReceipt = isReceiptFilled && !isReceiptSaved
  const isUnsavedExpense =
    Boolean(expense.employee.name || expense.project || expense.associativeReason || expense.notes || hasLines(expense.items)) &&
    !savedExpenses.some((s) => isSameDocument(s.expense, expense))
  const isUnsavedAssociationReceipt =
    Boolean(associationReceipt.requester.name || associationReceipt.associativeReason || associationReceipt.notes || hasLines(associationReceipt.items)) &&
    !savedAssociationReceipts.some((s) => isSameDocument(s.receipt, associationReceipt))

  // Un document déjà sauvegardé à l'identique est terminé : on repart sur un nouveau
  // numéro en gardant l'émetteur. Un brouillon non sauvegardé est conservé.

  function handleInvoiceStart(country: InvoiceCountry, type: DocumentType) {
    const drafts = invoiceDrafts[country]
    const draft = drafts[type]
    // Émetteur pas encore saisi : on reprend celui d'un autre document du même pays
    const known = draft.sender.name ? undefined : Object.values(drafts).find((d) => d.sender.name)
    if (savedInvoices.some((s) => isSameDocument(s.invoice, draft))) {
      setInvoice({
        ...newInvoice(country, type),
        sender: draft.sender,
        vatRegime: draft.vatRegime,
        vatOnDebits: draft.vatOnDebits,
        operationType: draft.operationType,
        iban: draft.iban,
      })
    } else if (known || country !== activeDraft.country || type !== activeDraft.type) {
      // Le numéro a pu être pris entre-temps par un document de l'autre pays
      const number = replacementNumber(draft, savedInvoices.map((s) => s.invoice), () => nextInvoiceNumber(type)) ?? draft.number
      setInvoice({
        ...draft,
        number,
        ...(known && { sender: known.sender, vatRegime: known.vatRegime, vatOnDebits: known.vatOnDebits, iban: known.iban }),
      })
    }
    setPage("editor")
  }

  function handleReceiptStart() {
    if (!isUnsavedReceipt) {
      const { name, address, email, phone, siret, vatNumber } = invoiceDrafts.FR.invoice.sender
      setReceipt(newReceipt(name ? { name, address, email, phone, siret, vatNumber } : receipt.sender))
    }
    setPage("receipt-editor")
  }

  function handleExpenseStart() {
    if (savedExpenses.some((s) => isSameDocument(s.expense, expense))) {
      setExpense({ ...newExpense(), company: expense.company, vatExempt: expense.vatExempt })
    }
    setPage("expense-editor")
  }

  function handleAssociationReceiptStart() {
    if (savedAssociationReceipts.some((s) => isSameDocument(s.receipt, associationReceipt))) {
      setAssociationReceipt({
        ...newAssociationReceipt(),
        association: { ...associationReceipt.association, memberNumber: "" },
        vatExempt: associationReceipt.vatExempt,
      })
    }
    setPage("association-receipt-editor")
  }

  // ── Sauvegarde ──────────────────────────────────────────────────────────────

  const newInvoiceNumber = replacementNumber(invoice, savedInvoices.map((s) => s.invoice), () => nextInvoiceNumber(invoice.documentType))

  function handleInvoiceSave(title: string) {
    const same = savedInvoices.find((s) => isSameDocument(s.invoice, invoice))
    if (same) {
      renameInvoice(same.id, title)
      return
    }
    const toSave = { ...invoice, number: newInvoiceNumber ?? invoice.number }
    if (saveInvoice(title, toSave)) setInvoice(toSave)
  }

  const newReceiptNumber = replacementNumber(receipt, savedReceipts.map((s) => s.receipt), nextReceiptNumber)

  function handleReceiptSave(title: string) {
    const same = savedReceipts.find((s) => isSameDocument(s.receipt, receipt))
    if (same) {
      renameReceipt(same.id, title)
      return
    }
    const toSave = { ...receipt, number: newReceiptNumber ?? receipt.number }
    if (saveReceipt(title, toSave)) setReceipt(toSave)
  }

  const newExpenseNumber = replacementNumber(expense, savedExpenses.map((s) => s.expense), nextExpenseNumber)

  function handleExpenseSave(title: string) {
    const same = savedExpenses.find((s) => isSameDocument(s.expense, expense))
    if (same) {
      renameExpense(same.id, title)
      return
    }
    const toSave = { ...expense, number: newExpenseNumber ?? expense.number }
    if (saveExpense(title, toSave)) setExpense(toSave)
  }

  const newAssociationReceiptNumber = replacementNumber(associationReceipt, savedAssociationReceipts.map((s) => s.receipt), nextArNumber)

  function handleAssociationReceiptSave(title: string) {
    const same = savedAssociationReceipts.find((s) => isSameDocument(s.receipt, associationReceipt))
    if (same) {
      renameAssociationReceipt(same.id, title)
      return
    }
    const toSave = { ...associationReceipt, number: newAssociationReceiptNumber ?? associationReceipt.number }
    if (saveAssociationReceipt(title, toSave)) setAssociationReceipt(toSave)
  }

  // ── Invoice handlers ────────────────────────────────────────────────────────

  function openInvoice(next: Invoice) {
    setInvoice(next)
    setShowReusePanel(false)
    setPage("editor")
  }

  function openSavedInvoice(id: string, prepare: (invoice: Invoice) => Invoice) {
    const target = savedInvoices.find((s) => s.id === id)?.invoice
    if (!target) return
    confirmReplace(isUnsavedInvoice(target.country, target.documentType), () => {
      const inv = duplicateInvoice(id)
      if (inv) openInvoice(prepare(inv))
    })
  }

  function handleInvoiceDuplicate(id: string) {
    openSavedInvoice(id, (inv) => ({
      ...inv,
      number: nextInvoiceNumber(inv.documentType),
      qrReference: "",
      relatedDocument: { number: "", date: "" },
    }))
  }

  // Facture → avoir, devis → facture
  function handleInvoiceConvert(id: string) {
    const source = savedInvoices.find((s) => s.id === id)?.invoice
    if (!source || source.documentType === "creditNote") return
    const next = source.documentType === "quote"
      ? createInvoiceFromQuote(source, nextInvoiceNumber("invoice"))
      : createCreditNote(source, nextInvoiceNumber("creditNote"))
    confirmReplace(isUnsavedInvoice(next.country, next.documentType), () => openInvoice(next))
  }

  function handleInvoiceLoad(id: string) {
    openSavedInvoice(id, (inv) => inv)
  }

  function handleInvoiceReset() {
    setInvoice(newInvoice(invoice.country, invoice.documentType))
    setShowReusePanel(false)
    setShowResetConfirm(false)
  }

  // ── Expense handlers ────────────────────────────────────────────────────────

  function handleExpenseLoad(id: string) {
    confirmReplace(isUnsavedExpense, () => {
      const exp = duplicateExpense(id)
      if (!exp) return
      setExpense(exp)
      setPage("expense-editor")
    })
  }

  function handleExpenseReset() {
    setExpense(newExpense())
  }

  // ── Receipt handlers ────────────────────────────────────────────────────────

  function handleReceiptDuplicate(id: string) {
    confirmReplace(isUnsavedReceipt, () => {
      const rec = duplicateReceipt(id)
      if (!rec) return
      setReceipt({ ...rec, number: nextReceiptNumber() })
      setPage("receipt-editor")
    })
  }

  function handleReceiptLoad(id: string) {
    confirmReplace(isUnsavedReceipt, () => {
      const rec = duplicateReceipt(id)
      if (!rec) return
      setReceipt(rec)
      setPage("receipt-editor")
    })
  }

  function handleReceiptReset() {
    setReceipt(newReceipt())
  }

  // ── Association Receipt handlers ────────────────────────────────────────────

  function handleAssociationReceiptDuplicate(id: string) {
    confirmReplace(isUnsavedAssociationReceipt, () => {
      const rec = duplicateAssociationReceipt(id)
      if (!rec) return
      setAssociationReceipt({ ...rec, number: nextArNumber() })
      setPage("association-receipt-editor")
    })
  }

  function handleAssociationReceiptLoad(id: string) {
    confirmReplace(isUnsavedAssociationReceipt, () => {
      const rec = duplicateAssociationReceipt(id)
      if (!rec) return
      setAssociationReceipt(rec)
      setPage("association-receipt-editor")
    })
  }

  function handleAssociationReceiptReset() {
    setAssociationReceipt(newAssociationReceipt())
  }

  // ── Panel management ────────────────────────────────────────────────────────

  function closeAllPanels() {
    setShowPreview(false)
    setShowReusePanel(false)
    setShowManual(false)
  }

  // ── Routing ─────────────────────────────────────────────────────────────────

  function renderPage() {
    if (page === "landing") {
      return (
        <LandingPage
          onStart={handleInvoiceStart}
          onStartReceipt={handleReceiptStart}
          onStartExpense={handleExpenseStart}
          onStartAssociationReceipt={handleAssociationReceiptStart}
          savedInvoices={savedInvoices}
          onDuplicate={handleInvoiceDuplicate}
          onLoad={handleInvoiceLoad}
          onConvert={handleInvoiceConvert}
          onDelete={removeInvoice}
          onRename={renameInvoice}
          savedReceipts={savedReceipts}
          onReceiptDuplicate={handleReceiptDuplicate}
          onReceiptLoad={handleReceiptLoad}
          onReceiptDelete={removeReceipt}
          onReceiptRename={renameReceipt}
          savedExpenses={savedExpenses}
          onExpenseDuplicate={(id) => cloneSavedExpense(id, expense.number)}
          onExpenseLoad={handleExpenseLoad}
          onExpenseDelete={removeExpense}
          onExpenseRename={renameExpense}
          savedAssociationReceipts={savedAssociationReceipts}
          onAssociationReceiptDuplicate={handleAssociationReceiptDuplicate}
          onAssociationReceiptLoad={handleAssociationReceiptLoad}
          onAssociationReceiptDelete={removeAssociationReceipt}
          onAssociationReceiptRename={renameAssociationReceipt}
        />
      )
    }

    if (page === "expense-editor") {
      return (
        <ExpenseEditor
          expense={expense}
          onChange={setExpense}
          onBack={() => setPage("landing")}
          savedExpenses={savedExpenses}
          newNumber={newExpenseNumber}
          onSave={handleExpenseSave}
          onLoad={handleExpenseLoad}
          onDuplicate={(id) => cloneSavedExpense(id, expense.number)}
          onDelete={removeExpense}
          onRename={renameExpense}
          onReset={handleExpenseReset}
        />
      )
    }

    if (page === "receipt-editor") {
      return (
        <ReceiptEditor
          receipt={receipt}
          onChange={setReceipt}
          onBack={() => setPage("landing")}
          savedReceipts={savedReceipts}
          newNumber={newReceiptNumber}
          onSave={handleReceiptSave}
          onLoad={handleReceiptLoad}
          onDuplicate={handleReceiptDuplicate}
          onDelete={removeReceipt}
          onRename={renameReceipt}
          onReset={handleReceiptReset}
        />
      )
    }

    if (page === "association-receipt-editor") {
      return (
        <AssociationReceiptEditor
          receipt={associationReceipt}
          onChange={setAssociationReceipt}
          onBack={() => setPage("landing")}
          savedAssociationReceipts={savedAssociationReceipts}
          newNumber={newAssociationReceiptNumber}
          onSave={handleAssociationReceiptSave}
          onLoad={handleAssociationReceiptLoad}
          onDuplicate={(id) => cloneSavedAssociationReceipt(id, associationReceipt.number)}
          onDelete={removeAssociationReceipt}
          onRename={renameAssociationReceipt}
          onReset={handleAssociationReceiptReset}
        />
      )
    }

    return (
      <PrintLayout document={<InvoicePreview invoice={invoice} />}>
        <div className="min-h-svh bg-muted/40">
          {/* Header */}
          <header className="sticky top-0 z-10 bg-background border-b">
            <div className="container mx-auto px-4 h-14 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Button variant="ghost" size="icon" aria-label="Retour à l'accueil" onClick={() => setPage("landing")}>
                  <ArrowLeft className="size-4" />
                </Button>
                <div className="flex items-center gap-2">
                  <FileText className="size-5 text-primary" />
                  <span className="font-semibold text-sm">Invoice Generator</span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant={showReusePanel ? "default" : "outline"}
                  size="sm"
                  onClick={() => setShowReusePanel(!showReusePanel)}
                >
                  <Library className="size-4 mr-1.5" />
                  Réutiliser
                  {savedInvoices.length > 0 && (
                    <span className={`ml-1.5 text-xs rounded-full px-1.5 py-0.5 leading-none font-medium ${showReusePanel ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/15 text-primary"}`}>
                      {savedInvoices.length}
                    </span>
                  )}
                </Button>
                <Button
                  variant={showManual ? "default" : "outline"}
                  size="sm"
                  onClick={() => {
                    closeAllPanels()
                    setShowManual(!showManual)
                  }}
                >
                  {showManual ? <MessageSquare className="size-4 mr-1.5" /> : <PenLine className="size-4 mr-1.5" />}
                  {showManual ? "Chatbot" : "Manuel"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    closeAllPanels()
                    setShowPreview(!showPreview)
                  }}
                >
                  {showPreview ? <EyeOff className="size-4 mr-1.5" /> : <Eye className="size-4 mr-1.5" />}
                  {showPreview ? "Masquer" : "Aperçu"}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowSaveDialog(true)}
                >
                  <Bookmark className="size-4 mr-1.5" />
                  Sauvegarder
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowResetConfirm(true)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <RotateCcw className="size-4 mr-1.5" />
                  Réinitialiser
                </Button>
                <Button size="sm" onClick={() => window.print()}>
                  <Printer className="size-4 mr-1.5" />
                  Imprimer
                </Button>
              </div>
            </div>
          </header>

          {/* Contenu */}
          {showReusePanel ? (
            <main className="container mx-auto px-4 py-8">
              <div className="space-y-4 animate-in fade-in duration-200">
                <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
                  Réutiliser un document
                </h2>
                <SavedInvoicesPanel
                  savedInvoices={savedInvoices}
                  onDuplicate={handleInvoiceDuplicate}
                  onLoad={handleInvoiceLoad}
                  onConvert={handleInvoiceConvert}
                  onDelete={removeInvoice}
                  onRename={renameInvoice}
                />
              </div>
            </main>
          ) : showPreview ? (
            <main className="container mx-auto px-4 py-8">
              <div className="max-w-3xl mx-auto animate-in fade-in duration-200">
                <InvoicePreview invoice={invoice} />
              </div>
            </main>
          ) : showManual ? (
            <main className="container mx-auto px-4 py-8 animate-in fade-in duration-200">
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 items-start">
                <div>
                  <h2 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">Édition manuelle</h2>
                  <InvoiceForm invoice={invoice} onChange={setInvoice} />
                </div>
                <div className="xl:sticky xl:top-22">
                  <h2 className="text-sm font-medium text-muted-foreground mb-4 uppercase tracking-wider">Aperçu en temps réel</h2>
                  <InvoicePreview invoice={invoice} />
                </div>
              </div>
            </main>
          ) : (
            <div className="flex overflow-hidden">
              <VoiceChatbot invoice={invoice} onChange={setInvoice} />
              <main className="flex-1 overflow-y-auto p-6">
                <InvoicePreview invoice={invoice} />
              </main>
            </div>
          )}

          {showSaveDialog && (
            <SaveInvoiceDialog
              invoice={invoice}
              newNumber={newInvoiceNumber}
              onSave={handleInvoiceSave}
              onClose={() => setShowSaveDialog(false)}
            />
          )}

          {showResetConfirm && (
            <ConfirmDialog
              title={`Réinitialiser ${documentNames.the}`}
              message="Êtes-vous sûr ? Les modifications non sauvegardées seront perdues. Les documents déjà sauvegardés dans l'historique ne seront pas affectés."
              confirmLabel="Oui, réinitialiser"
              onConfirm={handleInvoiceReset}
              onCancel={() => setShowResetConfirm(false)}
            />
          )}
        </div>
      </PrintLayout>
    )
  }

  return (
    <>
      {renderPage()}
      <div className="print:hidden">
        {pendingReplace && (
          <ConfirmDialog
            title="Remplacer le document en cours ?"
            message="Vous avez un document du même type qui n'est pas sauvegardé. Si vous continuez, il sera perdu. Pour le garder, annulez, puis ouvrez-le et sauvegardez-le."
            confirmLabel="Oui, remplacer"
            onConfirm={() => {
              setPendingReplace(null)
              pendingReplace()
            }}
            onCancel={() => setPendingReplace(null)}
          />
        )}
        {storageFailed && (
          <ConfirmDialog
            title="Enregistrement impossible"
            message="Votre navigateur n'a plus de place ou bloque l'enregistrement. Rien n'a été sauvegardé. Imprimez ce document pour le garder, puis supprimez d'anciens documents."
            confirmLabel="J'ai compris"
            hideCancel
            onConfirm={() => setStorageFailed(false)}
            onCancel={() => setStorageFailed(false)}
          />
        )}
      </div>
    </>
  )
}
