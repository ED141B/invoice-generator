import type { ReactNode } from "react"

interface Props {
  document: ReactNode
  children: ReactNode
}

// À l'écran : l'interface. À l'impression : uniquement le document.
export function PrintLayout({ document, children }: Props) {
  return (
    <>
      <div className="print:hidden">{children}</div>
      <div className="hidden print:block">{document}</div>
    </>
  )
}
