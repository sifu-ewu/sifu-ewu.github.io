// Shared drawing helpers for the flat (non-isometric) lesson scenes.
// Step conventions, used by every scene and by assets/site.js:
//   data-s="0 2"   element is shown only on those steps        (class "on")
//   data-from="3"  element appears at step 3 and stays          (class "on")
//   data-a="1 4"   element is highlighted on those steps        (class "cur")
import { ICONS } from "../icons.mjs";
import { esc } from "../html.mjs";

export const W = 720, H = 400;
export const f = (n) => +(+n).toFixed(1);
export { esc };

const list = (v) => [].concat(v).join(" ");
export const at = (steps) => ` data-s="${list(steps)}"`;
export const from = (step) => ` data-from="${step}"`;
export const act = (steps) => ` data-a="${list(steps)}"`;
export const range = (a, b) => Array.from({ length: b - a + 1 }, (_, k) => a + k);

export const svg = (label, body, { w = W, h = H, cls = "" } = {}) =>
  `<svg class="flat ${cls}" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${esc(label)}">${body}</svg>`;

export const text = (x, y, str, { cls = "", anchor = "start", size, extra = "" } = {}) =>
  `<text x="${f(x)}" y="${f(y)}" class="${cls}" text-anchor="${anchor}"${size ? ` font-size="${size}"` : ""}${extra}>${esc(str)}</text>`;

// A rounded box, optionally tinted with a tone colour.
export const box = (x, y, w, h, { tone, cls = "card", rx = 10, extra = "" } = {}) =>
  `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" rx="${rx}" class="${cls}${tone ? " toned" : ""}"${tone ? ` style="--tone:${tone}"` : ""}${extra}/>`;

export const icon = (name, x, y, size = 20, tone = "currentColor") =>
  `<g transform="translate(${f(x - size / 2)} ${f(y - size / 2)}) scale(${+(size / 24).toFixed(3)})" fill="none" stroke="${tone}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[name]}</g>`;

// A labelled node: tinted box with an icon and a label.
export const node = (x, y, w, h, label, { icon: ic, tone, extra = "", sub } = {}) =>
  `<g class="node"${extra} style="--tone:${tone}">${box(x, y, w, h, { tone })}${ic ? icon(ic, x + 20, y + h / 2, 18, tone) : ""}${text(x + (ic ? 36 : w / 2), y + h / 2 + (sub ? -2 : 5), label, { cls: "lbl", anchor: ic ? "start" : "middle" })}${sub ? text(x + (ic ? 36 : w / 2), y + h / 2 + 14, sub, { cls: "sub", anchor: ic ? "start" : "middle" }) : ""}</g>`;

// A small pill tag.
export const pill = (x, y, str, { anchor = "middle", cls = "pill", extra = "" } = {}) => {
  const w = [...str].length * 7.2 + 22, x0 = anchor === "middle" ? x - w / 2 : anchor === "end" ? x - w : x;
  return `<g class="${cls}"${extra}><rect x="${f(x0)}" y="${f(y - 12)}" width="${f(w)}" height="24" rx="12"/>${text(x0 + w / 2, y + 4, str, { anchor: "middle" })}</g>`;
};

// A straight arrow with a drawn head; `lit` adds a dashed overlay that carries a packet on the given steps.
export function arrow(x1, y1, x2, y2, { cls = "wire", lit, extra = "" } = {}) {
  const a = Math.atan2(y2 - y1, x2 - x1), k = 8;
  const hx = x2 - Math.cos(a) * 2, hy = y2 - Math.sin(a) * 2;
  const p1 = [hx - k * Math.cos(a - 0.45), hy - k * Math.sin(a - 0.45)], p2 = [hx - k * Math.cos(a + 0.45), hy - k * Math.sin(a + 0.45)];
  const d = `M${f(x1)} ${f(y1)} L${f(x2)} ${f(y2)}`;
  return `<g class="${cls}"${extra}><path d="${d}"/><polygon points="${f(hx)},${f(hy)} ${f(p1[0])},${f(p1[1])} ${f(p2[0])},${f(p2[1])}"/></g>${lit !== undefined ? `<path class="lit"${at(lit)} d="${d}"/>` : ""}`;
}

// Bakes a step's state into the markup (for previews and share images, which have no script).
export function freeze(markup, i) {
  const has = (attrs, name) => (new RegExp(`data-${name}="([^"]*)"`).exec(attrs)?.[1].split(" ") || []).includes(String(i));
  return markup.replace(/<([a-z]+)([^<>]*?)(\/?)>/g, (m, tag, attrs, self) => {
    const cls = [];
    if (has(attrs, "s")) cls.push("on");
    if (has(attrs, "a")) cls.push("cur");
    const fromStep = /data-from="(\d+)"/.exec(attrs)?.[1];
    if (fromStep !== undefined && i >= +fromStep) cls.push("on");
    if (!cls.length) return m;
    return /class="/.test(attrs) ? `<${tag}${attrs.replace(/class="([^"]*)"/, `class="$1 ${cls.join(" ")}"`)}${self}>` : `<${tag}${attrs} class="${cls.join(" ")}"${self}>`;
  });
}
