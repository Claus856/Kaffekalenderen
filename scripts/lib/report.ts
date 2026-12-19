/** Argumenter og tjek til scripts/publish-report.ts. Holdt adskilt, så de kan testes uden database. */

export interface ReportArgs {
  slug: string
  kind: 'midterm' | 'final'
  through: number
  title: string
  file: string
  publishedAt: string | null
  dryRun: boolean
}

export const MAX_BODY_CHARS = 500_000

function valueOf(argv: string[], name: string): string | undefined {
  const i = argv.indexOf(`--${name}`)
  return i >= 0 ? argv[i + 1] : undefined
}

/** Kaster en forståelig fejl, hvis noget mangler eller er forkert. */
export function parseReportArgs(argv: string[]): ReportArgs {
  const need = (name: string) => {
    const v = valueOf(argv, name)
    if (!v || v.startsWith('--')) throw new Error(`Mangler --${name}`)
    return v
  }
  const slug = need('slug')
  if (!/^[a-z0-9-]{1,40}$/.test(slug)) throw new Error('--slug må kun have små bogstaver, tal og bindestreg (højst 40 tegn)')

  const kind = need('kind')
  if (kind !== 'midterm' && kind !== 'final') throw new Error('--kind skal være midterm eller final')

  const through = Number(need('through'))
  if (!Number.isInteger(through) || through < 1 || through > 25) throw new Error('--through skal være en låge fra 1 til 25')

  const title = need('title').trim()
  if (title.length === 0 || title.length > 120) throw new Error('--title skal være 1–120 tegn')

  const publishedAt = valueOf(argv, 'published-at') ?? null
  if (publishedAt && Number.isNaN(Date.parse(publishedAt))) throw new Error('--published-at skal være en dato, fx 2026-12-19T10:00:00Z')

  return { slug, kind, through, title, file: need('file'), publishedAt, dryRun: argv.includes('--dry-run') }
}

/** Tekster der ikke må i databasen. Rammen i appen blokerer scripts alligevel, men de skal ikke engang med. */
export function checkReportHtml(html: string): string[] {
  const problems: string[] = []
  if (!html.trim()) problems.push('Filen er tom')
  if (html.length > MAX_BODY_CHARS) problems.push(`Teksten er for lang (${html.length} tegn, højst ${MAX_BODY_CHARS})`)
  if (/<script[\s>]/i.test(html)) problems.push('Teksten indeholder <script>')
  if (/\son[a-z]+\s*=/i.test(html)) problems.push('Teksten indeholder en hændelses-attribut som onclick=')
  if (/javascript:/i.test(html)) problems.push('Teksten indeholder et javascript:-link')
  if (!/<!doctype html/i.test(html)) problems.push('Teksten skal være et helt HTML-dokument (starte med <!DOCTYPE html>)')
  return problems
}
