import { round2, toIsoDate } from "@/lib/utils"

export const PAYMENT_METHODS = ["Virement bancaire", "Chèque", "CB"] as const
export type PaymentMethod = typeof PAYMENT_METHODS[number]

export const DOCUMENT_TYPES = {
  invoice: { label: "Facture", prefix: "FAC", the: "la facture", of: "de la facture" },
  quote: { label: "Devis", prefix: "DEV", the: "le devis", of: "du devis" },
  creditNote: { label: "Avoir", prefix: "AVO", the: "l'avoir", of: "de l'avoir" },
} as const
export type DocumentType = keyof typeof DOCUMENT_TYPES

// Modèle de facture : France en euros, Suisse en francs avec QR de paiement
export const INVOICE_COUNTRIES = {
  FR: { currency: "EUR", symbol: "€", locale: "fr-FR", defaultTaxRate: 20 },
  CH: { currency: "CHF", symbol: "CHF", locale: "fr-CH", defaultTaxRate: 8.1 },
} as const
export type InvoiceCountry = keyof typeof INVOICE_COUNTRIES

export function formatInvoiceAmount(amount: number, country: InvoiceCountry) {
  const { currency, locale } = INVOICE_COUNTRIES[country]
  return new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount)
}

export const VAT_REGIMES = {
  normal: "TVA normale",
  franchise: "Sans TVA (franchise en base)",
  reverseCharge: "Autoliquidation (TVA due par le client)",
} as const
export type VatRegime = keyof typeof VAT_REGIMES

export const SWISS_VAT_REGIMES = {
  normal: "Assujetti à la TVA",
  franchise: "Non assujetti à la TVA",
} as const satisfies Partial<Record<VatRegime, string>>

export const POSTAL_COUNTRIES: Record<string, string> = {
  CH: "Suisse",
  LI: "Liechtenstein",
  FR: "France",
  DE: "Allemagne",
  IT: "Italie",
  AT: "Autriche",
  BE: "Belgique",
  LU: "Luxembourg",
  ES: "Espagne",
  PT: "Portugal",
  NL: "Pays-Bas",
  GB: "Royaume-Uni",
  US: "États-Unis",
  CA: "Canada",
}

export interface PostalAddress {
  street: string
  buildingNumber: string
  zip: string
  city: string
  country: string
}

export function formatPostalAddress({ street, buildingNumber, zip, city, country }: PostalAddress) {
  return [
    [street, buildingNumber],
    [zip, city],
    [country === "CH" ? "" : POSTAL_COUNTRIES[country]],
  ].map((line) => line.filter(Boolean).join(" ")).filter(Boolean).join("\n")
}

export const OPERATION_TYPES = {
  services: "Prestation de services",
  goods: "Livraison de biens",
  mixed: "Livraison de biens et prestation de services",
} as const
export type OperationType = keyof typeof OPERATION_TYPES

export const CLIENT_TYPES = {
  professional: "Professionnel",
  individual: "Particulier",
} as const
export type ClientType = keyof typeof CLIENT_TYPES

export interface InvoiceItem {
  id: string
  description: string
  quantity: number
  unitPrice: number
  taxRate: number
}

export interface Invoice {
  documentType: DocumentType
  country: InvoiceCountry
  number: string
  date: string
  dueDate: string
  supplyDate: string
  orderNumber: string
  sender: {
    name: string
    address: string
    postalAddress: PostalAddress
    email: string
    phone: string
    siret: string
    vatNumber: string
    legalForm: string
    capital: string
    insurance: string
  }
  client: {
    type: ClientType
    name: string
    address: string
    postalAddress: PostalAddress
    deliveryAddress: string
    email: string
    siren: string
    vatNumber: string
  }
  items: InvoiceItem[]
  notes: string
  discountRate: number
  vatRegime: VatRegime
  vatOnDebits: boolean
  operationType: OperationType | ""
  paymentMethod: PaymentMethod
  iban: string
  qrReference: string
  relatedDocument: {      // avoir : facture d'origine (obligatoire) — facture : devis accepté
    number: string
    date: string
  }
  executionPeriod: string // devis : début et durée prévus
  quoteFee: number        // devis : 0 = gratuit
}

// France : garantie de 2 ans à rappeler sur la facture d'un bien vendu à un particulier
export function canHaveConformityWarranty({ country, documentType, client }: Pick<Invoice, "country" | "documentType" | "client">) {
  return country === "FR" && documentType === "invoice" && client.type === "individual"
}

export function hasConformityWarranty(invoice: Pick<Invoice, "country" | "documentType" | "client" | "operationType">) {
  return canHaveConformityWarranty(invoice) && (invoice.operationType === "goods" || invoice.operationType === "mixed")
}

export function computeLineTotal(item: InvoiceItem) {
  return round2(item.quantity * item.unitPrice)
}

export function computeTotals({ items, discountRate, vatRegime }: Pick<Invoice, "items" | "discountRate" | "vatRegime">) {
  const grossByRate = new Map<number, number>()
  for (const item of items) {
    const rate = vatRegime === "normal" ? item.taxRate : 0
    grossByRate.set(rate, (grossByRate.get(rate) ?? 0) + computeLineTotal(item))
  }
  const taxes = [...grossByRate]
    .sort(([a], [b]) => b - a)
    .map(([rate, gross]) => {
      const base = round2(gross * (1 - discountRate / 100))
      return { rate, base, tax: round2(base * (rate / 100)) }
    })
  const gross = round2(items.reduce((sum, item) => sum + computeLineTotal(item), 0))
  const subtotal = round2(taxes.reduce((sum, t) => sum + t.base, 0))
  const tax = round2(taxes.reduce((sum, t) => sum + t.tax, 0))
  return { gross, discount: round2(gross - subtotal), subtotal, taxes, tax, total: round2(subtotal + tax) }
}

