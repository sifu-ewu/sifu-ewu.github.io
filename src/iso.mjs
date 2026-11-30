// Isometric scene renderer: turns a list of nodes on a floor grid, the links between them and a list of
// steps into one inline SVG. Every step-dependent part carries data-s="<step indexes>"; site.js shows the
// parts of the current step. Colours come from CSS variables, so the scene follows the light/dark theme.
import { ICONS } from "./icons.mjs";
import { esc } from "./html.mjs";

const COS = Math.cos(Math.PI / 6), SIN = 0.5;
const f = (n) => +n.toFixed(1);
const pts = (list) => list.map(([x, y]) => `${f(x)},${f(y)}`).join(" ");
const textW = (s, px = 7.3) => [...s].length * px; // monospace label width at 12px

// Grid route between two nodes: straight when they share an axis, otherwise an elbow halfway along gx.
function gridRoute(a, b) {
  if (a.gx === b.gx || a.gy === b.gy) return [[a.gx, a.gy], [b.gx, b.gy]];
  const m = (a.gx + b.gx) / 2;
  return [[a.gx, a.gy], [m, a.gy], [m, b.gy], [b.gx, b.gy]];
}

/**
 * @param nodes   { id: { gx, gy, label, icon, tone } }
 * @param edges   [[fromId, toId], ...] drawn as quiet floor lines
 * @param steps   [{ routes: [[id, id, ...]], focus?: [id], pill?: [id, text, "above"?] }]
 */
