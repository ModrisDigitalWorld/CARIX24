/** Detects a file's real type from its first bytes (the client-supplied MIME type is never trusted). */
export type FileKind = "pdf" | "jpeg" | "png" | "webp" | "jxl";
export function detectFileType(b: Uint8Array): FileKind | null {
  const eq = (o: number, sig: number[]) => sig.every((v, i) => b[o + i] === v);
  if (b.length < 12) return null;
  if (eq(0, [0x25, 0x50, 0x44, 0x46])) return "pdf";
  if (eq(0, [0xff, 0xd8, 0xff])) return "jpeg";
  if (eq(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "png";
    if (eq(0, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return "jxl";
  if (eq(0, [0x52, 0x49, 0x46, 0x46]) && eq(8, [0x57, 0x45, 0x42, 0x50])) return "webp";
  return null;
}
export const MIME: Record<FileKind, string> = { pdf: "application/pdf", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", jxl: "image/jxl" };
