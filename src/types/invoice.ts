export const PAYMENT_METHODS = ["Virement bancaire", "Chèque", "CB"] as const
export type PaymentMethod = typeof PAYMENT_METHODS[number]

export const VAT_REGIMES = {
  normal: "TVA normale",
  franchise: "Sans TVA (franchise en base)",
  reverseCharge: "Autoliquidation (TVA due par le client)",
} as const
export type VatRegime = keyof typeof VAT_REGIMES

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
  number: string
  date: string
  dueDate: string
  supplyDate: string
  orderNumber: string
  sender: {
    name: string
    address: string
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
}

function round2(n: number) {
  return Math.round(n * 100) / 100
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

export function generateNextInvoiceNumber(existingNumbers: string[]): string {
  const year = new Date().getFullYear()
  const prefix = `FAC-${year}-`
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

export function normalizeInvoice(data: StoredInvoice): Invoice {
  const defaultTaxRate = typeof data.taxRate === "number" ? data.taxRate : 20
  return {
    number: data.number ?? `FAC-${new Date().getFullYear()}-001`,
    date: data.date ?? new Date().toISOString().split("T")[0],
    dueDate: data.dueDate ?? (() => { const d = new Date(); d.setDate(d.getDate() + 30); return d.toISOString().split("T")[0] })(),
    supplyDate: data.supplyDate ?? "",
    orderNumber: data.orderNumber ?? "",
    sender: {
      name: data.sender?.name ?? "",
      address: data.sender?.address ?? "",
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
  }
}

export function createEmptyInvoice(): Invoice {
  return normalizeInvoice({ supplyDate: new Date().toISOString().split("T")[0] })
}
