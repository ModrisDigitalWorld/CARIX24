export type Block = { type: "h"; text: string } | { type: "p"; text: string } | { type: "ul"; items: string[] };
/** Minimal, safe formatting for CMS text: "## Heading", "- bullet" lines, blank line between paragraphs. No HTML is ever interpreted. */
export function parseContent(text: string): Block[] {
  const out: Block[] = [];
  for (const chunk of text.replace(/\r\n/g, "\n").split(/\n{2,}/)) {
    const lines = chunk.split("\n").map((l) => l.trim()).filter(Boolean); if (!lines.length) continue;
    let para: string[] = [], list: string[] = [];
    const flush = () => { if (para.length) out.push({ type: "p", text: para.join(" ") }); if (list.length) out.push({ type: "ul", items: list }); para = []; list = []; };
    for (const l of lines) {
      if (l.startsWith("## ")) { flush(); out.push({ type: "h", text: l.slice(3).trim() }); }
      else if (/^[-*] /.test(l)) { if (para.length) flush(); list.push(l.slice(2).trim()); }
      else { if (list.length) flush(); para.push(l); }
    }
    flush();
  }
  return out;
}
