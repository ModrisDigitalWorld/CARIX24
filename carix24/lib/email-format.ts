export const escapeHtml = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
export const toHtml = (text: string) => `<div style="font-family:'Times New Roman',Times,serif;font-size:16px;color:#1f2328">${escapeHtml(text).replace(/\n/g, "<br>")}</div>`;
