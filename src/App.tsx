import { useState } from "react"
import { FileText, Printer, ArrowLeft, Bookmark, Library, RotateCcw, Eye, EyeOff, PenLine, MessageSquare } from "lucide-react"
import { Button } from "@/components/ui/button"
import { LandingPage } from "@/components/LandingPage"
import { NoiseTransition } from "@/components/NoiseTransition"
import { NoiseTransitionBack } from "@/components/NoiseTransitionBack"
import { DemonSlayerTransition } from "@/components/DemonSlayerTransition"
import { PillarTransition } from "@/components/PillarTransition"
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
import { useSavedInvoices } from "@/hooks/useSavedInvoices"
import { useSavedReceipts } from "@/hooks/useSavedReceipts"
import { useSavedExpenses } from "@/hooks/useSavedExpenses"
import { useSavedAssociationReceipts } from "@/hooks/useSavedAssociationReceipts"

type Page = "landing" | "transitioning" | "transitioning-back" | "transitioning-receipt" | "transitioning-receipt-back" | "transitioning-expense" | "transitioning-expense-back" | "transitioning-association-receipt" | "transitioning-association-receipt-back" | "editor" | "receipt-editor" | "expense-editor" | "association-receipt-editor"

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

export default function App() {
  const [page, setPage] = useState<Page>("landing")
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

  // ── Nouveaux documents : toujours le prochain numéro libre ──────────────────

  function setInvoice(next: Invoice) {
    setInvoiceDrafts((drafts) => ({
      ...drafts,
      [next.country]: { ...drafts[next.country], [next.documentType]: next },
    }))
    setActiveDraft({ country: next.country, type: next.documentType })
  }

  function nextInvoiceNumber(type: DocumentType) {
    return generateNextInvoiceNumber(savedInvoices.map((s) => s.invoice.number), type)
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

  function newReceipt(sender?: Receipt["sender"]): Receipt {
    return { ...createEmptyReceipt(sender), number: generateNextReceiptNumber(savedReceipts.map((s) => s.receipt.number)) }
  }

  function newExpense(): ExpenseReport {
    return { ...createEmptyExpenseReport(), number: generateNextExpenseNumber(savedExpenses.map((s) => s.expense.number)) }
  }

  function newAssociationReceipt(): AssociationReceipt {
    return { ...createEmptyAssociationReceipt(), number: generateNextArNumber(savedAssociationReceipts.map((s) => s.receipt.number)) }
  }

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
    setPage("transitioning")
  }

  function handleReceiptStart() {
    const isDraft = Boolean(receipt.client.name || receipt.client.address || receipt.description || receipt.amountHT)
    const isSaved = savedReceipts.some((s) => isSameDocument(s.receipt, receipt))
    if (!isDraft || isSaved) {
      const { name, address, email, phone, siret, vatNumber } = invoiceDrafts.FR.invoice.sender
      setReceipt(newReceipt(name ? { name, address, email, phone, siret, vatNumber } : receipt.sender))
    }
    setPage("transitioning-receipt")
  }

  function handleExpenseStart() {
    if (savedExpenses.some((s) => isSameDocument(s.expense, expense))) {
      setExpense({ ...newExpense(), company: expense.company, vatExempt: expense.vatExempt })
    }
    setPage("transitioning-expense")
  }

  function handleAssociationReceiptStart() {
    if (savedAssociationReceipts.some((s) => isSameDocument(s.receipt, associationReceipt))) {
      setAssociationReceipt({
        ...newAssociationReceipt(),
        association: { ...associationReceipt.association, memberNumber: "" },
        vatExempt: associationReceipt.vatExempt,
      })
    }
    setPage("transitioning-association-receipt")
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
    saveInvoice(title, toSave)
    setInvoice(toSave)
  }

  const newReceiptNumber = replacementNumber(receipt, savedReceipts.map((s) => s.receipt), generateNextReceiptNumber)

  function handleReceiptSave(title: string) {
    const same = savedReceipts.find((s) => isSameDocument(s.receipt, receipt))
    if (same) {
      renameReceipt(same.id, title)
      return
    }
    const toSave = { ...receipt, number: newReceiptNumber ?? receipt.number }
    saveReceipt(title, toSave)
    setReceipt(toSave)
  }

  const newExpenseNumber = replacementNumber(expense, savedExpenses.map((s) => s.expense), generateNextExpenseNumber)

  function handleExpenseSave(title: string) {
    const same = savedExpenses.find((s) => isSameDocument(s.expense, expense))
    if (same) {
      renameExpense(same.id, title)
      return
    }
    const toSave = { ...expense, number: newExpenseNumber ?? expense.number }
    saveExpense(title, toSave)
    setExpense(toSave)
  }

  const newAssociationReceiptNumber = replacementNumber(associationReceipt, savedAssociationReceipts.map((s) => s.receipt), generateNextArNumber)

  function handleAssociationReceiptSave(title: string) {
    const same = savedAssociationReceipts.find((s) => isSameDocument(s.receipt, associationReceipt))
    if (same) {
      renameAssociationReceipt(same.id, title)
      return
    }
    const toSave = { ...associationReceipt, number: newAssociationReceiptNumber ?? associationReceipt.number }
    saveAssociationReceipt(title, toSave)
    setAssociationReceipt(toSave)
  }

  // ── Invoice handlers ────────────────────────────────────────────────────────

  function handleInvoiceDuplicate(id: string) {
    const inv = duplicateInvoice(id)
    if (!inv) return
    setInvoice({ ...inv, number: nextInvoiceNumber(inv.documentType), qrReference: "", relatedDocument: { number: "", date: "" } })
    setShowReusePanel(false)
    if (page !== "editor") setPage("transitioning")
  }

  // Facture → avoir, devis → facture
  function handleInvoiceConvert(id: string) {
    const source = savedInvoices.find((s) => s.id === id)?.invoice
    if (!source || source.documentType === "creditNote") return
    setInvoice(source.documentType === "quote"
      ? createInvoiceFromQuote(source, nextInvoiceNumber("invoice"))
      : createCreditNote(source, nextInvoiceNumber("creditNote")))
    setShowReusePanel(false)
    if (page !== "editor") setPage("transitioning")
  }

  function handleInvoiceLoad(id: string) {
    const inv = duplicateInvoice(id)
    if (!inv) return
    setInvoice(inv)
    setShowReusePanel(false)
    if (page !== "editor") setPage("transitioning")
  }

  function handleInvoiceReset() {
    setInvoice(newInvoice(invoice.country, invoice.documentType))
    setShowReusePanel(false)
    setShowResetConfirm(false)
  }

  // ── Expense handlers ────────────────────────────────────────────────────────

  function handleExpenseLoad(id: string) {
    const exp = duplicateExpense(id)
    if (!exp) return
    setExpense(exp)
    if (page !== "expense-editor") setPage("transitioning-expense")
  }

  function handleExpenseReset() {
    setExpense(newExpense())
  }

  // ── Receipt handlers ────────────────────────────────────────────────────────

  function handleReceiptDuplicate(id: string) {
    const rec = duplicateReceipt(id)
    if (!rec) return
    const existingNumbers = savedReceipts.map((s) => s.receipt.number)
    setReceipt({ ...rec, number: generateNextReceiptNumber(existingNumbers) })
    if (page !== "receipt-editor") setPage("transitioning-receipt")
  }

  function handleReceiptLoad(id: string) {
    const rec = duplicateReceipt(id)
    if (!rec) return
    setReceipt(rec)
    if (page !== "receipt-editor") setPage("transitioning-receipt")
  }

  function handleReceiptReset() {
    setReceipt(newReceipt())
  }

  // ── Association Receipt handlers ────────────────────────────────────────────

  function handleAssociationReceiptDuplicate(id: string) {
    const rec = duplicateAssociationReceipt(id)
    if (!rec) return
    const existingNumbers = savedAssociationReceipts.map((s) => s.receipt.number)
    setAssociationReceipt({ ...rec, number: generateNextArNumber(existingNumbers) })
    if (page !== "association-receipt-editor") setPage("transitioning-association-receipt")
  }

  function handleAssociationReceiptLoad(id: string) {
    const rec = duplicateAssociationReceipt(id)
    if (!rec) return
    setAssociationReceipt(rec)
    if (page !== "association-receipt-editor") setPage("transitioning-association-receipt")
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

  if (page === "transitioning-expense") {
    return <NoiseTransition onComplete={() => setPage("expense-editor")} />
  }

  if (page === "transitioning-expense-back") {
    return <NoiseTransitionBack onComplete={() => setPage("landing")} />
  }

  if (page === "expense-editor") {
    return (
      <ExpenseEditor
        expense={expense}
        onChange={setExpense}
        onBack={() => setPage("transitioning-expense-back")}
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

  if (page === "transitioning-receipt") {
    return <DemonSlayerTransition onComplete={() => setPage("receipt-editor")} />
  }

  if (page === "transitioning-receipt-back") {
    return <PillarTransition onComplete={() => setPage("landing")} />
  }

  if (page === "receipt-editor") {
    return (
      <ReceiptEditor
        receipt={receipt}
        onChange={setReceipt}
        onBack={() => setPage("transitioning-receipt-back")}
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

  if (page === "transitioning-association-receipt") {
    return <NoiseTransition onComplete={() => setPage("association-receipt-editor")} />
  }

  if (page === "transitioning-association-receipt-back") {
    return <NoiseTransitionBack onComplete={() => setPage("landing")} />
  }

  if (page === "association-receipt-editor") {
    return (
      <AssociationReceiptEditor
        receipt={associationReceipt}
        onChange={setAssociationReceipt}
        onBack={() => setPage("transitioning-association-receipt-back")}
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

  if (page === "transitioning") {
    return <NoiseTransition onComplete={() => setPage("editor")} />
  }

  if (page === "transitioning-back") {
    return <NoiseTransitionBack onComplete={() => setPage("landing")} />
  }

  return (
    <PrintLayout document={<InvoicePreview invoice={invoice} />}>
      <div className="min-h-svh bg-muted/40">
        {/* Header */}
        <header className="sticky top-0 z-10 bg-background border-b">
          <div className="container mx-auto px-4 h-14 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" aria-label="Retour à l'accueil" onClick={() => setPage("transitioning-back")}>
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
