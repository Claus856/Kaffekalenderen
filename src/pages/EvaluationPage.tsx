import { Link, useSearchParams } from 'react-router-dom'
import { ReportFrame } from '../components/ReportFrame'
import { Button, ErrorMessage } from '../components/ui'
import { fetchReportBody, fetchReportsOverview } from '../data/queries'
import { useAsync } from '../data/useAsync'
import { supabase } from '../lib/supabase'
import { lockedText, reportNotice, type ReportInfo } from '../lib/reports'

/** Selve teksten. Egen komponent med nøgle på slug, så man aldrig et øjeblik ser en anden evaluerings tekst. */
function ReportBody({ report }: { report: ReportInfo }) {
  const body = useAsync(() => fetchReportBody(supabase, report.slug), [report.slug])

  if (body.error && body.data === undefined) {
    return (
      <div className="space-y-3">
        <ErrorMessage>{body.error}</ErrorMessage>
        <Button onClick={body.reload}>Prøv igen</Button>
      </div>
    )
  }
  if (body.loading) return <div className="h-96 animate-pulse rounded-2xl bg-white/70" aria-busy="true" />
  if (!body.data) {
    // Databasen gav ikke teksten (fx hvis en stemme er slettet, siden oversigten blev hentet)
    return <ErrorMessage>Evalueringen kan ikke læses endnu. Tjek, at du har stemt på alle låger den dækker.</ErrorMessage>
  }
  return (
    <div className="-mx-4 overflow-hidden bg-white shadow-sm sm:mx-0 sm:rounded-2xl">
      <ReportFrame html={body.data} title={report.title} />
    </div>
  )
}

function Locked({ report }: { report: ReportInfo }) {
  const first = report.missing_days[0]
  return (
    <section aria-labelledby="laast" className="space-y-3 rounded-2xl bg-white p-5 shadow-sm">
      <h3 id="laast" className="text-lg font-bold text-kaffe-900">
        🔒 Stem først, så kan du læse den
      </h3>
      <p className="text-base text-kaffe-800">{lockedText(report.missing_days)}</p>
      <div className="grid gap-3">
        <Link to={`/dag/${first}`} className="flex h-14 items-center justify-center rounded-2xl bg-kaffe-700 text-lg font-semibold text-white shadow-sm hover:bg-kaffe-800">
          Stem på låge {first}
        </Link>
        {report.missing_days.length > 1 && (
          <Link to="/kalender" className="flex min-h-12 items-center justify-center text-base text-kaffe-700 underline underline-offset-4">
            Se hele kalenderen
          </Link>
        )}
      </div>
    </section>
  )
}

/**
 * Evalueringer af gruppens karakterer. Midtvejs nu, den endelige efter den sidste kaffe.
 * Teksten indeholder andres karakterer, så databasen (RLS) giver den kun til dem, der selv har stemt på alle de dækkede låger.
 */
export function EvaluationPage() {
  const [params, setParams] = useSearchParams()
  const overview = useAsync(() => fetchReportsOverview(supabase), [], { refetchOnFocus: true })
  const reports = overview.data ?? []
  const selected = reports.find((r) => r.slug === params.get('e')) ?? reports[0]

  if (overview.error && !overview.data) {
    return (
      <div className="space-y-4">
        <ErrorMessage>{overview.error}</ErrorMessage>
        <Button onClick={overview.reload}>Prøv igen</Button>
      </div>
    )
  }
  if (overview.loading) return <div className="h-64 animate-pulse rounded-2xl bg-white/70" aria-busy="true" />

  if (!selected) {
    return (
      <div className="space-y-4">
        <h2 className="px-1 text-xl font-bold text-kaffe-900">Evaluering</h2>
        <p className="rounded-2xl bg-white p-5 text-base text-kaffe-800 shadow-sm">
          Der er ingen evalueringer endnu. Midtvejsevalueringen kommer, og den endelige kommer, når den sidste kaffe er drukket.
        </p>
        <Link to="/statistik" className="flex min-h-12 items-center text-base text-kaffe-700 underline underline-offset-4">
          Se statistikken
        </Link>
      </div>
    )
  }

  const notice = reportNotice(selected.kind, selected.covers_through_day, selected.published_at)
  const locked = selected.missing_days.length > 0

  return (
    <div className="space-y-4">
      {/* Titlen står i selve teksten. Her er den kun til skærmlæsere, så den ikke gentages øverst. */}
      <h2 className="sr-only">{selected.title}</h2>

      <div
        role="note"
        className={`rounded-xl border px-4 py-3 text-base ${notice.tone === 'amber' ? 'border-amber-300 bg-amber-50 text-amber-950' : 'border-green-300 bg-green-50 text-green-950'}`}
      >
        <p className="font-bold">{notice.headline}</p>
        <p>{notice.text}</p>
      </div>

      {reports.length > 1 && (
        <nav aria-label="Evalueringer" className="flex flex-wrap gap-2">
          {reports.map((r) => (
            <button
              key={r.slug}
              type="button"
              aria-current={r.slug === selected.slug ? 'page' : undefined}
              onClick={() => setParams({ e: r.slug }, { replace: true })}
              className={`min-h-12 rounded-full px-4 text-base font-medium transition ${r.slug === selected.slug ? 'bg-kaffe-700 text-white shadow-sm' : 'bg-white text-kaffe-800 ring-1 ring-kaffe-200'}`}
            >
              {r.kind === 'final' ? 'Endelig' : 'Midtvejs'}
            </button>
          ))}
        </nav>
      )}

      {locked ? <Locked report={selected} /> : <ReportBody key={selected.slug} report={selected} />}
    </div>
  )
}
