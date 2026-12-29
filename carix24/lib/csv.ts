/** RFC 4180 style parser: quoted fields, escaped quotes (""), commas and newlines inside quotes, CRLF, UTF-8 BOM. */
export function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, ""); const rows: string[][] = []; let row: string[] = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; } else field += c; }
    else if (c === '"' && field === "") q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") { if (c === "\r" && text[i + 1] === "\n") i++; row.push(field); field = ""; if (row.some((f) => f.trim() !== "")) rows.push(row); row = []; }
    else field += c;
  }
  row.push(field); if (row.some((f) => f.trim() !== "")) rows.push(row); return rows;
}
/** Cells that start with = + - @ (or tab/CR) are prefixed with ' so spreadsheet software cannot run them as formulas. */
export const safeCell = (v: unknown) => { const s = v == null ? "" : String(v); return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; };
export const toCsv = (rows: unknown[][]) => rows.map((r) => r.map((v) => { const s = safeCell(v); return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; }).join(",")).join("\r\n") + "\r\n";
