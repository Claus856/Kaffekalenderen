import { describe, expect, it } from 'vitest'
import { MAX_BODY_CHARS, checkReportHtml, parseReportArgs } from './report'

const ok = ['--slug', 'midtvejs', '--kind', 'midterm', '--through', '18', '--title', 'Midtvejsevaluering (3/4)', '--file', 'scripts/out/x.html']

describe('publish-report: argumenter', () => {
  it('læser alle felter', () => {
    expect(parseReportArgs([...ok, '--dry-run'])).toEqual({
      slug: 'midtvejs',
      kind: 'midterm',
      through: 18,
      title: 'Midtvejsevaluering (3/4)',
      file: 'scripts/out/x.html',
      publishedAt: null,
      dryRun: true,
    })
  })

  it('afviser manglende og forkerte værdier med en forståelig fejl', () => {
    expect(() => parseReportArgs(ok.slice(2))).toThrow(/Mangler --slug/)
    expect(() => parseReportArgs(['--slug', 'Stort Navn', ...ok.slice(2)])).toThrow(/--slug/)
    expect(() => parseReportArgs([...ok.slice(0, 2), '--kind', 'halvvejs', ...ok.slice(4)])).toThrow(/midterm eller final/)
    expect(() => parseReportArgs(ok.map((a) => (a === '18' ? '26' : a)))).toThrow(/fra 1 til 25/)
    expect(() => parseReportArgs(ok.map((a) => (a === '18' ? '1.5' : a)))).toThrow(/fra 1 til 25/)
    expect(() => parseReportArgs([...ok, '--published-at', 'i går'])).toThrow(/--published-at/)
  })
})

describe('publish-report: tjek af teksten', () => {
  const doc = '<!DOCTYPE html><html><body><p>Hej</p></body></html>'

  it('et almindeligt dokument består', () => {
    expect(checkReportHtml(doc)).toEqual([])
  })

  it('afviser scripts, hændelser og javascript-links, selvom rammen også blokerer dem', () => {
    expect(checkReportHtml(doc.replace('<p>', '<script>alert(1)</script><p>'))).toHaveLength(1)
    expect(checkReportHtml(doc.replace('<p>', '<p onclick="x()">'))).toHaveLength(1)
    expect(checkReportHtml(doc.replace('<p>', '<a href="javascript:x()">'))).toHaveLength(1)
  })

  it('afviser tomme, for lange og ufuldstændige tekster', () => {
    expect(checkReportHtml('  ')).not.toEqual([])
    expect(checkReportHtml(doc + 'x'.repeat(MAX_BODY_CHARS))).toEqual([expect.stringContaining('for lang')])
    expect(checkReportHtml('<p>kun et stykke</p>')).toEqual([expect.stringContaining('helt HTML-dokument')])
  })
})
