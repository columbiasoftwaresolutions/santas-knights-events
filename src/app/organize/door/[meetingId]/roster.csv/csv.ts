// Attendees choose their own names, so a cell that a spreadsheet would run as a formula is made
// into text with a leading apostrophe.
const cell = (value: string) =>
  `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;

export function toCsv(rows: string[][]): string {
  return rows.map((row) => row.map(cell).join(",") + "\r\n").join("");
}
