import { SwissQRBill } from "swissqrbill/svg"
import { isIBANValid, isQRIBAN, isQRReferenceValid } from "swissqrbill/utils"
import { computeTotals, type Invoice, type PostalAddress } from "@/types/invoice"

const MAX_AMOUNT = 999_999_999.99

// Seuls ces caractères sont acceptés par les banques dans une QR-facture
const ALLOWED_CHARACTERS = /^[\x20-\x7E\u00A0-\u017F\u0218-\u021B\u20AC]*$/

// swissqrbill 4.4.4 ne connaît pas la largeur des lettres comme š, ć ou œ : il coupe le texte
// imprimé, voire en perd une partie. On mesure donc avec une lettre équivalente, puis on remet
// le texte d'origine. À revérifier avant de changer la version de la bibliothèque.
interface TextLayout {
  _getLineCountOfText(text: string | undefined, width: number, size: string): number
  _fitTextToWidth(text: string, width: number, maxLines: number, size: string): string[]
}

function toMeasurable(text: string) {
  return text.replace(/[\u0100-\uFFFF]/g, (char) => {
    const base = char.normalize("NFD")[0]
    return base <= "\xFF" ? base : "W"
  })
}

const layout = SwissQRBill.prototype as unknown as TextLayout
const { _getLineCountOfText: countLines, _fitTextToWidth: fitText } = layout

layout._getLineCountOfText = function (text, width, size) {
  return countLines.call(this, text && toMeasurable(text), width, size)
}

layout._fitTextToWidth = function (text, width, maxLines, size) {
  const measurable = toMeasurable(text)
  let position = 0
  return fitText.call(this, measurable, width, maxLines, size).map((line) => {
    const isComplete = measurable.startsWith(line, position)
    const original = text.slice(position, position + (isComplete ? line.length : line.length - 3))
    position += line.length
    return isComplete ? original : `${original}...`
  })
}

function clean(text: string) {
  return text
    .normalize("NFC")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2010-\u2015]/g, "-")
    .replace(/[\s\u202F]+/g, " ")
    .trim()
}

function compact(text: string) {
  return text.replace(/\s/g, "").toUpperCase()
}

function toParty(name: string, { street, buildingNumber, zip, city, country }: PostalAddress) {
  return {
    name: clean(name),
    address: clean(street),
    buildingNumber: clean(buildingNumber) || undefined,
    zip: clean(zip),
    city: clean(city),
    country,
  }
}

type Party = ReturnType<typeof toParty>

function getPartyIssues(label: string, party: Party): string[] {
  const issues: string[] = []
  if (!party.name || !party.zip || !party.city) issues.push(`${label} : indiquez le nom, le NPA et la localité.`)
  if (party.name.length > 70) issues.push(`${label} : le nom dépasse 70 caractères.`)
  if (party.address.length > 70) issues.push(`${label} : la rue dépasse 70 caractères.`)
  if ((party.buildingNumber ?? "").length > 16) issues.push(`${label} : le numéro de rue dépasse 16 caractères.`)
  if (party.zip.length > 16) issues.push(`${label} : le NPA dépasse 16 caractères.`)
  if (party.city.length > 35) issues.push(`${label} : la localité dépasse 35 caractères.`)
  if (!Object.values(party).every((value) => ALLOWED_CHARACTERS.test(value ?? ""))) {
    issues.push(`${label} : retirez les caractères spéciaux (emojis, alphabets non latins).`)
  }
  return issues
}

function buildQrBill(invoice: Invoice) {
  const account = compact(invoice.iban)
  const reference = compact(invoice.qrReference)
  const needsReference = isQRIBAN(account)
  const creditor = toParty(invoice.sender.name, invoice.sender.postalAddress)
  const debtor = toParty(invoice.client.name, invoice.client.postalAddress)
  // Client laissé vide : la norme prévoit un cadre à remplir à la main
  const hasDebtor = Boolean(debtor.name || debtor.address || debtor.buildingNumber || debtor.zip || debtor.city)
  const message = clean(`Facture ${invoice.number}`)
  const amount = computeTotals(invoice).total

  const issues: string[] = []
  if (!/^(CH|LI)/.test(account) || !isIBANValid(account)) {
    issues.push("IBAN : indiquez un IBAN suisse (CH) ou du Liechtenstein (LI) valide.")
  } else if (needsReference && !isQRReferenceValid(reference)) {
    issues.push("Référence QR : votre IBAN est un QR-IBAN, indiquez une référence valide de 27 chiffres.")
  }
  issues.push(...getPartyIssues("Votre entreprise", creditor))
  if (hasDebtor) issues.push(...getPartyIssues("Client", debtor))
  if (!(amount > 0 && amount <= MAX_AMOUNT)) issues.push("Montant : le total doit être supérieur à 0.")
  if (message.length > 140 || !ALLOWED_CHARACTERS.test(message)) issues.push("Numéro de facture : trop long ou caractères non acceptés.")

  const data = {
    amount,
    currency: "CHF" as const,
    creditor: { ...creditor, account },
    ...(hasDebtor && { debtor }),
    ...(needsReference && { reference }),
    message,
  }
  return { issues, data }
}

export function needsQrReference(iban: string) {
  return isQRIBAN(compact(iban))
}

export function getQrBillIssues(invoice: Invoice): string[] {
  return buildQrBill(invoice).issues
}

// Image de la section paiement (210 × 105 mm), ou null si des informations manquent
export function createQrBillImage(invoice: Invoice): string | null {
  const { issues, data } = buildQrBill(invoice)
  if (issues.length > 0) return null
  const svg = new SwissQRBill(data, { language: "FR" }).toString()
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}
