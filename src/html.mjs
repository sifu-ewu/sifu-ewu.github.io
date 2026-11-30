// Tiny HTML helpers shared by every template.
export const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const map = (list, fn) => list.map(fn).join("\n");
