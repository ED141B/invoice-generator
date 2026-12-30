import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Au centime. L'étape à 6 décimales évite les erreurs de l'ordinateur (23 × 5,5 % = 1,26499… au lieu de 1,265)
export function round2(n: number): number {
  return Math.round(Number((n * 100).toFixed(6))) / 100
}

// Date locale au format AAAA-MM-JJ (toISOString donnerait la veille juste après minuit)
export function toIsoDate(daysFromToday = 0): string {
  const date = new Date()
  date.setDate(date.getDate() + daysFromToday)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export function formatDate(iso: string): string {
  if (!iso) return "—"
  const [y, m, d] = iso.split("-").map(Number)
  return new Date(y, m - 1, d).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}
