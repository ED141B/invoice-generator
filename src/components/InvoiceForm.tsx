import { Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import { Textarea } from "@/components/ui/textarea"
import { PostalAddressFields } from "@/components/PostalAddressFields"
import { needsQrReference } from "@/lib/qrBill"
import { cn } from "@/lib/utils"
import { SWISS_TAX_RATES } from "@/types/expense"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  canHaveConformityWarranty,
  CLIENT_TYPES,
  createEmptyItem,
  DOCUMENT_TYPES,
  INVOICE_COUNTRIES,
  OPERATION_TYPES,
  PAYMENT_METHODS,
  SWISS_VAT_REGIMES,
  VAT_REGIMES,
  type ClientType,
  type Invoice,
  type InvoiceItem,
  type OperationType,
  type PaymentMethod,
  type VatRegime,
} from "@/types/invoice"

interface Props {
  invoice: Invoice
  onChange: (invoice: Invoice) => void
}

export function InvoiceForm({ invoice, onChange }: Props) {
  function set<K extends keyof Invoice>(key: K, value: Invoice[K]) {
    onChange({ ...invoice, [key]: value })
  }

  function setSender(key: Exclude<keyof Invoice["sender"], "postalAddress">, value: string) {
    onChange({ ...invoice, sender: { ...invoice.sender, [key]: value } })
  }

  function setClient(key: Exclude<keyof Invoice["client"], "type" | "postalAddress">, value: string) {
    onChange({ ...invoice, client: { ...invoice.client, [key]: value } })
  }

  function setItem(id: string, key: Exclude<keyof InvoiceItem, "id">, value: string | number) {
    onChange({
      ...invoice,
      items: invoice.items.map((item) =>
        item.id === id ? { ...item, [key]: value } : item
      ),
    })
  }

  function addItem() {
    onChange({ ...invoice, items: [...invoice.items, createEmptyItem(invoice.items.at(-1)?.taxRate)] })
  }

  function removeItem(id: string) {
    onChange({ ...invoice, items: invoice.items.filter((item) => item.id !== id) })
  }

  const isQuote = invoice.documentType === "quote"
  const isCreditNote = invoice.documentType === "creditNote"
  const isSwiss = invoice.country === "CH"
  const hasVat = invoice.vatRegime === "normal"
  const itemColumns = hasVat
    ? "grid-cols-[1fr_60px_90px_64px_32px] sm:grid-cols-[1fr_64px_118px_72px_32px]"
    : "grid-cols-[1fr_80px_110px_32px]"

  return (
    <div className="space-y-6">
      {/* Infos facture */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Informations {DOCUMENT_TYPES[invoice.documentType].of}</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Label htmlFor="number">Numéro</Label>
            <Input
              id="number"
              value={invoice.number}
              onChange={(e) => set("number", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="date">Date d'émission</Label>
            <Input
              id="date"
              type="date"
              value={invoice.date}
              onChange={(e) => set("date", e.target.value)}
            />
          </div>
          {!isCreditNote && (
            <div className="space-y-1.5">
              <Label htmlFor="dueDate">{isQuote ? "Valable jusqu'au" : "Date d'échéance"}</Label>
              <Input
                id="dueDate"
                type="date"
                value={invoice.dueDate}
                onChange={(e) => set("dueDate", e.target.value)}
              />
            </div>
          )}
          {isQuote ? (
            <>
              <div className="space-y-1.5">
                <Label htmlFor="executionPeriod">Début et durée prévus</Label>
                <Input
                  id="executionPeriod"
                  value={invoice.executionPeriod}
                  onChange={(e) => set("executionPeriod", e.target.value)}
                  placeholder="Dès le 15 mars, 5 jours"
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="quoteFee">Prix du devis (0 = gratuit)</Label>
                <Input
                  id="quoteFee"
                  type="number"
                  min={0}
                  step={1}
                  value={invoice.quoteFee}
                  onChange={(e) => set("quoteFee", Math.max(0, parseFloat(e.target.value) || 0))}
                  onFocus={(e) => e.target.select()}
                />
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <Label htmlFor="supplyDate">Date de prestation / livraison</Label>
              <Input
                id="supplyDate"
                type="date"
                value={invoice.supplyDate}
                onChange={(e) => set("supplyDate", e.target.value)}
              />
            </div>
          )}
          {!isQuote && (
            <div className="space-y-1.5">
              <Label htmlFor="relatedNumber">{isCreditNote ? "N° de la facture d'origine" : "N° du devis (si besoin)"}</Label>
              <Input
                id="relatedNumber"
                value={invoice.relatedDocument.number}
                placeholder={isCreditNote ? "FAC-2026-001" : "DEV-2026-001"}
                onChange={(e) => set("relatedDocument", { ...invoice.relatedDocument, number: e.target.value })}
              />
            </div>
          )}
          {isCreditNote && (
            <div className="space-y-1.5">
              <Label htmlFor="relatedDate">Date de la facture d'origine</Label>
              <Input
                id="relatedDate"
                type="date"
                value={invoice.relatedDocument.date}
                onChange={(e) => set("relatedDocument", { ...invoice.relatedDocument, date: e.target.value })}
              />
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="orderNumber">N° de commande (si fourni)</Label>
            <Input
              id="orderNumber"
              value={invoice.orderNumber}
              onChange={(e) => set("orderNumber", e.target.value)}
              placeholder="BC-1234"
            />
          </div>
          {!isSwiss && (
            <div className="space-y-1.5">
              <Label htmlFor="operationType">Type d'opération</Label>
              <Select value={invoice.operationType} onValueChange={(v) => set("operationType", v as OperationType)}>
                <SelectTrigger id="operationType">
                  <SelectValue placeholder="Sélectionner…" />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(OPERATION_TYPES).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {canHaveConformityWarranty(invoice) && !invoice.operationType && (
                <p className="text-xs text-muted-foreground">
                  Si vous vendez un bien, choisissez « Livraison de biens » : la garantie légale de 2 ans s'ajoutera à la facture.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Émetteur + Client */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Votre entreprise</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label>Nom / Raison sociale</Label>
              <Input value={invoice.sender.name} onChange={(e) => setSender("name", e.target.value)} placeholder="Votre nom ou société" />
            </div>
            {isSwiss ? (
              <PostalAddressFields
                idPrefix="sender"
                address={invoice.sender.postalAddress}
                onChange={(postalAddress) => onChange({ ...invoice, sender: { ...invoice.sender, postalAddress } })}
              />
            ) : (
              <div className="space-y-1.5">
                <Label>Adresse</Label>
                <Input value={invoice.sender.address} onChange={(e) => setSender("address", e.target.value)} placeholder="1 rue de la Paix, 75001 Paris" />
              </div>
            )}
            {!isSwiss && (
              <div className="space-y-1.5">
                <Label>Forme juridique</Label>
                <Input value={invoice.sender.legalForm} onChange={(e) => setSender("legalForm", e.target.value)} placeholder="EI, SARL, SASU…" />
              </div>
            )}
            {!isSwiss && (
              <div className="space-y-1.5">
                <Label>Capital social (sociétés)</Label>
                <Input value={invoice.sender.capital} onChange={(e) => setSender("capital", e.target.value)} placeholder="10 000 €" />
              </div>
            )}
            {!isSwiss && (
              <div className="space-y-1.5">
                <Label>SIRET</Label>
                <Input value={invoice.sender.siret} onChange={(e) => setSender("siret", e.target.value)} placeholder="123 456 789 00012" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label>{isSwiss ? "N° IDE / TVA" : "N° TVA intracommunautaire"}</Label>
              <Input value={invoice.sender.vatNumber} onChange={(e) => setSender("vatNumber", e.target.value)} placeholder={isSwiss ? "CHE-123.456.789 TVA" : "FR 12 345678901"} />
            </div>
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={invoice.sender.email} onChange={(e) => setSender("email", e.target.value)} placeholder={isSwiss ? "contact@societe.ch" : "contact@societe.fr"} />
            </div>
            <div className="space-y-1.5">
              <Label>Téléphone</Label>
              <Input value={invoice.sender.phone} onChange={(e) => setSender("phone", e.target.value)} placeholder={isSwiss ? "+41 79 000 00 00" : "+33 6 00 00 00 00"} />
            </div>
            {!isSwiss && (
              <div className="space-y-1.5">
                <Label>Assurance professionnelle (artisans)</Label>
                <Textarea
                  value={invoice.sender.insurance}
                  onChange={(e) => setSender("insurance", e.target.value)}
                  placeholder="Assureur, adresse, n° de contrat, zone couverte"
                  rows={2}
                  className="resize-none"
                />
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Client</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {!isSwiss && (
              <div className="space-y-1.5">
                <Label htmlFor="clientType">Type de client</Label>
                <Select value={invoice.client.type} onValueChange={(v) => onChange({ ...invoice, client: { ...invoice.client, type: v as ClientType } })}>
                  <SelectTrigger id="clientType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.entries(CLIENT_TYPES).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="space-y-1.5">
              <Label>Nom / Raison sociale</Label>
              <Input value={invoice.client.name} onChange={(e) => setClient("name", e.target.value)} placeholder="Nom du client ou société" />
            </div>
            {isSwiss ? (
              <PostalAddressFields
                idPrefix="client"
                address={invoice.client.postalAddress}
                onChange={(postalAddress) => onChange({ ...invoice, client: { ...invoice.client, postalAddress } })}
              />
            ) : (
              <div className="space-y-1.5">
                <Label>Adresse</Label>
                <Input value={invoice.client.address} onChange={(e) => setClient("address", e.target.value)} placeholder="10 avenue Victor Hugo, 69000 Lyon" />
              </div>
            )}
            {!isSwiss && (
              <div className="space-y-1.5">
                <Label>{isQuote ? "Lieu d'exécution (si différent)" : "Adresse de livraison (si différente)"}</Label>
                <Input value={invoice.client.deliveryAddress} onChange={(e) => setClient("deliveryAddress", e.target.value)} placeholder="5 quai du Port, 13002 Marseille" />
              </div>
            )}
            {!isSwiss && invoice.client.type === "professional" && (
              <>
                <div className="space-y-1.5">
                  <Label>SIREN</Label>
                  <Input value={invoice.client.siren} onChange={(e) => setClient("siren", e.target.value)} placeholder="123 456 789" />
                </div>
                <div className="space-y-1.5">
                  <Label>N° TVA intracommunautaire</Label>
                  <Input value={invoice.client.vatNumber} onChange={(e) => setClient("vatNumber", e.target.value)} placeholder="FR 98 765432109" />
                </div>
              </>
            )}
            <div className="space-y-1.5">
              <Label>Email</Label>
              <Input type="email" value={invoice.client.email} onChange={(e) => setClient("email", e.target.value)} placeholder={isSwiss ? "client@example.ch" : "client@example.fr"} />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Lignes de prestation */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Prestations</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className={cn("hidden sm:grid gap-2 text-xs text-muted-foreground px-1", itemColumns)}>
            <span>Description</span>
            <span>Qté</span>
            <span>Prix unitaire HT ({INVOICE_COUNTRIES[invoice.country].symbol})</span>
            {hasVat && <span>TVA (%)</span>}
            <span />
          </div>

          {invoice.items.map((item) => (
            <div key={item.id} className={cn("grid gap-2 items-center", itemColumns)}>
              <Input
                value={item.description}
                onChange={(e) => setItem(item.id, "description", e.target.value)}
                placeholder="Description de la prestation"
              />
              <Input
                type="number"
                min={0}
                value={item.quantity}
                onChange={(e) => setItem(item.id, "quantity", parseFloat(e.target.value) || 0)}
                onFocus={(e) => e.target.select()}
              />
              <Input
                type="number"
                min={0}
                step={0.01}
                value={item.unitPrice}
                onChange={(e) => setItem(item.id, "unitPrice", parseFloat(e.target.value) || 0)}
                onFocus={(e) => e.target.select()}
              />
              {hasVat && isSwiss && (
                <Select value={String(item.taxRate)} onValueChange={(v) => setItem(item.id, "taxRate", Number(v))}>
                  <SelectTrigger aria-label="TVA (%)" className="w-full px-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SWISS_TAX_RATES.map((rate) => (
                      <SelectItem key={rate} value={String(rate)}>{rate.toLocaleString("fr-CH")}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {hasVat && !isSwiss && (
                <Input
                  type="number"
                  aria-label="TVA (%)"
                  min={0}
                  max={100}
                  step={0.1}
                  value={item.taxRate}
                  onChange={(e) => setItem(item.id, "taxRate", parseFloat(e.target.value) || 0)}
                  onFocus={(e) => e.target.select()}
                />
              )}
              <Button
                size="icon"
                variant="ghost"
                onClick={() => removeItem(item.id)}
                disabled={invoice.items.length === 1}
                className="text-muted-foreground hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </Button>
            </div>
          ))}

          <Button variant="outline" size="sm" onClick={addItem} className="mt-1">
            <Plus className="size-4 mr-1" />
            Ajouter une ligne
          </Button>

          <Separator />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="vatRegime">Régime de TVA</Label>
              <Select value={invoice.vatRegime} onValueChange={(v) => set("vatRegime", v as VatRegime)}>
                <SelectTrigger id="vatRegime">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {Object.entries(isSwiss ? SWISS_VAT_REGIMES : VAT_REGIMES).map(([key, label]) => (
                    <SelectItem key={key} value={key}>{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="discountRate">Remise sur le total HT (%)</Label>
              <Input
                id="discountRate"
                type="number"
                min={0}
                max={100}
                step={0.1}
                value={invoice.discountRate}
                onChange={(e) => set("discountRate", Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)))}
                onFocus={(e) => e.target.select()}
              />
            </div>
            {hasVat && !isSwiss && (
              <div className="space-y-1.5">
                <Label htmlFor="vatOnDebits">Paiement de la TVA</Label>
                <Select value={invoice.vatOnDebits ? "debits" : "default"} onValueChange={(v) => set("vatOnDebits", v === "debits")}>
                  <SelectTrigger id="vatOnDebits">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">Règle habituelle</SelectItem>
                    <SelectItem value="debits">Option sur les débits</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Paiement */}
      {!isCreditNote && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Conditions de paiement</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="paymentMethod">Mode de paiement</Label>
              <Select
                value={invoice.paymentMethod}
                onValueChange={(v) => set("paymentMethod", v as PaymentMethod)}

              >
                <SelectTrigger id="paymentMethod">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {PAYMENT_METHODS.map((m) => (
                    <SelectItem key={m} value={m}>
                      {m === "CB" ? "Carte bancaire (CB)" : isSwiss && !isQuote && m === "Virement bancaire" ? "Virement (QR-facture)" : m}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {!isQuote && invoice.paymentMethod === "Virement bancaire" && (
              <div className="space-y-1.5">
                <Label htmlFor="iban">{isSwiss ? "IBAN" : "IBAN / RIB"}</Label>
                <Input
                  id="iban"
                  value={invoice.iban}
                  onChange={(e) => set("iban", e.target.value)}
                  placeholder={isSwiss ? "CH93 0076 2011 6238 5295 7" : "FR76 1234 5678 9012 3456 7890 123"}
                />
              </div>
            )}

            {!isQuote && isSwiss && invoice.paymentMethod === "Virement bancaire" && needsQrReference(invoice.iban) && (
              <div className="space-y-1.5">
                <Label htmlFor="qrReference">Référence QR (27 chiffres, selon votre banque)</Label>
                <Input
                  id="qrReference"
                  value={invoice.qrReference}
                  onChange={(e) => set("qrReference", e.target.value)}
                  placeholder="21 00000 00003 13947 14300 09017"
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Notes */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Notes</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            value={invoice.notes}
            onChange={(e) => set("notes", e.target.value)}
            placeholder="Message au client, informations complémentaires…"
            rows={3}
            className="resize-none"
          />
        </CardContent>
      </Card>
    </div>
  )
}
