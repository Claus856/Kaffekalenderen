import { Link } from 'react-router-dom'
import { fetchReportsOverview } from '../data/queries'
import { useAsync } from '../data/useAsync'
import { describeMissingDays } from '../lib/reports'
import { supabase } from '../lib/supabase'

/** Lille kort der peger på den nyeste evaluering. Vises ikke, før der er en, og fejl ignoreres (det er ikke kritisk). */
export function ReportNudge() {
  const overview = useAsync(() => fetchReportsOverview(supabase), [], { refetchOnFocus: true })
  const latest = overview.data?.[0]
  if (!latest) return null

  const locked = latest.missing_days.length > 0
  return (
    <Link
      to={`/evaluering?e=${encodeURIComponent(latest.slug)}`}
      className="flex min-h-14 items-center justify-between gap-3 rounded-2xl bg-white px-4 py-3 shadow-sm ring-1 ring-kaffe-200 hover:bg-kaffe-50"
    >
      <span className="min-w-0">
        <span className="block text-base font-semibold text-kaffe-900">📋 {latest.title}</span>
        <span className="block text-sm text-kaffe-700">
          {locked ? `Stem på ${describeMissingDays(latest.missing_days)} for at læse den` : 'Læs den her'}
        </span>
      </span>
      <span aria-hidden="true" className="shrink-0 text-kaffe-700">
        →
      </span>
    </Link>
  )
}
