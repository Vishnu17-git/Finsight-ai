import assert from 'node:assert/strict'
import test from 'node:test'
import { encodeCsvField, encodeCsvRow } from './csv-encoding.ts'

test('CSV fields escape quotes, commas, and line breaks', () => {
  assert.equal(encodeCsvField('Cafe, "North"'), '"Cafe, ""North"""')
  assert.equal(encodeCsvField('line one\nline two'), '"line one\nline two"')
})

test('CSV text fields neutralize spreadsheet formulas while numeric amount fields remain exact', () => {
  assert.equal(encodeCsvField('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"')
  assert.equal(encodeCsvField(' -cmd', true), '" -cmd"')
  assert.equal(encodeCsvRow(['=SUM(1,1)', '123456789012345.6789'], [1]), '"\'=SUM(1,1)","123456789012345.6789"\r\n')
})
