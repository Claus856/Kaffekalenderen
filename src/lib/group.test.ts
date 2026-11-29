import { describe, expect, it } from 'vitest'
import { shortName } from './format'
import { WAITING_LINES, waitingLines } from './waiting'

const member = (n: number, display_name: string) => ({
  id: `id-${n}`,
  display_name,
  created_at: `2026-11-${10 + n}T12:00:00.000000+00:00`,
})
const four = [member(1, 'Claus'), member(2, 'Katrine'), member(3, 'Espressofie😎'), member(4, 'Gregers')]
const six = [...four, member(5, 'Nummer fem'), member(6, 'Nummer seks')]

/** 40 dage i træk, så månedsskiftet er med */
const dates = Array.from({ length: 40 }, (_, i) => new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10))

describe('venteteksten før 1. december', () => {
  it('har alle med præcis én gang, i den rækkefølge de kom med', () => {
    const byName = [...six].sort((a, b) => a.display_name.localeCompare(b.display_name)) // sådan hentes gruppen
    expect(waitingLines(byName, '2026-11-29').map((l) => l.name)).toEqual(six.map((m) => m.display_name))
  })

  it('er den samme for alle på samme dag, uanset rækkefølgen listen kommer i', () => {
    expect(waitingLines([...four].reverse(), '2026-11-29')).toEqual(waitingLines(four, '2026-11-29'))
  })

  it('giver aldrig to den samme replik, og intet går igen fra dagen før', () => {
    let yesterday: string[] = []
    for (const date of dates) {
      const today = waitingLines(six, date).map((l) => l.line)
      expect(new Set(today).size).toBe(6)
      expect(today.filter((line) => yesterday.includes(line))).toEqual([])
      yesterday = today
    }
  })

  it('får alle replikker i brug', () => {
    const used = new Set(dates.slice(0, WAITING_LINES.length).map((d) => waitingLines([four[0]], d)[0].line))
    expect(used.size).toBe(WAITING_LINES.length)
  })

  it('ændrer ikke de andres replikker, når en ny kommer med, eller nogen skifter navn', () => {
    const before = waitingLines(four, '2026-11-30')
    expect(waitingLines(six, '2026-11-30').slice(0, 4)).toEqual(before)

    const renamed = four.map((m) => (m.id === 'id-1' ? { ...m, display_name: 'Kaffekongen' } : m))
    expect(waitingLines(renamed, '2026-11-30').map((l) => l.line)).toEqual(before.map((l) => l.line))
    expect(waitingLines(renamed, '2026-11-30')[0].name).toBe('Kaffekongen')
  })

  it('virker for en tom gruppe og en gruppe på én', () => {
    expect(waitingLines([], '2026-11-29')).toEqual([])
    expect(waitingLines([four[0]], '2026-11-29')).toHaveLength(1)
  })

  it('bruger korte, hele sætninger uden "han" og "hun"', () => {
    for (const line of WAITING_LINES) {
      expect(line).not.toMatch(/(?<!\p{L})(han|hun|ham|hende|hans|hendes)(?!\p{L})/iu)
      expect(line).toMatch(/[.!]$/)
      expect(line.length).toBeLessThanOrEqual(90)
    }
    expect(new Set(WAITING_LINES).size).toBe(WAITING_LINES.length)
  })
})

describe('forkortede navne', () => {
  it('lader korte navne være og forkorter lange', () => {
    expect(shortName('Claus')).toBe('Claus')
    expect(shortName('Sekstn')).toBe('Sekstn')
    expect(shortName('Katrine')).toBe('Katri…')
    expect(shortName('Espressofie😎')).toBe('Espre…')
  })

  it('skærer aldrig en emoji midt over', () => {
    expect(shortName('Kaff😎😎😎')).toBe('Kaff😎…')
    expect(shortName('Kaff👨‍👩‍👧xyz')).toBe('Kaff👨‍👩‍👧…')
    expect(shortName('😎😎😎😎😎😎')).toBe('😎😎😎😎😎😎')
    expect(shortName('Abcd😎fgh')).not.toMatch(/\p{Surrogate}/u)
  })
})
