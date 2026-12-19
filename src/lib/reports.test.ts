import { describe, expect, it } from 'vitest'
import { REPORT_SANDBOX, describeMissingDays, formatPublished, lockedText, reportNotice, toReportKind } from './reports'

describe('evalueringer i appen', () => {
  it('beskriver hvilke låger man mangler', () => {
    expect(describeMissingDays([])).toBe('')
    expect(describeMissingDays([3])).toBe('låge 3')
    expect(describeMissingDays([7, 3])).toBe('låge 3 og 7')
    expect(describeMissingDays([7, 1, 3])).toBe('låge 1, 3 og 7')
    expect(describeMissingDays([1, 2, 3, 4])).toBe('låge 1, 2, 3 og 4')
    expect(describeMissingDays([1, 2, 3, 4, 5])).toBe('5 låger')
  })

  it('midtvejsevalueringen siger tydeligt at den kun er midtvejs (3/4) og at den endelige kommer senere', () => {
    const n = reportNotice('midterm', 18, '2026-12-19T10:06:53Z')
    expect(n.tone).toBe('amber')
    expect(n.headline).toBe('Kun en midtvejsevaluering (3/4)')
    expect(n.text).toContain('19. december')
    expect(n.text).toContain('låge 1–18')
    expect(n.text).toContain('Den endelige evaluering kommer, når den sidste kaffe er drukket.')
  })

  it('den endelige evaluering siger at den er endelig, uden "kommer senere"', () => {
    const n = reportNotice('final', 25, '2026-12-26T09:00:00Z')
    expect(n.tone).toBe('green')
    expect(n.headline).toBe('Den endelige evaluering')
    expect(n.text).not.toContain('kommer')
    expect(n.text).toContain('26. december')
  })

  it('datoen regnes i dansk tid, også lige omkring midnat', () => {
    expect(formatPublished('2026-12-19T22:59:00Z')).toBe('19. december')
    expect(formatPublished('2026-12-19T23:00:00Z')).toBe('20. december') // 00:00 dansk tid
  })

  it('den låste tekst forklarer hvorfor og hvad man skal gøre', () => {
    const t = lockedText([3, 7])
    expect(t).toContain('låge 3 og 7')
    expect(t).toContain('først, når man selv har stemt')
  })

  it('ukendte typer i databasen bliver til midtvejs i stedet for at vælte siden', () => {
    expect(toReportKind('final')).toBe('final')
    expect(toReportKind('midterm')).toBe('midterm')
    expect(toReportKind('noget-andet')).toBe('midterm')
  })

  it('rammen må ikke køre scripts, og må ikke have flere rettigheder end at måle højden', () => {
    expect(REPORT_SANDBOX).toBe('allow-same-origin')
    expect(REPORT_SANDBOX).not.toContain('allow-scripts')
  })
})
