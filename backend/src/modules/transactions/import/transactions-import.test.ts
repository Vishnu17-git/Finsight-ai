import assert from 'node:assert/strict'
import test from 'node:test'
import { parseCsv } from './csv-parser.ts'

test('CSV parser handles escaped quotes, commas, CRLF, and quoted newlines', () => {
  const rows = parseCsv('Date,Amount,Merchant\r\n2026-12-01,10.25,"Cafe, North"\r\n2026-12-02,5,"A ""quoted"" merchant\ncontinued"')
  assert.deepEqual(rows.map((row) => row.row), [1, 2, 3])
  assert.equal(rows[1]?.values[2], 'Cafe, North')
  assert.equal(rows[2]?.values[2], 'A "quoted" merchant\ncontinued')
})

test('CSV parser rejects unterminated and misplaced quotes', () => {
  assert.throws(() => parseCsv('Date,Merchant\n2026-12-01,"open'), /unterminated/i)
  assert.throws(() => parseCsv('Date,Merchant\n2026-12-01,mis"placed'), /unexpected quote/i)
  assert.throws(() => parseCsv('Date,Merchant\n2026-12-01,"closed"tail'), /after quoted field/i)
})
