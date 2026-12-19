/**
 * Evalueringer (midtvejs og slut). Teksten ligger i databasen (tabellen reports) og kan kun læses af medlemmer,
 * der selv har stemt på alle låger den dækker. Det håndhæves af RLS. Her er kun det klienten skal bruge til at vise den.
 */

export type ReportKind = 'midterm' | 'final'

export interface ReportInfo {
  slug: string
  kind: ReportKind
  title: string
  covers_through_day: number
  published_at: string
  /** hvilke af de dækkede låger JEG mangler at stemme på. Tom = jeg må læse den. */
  missing_days: number[]
}

/**
 * Evalueringen er HTML skrevet af admin og vises i en ramme (iframe) med sandbox. "allow-same-origin" er med, så siden
 * kan måle højden på teksten. "allow-scripts" er bevidst IKKE med, så intet i teksten kan køre kode eller nå appens login.
 */
export const REPORT_SANDBOX = 'allow-same-origin'

/** Kun kendte typer kommer igennem, så en ukendt værdi i databasen ikke ødelægger siden. */
export function toReportKind(kind: string): ReportKind {
  return kind === 'final' ? 'final' : 'midterm'
}

/** "låge 3", "låge 3 og 7", "låge 1, 3 og 7". Ved mange: "6 låger". */
export function describeMissingDays(days: number[]): string {
  const sorted = [...days].sort((a, b) => a - b)
  if (sorted.length === 0) return ''
  if (sorted.length === 1) return `låge ${sorted[0]}`
  if (sorted.length > 4) return `${sorted.length} låger`
  return `låge ${sorted.slice(0, -1).join(', ')} og ${sorted[sorted.length - 1]}`
}

/** "19. december" i dansk tid. */
export function formatPublished(iso: string): string {
  return new Intl.DateTimeFormat('da-DK', { timeZone: 'Europe/Copenhagen', day: 'numeric', month: 'long' }).format(new Date(iso))
}

export interface ReportNotice {
  tone: 'amber' | 'green'
  headline: string
  text: string
}

/** Den tydelige besked øverst: er det kun en midtvejsevaluering, eller er det den endelige? */
export function reportNotice(kind: ReportKind, through: number, publishedIso: string): ReportNotice {
  const stand = formatPublished(publishedIso)
  if (kind === 'final') {
    return {
      tone: 'green',
      headline: 'Den endelige evaluering',
      text: `Baseret på alle låger til og med låge ${through}. Stand ${stand}.`,
    }
  }
  return {
    tone: 'amber',
    headline: 'Kun en midtvejsevaluering (3/4)',
    text: `Stand ${stand}, baseret på låge 1–${through}. Den endelige evaluering kommer, når den sidste kaffe er drukket.`,
  }
}

/** Forklaring til en låst evaluering. Det er for, at man ikke ser andres karakterer, før man selv har stemt. */
export function lockedText(missing: number[]): string {
  return `Du skal først give karakter på ${describeMissingDays(missing)}. Evalueringen viser alles karakterer og kommentarer, og dem ser man først, når man selv har stemt.`
}
