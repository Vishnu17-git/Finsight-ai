export type CsvRow = { row: number; values: string[] }

export class CsvFormatError extends Error {
  readonly code = 'INVALID_CSV'
  readonly status = 400
}

export function parseCsv(source: string): CsvRow[] {
  const rows: CsvRow[] = []
  let row: string[] = [], cell = '', quoted = false, afterQuote = false, line = 1, rowLine = 1
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index] ?? ''
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') { cell += '"'; index += 1 }
      else if (char === '"') { quoted = false; afterQuote = true }
      else { cell += char; if (char === '\n') line += 1 }
    } else if (afterQuote) {
      if (char === ',') { row.push(cell); cell = ''; afterQuote = false }
      else if (char === '\n' || char === '\r') {
        if (char === '\r' && source[index + 1] === '\n') index += 1
        row.push(cell); cell = ''; afterQuote = false
        if (row.some((value) => value.trim() !== '')) rows.push({ row: rowLine, values: row })
        row = []; line += 1; rowLine = line
      } else if (!/\s/.test(char)) throw new CsvFormatError(`Unexpected character after quoted field on row ${rowLine}.`)
    } else if (char === '"') {
      if (cell.length) throw new CsvFormatError(`Unexpected quote on row ${rowLine}.`)
      quoted = true
    } else if (char === ',') { row.push(cell); cell = '' }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1
      row.push(cell); cell = ''
      if (row.some((value) => value.trim() !== '')) rows.push({ row: rowLine, values: row })
      row = []; line += 1; rowLine = line
    } else cell += char
  }
  if (quoted) throw new CsvFormatError('CSV contains an unterminated quoted field.')
  if (cell.length || row.length || afterQuote) { row.push(cell); if (row.some((value) => value.trim() !== '')) rows.push({ row: rowLine, values: row }) }
  return rows
}
