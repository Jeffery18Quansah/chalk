type Cell = string | number | null;

function cell(value: Cell): string {
  if (value === null) return "";
  let text = String(value);
  // A cell starting with = + - or @ can run as a formula in Excel or Sheets.
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** Rows to CSV text, safe to open in Excel or Google Sheets. */
export function toCsv(rows: Cell[][]): string {
  return rows.map((row) => row.map(cell).join(",")).join("\r\n");
}
