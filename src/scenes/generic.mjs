// Reusable flat scenes driven by data: a sequence diagram and a pipeline.
import { W, H, f, svg, text, box, icon, arrow, from, act, range } from "./kit.mjs";

/**
 * Sequence diagram. Messages appear at their step and stay; the current step's messages are highlighted
 * and carry a packet.
 * scene: { actors: [{ id, label, icon, tone }], msgs: [{ step, from, to, label }] }
 */
export function sequence(lesson) {
  const { actors, msgs } = lesson.scene;
  const n = lesson.steps.length;
  const gap = (W - 60) / actors.length, x = Object.fromEntries(actors.map((a, i) => [a.id, 30 + gap * (i + 0.5)]));
  const top = 78, row = 30, h = Math.max(H, top + row * msgs.length + 16); // grows with the number of messages
  const involved = (id) => [...new Set(msgs.filter((m) => m.from === id || m.to === id).map((m) => m.step))];
  const head = actors.map((a) => {
    const w = Math.min(gap - 12, 128);
    return `<g class="actor"${act(involved(a.id))} style="--tone:${a.tone}">${box(x[a.id] - w / 2, 14, w, 42, { tone: a.tone })}${icon(a.icon, x[a.id] - w / 2 + 18, 35, 16, a.tone)}${text(x[a.id] - w / 2 + 32, 40, a.label, { cls: "lbl sm" })}</g>
<line class="life" x1="${f(x[a.id])}" y1="58" x2="${f(x[a.id])}" y2="${h - 8}"/>`;
  }).join("");
  const body = msgs.map((m, k) => {
    const y = top + row * (k + 0.6), x1 = x[m.from], x2 = x[m.to];
    if (m.from === m.to) {
      return `<g class="msg"${from(m.step)}${act(m.step)}>${box(x1 + 6, y - 11, [...m.label].length * 7.1 + 20, 22, { cls: "note", rx: 6 })}${text(x1 + 16, y + 4, m.label, { cls: "mlbl" })}</g>`;
    }
    const dir = Math.sign(x2 - x1);
    return `<g class="msg"${from(m.step)}${act(m.step)}>${arrow(x1 + dir * 4, y, x2 - dir * 4, y, { lit: m.step })}${text((x1 + x2) / 2, y - 6, m.label, { cls: "mlbl", anchor: "middle" })}</g>`;
  }).join("");
  return svg(lesson.title, head + body, { cls: "seq", h });
}

/**
 * Pipeline: stages in a row that light up and get ticked as the steps pass, a log console, and optional
 * uptime bars.
 * scene: { stages: [{ label, icon, tone, steps: [i] }], logs: [{ step, text }], bars?: { step, total, warn } }
 */
export function pipeline(lesson) {
  const { stages, logs, bars } = lesson.scene;
  const n = lesson.steps.length;
  const sw = (W - 40) / stages.length, y = 46, h = 92;
  const done = (s) => Math.max(...s.steps) + 1;
  const row = stages.map((s, i) => {
    const x = 20 + sw * i + 6, w = sw - 12;
    return `<g class="stage"${act(s.steps)} style="--tone:${s.tone}">${box(x, y, w, h, { tone: s.tone, rx: 12 })}${icon(s.icon, x + w / 2, y + 30, 24, s.tone)}${text(x + w / 2, y + 66, s.label, { cls: "lbl sm", anchor: "middle" })}</g>
<g class="tick"${from(done(s) < n ? done(s) : n - 1)}><circle cx="${f(x + w - 4)}" cy="${y + 4}" r="10"/><path d="M${f(x + w - 9)} ${y + 4} l4 4 7 -8"/></g>`;
  }).join("");
  const wires = stages.slice(1).map((s, i) => {
    const x1 = 20 + sw * (i + 1) - 6, x2 = x1 + 12;
    return arrow(x1 - 2, y + h / 2, x2 + 2, y + h / 2, { lit: s.steps });
  }).join("");
  const conY = y + h + 26, conH = 26 + logs.length * 19 + 14; // only as tall as its lines
  const consoleBox = `${box(20, conY, W - 40, conH, { cls: "console", rx: 12 })}${text(36, conY + 22, "pipeline log", { cls: "dim" })}`;
  const lines = logs.map((l, k) => `<g class="logline"${from(l.step)}${act(l.step)}>${text(36, conY + 46 + k * 19, l.text, { cls: "log" })}</g>`).join("");
  let strip = "", svgH = H;
  if (bars) {
    const by = conY + conH + 20, bw = (W - 40) / bars.total;
    svgH = by + 44;
    strip = `<g${from(bars.step)}>${text(20, by - 4, "last 90 days", { cls: "dim" })}${range(0, bars.total - 1).map((k) => `<rect class="bar${bars.warn.includes(k) ? " warn" : ""}" x="${f(20 + k * bw + 1)}" y="${by + 4}" width="${f(bw - 2)}" height="26" rx="2" style="animation-delay:${(k * 0.012).toFixed(3)}s"/>`).join("")}</g>`;
  }
  return svg(lesson.title, row + wires + consoleBox + lines + strip, { cls: "pipe", h: svgH });
}
