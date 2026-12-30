import { Separator } from "@/components/ui/separator"
import { QrBill } from "@/components/QrBill"
import { computeLineTotal, computeTotals, DOCUMENT_TYPES, formatInvoiceAmount, formatPostalAddress, hasConformityWarranty, OPERATION_TYPES, type Invoice } from "@/types/invoice"
import { cn, formatDate } from "@/lib/utils"

interface Props {
  invoice: Invoice
}

const fmtRate = (rate: number) => `${rate.toLocaleString("fr-FR")} %`

export function InvoicePreview({ invoice }: Props) {
  const { gross, discount, subtotal, taxes, total } = computeTotals(invoice)
  const money = (amount: number) => formatInvoiceAmount(amount, invoice.country)
  const isInvoice = invoice.documentType === "invoice"
  const isQuote = invoice.documentType === "quote"
  const isCreditNote = invoice.documentType === "creditNote"
  const related = [invoice.relatedDocument.number || "—", invoice.relatedDocument.date && `du ${formatDate(invoice.relatedDocument.date)}`].filter(Boolean).join(" ")
  const isSwiss = invoice.country === "CH"
  const hasVat = invoice.vatRegime === "normal"
  const isProfessional = !isSwiss && invoice.client.type === "professional"
  const isSoleTrader = /^(EI|entrepreneur individuel)$/i.test(invoice.sender.legalForm.trim())

  return (
    <div className={cn(
      "bg-white text-gray-900 rounded-xl border shadow-sm overflow-hidden print:overflow-visible print:shadow-none print:rounded-none print:border-none",
      isSwiss && "print:w-[210mm] print:min-h-[296mm] print:flex print:flex-col",
    )}>
      {/* La section paiement suisse occupe toute la largeur de la page A4 */}
      {isSwiss && <style>{"@page { size: A4; margin: 0 }"}</style>}
      <div className={cn("p-8 space-y-8 print:space-y-5", isSwiss ? "print:px-[15mm] print:py-[10mm] print:box-decoration-clone" : "print:p-0")}>

        {/* En-tête */}
        <div className="flex justify-between items-start gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{DOCUMENT_TYPES[invoice.documentType].label.toUpperCase()}</h1>
            <p className="text-sm text-gray-500 mt-1">N° {invoice.number || "—"}</p>
          </div>
          <div className="text-right text-sm space-y-0.5">
            <p><span className="text-gray-500">Date d'émission :</span> {formatDate(invoice.date)}</p>
            {!isCreditNote && (
              <p><span className="text-gray-500">{isQuote ? "Valable jusqu'au" : "Date d'échéance"} :</span> {formatDate(invoice.dueDate)}</p>
            )}
            {isCreditNote && (
              <p><span className="text-gray-500">Facture d'origine :</span> {related}</p>
            )}
            {isInvoice && invoice.relatedDocument.number && (
              <p><span className="text-gray-500">Devis :</span> {related}</p>
            )}
            {!isQuote && invoice.supplyDate && (
              <p><span className="text-gray-500">Date de prestation / livraison :</span> {formatDate(invoice.supplyDate)}</p>
            )}
            {invoice.orderNumber && (
              <p><span className="text-gray-500">N° de commande :</span> {invoice.orderNumber}</p>
            )}
          </div>
        </div>

        <Separator />

        {/* Émetteur + Client */}
        <div className="grid grid-cols-2 gap-8 text-sm">
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Émetteur</p>
            <p className="font-semibold">{invoice.sender.name || "—"}</p>
            {!isSwiss && invoice.sender.legalForm && (
              <p className="text-gray-600">
                {isSoleTrader ? "Entrepreneur individuel (EI)" : invoice.sender.legalForm}
                {!isSoleTrader && invoice.sender.capital && ` au capital de ${invoice.sender.capital}`}
              </p>
            )}
            <p className="text-gray-600 whitespace-pre-line">{isSwiss ? formatPostalAddress(invoice.sender.postalAddress) : invoice.sender.address}</p>
            {invoice.sender.siret && (
              <p className="text-gray-600">SIRET : {invoice.sender.siret}</p>
            )}
            {invoice.sender.vatNumber && (
              <p className="text-gray-600">{isSwiss ? "N° IDE / TVA" : "N° TVA"} : {invoice.sender.vatNumber}</p>
            )}
            {invoice.sender.email && <p className="text-gray-600">{invoice.sender.email}</p>}
            {invoice.sender.phone && <p className="text-gray-600">{invoice.sender.phone}</p>}
          </div>
          <div className="space-y-0.5">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400 mb-2">Client</p>
            <p className="font-semibold">{invoice.client.name || "—"}</p>
            <p className="text-gray-600 whitespace-pre-line">{isSwiss ? formatPostalAddress(invoice.client.postalAddress) : invoice.client.address}</p>
            {invoice.client.deliveryAddress && (
              <p className="text-gray-600">{isQuote ? "Lieu d'exécution" : "Livraison"} : {invoice.client.deliveryAddress}</p>
            )}
            {isProfessional && invoice.client.siren && <p className="text-gray-600">SIREN : {invoice.client.siren}</p>}
            {isProfessional && invoice.client.vatNumber && <p className="text-gray-600">N° TVA : {invoice.client.vatNumber}</p>}
            {invoice.client.email && <p className="text-gray-600">{invoice.client.email}</p>}
          </div>
        </div>

        <Separator />

        {/* Tableau des prestations */}
        <div>
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left text-gray-400 text-xs uppercase tracking-wider">
                <th className="pb-2 font-medium">Désignation</th>
                <th className="pb-2 font-medium text-right w-16">Qté</th>
                <th className="pb-2 font-medium text-right w-28">Prix unit. HT</th>
                {hasVat && <th className="pb-2 font-medium text-right w-16">TVA</th>}
                <th className="pb-2 font-medium text-right w-28">Total HT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5">{item.description || <span className="text-gray-300 italic">Sans description</span>}</td>
                  <td className="py-2.5 text-right text-gray-600">{item.quantity}</td>
                  <td className="py-2.5 text-right text-gray-600">{money(item.unitPrice)}</td>
                  {hasVat && <td className="py-2.5 text-right text-gray-600">{fmtRate(item.taxRate)}</td>}
                  <td className="py-2.5 text-right font-medium">{money(computeLineTotal(item))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totaux */}
        <div className="flex justify-end">
          <div className="w-64 space-y-2 text-sm">
            {discount > 0 && (
              <>
                <div className="flex justify-between text-gray-600">
                  <span>Total brut HT</span>
                  <span>{money(gross)}</span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Remise ({fmtRate(invoice.discountRate)})</span>
                  <span>− {money(discount)}</span>
                </div>
              </>
            )}
            <div className="flex justify-between text-gray-600">
              <span>Total HT</span>
              <span>{money(subtotal)}</span>
            </div>
            {hasVat && taxes.map(({ rate, base, tax }) => (
              <div key={rate} className="flex justify-between text-gray-600">
                <span>TVA {fmtRate(rate)}{taxes.length > 1 && ` sur ${money(base)}`}</span>
                <span>{money(tax)}</span>
              </div>
            ))}
            <Separator />
            <div className="flex justify-between font-bold text-base">
              <span>{isCreditNote ? "Montant de l'avoir" : hasVat ? "Total TTC" : isQuote ? "Total" : "Net à payer"}</span>
              <span>{money(total)}</span>
            </div>
          </div>
        </div>

        {/* Mentions liées à l'opération */}
        <div className="text-sm text-gray-700 space-y-1 empty:hidden">
          {isCreditNote && <p>Cet avoir annule la facture n° {related}, à hauteur du montant ci-dessus.</p>}
          {invoice.vatRegime === "franchise" && (
            <p>{isSwiss ? "Non assujetti à la TVA (art. 10 LTVA)" : "TVA non applicable, art. 293 B du code général des impôts"}</p>
          )}
          {invoice.vatRegime === "reverseCharge" && <p>Autoliquidation</p>}
          {invoice.operationType && <p>Nature de l'opération : {OPERATION_TYPES[invoice.operationType].toLowerCase()}</p>}
          {!isSwiss && !isQuote && hasVat && invoice.vatOnDebits && <p>Option pour le paiement de la taxe d'après les débits</p>}
        </div>

        {/* Notes */}
        {invoice.notes && (
          <>
            <Separator />
            <div className="text-sm text-gray-600 space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Notes</p>
              <p className="whitespace-pre-line">{invoice.notes}</p>
            </div>
          </>
        )}

        {/* CONDITIONS DU DEVIS */}
        {isQuote && (
          <>
            <Separator />
            <div className="space-y-2 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">Conditions</p>
              <div className="text-gray-700 space-y-1">
                <p>
                  <span className="font-medium">{invoice.quoteFee > 0 ? "Devis payant :" : "Devis gratuit,"}</span>
                  {invoice.quoteFee > 0 && ` ${money(invoice.quoteFee)},`} valable jusqu'au {formatDate(invoice.dueDate)}
                </p>
                {invoice.executionPeriod && <p><span className="font-medium">Début et durée prévus :</span> {invoice.executionPeriod}</p>}
                <p><span className="font-medium">Mode de paiement :</span> {invoice.paymentMethod}</p>
                {!isSwiss && invoice.sender.insurance && (
                  <p className="whitespace-pre-line"><span className="font-medium">Assurance professionnelle :</span> {invoice.sender.insurance}</p>
                )}
              </div>
            </div>
            <div className="ml-auto w-72 rounded-lg border p-4 pb-20 text-sm text-gray-600 break-inside-avoid">
              <p className="font-medium text-gray-700">Accord du client</p>
              <p>Date et signature, précédées de la mention « Bon pour accord »</p>
            </div>
          </>
        )}

        {/* CONDITIONS DE PAIEMENT */}
        {isInvoice && (
          <>
            <Separator />
            <div className="space-y-2 text-sm">
              <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">{!isSwiss && "1. "}Conditions de paiement</p>
              <div className="text-gray-700 space-y-1">
                <p><span className="font-medium">Date d'échéance :</span> {formatDate(invoice.dueDate)}</p>
                <p><span className="font-medium">Mode de paiement :</span> {invoice.paymentMethod}</p>
                {invoice.paymentMethod === "Virement bancaire" && (
                  <p><span className="font-medium">IBAN :</span> {invoice.iban || "—"}</p>
                )}
                {isSwiss && <p className="text-xs text-gray-500">En cas de retard, un intérêt moratoire de 5 % l'an est dû (art. 104 CO).</p>}
              </div>
            </div>
          </>
        )}

        {/* MENTIONS LÉGALES OBLIGATOIRES — texte fixe, non modifiable */}
        {isInvoice && !isSwiss && (
          <div className="space-y-3 text-xs text-gray-500 border-t pt-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              2. Mentions légales obligatoires{isProfessional && " (Art. L441-10 du Code de Commerce)"}
            </p>
            <p>
              <span className="font-semibold text-gray-600">Pénalités de retard : </span>
              En cas de retard de paiement, des pénalités de retard seront appliquées au taux de 3 fois
              le taux d'intérêt légal en vigueur (taux légal × 3), exigibles dès le lendemain de la date
              d'échéance, sans qu'un rappel soit nécessaire.
            </p>
            {isProfessional && (
              <p>
                <span className="font-semibold text-gray-600">Indemnité forfaitaire pour frais de recouvrement : </span>
                Conformément à l'article D441-5 du Code de Commerce, une indemnité forfaitaire de 40 € sera
                due de plein droit en cas de retard de paiement. Une indemnité complémentaire pourra être
                réclamée, sur justificatifs, lorsque les frais de recouvrement exposés sont supérieurs à
                ce montant forfaitaire.
              </p>
            )}
            <p>
              <span className="font-semibold text-gray-600">Escompte pour paiement anticipé : </span>
              Aucun escompte n'est accordé pour paiement anticipé.
            </p>
            {hasConformityWarranty(invoice) && (
              <p>
                <span className="font-semibold text-gray-600">Garantie légale de conformité : </span>
                {invoice.operationType === "mixed" ? "Les biens livrés bénéficient" : "Les biens vendus bénéficient"} d'une
                garantie légale de conformité de deux ans à compter de leur délivrance.
              </p>
            )}
            {invoice.sender.insurance && (
              <p className="whitespace-pre-line">
                <span className="font-semibold text-gray-600">Assurance professionnelle : </span>
                {invoice.sender.insurance}
              </p>
            )}
          </div>
        )}

      </div>

      {isInvoice && isSwiss && invoice.paymentMethod === "Virement bancaire" && <QrBill invoice={invoice} />}
    </div>
  )
}
