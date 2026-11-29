import { NavLink, Outlet } from 'react-router-dom'
import { useAuth, useMe } from '../auth/AuthProvider'
import { useCalendar } from '../data/CalendarContext'

const tabs = [
  { to: '/i-dag', label: 'I dag', icon: '☕' },
  { to: '/kalender', label: 'Kalender', icon: '🗓️' },
  { to: '/statistik', label: 'Statistik', icon: '📊' },
]

function TabBar({ items }: { items: Array<{ to: string; label: string; icon: string }> }) {
  return (
    <nav
      aria-label="Hovedmenu"
      className="fixed inset-x-0 bottom-0 z-10 border-t border-kaffe-200 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
    >
      <ul className="mx-auto grid max-w-md" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((t) => (
          <li key={t.to}>
            <NavLink
              to={t.to}
              className={({ isActive }) =>
                `flex min-h-16 flex-col items-center justify-center gap-0.5 text-sm font-medium ${isActive ? 'text-kaffe-800' : 'text-kaffe-500'}`
              }
            >
              {({ isActive }) => (
                <>
                  <span className={`text-2xl leading-none ${isActive ? '' : 'opacity-60'}`} aria-hidden="true">
                    {t.icon}
                  </span>
                  {t.label}
                </>
              )}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}

/** Appens ramme for en indlogget bruger: overskrift, indhold og fanebjælke i bunden (stor til tommelfingeren). */
export function Shell() {
  const { signOut } = useAuth()
  const { userId, profile } = useMe()
  const { members } = useCalendar()
  const items = profile.is_admin ? [...tabs, ...adminTabs] : tabs
  // Gruppelisten hentes igen, når appen vises, så et navn skiftet på en anden enhed også slår igennem her
  const myName = members.find((m) => m.id === userId)?.display_name ?? profile.display_name

  return (
    <>
      <div className="mx-auto min-h-dvh w-full max-w-md px-4 pb-28 pt-[max(1rem,env(safe-area-inset-top))]">
        {/* flex-wrap: er navnet langt eller skærmen smal, rykker navn og "Log ud" ned på deres egen linje */}
        <header className="flex flex-wrap items-center justify-between gap-x-1 py-2">
          <h1 className="text-lg font-bold text-kaffe-900">☕ Kaffekalenderen</h1>
          <div className="ml-auto flex min-w-0 max-w-full items-center gap-0.5 text-base text-kaffe-700">
            <NavLink
              to="/gruppen"
              aria-label={`${myName}: se gruppen og skift navn`}
              className={({ isActive }) =>
                `flex min-h-12 min-w-0 items-center gap-1 rounded-xl px-2 font-medium shadow-sm ${isActive ? 'bg-kaffe-200 text-kaffe-900' : 'bg-white text-kaffe-800'}`
              }
            >
              <span aria-hidden="true">👥</span>
              <span className="max-w-[12rem] truncate">{myName}</span>
            </NavLink>
            <button type="button" onClick={() => void signOut()} className="min-h-12 shrink-0 rounded-xl px-1.5 underline underline-offset-4">
              Log ud
            </button>
          </div>
        </header>
        <main className="mt-2">
          <Outlet />
        </main>
      </div>
      <TabBar items={items} />
    </>
  )
}

/** Faner der kun vises for admin. */
const adminTabs: Array<{ to: string; label: string; icon: string }> = [{ to: '/admin', label: 'Admin', icon: '🛠️' }]
