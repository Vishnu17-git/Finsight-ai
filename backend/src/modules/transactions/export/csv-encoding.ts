export function encodeCsvField(value: unknown, numeric = false) {
  let text = value == null ? '' : value instanceof Date ? value.toISOString() : String(value)
  if (!numeric && /^[\s]*[=+\-@]/.test(text)) text = `'${text}`
  return `"${text.replaceAll('"', '""')}"`
}

export function encodeCsvRow(values: unknown[], numericColumns: number[] = []) {
  return `${values.map((value, index) => encodeCsvField(value, numericColumns.includes(index))).join(',')}\r\n`
}
