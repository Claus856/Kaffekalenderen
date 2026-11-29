import { useState, type FormEvent } from 'react'
import { useMe } from '../auth/AuthProvider'
import { Button, ErrorMessage, Field } from '../components/ui'
import { useCalendar } from '../data/CalendarContext'
import { renameProfile } from '../data/queries'
import { supabase } from '../lib/supabase'
import { DISPLAY_NAME_MAX, validateDisplayName } from '../lib/validation'

interface RenameFormProps {
  current: string
  onCancel: () => void
  onSaved: (name: string) => void
}

function RenameForm({ current, onCancel, onSaved }: RenameFormProps) {
  const { userId } = useMe()
  const { memberRenamed } = useCalendar()
  const [name, setName] = useState(current)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const check = validateDisplayName(name)
    if (!check.ok) {
      setError(check.message)
      return
    }
    if (check.value === current) {
      onCancel() // intet at gemme
      return
    }

    setBusy(true)
    setError(null)
    try {
      const saved = await renameProfile(supabase, userId, check.value)
      memberRenamed(userId, saved)
      onSaved(saved)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Navnet kunne ikke gemmes. Prøv igen.')
      setBusy(false)
    }
  }

  return (
    <form onSubmit={submit} className="mt-2 space-y-3" noValidate>
      <Field
        id="new-display-name"
        label="Nyt navn"
        hint="Det er det de andre ser. 2–24 tegn."
        type="text"
        autoComplete="nickname"
        maxLength={DISPLAY_NAME_MAX * 2}
        value={name}
        onChange={(e) => setName(e.target.value)}
        // readOnly i stedet for disabled, så feltet beholder fokus, hvis navnet bliver afvist
        readOnly={busy}
        autoFocus
      />
      <ErrorMessage>{error}</ErrorMessage>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={onCancel} disabled={busy}>
          Annuller
        </Button>
        <Button type="submit" disabled={busy || !name.trim()}>
          {busy ? 'Gemmer…' : 'Gem'}
        </Button>
      </div>
    </form>
  )
}

/** Alle i gruppen. Sit eget navn kan man skifte. */
export function GroupPage() {
  const { userId } = useMe()
  const { members } = useCalendar()
  const [editing, setEditing] = useState(false)
  const [savedName, setSavedName] = useState<string | null>(null)
  // Sorteres også her, så rækkefølgen passer med det samme efter et navneskift
  const sorted = [...members].sort((a, b) => a.display_name.localeCompare(b.display_name, 'da'))

  return (
    <div className="space-y-4">
      <header>
        <h2 className="text-xl font-bold text-kaffe-900">Gruppen</h2>
        <p className="text-base text-kaffe-700">
          {members.length === 1 ? 'Lige nu er du den eneste i gruppen.' : `I er ${members.length} i kaffeklubben.`}
        </p>
      </header>

      {savedName && (
        <p role="status" className="rounded-xl bg-green-50 px-4 py-3 text-base text-green-900">
          Gemt. Du hedder nu {savedName}.
        </p>
      )}

      <ul className="divide-y divide-kaffe-100 rounded-2xl bg-white shadow-sm">
        {sorted.map((m) => {
          const mine = m.id === userId
          return (
            <li key={m.id} className="px-4 py-3">
              <div className="flex min-h-12 items-center justify-between gap-3">
                <p className="min-w-0 break-words text-lg text-kaffe-900">
                  <span className={mine ? 'font-bold' : ''}>{m.display_name}</span>
                  {mine && <span className="ml-1.5 text-sm text-kaffe-600">(dig)</span>}
                </p>
                {mine && !editing && (
                  <button
                    type="button"
                    onClick={() => {
                      setSavedName(null)
                      setEditing(true)
                    }}
                    className="min-h-12 shrink-0 rounded-xl border border-kaffe-300 px-3 text-base font-medium text-kaffe-800 hover:bg-kaffe-100"
                  >
                    Skift navn
                  </button>
                )}
              </div>
              {mine && editing && (
                <RenameForm
                  current={m.display_name}
                  onCancel={() => setEditing(false)}
                  onSaved={(name) => {
                    setEditing(false)
                    setSavedName(name)
                  }}
                />
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
