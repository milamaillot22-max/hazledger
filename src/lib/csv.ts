/**
 * CSV for spreadsheets (RFC 4180), with a UTF-8 byte order mark so Excel
 * reads accents correctly. A cell that starts like a formula (= + - @, tab,
 * carriage return) is prefixed with an apostrophe so a spreadsheet never
 * runs it (CSV injection).
 */

export type Cell = string | number | boolean | null | undefined;

function cell(v: Cell): string {
  if (v === null || v === undefined) return "";
  let s = String(v);
  if (typeof v === "string" && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export function toCsv(header: string[], rows: Cell[][]): string {
  return "﻿" + [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}
