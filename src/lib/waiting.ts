/**
 * Venteteksten før 1. december: hver i gruppen får sin egen replik.
 * Resultatet afhænger kun af datoen og gruppen, så alle ser den samme tekst den samme dag, og den skifter næste dag.
 */

/** Skal passe på hvem som helst: brug aldrig "han" eller "hun". */
export const WAITING_LINES: readonly string[] = [
  'tester elkedlen for tredje gang. Den virker stadig.',
  'øver sig i at sige “noter af mørk chokolade” uden at grine.',
  'tæller ned i kopper i stedet for dage.',
  'har allerede en stærk mening om låge 7.',
  'har støvet yndlingskruset af. To gange.',
  'træner pour-over-armen med rolige, cirkelformede bevægelser.',
  'har sat vækkeuret til 1. december. Og et ekstra for en sikkerheds skyld.',
  'siger, at der skal meget til at få en 5’er. Vi får se.',
  'lugter til gamle kaffeposer for at holde næsen i form.',
  'har lovet at være helt objektiv. Det tror vi på, når vi ser det.',
  'øver sit tænksomme smageansigt i spejlet.',
  'har lige googlet, om man kan dyrke kaffe på Grønland.',
  'øver sig i at vente 6 minutter uden at kigge på uret.',
  'har forberedt en længere tale om eftersmag.',
  'påstår at kunne smage forskel på Etiopien og Colombia. Det bliver spændende.',
  'har gjort plads på køkkenbordet. Meget plads.',
  'går rundt og kalder alting “fyldigt”.',
  'har tjekket appen 14 gange i dag. Låge 1 er stadig lukket.',
  'lover at smage kaffen sort først. Mælken kan vente.',
  'har prøvet at kigge i låge 24. Det kan man ikke. Vi har tjekket.',
]

/**
 * Så mange pladser rykkes der frem hver dag. Skridtet er større end gruppen, så ingen replik går igen fra i går,
 * og det har ingen fælles divisor med antallet af replikker, så alle kommer i brug.
 */
const DAILY_STEP = 7

export interface WaitingLine {
  id: string
  name: string
  line: string
}

export function waitingLines(
  members: ReadonlyArray<{ id: string; display_name: string; created_at: string }>,
  todayIso: string,
): WaitingLine[] {
  const dayNumber = Math.floor(Date.parse(`${todayIso}T00:00:00Z`) / 86_400_000)
  // Rækkefølgen er hvornår man kom med: et nyt medlem lægges bagest og ændrer ikke de andres replikker
  return [...members]
    .sort((a, b) => a.created_at.localeCompare(b.created_at) || a.id.localeCompare(b.id))
    .map((m, i) => ({
      id: m.id,
      name: m.display_name,
      line: WAITING_LINES[(dayNumber * DAILY_STEP + i) % WAITING_LINES.length],
    }))
}