export function isoScene({ label, nodes, edges, steps = [], unit = 56, tile = 1.8, depth = 16 }) {
  const iso = (gx, gy) => [(gx - gy) * COS * unit, (gx + gy) * SIN * unit];
  const hw = tile * COS * unit, hh = tile * SIN * unit;
  const ids = Object.keys(nodes);
  const at = (id) => iso(nodes[id].gx, nodes[id].gy);
  const chainPoints = (chain) => chain.slice(1).flatMap((id, j) => gridRoute(nodes[chain[j]], nodes[id]).slice(j ? 1 : 0)).map(([x, y]) => iso(x, y));
  const d = (chain) => chainPoints(chain).map(([x, y], j) => `${j ? "L" : "M"}${f(x)} ${f(y)}`).join(" ");

  // Which steps each node and each route take part in.
  const nodeSteps = Object.fromEntries(ids.map((id) => [id, []]));
  const routeSteps = new Map();
  steps.forEach((s, i) => {
    for (const r of s.routes) {
      const key = r.join(">");
      routeSteps.set(key, [...(routeSteps.get(key) || []), i]);
      r.forEach((id) => nodeSteps[id].includes(i) || nodeSteps[id].push(i));
    }
    (s.focus || []).forEach((id) => nodeSteps[id].includes(i) || nodeSteps[id].push(i));
  });

  // Floor plate under everything, one grid unit wider than the nodes.
  const gxs = ids.map((id) => nodes[id].gx), gys = ids.map((id) => nodes[id].gy);
  const m = tile / 2 + 0.55;
  const [x0, x1, y0, y1] = [Math.min(...gxs) - m, Math.max(...gxs) + m, Math.min(...gys) - m, Math.max(...gys) + m];
  const N = iso(x0, y0), E = iso(x1, y0), S = iso(x1, y1), W = iso(x0, y1);
  const down = ([x, y], k = 12) => [x, y + k];
  const plate = `<g class="plate"><polygon class="plate-l" points="${pts([W, S, down(S), down(W)])}"/><polygon class="plate-r" points="${pts([S, E, down(E), down(S)])}"/><polygon class="plate-top" points="${pts([N, E, S, W])}"/></g>`;

  const tileSvg = (id) => {
    const n = nodes[id];
    const [cx, fy] = at(id), cy = fy - depth;
    const tN = [cx, cy - hh], tE = [cx + hw, cy], tS = [cx, cy + hh], tW = [cx - hw, cy];
    const k = (unit * tile * 0.42) / 24;
    const matrix = [COS * k, SIN * k, -COS * k, SIN * k, cx, cy].map((v) => +v.toFixed(3)).join(" ");
    const a = nodeSteps[id];
    return `<g class="tile" data-node="${id}"${a.length ? ` data-a="${a.join(" ")}"` : ""} style="--tone:${n.tone}">
<polygon class="side-l" points="${pts([tW, tS, down(tS, depth), down(tW, depth)])}"/>
<polygon class="side-r" points="${pts([tS, tE, down(tE, depth), down(tS, depth)])}"/>
<polygon class="top" points="${pts([tN, tE, tS, tW])}"/>
<g transform="matrix(${matrix})"><g transform="translate(-12 -12)" class="glyph">${ICONS[n.icon]}</g></g>
</g>`;
  };

  const glow = (id) => {
    const [cx, fy] = at(id), cy = fy - depth, a = nodeSteps[id];
    if (!a.length) return "";
    return `<polygon class="glow" data-s="${a.join(" ")}" points="${pts([[cx, cy - hh - 5], [cx + hw + 9, cy], [cx, cy + hh + 5], [cx - hw - 9, cy]])}"/>`;
  };

  const labelY = (id) => at(id)[1] - depth - hh - 34;
  const nameTag = (id) => {
    const [cx] = at(id), y = labelY(id), w = textW(nodes[id].label) + 22;
    return `<g class="name"><rect x="${f(cx - w / 2)}" y="${f(y)}" width="${f(w)}" height="24" rx="12"/><text x="${f(cx)}" y="${f(y + 16)}" text-anchor="middle">${esc(nodes[id].label)}</text></g>`;
  };

  // Metric pills sit under the tile, or above its name tag when the third item is "above".
  const pillY = ([id, , side]) => (side === "above" ? labelY(id) - 30 : at(id)[1] + hh + 12);
  const pill = (s, i) => {
    if (!s.pill) return "";
    const [id, text] = s.pill, [cx] = at(id), y = pillY(s.pill), w = textW(text) + 34;
    return `<g class="pill" data-s="${i}"><rect x="${f(cx - w / 2)}" y="${f(y)}" width="${f(w)}" height="24" rx="12"/><circle cx="${f(cx - w / 2 + 14)}" cy="${f(y + 12)}" r="3.5"/><text x="${f(cx - w / 2 + 24)}" y="${f(y + 16)}">${esc(text)}</text></g>`;
  };

  // Fit the view box around the plate, the name tags and the pills.
  const xs = [W[0], E[0], ...ids.flatMap((id) => [at(id)[0] - textW(nodes[id].label) / 2 - 12, at(id)[0] + textW(nodes[id].label) / 2 + 12]),
    ...steps.filter((s) => s.pill).flatMap((s) => [at(s.pill[0])[0] - (textW(s.pill[1]) + 34) / 2, at(s.pill[0])[0] + (textW(s.pill[1]) + 34) / 2])];
  const ys = [N[1], down(S)[1], ...ids.map(labelY), ...steps.filter((s) => s.pill).flatMap((s) => [pillY(s.pill), pillY(s.pill) + 24])];
  const pad = 14, vx = Math.min(...xs) - pad, vy = Math.min(...ys) - pad;
  const vw = Math.max(...xs) - vx + pad, vh = Math.max(...ys) - vy + pad;

  // Paint order: plate, floor lines, lit routes, packets, tiles back to front, glows, name tags, pills.
  const order = [...ids].sort((p, q) => nodes[p].gx + nodes[p].gy - (nodes[q].gx + nodes[q].gy));
  return `<svg class="iso" viewBox="${f(vx)} ${f(vy)} ${f(vw)} ${f(vh)}" width="${Math.round(vw)}" height="${Math.round(vh)}" role="img" aria-label="${esc(label)}">
${plate}
<g class="edges">${edges.map((e) => `<path d="${d(e)}"/>`).join("")}</g>
<g class="routes">${[...routeSteps].map(([key, s]) => `<path class="lit" data-s="${s.join(" ")}" d="${d(key.split(">"))}"/>`).join("")}</g>
<g class="packets"></g>
${order.map(tileSvg).join("\n")}
${order.map(glow).join("")}
${order.map(nameTag).join("")}
${steps.map(pill).join("")}
</svg>`;
}
