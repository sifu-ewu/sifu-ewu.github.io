// Small looping scenes for the "More projects" cards: each shows the one thing its project does.
// Pure SVG + CSS animation (see .mini in assets/site.css); no script, no steps.
import { svg, text, box, icon, range, f } from "./kit.mjs";
import { TONES } from "../tones.mjs";

const MW = 280, MH = 124;
const mini = (label, body) => svg(label, body, { w: MW, h: MH, cls: "mini" });

// BONDHU: a week of appointment slots; one gets booked, then the prescription is written.
function calendar() {
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"], times = ["09:00", "11:00", "14:00"];
  const booked = new Set(["0-1", "2-0", "3-2", "4-1"]);
  const cells = times.map((t, r) => days.map((d, c) => {
    const x = 54 + c * 36, y = 30 + r * 28, key = `${c}-${r}`;
    if (key === "1-1") return `<g class="book">${box(x, y, 32, 22, { rx: 5, cls: "card slot" })}<path class="tick" d="M${x + 10} ${y + 11} l4 4 8 -8"/></g>`;
    return box(x, y, 32, 22, { rx: 5, cls: booked.has(key) ? "card taken" : "card" });
  }).join("")).join("");
  const head = days.map((d, c) => text(70 + c * 36, 22, d, { cls: "tiny dim", anchor: "middle" })).join("") + times.map((t, r) => text(14, 45 + r * 28, t, { cls: "tiny dim" })).join("");
  const roles = `<g class="rx">${box(238, 30, 30, 36, { tone: TONES.red, rx: 6 })}${icon("file", 253, 48, 16, TONES.red)}</g>${text(253, 84, "Rx", { cls: "tiny dim", anchor: "middle" })}`;
  return mini("A week of appointment slots; one gets booked", head + cells + roles);
}

// Kidney stone detection: a box searches the scan and locks onto the stone.
function detect() {
  const scan = `${box(14, 12, 150, 100, { rx: 8, cls: "scanbg" })}<ellipse class="organ" cx="78" cy="62" rx="40" ry="30"/><ellipse class="organ2" cx="86" cy="66" rx="18" ry="12"/><circle class="stone" cx="98" cy="58" r="5"/>`;
  const boxSeek = `<g class="bbox"><rect x="88" y="48" width="20" height="20" rx="2"/><text x="88" y="44" class="tiny">stone</text></g>`;
  const side = `${text(180, 40, "YOLO", { cls: "lbl sm" })}${text(180, 58, "medical images", { cls: "tiny dim" })}<g class="pill ok"><rect x="180" y="74" width="88" height="24" rx="12"/>${text(224, 90, "precision +15%", { anchor: "middle" })}</g>`;
  return mini("A detection box searches a scan and locks onto the stone", scan + boxSeek + side);
}

// IELTS Reading: 40 answers fill in while the 60-minute timer runs, then the band is scored.
function answers() {
  const ring = 2 * Math.PI * 26;
  const timer = `<circle class="track" cx="46" cy="62" r="26"/><circle class="ring" cx="46" cy="62" r="26" style="stroke-dasharray:${f(ring)};stroke-dashoffset:${f(ring)}"/>${text(46, 66, "60:00", { cls: "tiny strong", anchor: "middle" })}`;
  const bubbles = range(0, 39).map((k) => `<circle class="ans" cx="${98 + (k % 10) * 17}" cy="${30 + Math.floor(k / 10) * 18}" r="6" style="animation-delay:${(k * 0.09).toFixed(2)}s"/>`).join("");
  const band = `<g class="band pill ok"><rect x="150" y="98" width="98" height="22" rx="11"/>${text(199, 113, "band scored", { anchor: "middle" })}</g>`;
  return mini("Forty answers fill in while the timer runs, then the band is scored", timer + bubbles + band);
}

// LazyCLI: a terminal types the jobs the CLI takes over.
function terminal() {
  const lines = ["$ lazycli", "✓ git: add · commit · push", "✓ scaffold a new project", "✓ environment set up"];
  const body = `${box(10, 10, 260, 104, { cls: "console", rx: 10 })}<circle cx="26" cy="24" r="4" fill="#ff5f57"/><circle cx="40" cy="24" r="4" fill="#febc2e"/><circle cx="54" cy="24" r="4" fill="#28c840"/>
<g class="cons">${lines.map((l, k) => `<g class="tl" style="animation-delay:${(k * 0.7).toFixed(1)}s">${text(24, 52 + k * 18, l, { cls: k ? "code sm" : "code sm strong" })}</g>`).join("")}</g>`;
  return mini("A terminal runs LazyCLI's Git, scaffolding and setup jobs", body);
}

export const MINIS = { calendar, detect, answers, terminal };
