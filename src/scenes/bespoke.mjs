// One-off scenes, each drawn around the idea its lesson teaches. Values marked "example" are illustrative;
// the lesson text says which numbers are real.
import { W, H, f, svg, text, box, icon, node, pill, arrow, at, from, act, range } from "./kit.mjs";
import { TONES } from "../tones.mjs";
import { PAPER } from "../paper.mjs";

const lines = (x, y, rows, { cls = "code", gap = 19 } = {}) => rows.map((r, k) => text(x, y + k * gap, r, { cls })).join("");
const checkRow = (x, y, label, ok = true, extra = "") => `<g class="check ${ok ? "ok" : "no"}"${extra}><circle cx="${x}" cy="${y - 4}" r="9"/>${text(x, y, ok ? "✓" : "✕", { anchor: "middle", cls: "mark" })}${text(x + 18, y, label, { cls: "lbl sm" })}</g>`;
const example = (x, y) => text(x, y, "example data", { cls: "dim" });

// ---------- MongoDB: collection scan vs index scan ----------
export function scan(lesson) {
  const cats = ["pumps", "valves", "pipes", "pumps", "fittings", "pipes"];
  const match = [6, 12, 18]; // first column, next to the index, so pointers never cross other documents
  const gx = 296, gy = 86, cw = 64, ch = 44, cols = 6;
  const docs = range(0, 23).map((k) => {
    const x = gx + (k % cols) * (cw + 6), y = gy + Math.floor(k / cols) * (ch + 6), hit = match.includes(k);
    const c = hit ? "valves" : cats[k % cats.length] === "valves" ? "pipes" : cats[k % cats.length];
    return { x, y, hit, c, k };
  });
  const tone = { valves: TONES.green, pumps: TONES.blue, pipes: TONES.grey, fittings: TONES.orange };
  const grid = docs.map((d) => `<g class="doc${d.hit ? " hit" : ""}"${d.hit ? act([2, 4]) : ""} style="--tone:${tone[d.c]}">${box(d.x, d.y, cw, ch, { tone: tone[d.c], rx: 7 })}${text(d.x + 7, d.y + 18, d.c, { cls: "tiny" })}${text(d.x + 7, d.y + 34, `#${101 + d.k}`, { cls: "tiny dim" })}</g>`).join("");
  const sweep = docs.map((d, j) => `<rect class="sweep" x="${d.x}" y="${d.y}" width="${cw}" height="${ch}" rx="7" style="animation-delay:${(j * 0.07).toFixed(2)}s"/>`).join("");
  const keys = ["fittings · 9", "pipes · 12", "pipes · 30", "pumps · 40", "pumps · 55", "valves · 18", "valves · 25", "valves · 31"];
  const ix = keys.map((k, j) => `<g class="key${k.startsWith("valves") ? " hit" : ""}">${box(30, gy + j * 28, 190, 24, { tone: k.startsWith("valves") ? TONES.green : undefined, cls: "card", rx: 6 })}${text(42, gy + j * 28 + 16, k, { cls: "tiny" })}</g>`).join("");
  const ptrs = match.map((m, j) => { const d = docs[m]; return arrow(222, gy + (5 + j) * 28 + 12, d.x - 3, d.y + ch / 2, { cls: "wire thin", lit: [2, 4] }); }).join("");
  const explain = (x, title, rows, steps, toneC) => `<g${at(steps)}>${box(x, 312, 320, 74, { tone: toneC, rx: 10 })}${text(x + 14, 334, title, { cls: "lbl sm" })}${lines(x + 14, 354, rows, { cls: "code sm", gap: 16 })}</g>`;
  const schema = `<g${at(3)}>${box(gx - 6, gy - 6, 6 * (cw + 6) + 6, 226, { cls: "panel", rx: 12 })}${lines(gx + 14, gy + 24, [
    "{ _id: ObjectId(…),",
    "  name: \"Gate valve DN50\",",
    "  category: \"valves\", price: 25,",
    "  specs: { size: \"DN50\", material: \"brass\" },",
    "  supplierId: ObjectId(…)",
    "}"], { gap: 22 })}${pill(gx + 14, gy + 164, "specs: embedded, read together", { anchor: "start", cls: "pill ok" })}${pill(gx + 14, gy + 196, "supplierId: referenced, shared", { anchor: "start", cls: "pill" })}</g>`;
  const body = `${box(16, 14, W - 32, 40, { cls: "console", rx: 10 })}<g${act(0)} class="q">${text(32, 39, "db.products.find({ category: \"valves\" }).sort({ price: 1 })", { cls: "code" })}</g>
<g${from(2)}>${text(30, gy - 12, "index { category: 1, price: 1 }", { cls: "dim" })}${ix}${ptrs}</g>
${text(gx, gy - 12, "products collection", { cls: "dim" })}<g${at([0, 1, 2, 4])}>${grid}</g><g${at(1)}>${sweep}</g>${schema}
${explain(16, "COLLSCAN", ["docsExamined: 24 · nReturned: 3", "sort: in memory"], [0, 1, 4], TONES.red)}
${explain(384, "IXSCAN → FETCH", ["keysExamined: 3 · docsExamined: 3", "sort: from the index"], [2, 4], TONES.green)}
<g${at(4)}>${pill(W / 2, 300, "queries 30% faster", { cls: "pill big" })}</g>${text(W - 16, gy - 12, "example data", { cls: "dim", anchor: "end" })}`;
  return svg(lesson.title, body, { cls: "scan" });
}

// ---------- Prophit: price history, baseline and thresholds ----------
export function chart(lesson) {
  const X0 = 56, X1 = 470, Y0 = 40, Y1 = 300, lo = 0.3, hi = 0.55, N = 48;
  const series = range(0, N).map((k) => (k < 36 ? 0.4 + 0.012 * Math.sin(k / 2.6) - 0.004 * Math.cos(k / 1.3) : 0.4 + (0.07 * (k - 35)) / 13));
  const px = (k) => X0 + ((X1 - X0) * k) / N, py = (v) => Y1 - ((Y1 - Y0) * (v - lo)) / (hi - lo);
  const d = series.map((v, k) => `${k ? "L" : "M"}${f(px(k))} ${f(py(v))}`).join(" ");
  const base = series[0], last = series[N];
  const level = (pct, label, cls) => `<g class="thr ${cls}"><line x1="${X0}" x2="${X1}" y1="${f(py(base * (1 + pct)))}" y2="${f(py(base * (1 + pct)))}"/>${text(X1 + 6, py(base * (1 + pct)) + 4, label, { cls: "tiny" })}</g>`;
  const grid = [0.3, 0.4, 0.5].map((v) => `<line class="grid" x1="${X0}" x2="${X1}" y1="${f(py(v))}" y2="${f(py(v))}"/>${text(X0 - 8, py(v) + 4, `${v * 100}%`, { cls: "tiny dim", anchor: "end" })}`).join("");
  const change = (((last - base) / base) * 100).toFixed(1);
  const feed = [["MODERATE", `+${change}%`, "Rate cut by June?", TONES.orange], ["MINOR", "+11.2%", "Team wins the final?", TONES.yellow], ["MAJOR", "−27.0%", "Bill passes this year?", TONES.red]];
  const body = `${grid}${text(X0, Y1 + 22, "24h ago", { cls: "tiny dim" })}${text(X1, Y1 + 22, "now", { cls: "tiny dim", anchor: "end" })}
<path class="series"${from(0)} d="${d}"/>
<g${at(0)}>${series.slice(-4).map((v, j) => `<circle class="poll" cx="${f(px(N - 3 + j))}" cy="${f(py(v))}" r="5" style="animation-delay:${j * 0.35}s"/>`).join("")}${pill(px(N) - 30, py(last) - 26, "every 5 min")}</g>
<g${at(1)}>${box(492, 40, 212, 150, { cls: "panel" })}${text(506, 62, "market_price_histories", { cls: "lbl sm" })}${lines(506, 86, ["probability  volume   time", "0.40         81k      09:00", "0.41         82k      09:05", "0.47         95k      now"], { cls: "code sm", gap: 22 })}</g>
<g${from(2)}><line class="bracket" x1="${X0}" x2="${X1}" y1="${Y0 - 14}" y2="${Y0 - 14}"/>${text((X0 + X1) / 2, Y0 - 20, "rolling 24-hour window", { cls: "tiny dim", anchor: "middle" })}<circle class="baseline" cx="${f(px(0))}" cy="${f(py(base))}" r="7"/>${pill(px(0) + 60, py(base) + 30, "baseline 40%")}</g>
<g${from(3)}>${level(0.1, "minor 10%", "minor")}${level(0.15, "moderate 15%", "moderate")}${level(0.25, "major 25%", "major")}<circle class="hit" cx="${f(px(N))}" cy="${f(py(last))}" r="8"/></g>
<g${at([3, 5])}>${pill(px(N) - 70, py(last) - 30, `+${change}% · moderate`, { cls: "pill hot" })}</g>
<g${from(4)}>${box(492, 206, 212, 180, { cls: "panel" })}${text(506, 228, "movement feed", { cls: "lbl sm" })}${feed.map(([lvl, chg, q, t], j) => `<g style="--tone:${t}">${box(504, 240 + j * 46, 188, 38, { tone: t, rx: 8 })}${text(514, 256 + j * 46, `${lvl} ${chg}`, { cls: "tiny strong" })}${text(514, 271 + j * 46, q, { cls: "tiny" })}</g>`).join("")}</g>
${example(X0, Y1 + 44)}`;
  return svg(lesson.title, body, { cls: "chart" });
}

// ---------- Bengali–English RAG: page → chunks → vector space → answer ----------
export function vectors(lesson) {
  const widths = [150, 160, 120, 165, 140, 158, 110, 162, 150, 135, 160, 120, 150, 90];
  const page = `${box(24, 20, 190, 290, { cls: "panel" })}${widths.map((w, k) => `<rect class="txt" x="40" y="${44 + k * 18}" width="${w}" height="7" rx="3"/>`).join("")}`;
  const beam = `<g${at(0)}><rect class="beam" x="28" y="40" width="182" height="16" rx="4"/></g>`;
  const ex = `<g${at(0)}>${pill(64, 336, "PyMuPDF", { cls: "pill ok" })}${pill(140, 336, "PyPDF2")}${pill(110, 368, "OCR · ben+eng")}</g>`;
  const groups = [[0, 4, TONES.blue], [4, 8, TONES.purple], [8, 12, TONES.orange], [12, 13, TONES.teal]];
  const brackets = `<g${from(1)}>${groups.map(([a, b, t], j) => `<path class="brk" style="stroke:${t}" d="M${222 + (j % 2) * 6} ${40 + a * 18} h6 V${50 + b * 18} h-6"/>`).join("")}</g><g${at(1)}>${pill(120, 336, "500 chars · 50 overlap")}</g>`;
  const SX = 300, SY = 20, SW = 240, SHt = 290;
  const dots = [[40, 60, 0], [70, 40, 0], [60, 90, 1], [110, 70, 1], [150, 50, 2], [190, 80, 2], [200, 140, 3], [170, 170, 1], [120, 150, 0], [140, 120, 2], [90, 200, 3], [60, 240, 1], [150, 230, 0], [200, 220, 2], [30, 160, 3], [110, 260, 2], [180, 110, 1], [128, 186, 3]];
  const star = [140, 158];
  const near = dots.map((d, k) => [Math.hypot(d[0] - star[0], d[1] - star[1]), k]).sort((a, b) => a[0] - b[0]).slice(0, 5).map(([, k]) => k);
  const r = Math.max(...near.map((k) => Math.hypot(dots[k][0] - star[0], dots[k][1] - star[1]))) + 10;
  const space = `${box(SX, SY, SW, SHt, { cls: "panel" })}${text(SX + 12, SY + 20, "vector space · MiniLM", { cls: "tiny dim" })}
<g${from(2)}>${dots.map(([x, y, g], k) => `<circle class="dot${near.includes(k) ? " near" : ""}" cx="${SX + x}" cy="${SY + y + 10}" r="6" style="fill:${groups[g][2]};animation-delay:${(k * 0.05).toFixed(2)}s"/>`).join("")}</g>
<g${at(2)}>${arrow(232, 120, SX - 6, 120, { lit: 2 })}</g>
<g${from(4)}><circle class="reach" cx="${SX + star[0]}" cy="${SY + star[1] + 10}" r="${f(r)}"/>${near.map((k) => `<line class="nn" x1="${SX + star[0]}" y1="${SY + star[1] + 10}" x2="${SX + dots[k][0]}" y2="${SY + dots[k][1] + 10}"/>`).join("")}</g>
<g${from(3)}><polygon class="star" points="${starPts(SX + star[0], SY + star[1] + 10)}"/></g><g${at(4)}>${pill(SX + SW / 2, SY + SHt - 16, "top 5 · cosine")}</g>`;
  const ask = `<g${from(3)}>${box(SX, 324, SW, 56, { cls: "bubble", rx: 14 })}${text(SX + 14, 348, "অনুপমের ভাষায় সুপুরুষ কাকে", { cls: "bn" })}${text(SX + 14, 368, "বলা হয়েছে?", { cls: "bn" })}</g>
<g${at(3)}>${text(24, 330, "chat memory", { cls: "tiny dim" })}${["turn 8", "turn 9", "turn 10"].map((t, j) => pill(58 + j * 74, 352, t)).join("")}</g>`;
  const llm = `<g${from(5)}>${box(560, 20, 144, 290, { cls: "panel" })}${icon("sparkles", 584, 46, 22, TONES.purple)}${text(600, 52, "LLM", { cls: "lbl sm" })}${box(572, 80, 120, 46, { cls: "bubble ans", rx: 12 })}${text(586, 109, "শম্ভুনাথ", { cls: "bn strong" })}${text(574, 148, "from 5 passages", { cls: "tiny dim" })}</g>
<g${at(5)}>${arrow(SX + SW + 2, 160, 554, 160, { lit: 5 })}</g>
<g${at(6)}>${box(560, 320, 144, 66, { cls: "panel" })}${text(572, 340, "groundedness", { cls: "tiny" })}<rect class="meter" x="572" y="346" width="120" height="6" rx="3"/>${text(572, 368, "relevance", { cls: "tiny" })}<rect class="meter" x="572" y="374" width="104" height="6" rx="3"/></g>`;
  return svg(lesson.title, page + beam + ex + brackets + space + ask + llm, { cls: "vec" });
}
function starPts(cx, cy) {
  return range(0, 9).map((k) => { const rr = k % 2 ? 5 : 12, a = -Math.PI / 2 + (k * Math.PI) / 5; return `${f(cx + rr * Math.cos(a))},${f(cy + rr * Math.sin(a))}`; }).join(" ");
}

// ---------- Land registry: a plot record and the chain of transactions ----------
export function chain(lesson) {
  const status = [["—", [0]], ["Registered", [1]], ["For sale", [2]], ["1 request", [3]], ["Sold", [4, 5, 6]]];
  const owner = [["0xA1…F3", [0, 1, 2, 3]], ["0xB7…2C", [4, 5, 6]]];
  const variant = (x, y, rows, cls = "lbl sm") => rows.map(([v, s]) => `<g${at(s)}>${text(x, y, v, { cls })}</g>`).join("");
  const plot = `${box(20, 20, 320, 216, { cls: "panel" })}${icon("blocks", 44, 46, 20, TONES.green)}${text(62, 51, "Plot · survey no. 1024", { cls: "lbl" })}${text(36, 76, "Dhaka › Dhaka › Dhanmondi", { cls: "tiny dim" })}
${text(36, 108, "owner", { cls: "tiny dim" })}${variant(140, 108, owner)}
${text(36, 136, "status", { cls: "tiny dim" })}${variant(140, 136, status)}
${text(36, 164, "value · size", { cls: "tiny dim" })}${text(140, 164, "1,200,000 · 1,800 sq ft", { cls: "lbl sm" })}
<g${from(4)}>${text(36, 194, "previousOwners", { cls: "tiny dim" })}${text(140, 194, "[0xA1…F3]", { cls: "lbl sm" })}</g><g${at(5)}>${pill(36, 216, "getOwnerHistory()", { anchor: "start", cls: "pill hot" })}</g>`;
  const roles = [["Land admin", "review", TONES.orange, "0x5D…91", [0, 1]], ["Owner", "user", TONES.blue, "0xA1…F3", [2, 4]], ["Buyer", "user", TONES.pink, "0xB7…2C", [3, 4]]];
  const people = roles.map(([r, ic, t, addr, s], j) => `<g class="role"${act(s)} style="--tone:${t}">${box(372, 20 + j * 68, 328, 58, { tone: t })}${icon(ic, 396, 49 + j * 68, 20, t)}${text(416, 46 + j * 68, r, { cls: "lbl sm" })}${text(416, 64 + j * 68, addr, { cls: "tiny dim" })}</g>`).join("");
  const scope = `<g${at(0)}>${pill(600, 49, "Dhaka · Dhanmondi")}</g>`;
  const txs = ["addAdmin", "registerLand", "markMyPropertyAvailable", "RequestForBuy", "AcceptRequest"];
  const bw = 124, bx = (k) => 20 + k * (bw + 15);
  const blocks = txs.map((t, k) => `<g class="blk"${from(k)}${act(k)}>${k ? `<line class="link" x1="${bx(k) - 15}" y1="290" x2="${bx(k)}" y2="290"/>` : ""}${box(bx(k), 254, bw, 72, { tone: TONES.green, rx: 8 })}${text(bx(k) + 10, 274, `block #${8120 + k}`, { cls: "tiny dim" })}${text(bx(k) + 10, 296, t.length > 15 ? t.slice(0, 14) + "…" : t, { cls: "tiny strong" })}${text(bx(k) + 10, 314, "tx ✓", { cls: "tiny" })}</g>`).join("");
  const recap = `<g${at(6)}>${["React", "MetaMask", "Truffle", "Ganache"].map((t, j) => pill(70 + j * 96, 364, t)).join("")}${pill(560, 364, `${PAPER.journal} · ${PAPER.year}`, { cls: "pill ok" })}</g>`;
  return svg(lesson.title, plot + people + scope + blocks + recap + text(W - 20, 244, "example data", { cls: "dim", anchor: "end" }), { cls: "chain" });
}

// ---------- Single-device login: two devices, the guard and the devices table ----------
export function devices(lesson) {
  const laptop = `<g class="dev"${act([0, 3, 4])}>${box(20, 30, 200, 128, { cls: "screen", rx: 10 })}${text(36, 54, "Old device", { cls: "lbl sm" })}${text(36, 76, "token a3f9…", { cls: "tiny dim" })}
<g${at([0, 1, 2])}>${icon("play", 120, 112, 26, TONES.orange)}${text(120, 146, "Lesson 12 · playing", { cls: "tiny", anchor: "middle" })}</g>
<g${from(3)}>${box(30, 88, 180, 60, { cls: "alert", rx: 8 })}${text(120, 114, "Signed in on", { cls: "tiny strong", anchor: "middle" })}${text(120, 132, "another device", { cls: "tiny strong", anchor: "middle" })}</g>
<g${at(4)}><circle class="pingring" cx="210" cy="40" r="10"/>${pill(120, 176, "device-check · every 60 s")}</g></g>`;
  const phone = `<g class="dev"${act([1, 2])}>${box(70, 214, 100, 170, { cls: "screen", rx: 14 })}${text(120, 240, "New device", { cls: "tiny strong", anchor: "middle" })}<g${from(1)}>${text(120, 262, "token 7c21…", { cls: "tiny dim", anchor: "middle" })}${icon("play", 120, 312, 26, TONES.blue)}</g></g>`;
  const guard = `<g class="node"${act([0, 1, 3, 4])} style="--tone:${TONES.orange}">${box(270, 170, 150, 60, { tone: TONES.orange })}${icon("lock", 292, 200, 20, TONES.orange)}${text(310, 198, "device guard", { cls: "lbl sm" })}${text(310, 216, "every request", { cls: "tiny dim" })}</g>`;
  const wires = `${arrow(222, 120, 270, 186, { lit: [0, 3, 4] })}${arrow(172, 290, 270, 214, { lit: 1 })}${arrow(422, 200, 460, 200, { lit: [1, 3] })}`;
  const rows = [
    { t: "a3f9…", d: "laptop", st: [["open", [0]], ["ended · new_login", [1, 2, 3, 4, 5]]], s: 0 },
    { t: "7c21…", d: "phone", st: [["open", [1]], ["ended · new_login", [2, 3, 4, 5]]], s: 1 },
    { t: "9e0b…", d: "phone", st: [["open", [2, 3, 4, 5]]], s: 2 },
  ];
  const table = `${box(460, 40, 244, 300, { cls: "panel" })}${icon("database", 484, 64, 18, TONES.green)}${text(500, 69, "user_devices", { cls: "lbl sm" })}${text(476, 98, "token   device   status", { cls: "code sm dim" })}
${rows.map((r, j) => `<g class="row"${from(r.s)}${act(r.s)}>${box(470, 108 + j * 52, 224, 44, { cls: "card", rx: 8 })}${text(480, 126 + j * 52, `${r.t}  ${r.d}`, { cls: "code sm" })}${r.st.map(([v, s]) => `<g${at(s)}>${text(480, 143 + j * 52, v, { cls: v === "open" ? "tiny ok" : "tiny dim" })}</g>`).join("")}</g>`).join("")}
<g${at(2)}>${pill(582, 278, "ends older rows only")}${pill(582, 306, "newest sign-in wins", { cls: "pill ok" })}</g>
<g${at(5)}>${pill(582, 292, "last_seen ≤ every 5 min")}</g>`;
  return svg(lesson.title, laptop + phone + guard + wires + table, { cls: "devices" });
}

// ---------- Watch progress: bitmaps from two devices merged with OR ----------
export function bitmap(lesson) {
  const N = 40, X = 130, cw = (W - 20 - X) / N;
  const rowY = { laptop: 160, phone: 196, stored: 246 };
  const cells = (y, filled, steps, cls, delay = 0) => range(0, N - 1).map((k) => `<rect class="cell${filled(k) ? ` ${cls}` : ""}" x="${f(X + k * cw + 1)}" y="${y}" width="${f(cw - 2)}" height="26" rx="3"${filled(k) && delay ? ` style="animation-delay:${(k * delay).toFixed(2)}s"` : ""}/>`).join("");
  const row = (key, label, y, filled, step, cls, delay) => `<g${from(step)}>${text(20, y + 18, label, { cls: "lbl sm" })}${cells(y, filled, step, cls, delay)}</g>`;
  const player = `${box(20, 14, 300, 108, { cls: "screen", rx: 10 })}${icon("play", 170, 58, 30, TONES.orange)}<rect class="track" x="36" y="96" width="268" height="6" rx="3"/><rect class="played" x="36" y="96" width="120" height="6" rx="3"/>${text(36, 34, "vidinfra player", { cls: "tiny dim" })}
<g${at(0)}>${arrow(322, 68, 372, 68, { lit: 0 })}${pill(470, 68, "postMessage → lesson page")}</g>
<g${at(1)}>${pill(470, 68, "save every 15 s · sendBeacon on leave")}</g>`;
  const req = `<g class="cons"${at(2)}>${box(352, 14, 352, 116, { cls: "console", rx: 10 })}${text(366, 36, "POST /my/watch-progress", { cls: "code" })}${checkRow(374, 62, "duration between 5 s and 6 h")}${checkRow(374, 86, "map size matches the video")}${checkRow(374, 110, "enrolment valid")}</g>`;
  const pct = [["40%", [1, 2]], ["70%", [3]], ["92% · done ✓", [4, 5, 6]]];
  const marker = `<g${from(1)}><line class="mark90" x1="${f(X + 36 * cw)}" x2="${f(X + 36 * cw)}" y1="146" y2="282"/>${text(X + 36 * cw, 300, "90%", { cls: "tiny dim", anchor: "middle" })}</g>
${pct.map(([v, s]) => `<g${at(s)}>${text(W - 20, 140, `watched ${v}`, { cls: "lbl", anchor: "end" })}</g>`).join("")}
<g${at(3)}>${pill(X + 120, 300, "OR the bits · row locked FOR UPDATE")}</g>`;
  const stages = ["Foundation", "Listening", "Reading", "Writing", "Speaking", "Exam practice", "Bonus"];
  const sx = (W - 40) / stages.length;
  const roadmap = `<g${from(5)}>${text(20, 334, "roadmap", { cls: "tiny dim" })}${stages.map((s, j) => `<g class="stage-chip${j === 1 ? " here" : ""}">${box(20 + j * sx + 2, 344, sx - 4, 34, { rx: 8, cls: "card", tone: j < 1 ? TONES.green : j === 1 ? TONES.teal : undefined })}${text(20 + j * sx + sx / 2, 366, s, { cls: "tiny", anchor: "middle" })}</g>`).join("")}</g>
<g${at(6)}>${pill(W / 2, 330, "226+ video lessons", { cls: "pill ok" })}</g>`;
  const body = player + req
    + row("laptop", "Laptop", rowY.laptop, (k) => k < 16, 1, "fill a", 0.05)
    + row("phone", "Phone", rowY.phone, (k) => k >= 10 && k < 28, 3, "fill b", 0.03)
    + `<g${at([3])}>${row("stored", "Stored", rowY.stored, (k) => k < 28, 3, "fill c")}</g>`
    + `<g${from(4)}>${row("stored", "Stored", rowY.stored, (k) => k < 37, 4, "fill c", 0.02)}</g>`
    + marker + roadmap;
  return svg(lesson.title, body, { cls: "bitmap" });
}

// ---------- Computer-delivered mock: the exam screen, step by step ----------
export function exam(lesson) {
  const tabs = [["Listening", [3]], ["Reading", []], ["Writing", [4, 5]], ["Results", [6]]];
  const frame = `${box(14, 10, W - 28, H - 20, { cls: "screen", rx: 14 })}<rect class="bar" x="14" y="10" width="${W - 28}" height="38" rx="14"/>${text(34, 34, "cd.ieltsbd.co · full mock test", { cls: "lbl sm" })}
<g${at([0, 1, 2, 3, 4, 6])}>${text(W - 34, 34, "39:12", { cls: "lbl", anchor: "end" })}</g><g${at(5)}>${text(W - 34, 34, "00:00", { cls: "lbl alertc", anchor: "end" })}</g>
${tabs.map(([t, s], j) => `<g class="tab"${act(s)}>${box(30 + j * 110, 58, 102, 28, { rx: 8, cls: "card" })}${text(81 + j * 110, 77, t, { cls: "tiny", anchor: "middle" })}</g>`).join("")}`;
  const P = (s, inner) => `<g${at(s)}>${inner}</g>`;
  const sso = P(0, `${node(40, 120, 170, 52, "ieltsbd.co", { icon: "video", tone: TONES.orange })}${arrow(214, 146, 300, 146, { lit: 0 })}${pill(257, 128, "signed link")}
${checkRow(330, 128, "HTTPS only")}${checkRow(330, 158, "signed 12 s ago · window 60 s")}${checkRow(330, 188, "HMAC-SHA256 matches (hash_equals)")}${checkRow(330, 218, "nonce burned · can't be replayed")}${checkRow(330, 248, "first visit: student account created")}`);
  const gate = P(1, `${node(40, 120, 300, 70, "Campus PC", { icon: "monitor", tone: TONES.green, sub: "X-IELTS-DEVICE: IELTSBD-PC-07" })}${checkRow(60, 220, "mock tests open")}
${node(380, 120, 300, 70, "Home laptop (offline batch)", { icon: "monitor", tone: TONES.red, sub: "no lab header" })}${checkRow(400, 220, "tests blocked", false)}${checkRow(400, 250, "results and reviews still open")}`);
  const ring = ["hooks", "output buffers", "query filter", "early AJAX hooks"];
  const vendor = P(2, `${box(250, 170, 220, 90, { tone: TONES.grey, rx: 14 })}${text(360, 208, "ProQyz test plugin", { cls: "lbl", anchor: "middle" })}${text(360, 230, "never edited", { cls: "tiny dim", anchor: "middle" })}
${ring.map((r, j) => { const [x, y] = [[150, 130], [570, 130], [150, 300], [570, 300]][j]; return `${pill(x, y, r, { cls: "pill ok" })}${arrow(x + (x < 360 ? 60 : -60), y + (y < 200 ? 10 : -10), x < 360 ? 250 : 470, y < 200 ? 176 : 254, { cls: "wire thin" })}`; }).join("")}
${text(360, 360, "27 must-use plugins change it from outside", { cls: "tiny dim", anchor: "middle" })}`);
  const bars = range(0, 59).map((k) => { const hgt = 10 + Math.abs(Math.sin(k * 0.7) * 34) + (k % 5) * 3; return `<rect class="wave${k < 38 ? " buf" : ""}${k < 24 ? " play" : ""}" x="${40 + k * 10.6}" y="${f(220 - hgt / 2)}" width="7" height="${f(hgt)}" rx="2"/>`; }).join("");
  const listen = P(3, `${text(40, 120, "Part 2 · audio", { cls: "lbl sm" })}${bars}<line class="playhead" x1="${40 + 24 * 10.6}" x2="${40 + 24 * 10.6}" y1="180" y2="262"/>
${pill(40 + 24 * 10.6, 290, "no progress for 8 s → nudge 1 of 3", { cls: "pill hot" })}${text(40, 340, "buffered before Start · never reloaded mid-exam", { cls: "tiny dim" })}`);
  const essay = range(0, 7).map((k) => `<rect class="txt" x="44" y="${132 + k * 22}" width="${[380, 400, 360, 410, 390, 300, 400, 250][k]}" height="8" rx="4"/>`).join("");
  const write = P(4, `${box(30, 110, 440, 210, { cls: "card", rx: 10 })}${essay}${text(44, 306, "Words: 312", { cls: "lbl sm" })}
${box(500, 120, 190, 74, { tone: TONES.red, rx: 10 })}${text(514, 144, "autosave: 41 words", { cls: "lbl sm" })}${text(514, 166, "41 ≤ 35% of 312", { cls: "tiny" })}${text(514, 182, "→ rejected", { cls: "tiny strong" })}
${box(500, 214, 190, 54, { tone: TONES.green, rx: 10 })}${text(514, 246, "kept: 312 words", { cls: "lbl sm" })}`);
  const timeup = P(5, `${text(W / 2, 170, "00:00", { cls: "huge alertc", anchor: "middle" })}${pill(W / 2, 214, "time's up → submitQuiz()", { cls: "pill hot" })}
${checkRow(230, 260, "submitted · no blind redirect")}${checkRow(230, 290, "failed or > 20 s? retry, keep the page")}<g class="strike">${text(W / 2, 340, "popup → redirect in 3 s", { cls: "tiny dim", anchor: "middle" })}</g>`);
  const result = P(6, `${["Listening", "Reading"].map((t, j) => `${box(150 + j * 220, 126, 200, 124, { tone: j ? TONES.blue : TONES.orange, rx: 12 })}${text(250 + j * 220, 156, t, { cls: "lbl sm", anchor: "middle" })}${text(250 + j * 220, 222, j ? "6.5" : "7.0", { cls: "huge", anchor: "middle" })}`).join("")}
${text(W / 2, 280, "marked the moment the result page opens", { cls: "tiny dim", anchor: "middle" })}${example(150, 320)}`);
  return svg(lesson.title, frame + sso + gate + vendor + listen + write + timeup + result, { cls: "exam" });
}

// ---------- Mock results: the band ladder and the result card ----------
export function ladder(lesson) {
  const table = [[0, 2], [4, 2.5], [6, 3], [8, 3.5], [10, 4], [13, 4.5], [16, 5], [18, 5.5], [23, 6], [26, 6.5], [30, 7], [32, 7.5], [35, 8], [37, 8.5], [39, 9]];
  const X0 = 50, X1 = 330, Y0 = 40, Y1 = 300;
  const px = (r) => X0 + ((X1 - X0) * r) / 40, py = (b) => Y1 - ((Y1 - Y0) * (b - 2)) / 7;
  const d = table.map(([r, b], k) => `${k ? `H${f(px(r))} V${f(py(b))}` : `M${f(px(r))} ${f(py(b))}`}`).join(" ") + ` H${f(px(40))}`;
  const chartSvg = `${[2, 5, 7, 9].map((b) => `<line class="grid" x1="${X0}" x2="${X1}" y1="${f(py(b))}" y2="${f(py(b))}"/>${text(X0 - 8, py(b) + 4, b.toFixed(1), { cls: "tiny dim", anchor: "end" })}`).join("")}
${[0, 10, 20, 30, 40].map((r) => text(px(r), Y1 + 18, String(r), { cls: "tiny dim", anchor: "middle" })).join("")}${text((X0 + X1) / 2, Y1 + 38, "correct answers (of 40) → band", { cls: "tiny dim", anchor: "middle" })}
<path class="ladder" d="${d}"/><g${at([0, 4])}><line class="guide" x1="${f(px(30))}" x2="${f(px(30))}" y1="${Y1}" y2="${f(py(7))}"/><line class="guide" x1="${X0}" x2="${f(px(30))}" y1="${f(py(7))}" y2="${f(py(7))}"/><circle class="hit" cx="${f(px(30))}" cy="${f(py(7))}" r="7"/></g>`;
  const P = (s, inner) => `<g${at(s)}>${inner}</g>`;
  const R = 372;
  const chip = (x, y, k, v, tone) => `<g style="--tone:${tone}">${box(x, y, 72, 62, { tone, rx: 10 })}${text(x + 36, y + 22, k, { cls: "tiny", anchor: "middle" })}${text(x + 36, y + 50, v, { cls: "lbl big", anchor: "middle" })}</g>`;
  const four = (y) => [["Listening", "7.0", TONES.orange], ["Reading", "6.5", TONES.blue], ["Writing", "7.0", TONES.purple], ["Speaking", "6.0", TONES.pink]].map(([k, v, t], j) => chip(R + j * 82, y, k, v, t)).join("");
  const panels = [
    P(0, `${box(R, 40, 330, 120, { cls: "panel" })}${text(R + 16, 72, "30 correct → band 7.0", { cls: "lbl" })}${text(R + 16, 100, "vendor table first, this ladder as fallback", { cls: "tiny dim" })}${text(R + 16, 128, "rebuilt after 2,069 of 10,652 attempts", { cls: "tiny" })}${text(R + 16, 146, "disagreed with the result page", { cls: "tiny" })}`),
    P(1, `<g class="cons">${box(R, 40, 330, 150, { cls: "console", rx: 10 })}${text(R + 14, 64, "results table · one row per sitting", { cls: "code sm dim" })}${lines(R + 14, 92, ["sitting   L    R    W    S", "#48213    7.0  6.5  —    —", "snapshot: student + test ✓", "survives a deleted test ✓"], { cls: "code sm", gap: 22 })}</g>`),
    P(2, `${box(R + 60, 30, 210, 270, { cls: "panel" })}${icon("file", R + 86, 56, 20, TONES.orange)}${text(R + 104, 61, "writing-script.pdf", { cls: "tiny strong" })}${range(0, 8).map((k) => `<rect class="txt sel" x="${R + 80}" y="${90 + k * 20}" width="${[170, 160, 172, 150, 168, 120, 166, 140, 100][k]}" height="8" rx="4"/>`).join("")}${pill(R + 165, 316, "essay as selectable text", { cls: "pill ok" })}`),
    P(3, `${box(R, 40, 330, 210, { cls: "panel" })}${text(R + 16, 70, "Task 1 · 4 criteria", { cls: "tiny dim" })}${text(R + 16, 94, "6.5", { cls: "lbl big" })}${text(R + 176, 70, "Task 2 · counts double", { cls: "tiny dim" })}${text(R + 176, 94, "7.0", { cls: "lbl big" })}
${text(R + 16, 144, "(6.5 + 2 × 7.0) / 3 = 6.83", { cls: "code" })}${pill(R + 165, 190, "Writing 7.0 (nearest 0.5)", { cls: "pill ok" })}`),
    P(4, `${four(50)}${text(R, 150, "(7.0 + 6.5 + 7.0 + 6.0) / 4 = 6.625", { cls: "code" })}${pill(R + 165, 196, "overall 6.5", { cls: "pill big" })}${text(R, 240, "no overall until all four exist", { cls: "tiny dim" })}`),
    P(5, `${box(R, 30, 330, 300, { cls: "panel" })}${text(R + 16, 56, "Test Report Form · mock", { cls: "lbl sm" })}${four(74)}${text(R + 16, 168, "Overall band", { cls: "tiny dim" })}${text(R + 16, 226, "6.5", { cls: "huge" })}${text(R + 16, 262, "?mtr_result=48213&t=hmac…", { cls: "code sm" })}${text(R + 16, 284, "shareable, not guessable", { cls: "tiny dim" })}`),
    P(6, `${box(R, 40, 150, 120, { tone: TONES.teal })}${icon("mail", R + 75, 80, 28, TONES.teal)}${text(R + 75, 128, "email · HTML + text", { cls: "tiny", anchor: "middle" })}
${box(R + 180, 40, 150, 180, { cls: "screen", rx: 16 })}${box(R + 192, 80, 126, 70, { cls: "bubble", rx: 10 })}${text(R + 202, 104, "Mock result", { cls: "tiny" })}${text(R + 202, 122, "Overall 6.5", { cls: "tiny strong" })}${text(R + 202, 140, "1 SMS segment", { cls: "tiny dim" })}
${pill(R + 165, 260, "preview → confirm → up to 200", { cls: "pill ok" })}`),
  ];
  return svg(lesson.title, chartSvg + panels.join("") + example(R, 380), { cls: "ladder" });
}

// ---------- bKash checkout: the student's phone, the server's receipt roll, and the access pass ----------
export function checkout(lesson) {
  const P = (s, inner) => `<g${at(s)}>${inner}</g>`;
  const cx = 119; // middle of the phone screen
  const btn = (y, label, cls = "co-btn") => `<rect class="${cls}" x="44" y="${y}" width="150" height="34" rx="9"/>${text(cx, y + 22, label, { cls: "lbl sm co-btn-t", anchor: "middle" })}`;
  const field = (y, label, value) => `${text(46, y, label, { cls: "tiny dim" })}${box(44, y + 6, 150, 30, { cls: "card", rx: 7 })}${text(54, y + 26, value, { cls: "code" })}`;

  // The phone: one screen per step.
  const plans = [["1 course", "30 days"], ["3 courses", "90 days"], ["All courses", "180 days"]];
  const screens = [
    P(0, `${text(46, 74, "Choose a plan", { cls: "lbl" })}
${plans.map(([a, b], j) => `${box(44, 88 + j * 50, 150, 42, { rx: 9, cls: "card", tone: j === 1 ? TONES.blue : undefined })}${text(56, 106 + j * 50, a, { cls: "lbl sm" })}${text(56, 122 + j * 50, b, { cls: "tiny dim" })}${j === 1 ? `<circle class="co-dot" cx="180" cy="${109 + j * 50}" r="5"/>` : ""}`).join("")}
${text(46, 266, "Pay with", { cls: "tiny dim" })}${["bKash", "Nagad", "Bank"].map((g, j) => `${box(44 + j * 51, 274, 46, 24, { rx: 12, cls: j ? "card" : "co-bk" })}${text(67 + j * 51, 290, g, { cls: `tiny${j ? "" : " co-bk-t"}`, anchor: "middle" })}`).join("")}
${btn(318, "Continue")}`),
    P(1, `<circle class="co-spin" cx="${cx}" cy="170" r="22"/>${text(cx, 222, "Opening bKash…", { cls: "lbl sm", anchor: "middle" })}${text(cx, 242, "a second or two", { cls: "tiny dim", anchor: "middle" })}`),
    P(2, `<rect class="co-bk" x="36" y="50" width="166" height="44"/>${text(cx, 78, "bKash", { cls: "lbl co-bk-t", anchor: "middle" })}
${text(46, 120, "Merchant", { cls: "tiny dim" })}${text(46, 138, "ieltsbd.co", { cls: "lbl sm" })}
${text(46, 166, "Amount", { cls: "tiny dim" })}${text(46, 186, "BDT 2,500", { cls: "lbl" })}${text(192, 186, "example", { cls: "tiny dim", anchor: "end" })}
${text(46, 216, "Wallet PIN", { cls: "tiny dim" })}${range(0, 4).map((k) => `<circle class="co-pin" cx="${58 + k * 22}" cy="236" r="6"/>`).join("")}
${btn(318, "Confirm", "co-btn co-bk")}`),
    P(3, `<circle class="co-ok" cx="${cx}" cy="140" r="30"/><path class="co-okmark" d="M${cx - 13} 140 l9 9 18 -19"/>
${text(cx, 200, "Payment successful", { cls: "lbl sm", anchor: "middle" })}${text(cx, 222, "TrxID 9F4K2LQ7", { cls: "code", anchor: "middle" })}
${icon("mail", 62, 266, 16, TONES.blue)}${text(76, 271, "receipt emailed", { cls: "tiny" })}`),
    P(4, `${text(46, 74, "My subscriptions", { cls: "lbl" })}
${["Listening", "Reading", "Writing"].map((c, j) => `${box(44, 88 + j * 48, 150, 40, { rx: 9, cls: "card" })}${text(56, 106 + j * 48, c, { cls: "lbl sm" })}${text(56, 121 + j * 48, "valid · 90 days", { cls: "tiny ok" })}`).join("")}
${btn(318, "Start lesson 1")}`),
    P(5, `${text(46, 74, "Nagad / bank", { cls: "lbl" })}${field(98, "Transaction ID", "8H2KQ1ZT")}${field(156, "Proof", "receipt.jpg")}
${box(44, 222, 150, 30, { rx: 15, cls: "co-pending" })}${text(cx, 242, "pending review", { cls: "tiny strong", anchor: "middle" })}`),
    P(6, `${box(44, 60, 150, 92, { cls: "card", rx: 9 })}${icon("play", cx, 106, 30, TONES.orange)}${text(46, 176, "Lesson 1 · Foundation", { cls: "tiny strong" })}
<rect class="co-track" x="44" y="190" width="150" height="5" rx="2.5"/><rect class="co-played" x="44" y="190" width="40" height="5" rx="2.5"/>
${checkRow(56, 236, "access valid")}`),
  ];
  const phone = `${box(24, 14, 190, 372, { cls: "screen", rx: 24 })}<rect class="co-notch" x="${cx - 24}" y="24" width="48" height="8" rx="4"/>${screens.join("")}`;

  // The server, its bKash token, and a receipt roll that prints a line per call.
  const server = `<g class="node"${act([0, 3, 4, 5])} style="--tone:${TONES.blue}">${box(254, 20, 212, 52, { tone: TONES.blue })}${icon("server", 276, 46, 18, TONES.blue)}${text(294, 44, "ieltsbd.co", { cls: "lbl" })}${text(294, 60, "PHP · CodeIgniter", { cls: "sub" })}</g>`;
  const token = `<g${act(1)}>${box(254, 86, 212, 112, { cls: "panel", rx: 10 })}${icon("key", 274, 108, 16, TONES.yellow)}${text(290, 113, "bKash id_token", { cls: "lbl sm" })}
${[["valid", "reuse it"], ["expired", "refresh it"], ["missing", "new grant"]].map(([a, b], j) => `${text(270, 140 + j * 22, a, { cls: "code dim" })}${text(340, 140 + j * 22, "→ " + b, { cls: "code" })}`).join("")}</g>`;
  const roll = [[2, "create  sale · BDT"], [3, "execute paymentID"], [3, "status  0000 · paid"], [4, "enrol   +90 days"], [5, "manual  approved"], [6, "check   valid ✓"]];
  const receipt = `<path class="co-paper" d="M254 212 H466 V376 l-10 8 -10 -8 -10 8 -10 -8 -10 8 -10 -8 -10 8 -10 -8 -10 8 -10 -8 -10 8 -10 -8 -10 8 -10 -8 -10 8 -10 -8 -10 8 -10 -8 -10 8 -10 -8 -12 8 Z"/>
${text(268, 234, "server log", { cls: "tiny dim" })}<line class="co-tear" x1="266" x2="454" y1="242" y2="242"/>
${roll.map(([s, t], k) => `<g${from(s)}><g${act(s)}>${text(268, 264 + k * 20, t, { cls: "code" })}</g></g>`).join("")}`;

  // bKash, the admin (manual path) and the access pass on the right.
  const bkash = `<g class="node"${act([1, 2, 3])} style="--tone:${TONES.pink}">${box(500, 20, 200, 52, { tone: TONES.pink })}${icon("globe", 522, 46, 18, TONES.pink)}${text(540, 44, "bKash API", { cls: "lbl" })}${text(540, 60, "tokenized checkout", { cls: "sub" })}</g>`;
  const admin = `<g${from(5)}>${node(500, 110, 200, 52, "Admin", { icon: "user", tone: TONES.orange, sub: "checks the proof" })}${arrow(600, 164, 600, 210, { lit: 5 })}</g>`;
  const pass = `${box(500, 212, 200, 172, { cls: "panel", rx: 12 })}${icon("lock", 522, 236, 16, TONES.green)}${text(538, 241, "Access pass", { cls: "lbl sm" })}
<g${from(4)}>${text(516, 270, "3 courses", { cls: "lbl sm" })}${text(516, 302, "today", { cls: "tiny dim" })}${text(684, 302, "expiry", { cls: "tiny dim", anchor: "end" })}
<rect class="co-track" x="516" y="310" width="168" height="10" rx="5"/><rect class="co-fill" x="516" y="310" width="168" height="10" rx="5"/></g>
<g${at(5)}><g class="co-stamp" transform="rotate(-8 600 352)"><rect x="548" y="336" width="104" height="30" rx="5"/>${text(600, 356, "APPROVED", { cls: "lbl sm", anchor: "middle" })}</g></g>
<g${at(6)}>${checkRow(526, 346, "before expiry")}${checkRow(526, 370, "after: locked", false)}</g>
<g${at([0, 1, 2, 3])}>${text(600, 300, "no access yet", { cls: "tiny dim", anchor: "middle" })}</g>`;

  const wires = `${arrow(216, 46, 252, 46, { lit: 0 })}${arrow(468, 40, 498, 40, { lit: [1, 2] })}${arrow(498, 56, 468, 56, { lit: 3 })}
<g${at([1, 2])}>${arrow(216, 170, 252, 150, { lit: [1, 2] })}</g><g${from(4)}>${arrow(468, 300, 498, 300, { lit: [4, 5] })}</g>`;
  return svg(lesson.title, phone + server + token + receipt + bkash + admin + pass + wires, { cls: "checkout" });
}
