/**
 * Lægger en evaluering ind i databasen (eller opdaterer den). Bruger service_role-nøglen fra .env, så det kun kan
 * gøres herfra og aldrig via appen. Teksten (HTML) ligger i en lokal fil og kommer ikke i git, for den indeholder
 * gruppens karakterer og kommentarer.
 *
 *   npm run report:publish -- --slug midtvejs --kind midterm --through 18 \
 *     --title "Midtvejsevaluering (3/4)" --file scripts/out/midtvejs.html
 *
 *   --published-at <dato>   hvis datoen "stand" skal være en anden end nu (fx ved en rettelse af teksten)
 *   --dry-run               tjek filen og vis hvad der ville ske, uden at skrive til databasen
 *
 * Kør først migrationen 20261219100000_reports.sql (se README).
 */
import 'dotenv/config'
import fs from 'node:fs'
import path from 'node:path'
import { createClient } from '@supabase/supabase-js'
import type { Database } from '../src/lib/database.types'
import { checkReportHtml, parseReportArgs } from './lib/report'

async function main() {
  const args = parseReportArgs(process.argv.slice(2))
  const file = path.resolve(args.file)
  if (!fs.existsSync(file)) throw new Error(`Filen findes ikke: ${file}`)

  const html = fs.readFileSync(file, 'utf8')
  const problems = checkReportHtml(html)
  if (problems.length > 0) throw new Error(`Teksten kan ikke bruges:\n - ${problems.join('\n - ')}`)

  console.log(`${args.dryRun ? 'Tørkørsel: ' : ''}${args.slug} (${args.kind}) dækker låge 1–${args.through}, ${html.length} tegn, "${args.title}"`)
  if (args.dryRun) return

  const url = process.env.SUPABASE_URL ?? process.env.VITE_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Mangler SUPABASE_URL og/eller SUPABASE_SERVICE_ROLE_KEY i .env (se .env.example).')
  const db = createClient<Database>(url, key, { auth: { persistSession: false, autoRefreshToken: false } })

  const { error } = await db.from('reports').upsert(
    {
      slug: args.slug,
      kind: args.kind,
      title: args.title,
      covers_through_day: args.through,
      body_html: html,
      published_at: args.publishedAt ?? new Date().toISOString(),
    },
    { onConflict: 'slug' },
  )
  if (error) {
    const hint = /relation .*reports.* does not exist|schema cache/i.test(error.message) ? ' Er migrationen 20261219100000_reports.sql kørt?' : ''
    throw new Error(`Kunne ikke gemme evalueringen: ${error.message}.${hint}`)
  }
  console.log('Gemt. Medlemmer kan læse den under Evaluering, når de selv har stemt på alle de dækkede låger.')
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err)
  process.exit(1)
})
