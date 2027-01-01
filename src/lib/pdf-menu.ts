export const maxPdfSize = 8 * 1024 * 1024;
export const defaultPdfName = "The-Crave-Club-Menu.pdf";

export function validMenuPath(path: unknown): path is string {
  return typeof path === "string" && /^menus\/[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.pdf$/.test(path);
}

export function pdfName(value: unknown) {
  if (typeof value !== "string" || !/\.pdf$/i.test(value.trim())) return defaultPdfName;
  const base = value.trim().slice(0, -4).replace(/[^a-zA-Z0-9 _.-]/g, "_").slice(0, 100).trim();
  return base ? base + ".pdf" : defaultPdfName;
}

export async function isMenuPdf(file: Blob) {
  if (!file.size || file.size > maxPdfSize || file.type !== "application/pdf") return false;
  const header = await file.slice(0, 8).text();
  const tail = await file.slice(-1024).text();
  return /^%PDF-\d\.\d/.test(header) && /startxref\s+\d+\s+%%EOF\s*$/.test(tail);
}

export type MenuPublication = { version: number; path: string | null; filename: string };

export function readPublication(row?: {
  version_number: number;
  storage_path: string | null;
  label: string | null;
  config_snapshot: { source?: string } | null;
}): MenuPublication {
  const custom = row?.config_snapshot?.source === "custom" && validMenuPath(row.storage_path);
  return {
    version: row?.version_number ?? 0,
    path: custom ? row.storage_path : null,
    filename: custom ? pdfName(row.label) : defaultPdfName,
  };
}
