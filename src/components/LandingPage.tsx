import { FileText, FilePen, QrCode, ScrollText, ClipboardList, HeartHandshake, Zap, Eye, Printer, History } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { SavedInvoicesPanel } from "@/components/SavedInvoicesPanel"
import { SavedReceiptsPanel } from "@/components/SavedReceiptsPanel"
import { SavedExpensesPanel } from "@/components/SavedExpensesPanel"
import { SavedAssociationReceiptsPanel } from "@/components/SavedAssociationReceiptsPanel"
import type { DocumentType, InvoiceCountry } from "@/types/invoice"
import type { SavedInvoice } from "@/types/savedInvoice"
import type { SavedReceipt } from "@/types/savedReceipt"
import type { SavedExpense } from "@/types/savedExpense"
import type { SavedAssociationReceipt } from "@/types/savedAssociationReceipt"

interface Props {
  onStart: (country: InvoiceCountry, type: DocumentType) => void
  onStartReceipt: () => void
  onStartExpense: () => void
  onStartAssociationReceipt: () => void
  savedInvoices: SavedInvoice[]
  onDuplicate: (id: string) => void
  onLoad: (id: string) => void
  onConvert: (id: string) => void
  onDelete: (id: string) => void
  onRename: (id: string, title: string) => void
  savedReceipts: SavedReceipt[]
  onReceiptDuplicate: (id: string) => void
  onReceiptLoad: (id: string) => void
  onReceiptDelete: (id: string) => void
  onReceiptRename: (id: string, title: string) => void
  savedExpenses: SavedExpense[]
  onExpenseDuplicate: (id: string) => void
  onExpenseLoad: (id: string) => void
  onExpenseDelete: (id: string) => void
  onExpenseRename: (id: string, title: string) => void
  savedAssociationReceipts: SavedAssociationReceipt[]
  onAssociationReceiptDuplicate: (id: string) => void
  onAssociationReceiptLoad: (id: string) => void
  onAssociationReceiptDelete: (id: string) => void
  onAssociationReceiptRename: (id: string, title: string) => void
}

