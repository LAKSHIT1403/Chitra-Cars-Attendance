// Minimal, correct CSV builder for the monthly report export (the payroll bridge).
// RFC-4180 quoting: wrap a field in double quotes when it contains a comma, quote,
// or newline, and double any embedded quotes.

function escapeField(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value)
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export type CsvRow = Array<string | number | null | undefined>

export function toCsv(rows: CsvRow[]): string {
  return rows.map((row) => row.map(escapeField).join(',')).join('\r\n')
}