export function createEmptyItem(taxRate = 20): InvoiceItem {
  return { id: crypto.randomUUID(), description: "", quantity: 1, unitPrice: 0, taxRate }
}

export function generateNextInvoiceNumber(existingNumbers: string[], documentType: DocumentType = "invoice"): string {
  const year = new Date().getFullYear()
  const prefix = `${DOCUMENT_TYPES[documentType].prefix}-${year}-`
  let max = 0
  for (const n of existingNumbers) {
    if (n.startsWith(prefix)) {
      const seq = parseInt(n.slice(prefix.length), 10)
      if (!isNaN(seq) && seq > max) max = seq
    }
  }
  return `${prefix}${String(max + 1).padStart(3, "0")}`
}

// Anciennes factures sauvegardées : un seul taux de TVA pour toute la facture
type StoredInvoice = Partial<Invoice> & { taxRate?: number }

function isKeyOf<T extends object>(options: T, key: unknown): key is keyof T {
  return typeof key === "string" && Object.hasOwn(options, key)
}

function normalizePostalAddress(data?: Partial<PostalAddress>): PostalAddress {
  return {
    street: data?.street ?? "",
    buildingNumber: data?.buildingNumber ?? "",
    zip: data?.zip ?? "",
    city: data?.city ?? "",
    country: isKeyOf(POSTAL_COUNTRIES, data?.country) ? data.country : "CH",
  }
}

export function normalizeInvoice(data: StoredInvoice): Invoice {
  const documentType = isKeyOf(DOCUMENT_TYPES, data.documentType) ? data.documentType : "invoice"
  const country = isKeyOf(INVOICE_COUNTRIES, data.country) ? data.country : "FR"
  const defaultTaxRate = typeof data.taxRate === "number" ? data.taxRate : INVOICE_COUNTRIES[country].defaultTaxRate
  return {
    documentType,
    country,
    number: data.number ?? `${DOCUMENT_TYPES[documentType].prefix}-${new Date().getFullYear()}-001`,
    date: data.date ?? toIsoDate(),
    dueDate: data.dueDate ?? toIsoDate(30),
    supplyDate: data.supplyDate ?? "",
    orderNumber: data.orderNumber ?? "",
    sender: {
      name: data.sender?.name ?? "",
      address: data.sender?.address ?? "",
      postalAddress: normalizePostalAddress(data.sender?.postalAddress),
      email: data.sender?.email ?? "",
      phone: data.sender?.phone ?? "",
      siret: data.sender?.siret ?? "",
      vatNumber: data.sender?.vatNumber ?? "",
      legalForm: data.sender?.legalForm ?? "",
      capital: data.sender?.capital ?? "",
      insurance: data.sender?.insurance ?? "",
    },
    client: {
      type: isKeyOf(CLIENT_TYPES, data.client?.type) ? data.client.type : "professional",
      name: data.client?.name ?? "",
      address: data.client?.address ?? "",
      postalAddress: normalizePostalAddress(data.client?.postalAddress),
      deliveryAddress: data.client?.deliveryAddress ?? "",
      email: data.client?.email ?? "",
      siren: data.client?.siren ?? "",
      vatNumber: data.client?.vatNumber ?? "",
    },
    items: data.items?.length
      ? data.items.map((item) => ({
          id: item.id ?? crypto.randomUUID(),
          description: item.description ?? "",
          quantity: typeof item.quantity === "number" ? item.quantity : 1,
          unitPrice: typeof item.unitPrice === "number" ? item.unitPrice : 0,
          taxRate: typeof item.taxRate === "number" ? item.taxRate : defaultTaxRate,
        }))
      : [createEmptyItem(defaultTaxRate)],
    notes: data.notes ?? "",
    discountRate: typeof data.discountRate === "number" ? data.discountRate : 0,
    vatRegime: isKeyOf(VAT_REGIMES, data.vatRegime) ? data.vatRegime : "normal",
    vatOnDebits: data.vatOnDebits ?? false,
    operationType: isKeyOf(OPERATION_TYPES, data.operationType) ? data.operationType : "",
    paymentMethod: PAYMENT_METHODS.includes(data.paymentMethod as PaymentMethod)
      ? (data.paymentMethod as PaymentMethod)
      : "Virement bancaire",
    iban: data.iban ?? "",
    qrReference: data.qrReference ?? "",
    relatedDocument: {
      number: data.relatedDocument?.number ?? "",
      date: data.relatedDocument?.date ?? "",
    },
    executionPeriod: data.executionPeriod ?? "",
    quoteFee: typeof data.quoteFee === "number" ? data.quoteFee : 0,
  }
}

export function createEmptyInvoice(country: InvoiceCountry = "FR", documentType: DocumentType = "invoice"): Invoice {
  return normalizeInvoice({ documentType, country, supplyDate: toIsoDate() })
}

// Avoir qui annule tout ou partie d'une facture : les lignes reprises restent modifiables
export function createCreditNote(invoice: Invoice, number: string): Invoice {
  return {
    ...invoice,
    documentType: "creditNote",
    number,
    date: toIsoDate(),
    relatedDocument: { number: invoice.number, date: invoice.date },
    notes: "",
    qrReference: "",
  }
}

export function createInvoiceFromQuote(quote: Invoice, number: string): Invoice {
  return {
    ...quote,
    documentType: "invoice",
    number,
    date: toIsoDate(),
    dueDate: toIsoDate(30),
    supplyDate: toIsoDate(),
    relatedDocument: { number: quote.number, date: quote.date },
    executionPeriod: "",
    quoteFee: 0,
  }
}