export function LandingPage({
  onStart,
  onStartReceipt,
  onStartExpense,
  onStartAssociationReceipt,
  savedInvoices,
  onDuplicate,
  onLoad,
  onConvert,
  onDelete,
  onRename,
  savedReceipts,
  onReceiptDuplicate,
  onReceiptLoad,
  onReceiptDelete,
  onReceiptRename,
  savedExpenses,
  onExpenseDuplicate,
  onExpenseLoad,
  onExpenseDelete,
  onExpenseRename,
  savedAssociationReceipts,
  onAssociationReceiptDuplicate,
  onAssociationReceiptLoad,
  onAssociationReceiptDelete,
  onAssociationReceiptRename,
}: Props) {
  return (
    <div className="min-h-svh bg-gradient-to-b from-background to-muted flex flex-col">
      {/* Header */}
      <header className="border-b bg-background/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 h-14 flex items-center gap-2">
          <FileText className="size-5 text-primary" />
          <span className="font-semibold text-sm">Invoice Generator</span>
        </div>
      </header>

      {/* Hero */}
      <main className="flex-1 flex flex-col items-center justify-center text-center px-4 py-20 space-y-8">
        <Badge variant="secondary" className="px-4 py-1.5 text-sm">
          Gratuit · Aucune inscription
        </Badge>

        <h1 className="text-4xl sm:text-6xl font-bold tracking-tight max-w-2xl">
          Créez vos factures
          <span className="text-primary"> en quelques secondes</span>
        </h1>

        <p className="text-lg text-muted-foreground max-w-xl">
          Remplissez le formulaire, visualisez votre facture en temps réel, puis imprimez-la ou exportez-la en PDF.
        </p>

        <div className="flex flex-col sm:flex-row gap-3 flex-wrap justify-center">
          <Button size="lg" className="min-w-44 text-base h-12" onClick={() => onStart("FR", "invoice")}>
            <FileText className="size-5 mr-2" />
            Créer une facture
          </Button>
          <Button size="lg" variant="outline" className="min-w-44 text-base h-12" onClick={() => onStart("CH", "invoice")}>
            <QrCode className="size-5 mr-2" />
            Facture suisse (CHF)
          </Button>
          <Button size="lg" variant="outline" className="min-w-44 text-base h-12" onClick={() => onStart("FR", "quote")}>
            <FilePen className="size-5 mr-2" />
            Créer un devis
          </Button>
          <Button size="lg" variant="outline" className="min-w-44 text-base h-12" onClick={() => onStart("CH", "quote")}>
            <FilePen className="size-5 mr-2" />
            Devis suisse (CHF)
          </Button>
          <Button size="lg" variant="outline" className="min-w-44 text-base h-12" onClick={onStartReceipt}>
            <ScrollText className="size-5 mr-2" />
            Créer un reçu
          </Button>
          <Button size="lg" variant="outline" className="min-w-44 text-base h-12" onClick={onStartExpense}>
            <ClipboardList className="size-5 mr-2" />
            Note de frais (CHF)
          </Button>
          <Button size="lg" variant="outline" className="min-w-44 text-base h-12" onClick={onStartAssociationReceipt}>
            <HeartHandshake className="size-5 mr-2" />
            Reçu Association (CHF)
          </Button>
        </div>

        {/* Comment ça marche */}
        <div className="pt-4 flex flex-col sm:flex-row items-center gap-0 max-w-xl w-full">
          {[
            { step: "1", label: "Remplissez le formulaire" },
            { step: "2", label: "Visualisez en direct" },
            { step: "3", label: "Imprimez ou exportez" },
          ].map((item, i) => (
            <div key={item.step} className="flex sm:flex-col flex-row items-center flex-1 gap-2 sm:gap-1">
              {i > 0 && (
                <div className="hidden sm:block h-px w-full bg-border -mt-4 self-start" />
              )}
              <div className="flex sm:flex-col flex-row items-center gap-3 sm:gap-1 sm:text-center">
                <span className="size-7 rounded-full border-2 border-border text-xs font-semibold flex items-center justify-center shrink-0 text-muted-foreground">
                  {item.step}
                </span>
                <span className="text-xs text-muted-foreground">{item.label}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Fonctionnalités */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-6 max-w-2xl w-full text-left">
          {[
            {
              icon: <Zap className="size-5 text-yellow-500" />,
              title: "Rapide",
              desc: "Formulaire simple et clair, sans rien à configurer.",
            },
            {
              icon: <Eye className="size-5 text-blue-500" />,
              title: "Aperçu en direct",
              desc: "Votre facture se met à jour pendant que vous tapez.",
            },
            {
              icon: <Printer className="size-5 text-green-500" />,
              title: "Imprimable",
              desc: "Un clic pour imprimer ou sauvegarder en PDF.",
            },
          ].map((f) => (
            <div key={f.title} className="rounded-xl border bg-card p-5 space-y-2">
              {f.icon}
              <h3 className="font-semibold">{f.title}</h3>
              <p className="text-sm text-muted-foreground">{f.desc}</p>
            </div>
          ))}
        </div>
      </main>

      {/* Dashboard : factures sauvegardées */}
      {savedInvoices.length > 0 && (
        <section className="border-t bg-background/60 backdrop-blur-sm">
          <div className="container mx-auto px-4 py-10 space-y-6">
            <div className="flex items-center gap-3">
              <History className="size-5 text-primary" />
              <h2 className="text-lg font-semibold">Mes factures, devis et avoirs</h2>
              <Badge variant="secondary">{savedInvoices.length}</Badge>
            </div>
            <SavedInvoicesPanel
              savedInvoices={savedInvoices}
              onDuplicate={onDuplicate}
              onLoad={onLoad}
              onConvert={onConvert}
              onDelete={onDelete}
              onRename={onRename}
            />
          </div>
        </section>
      )}

      {/* Dashboard : reçus sauvegardés */}
      {savedReceipts.length > 0 && (
        <section className="border-t bg-background/60 backdrop-blur-sm">
          <div className="container mx-auto px-4 py-10 space-y-6">
            <div className="flex items-center gap-3">
              <History className="size-5 text-primary" />
              <h2 className="text-lg font-semibold">Mes reçus sauvegardés</h2>
              <Badge variant="secondary">{savedReceipts.length}</Badge>
            </div>
            <SavedReceiptsPanel
              savedReceipts={savedReceipts}
              onDuplicate={onReceiptDuplicate}
              onLoad={onReceiptLoad}
              onDelete={onReceiptDelete}
              onRename={onReceiptRename}
            />
          </div>
        </section>
      )}

      {/* Dashboard : notes de frais sauvegardées */}
      {savedExpenses.length > 0 && (
        <section className="border-t bg-background/60 backdrop-blur-sm">
          <div className="container mx-auto px-4 py-10 space-y-6">
            <div className="flex items-center gap-3">
              <History className="size-5 text-primary" />
              <h2 className="text-lg font-semibold">Mes notes de frais sauvegardées</h2>
              <Badge variant="secondary">{savedExpenses.length}</Badge>
            </div>
            <SavedExpensesPanel
              savedExpenses={savedExpenses}
              onDuplicate={onExpenseDuplicate}
              onLoad={onExpenseLoad}
              onDelete={onExpenseDelete}
              onRename={onExpenseRename}
            />
          </div>
        </section>
      )}

      {/* Dashboard : reçus association sauvegardés */}
      {savedAssociationReceipts.length > 0 && (
        <section className="border-t bg-background/60 backdrop-blur-sm">
          <div className="container mx-auto px-4 py-10 space-y-6">
            <div className="flex items-center gap-3">
              <History className="size-5 text-primary" />
              <h2 className="text-lg font-semibold">Mes reçus association sauvegardés</h2>
              <Badge variant="secondary">{savedAssociationReceipts.length}</Badge>
            </div>
            <SavedAssociationReceiptsPanel
              savedAssociationReceipts={savedAssociationReceipts}
              onDuplicate={onAssociationReceiptDuplicate}
              onLoad={onAssociationReceiptLoad}
              onDelete={onAssociationReceiptDelete}
              onRename={onAssociationReceiptRename}
            />
          </div>
        </section>
      )}

      <footer className="border-t py-6">
        <p className="text-center text-sm text-muted-foreground">
          Invoice Generator — simple, rapide, gratuit.
        </p>
      </footer>
    </div>
  )
}
