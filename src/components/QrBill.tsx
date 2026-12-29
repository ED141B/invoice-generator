import { createQrBillImage, getQrBillIssues } from "@/lib/qrBill"
import type { Invoice } from "@/types/invoice"

interface Props {
  invoice: Invoice
}

export function QrBill({ invoice }: Props) {
  const image = createQrBillImage(invoice)

  if (!image) {
    return (
      <div className="m-8 mt-0 rounded-lg border border-dashed p-4 text-sm text-gray-600 space-y-1 print:hidden">
        <p className="font-medium">QR de paiement : informations à compléter</p>
        <ul className="list-disc pl-5">
          {getQrBillIssues(invoice).map((issue) => <li key={issue}>{issue}</li>)}
        </ul>
      </div>
    )
  }

  return (
    <div className="print:mt-auto print:break-inside-avoid">
      <p className="text-center text-xs text-gray-600 pb-1">À détacher avant le versement</p>
      <img
        src={image}
        alt="QR-facture : récépissé et section paiement"
        className="block w-full aspect-[2/1] border-t border-dashed border-black print:w-[210mm] print:h-[105mm]"
      />
    </div>
  )
}
