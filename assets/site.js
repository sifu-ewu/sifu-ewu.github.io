// Progressive enhancement: without this script every lesson is a readable document with all steps listed.
// With it, a lesson shows one step at a time and its scene follows along. Scene markup conventions
// (see src/scenes/kit.mjs): data-s = shown on those steps, data-from = shown from that step on,
// data-a = highlighted on those steps.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Shared by the canvases below. Computed colours arrive as rgb(0–255) or, from color-mix(), as color(srgb 0–1).
  const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map((v) => (c.startsWith("color(") ? v * 255 : +v));
  const css = (c, a = 1) => `rgba(${c.map(Math.round)},${a})`;
  // Seeded randomness, so the same picture shows on every visit and every resize.
  const prng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), seed | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  // Theme toggle (the saved choice is applied by an inline script in <head> before paint).
  document.querySelector(".theme-btn")?.addEventListener("click", () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  });

  document.querySelectorAll("[data-stepper]").forEach(stepper);
  document.querySelectorAll(".footer-mark").forEach(footerSky);
  document.querySelectorAll(".page-lattice").forEach(lattice);

  // Arriving with a #section link (e.g. "Back to the tour"): glide down to it instead of landing there.
  const target = !/^#step-/.test(location.hash) && location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target && !reduced) addEventListener("load", () => { scrollTo({ top: 0, behavior: "instant" }); setTimeout(() => target.scrollIntoView({ behavior: "smooth" }), 250); }, { once: true });

  // [data-reveal] blocks get .in once they scroll into view (CSS does the animating).
  const io = "IntersectionObserver" in window && new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" }); // any part in view counts, so tall blocks on phones still reveal
  document.querySelectorAll("[data-reveal]").forEach((el) => (io ? io.observe(el) : el.classList.add("in")));
  document.documentElement.classList.add("reveal-ready"); // hiding before reveal starts only now, so a failed script never hides content

  // The home page background: a slow geometric lattice. Points drift in loose clusters; a Delaunay triangulation
  // joins them and only short edges are drawn, so the mesh breaks into islands. It lives in the side margins and
  // fades out before the content column (.wrap, 1180px), so nothing sits behind text. Near the pointer the points are
  // pushed aside and light up in the accent colour, and a click sends a pulse out through the lattice. Colours
  // come from CSS on the canvas (color = lines and points, border-top-color = accent), so it follows the theme.
  function lattice(canvas) {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const root = document.documentElement, LINK = 170, PUSH = 150, PULSE_MS = 1600, CONTENT = 1180;
    let w = 0, h = 0, dpr = 1, band = 0, laidW = 0, pts = [], line, accent, px = -1e5, py = -1e5, pulse = { x: 0, y: 0, t: -1e9 };
    const colours = () => { const cs = getComputedStyle(canvas); line = rgb(cs.color); accent = rgb(cs.borderTopColor); };
    const mix = (k) => line.map((c, i) => c + (accent[i] - c) * k);
    // How much of the lattice shows at x: all of it in the margin, none from just inside the content column.
    const side = (x) => Math.max(0, Math.min(1, (band + 30 - Math.min(x, w - x)) / 90));
    const point = (x, y, r) => ({ hx: x, hy: y, x, y, ox: 0, oy: 0, ph: r() * 6.2832, sp: 0.15 + r() * 0.3, e: 0 });

    function layout() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      if (!w) return;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      if (w !== laidW) { // new points only when the width changes, so a phone's address bar sliding doesn't reshuffle them
        laidW = w;
        band = Math.max(w < 700 ? 30 : 110, (w - CONTENT) / 2 + 20); // the margin, up to where the text starts
        const r = prng(5), clusters = Math.max(4, Math.round((2 * band * h) / 45000));
        const edgeX = (c) => (c % 2 ? w - r() * band * 0.8 : r() * band * 0.8); // alternate left and right
        const add = (x, y) => { if (side(x) > 0) pts.push(point(x, y, r)); };
        pts = [];
        for (let c = 0; c < clusters; c++) {
          const cx = edgeX(c), cy = r() * h, spread = 50 + r() * 70;
          for (let i = 0, n = 6 + Math.floor(r() * 8); i < n; i++) { const a = r() * 6.2832, d = spread * Math.sqrt(r()); add(cx + Math.cos(a) * d, cy + Math.sin(a) * d); }
        }
        for (let i = 0; i < clusters * 2; i++) add(edgeX(i), r() * h); // strays: lone dots
      }
      draw(performance.now());
    }

    // Bowyer–Watson: add the points one by one, replacing every triangle whose circumcircle holds the new point.
    function triangulate(P) {
      const n = P.length, big = (w + h) * 10, V = [...P, { x: -big, y: -big }, { x: w / 2, y: big }, { x: w + big, y: -big }];
      const tri = (a, b, c) => {
        const A = V[a], B = V[b], C = V[c], d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y)) || 1e-9;
        const a2 = A.x * A.x + A.y * A.y, b2 = B.x * B.x + B.y * B.y, c2 = C.x * C.x + C.y * C.y;
        const x = (a2 * (B.y - C.y) + b2 * (C.y - A.y) + c2 * (A.y - B.y)) / d, y = (a2 * (C.x - B.x) + b2 * (A.x - C.x) + c2 * (B.x - A.x)) / d;
        return { v: [a, b, c], x, y, r2: (A.x - x) ** 2 + (A.y - y) ** 2 };
      };
      let tris = [tri(n, n + 1, n + 2)];
      for (let i = 0; i < n; i++) {
        const p = V[i], edges = new Map(), keep = [];
        for (const t of tris) {
          if ((p.x - t.x) ** 2 + (p.y - t.y) ** 2 >= t.r2) { keep.push(t); continue; }
          for (const [a, b] of [[t.v[0], t.v[1]], [t.v[1], t.v[2]], [t.v[2], t.v[0]]]) { const k = a < b ? a * 4096 + b : b * 4096 + a; edges.set(k, edges.has(k) ? null : [a, b]); }
        }
        for (const e of edges.values()) if (e) keep.push(tri(e[0], e[1], i)); // the hole's outline, fanned to the new point
        tris = keep;
      }
      return tris.filter((t) => t.v.every((k) => k < n)).map((t) => t.v);
    }

    function draw(now) {
      if (!w) return;
      const t = now / 1000, age = now - pulse.t, R = age * 0.7, drift = reduced ? 0 : 7;
      for (const p of pts) {
        // Drift around home; pushed aside near the pointer (eased, so it springs back); energy from the pointer or the pulse.
        const dx = p.hx - px, dy = p.hy - py, d = Math.hypot(dx, dy) + 0.001, k = reduced ? 0 : Math.max(0, 1 - d / PUSH) ** 2;
        p.ox += ((dx / d) * k * 36 - p.ox) * 0.12; p.oy += ((dy / d) * k * 36 - p.oy) * 0.12;
        p.x = p.hx + Math.sin(t * p.sp + p.ph) * drift + p.ox; p.y = p.hy + Math.cos(t * p.sp * 0.8 + p.ph) * drift + p.oy;
        const band = age < PULSE_MS ? Math.max(0, 1 - Math.abs(Math.hypot(p.hx - pulse.x, p.hy - pulse.y) - R) / 70) * (1 - age / PULSE_MS) : 0;
        p.e = Math.min(1, p.e + (Math.max(k * 1.6, band) - p.e) * 0.15);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;
      const drawn = new Set(), far = (A, B) => Math.hypot(A.x - B.x, A.y - B.y) > LINK;
      for (const [a, b, c] of triangulate(pts)) {
        const A = pts[a], B = pts[b], C = pts[c];
        if (far(A, B) || far(B, C) || far(C, A)) continue; // long edges hidden: the mesh falls apart into islands
        const e = (A.e + B.e + C.e) / 3, s = side((A.x + B.x + C.x) / 3);
        if (!s) continue;
        ctx.fillStyle = css(mix(e), (0.035 + 0.12 * e) * s);
        ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.lineTo(C.x, C.y); ctx.closePath(); ctx.fill();
        for (const [i, j] of [[a, b], [b, c], [c, a]]) {
          const key = i < j ? i * 4096 + j : j * 4096 + i;
          if (drawn.has(key)) continue;
          drawn.add(key);
          const P = pts[i], Q = pts[j], ee = (P.e + Q.e) / 2;
          ctx.strokeStyle = css(mix(ee), (0.14 + 0.4 * ee) * side((P.x + Q.x) / 2));
          ctx.beginPath(); ctx.moveTo(P.x, P.y); ctx.lineTo(Q.x, Q.y); ctx.stroke();
        }
      }
      for (const p of pts) {
        const s = side(p.x);
        if (!s) continue;
        ctx.fillStyle = css(mix(p.e), (0.4 + 0.6 * p.e) * s);
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.8 + p.e * 1.4, 0, 6.2832); ctx.fill();
        if (p.e > 0.25) { ctx.strokeStyle = css(accent, (p.e - 0.25) * 0.6 * s); ctx.beginPath(); ctx.arc(p.x, p.y, 6 + p.e * 3, 0, 6.2832); ctx.stroke(); }
      }
    }

    colours();
    let lastSize = "";
    new ResizeObserver(() => { const s = `${canvas.clientWidth}x${canvas.clientHeight}`; if (s !== lastSize) { lastSize = s; layout(); } }).observe(canvas);
    const recolour = () => { colours(); draw(performance.now()); };
    new MutationObserver(recolour).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", recolour);
    if (reduced) return; // a still lattice
    addEventListener("pointermove", (e) => { px = e.clientX; py = e.clientY; }, { passive: true });
    document.addEventListener("pointerleave", () => { px = py = -1e5; });
    addEventListener("pointerdown", (e) => { if (!e.target.closest("a,button,input,textarea,select")) pulse = { x: e.clientX, y: e.clientY, t: performance.now() }; });
    // About 30 frames a second; skipped while the full-screen hero still covers the page.
    let last = 0;
    const loop = (now) => { requestAnimationFrame(loop); if (now - last >= 33 && !(root.classList.contains("fold") && scrollY < 2)) { last = now; draw(now); } };
    requestAnimationFrame(loop);
  }

  // The footer sky: a pixel night sky (halftone haze, grid-snapped stars, cross-shaped sparkles) with the
  // nickname printed in halftone dots along the bottom edge. Each word dot is sized by how much of the letter
  // covers its cell, so the type keeps its edges. Word dots spring away from the pointer and warm while
  // displaced; a click drops a new sparkle and sends a ring through the word. Colours come from the theme on
  // .footer-mark (color = dots at rest, border-top-color = warm, outline-color = stars), so the sky follows the
  // light/dark switch. Without this script the footer is plain and the word shows as text.
  function footerSky(mark) {
    const foot = mark.closest("footer"), canvas = foot.querySelector(".footer-sky"), ctx = canvas && canvas.getContext("2d");
    if (!ctx) return;
    const word = mark.dataset.word, CROP = 0.3, RING_MS = 900, MAX_SIZE = 420, PX = 2, MAX_USER_SPARKS = 8;
    let w = 0, h = 0, dpr = 1, gap = 7, n = 0, dots = new Float32Array(0), rest, warm, star;
    let px = -1e5, py = -1e5, ring = { x: 0, y: 0, t: -1 }, raf = 0, seen = true, sky = null, sparks = [];
    const colours = () => { const cs = getComputedStyle(mark); rest = rgb(cs.color); warm = rgb(cs.borderTopColor); star = rgb(cs.outlineColor); };
    const hash = (x, y) => { const v = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return v - Math.floor(v); };
    const noise = (x, y) => {
      const ix = Math.floor(x), iy = Math.floor(y), fx = x - ix, fy = y - iy, ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
      const a = hash(ix, iy), b = hash(ix + 1, iy), c = hash(ix, iy + 1), d = hash(ix + 1, iy + 1);
      return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
    };
    const fbm = (x, y) => noise(x, y) * 0.5 + noise(x * 2.1 + 5, y * 2.1) * 0.3 + noise(x * 4.3, y * 4.3 + 9) * 0.2;

    function layout() {
      const width = Math.round(foot.getBoundingClientRect().width);
      if (!width) return;
      const font = getComputedStyle(mark).fontFamily, m = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      m.font = `700 100px ${font}`;
      // A signature, not a billboard: about 60% of the width on wide screens (capped), nearly full width on phones.
      const size = Math.min(MAX_SIZE, (100 * width * (width < 640 ? 0.9 : 0.6)) / m.measureText(word).width);
      m.font = `700 ${size}px ${font}`;
      const t = m.measureText(word), cap = t.actualBoundingBoxAscent || size * 0.72;
      const wordH = Math.round(cap * (1 - CROP) + size * 0.24); // a strip of open sky above the letters
      mark.style.height = `${wordH}px`;
      const top = mark.offsetTop;
      w = width; h = Math.round(foot.getBoundingClientRect().height);
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      m.canvas.width = w; m.canvas.height = wordH; // resizing clears the context state, so set the font again
      m.font = `700 ${size}px ${font}`;
      m.fillText(word, (w - t.width) / 2, wordH + cap * CROP);
      const alpha = m.getImageData(0, 0, w, wordH).data, list = [];
      gap = w < 640 ? 6 : 9;
      for (let y0 = 0; y0 < wordH; y0 += gap) for (let x0 = 0; x0 < w; x0 += gap) {
        let sum = 0; // coverage: average alpha over a 3x3 sample of the cell
        for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
          const x = Math.min(w - 1, Math.floor(x0 + ((sx + 0.5) * gap) / 3)), y = Math.min(wordH - 1, Math.floor(y0 + ((sy + 0.5) * gap) / 3));
          sum += alpha[(y * w + x) * 4 + 3];
        }
        const cov = sum / (9 * 255);
        if (cov < 0.06) continue;
        const hx = x0 + gap / 2, hy = top + y0 + gap / 2;
        list.push(hx, hy, 0, 0, hx, hy, Math.sqrt(cov) * gap * 0.5); // area-true radius keeps the tone even
      }
      dots = new Float32Array(list); n = list.length / 7;
      // A few seeded sparkles (the first is the big one), plus any the visitor has clicked into the sky.
      const r = prng(7), count = Math.round(Math.min(7, Math.max(3, w / 240)));
      const seeded = Array.from({ length: count }, (_, i) => ({
        // Below the copyright row, so no spike crosses the text.
        x: (0.05 + 0.9 * r()) * w, y: top + 12 + 0.55 * r() * (h - top), reach: i === 0 ? 54 : 14 + r() * 24,
        core: i === 0 ? 4 : 2, tint: i % 3 === 1 ? 1 : 0, phase: r() * 6.28, born: -1,
      }));
      sparks = [...seeded, ...sparks.filter((s) => s.user)];
      paintSky();
      mark.classList.add("dotted");
      wake();
    }

    // The still part of the sky, drawn once per layout or theme change and copied into every frame.
    function paintSky() {
      if (!w) return;
      sky = sky || document.createElement("canvas");
      sky.width = canvas.width; sky.height = canvas.height;
      const g = sky.getContext("2d");
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Haze: a wavy band of gas printed as small halftone dots, thinning toward the text row at the top.
      const HG = 6;
      g.fillStyle = css(rest, 0.2);
      for (let y = HG / 2; y < h; y += HG) for (let x = HG / 2; x < w; x += HG) {
        const band = Math.exp(-((y / h - 0.45 - 0.22 * Math.sin((x / w) * 3.1)) ** 2) / 0.06);
        const d = (fbm(x / 150, y / 150) * (0.5 + 0.7 * band) - 0.42) * Math.min(1, y / 80);
        if (d <= 0) continue;
        const rad = Math.min(1, d / 0.3) * HG * 0.42;
        if (rad < 0.45) continue;
        g.beginPath(); g.arc(x, y, rad, 0, 6.2832); g.fill();
      }
      // Stars: square pixels on a 2px grid, some doubled, a few in the accent colour.
      const r = prng(11), count = Math.round((w * h) / 1500);
      for (let i = 0; i < count; i++) {
        const x = Math.floor((r() * w) / PX) * PX, y = Math.floor((r() * h) / PX) * PX, big = r() < 0.12;
        g.fillStyle = css(r() < 0.18 ? rest : star, 0.3 + r() * 0.6);
        g.fillRect(x, y, big ? PX * 2 : PX, big ? PX * 2 : PX);
      }
    }

    // A cross-shaped sparkle: needle spikes one CSS pixel wide, a soft glow, and a core snapped to the pixel grid.
    function sparkle(s, now) {
      const grow = s.born < 0 ? 1 : Math.min(1, (now - s.born) / 500);
      const tw = reduced ? 1 : 0.82 + 0.18 * Math.sin(now / 420 + s.phase);
      const reach = s.reach * grow * tw, core = Math.max(PX, Math.round((s.core * grow) / PX) * PX), c = s.tint ? star : rest;
      const x = Math.round(s.x), y = Math.round(s.y);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const gr = ctx.createLinearGradient(x, y, x + dx * reach, y + dy * reach);
        gr.addColorStop(0, css(c, 0.9)); gr.addColorStop(1, css(c, 0));
        ctx.fillStyle = gr;
        if (dx) ctx.fillRect(dx > 0 ? x : x - reach, y, reach, 1); else ctx.fillRect(x, dy > 0 ? y : y - reach, 1, reach);
      }
      const glow = ctx.createRadialGradient(x, y, 0, x, y, core * 3);
      glow.addColorStop(0, css(c, 0.35)); glow.addColorStop(1, css(c, 0));
      ctx.fillStyle = glow; ctx.fillRect(x - core * 3, y - core * 3, core * 6, core * 6);
      ctx.fillStyle = css(c);
      ctx.fillRect(x - core / 2 + 0.5, y - core / 2 + 0.5, core, core);
    }

    function frame(now) {
      raf = 0;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      if (sky) ctx.drawImage(sky, 0, 0);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (const s of sparks) sparkle(s, now);
      const growing = sparks.some((s) => s.born >= 0 && now - s.born < 600);
      const age = ring.t < 0 ? Infinity : now - ring.t, ringR = age * 0.9, push = reduced ? 0 : 70;
      let moving = false;
      for (let i = 0; i < n * 7; i += 7) {
        let x = dots[i], y = dots[i + 1], vx = dots[i + 2], vy = dots[i + 3];
        const hx = dots[i + 4], hy = dots[i + 5];
        if (!reduced) {
          if (age < RING_MS) { // a ring of force spreading out from the click
            const dx = hx - ring.x, dy = hy - ring.y, d = Math.hypot(dx, dy) + 0.001, band = 1 - Math.min(1, Math.abs(d - ringR) / 26);
            if (band > 0) { const f = band * 3.2 * (1 - age / RING_MS); vx += (dx / d) * f; vy += (dy / d) * f; }
          }
          const dx = x - px, dy = y - py, d2 = dx * dx + dy * dy;
          if (d2 < push * push) { const d = Math.sqrt(d2) + 0.001, f = (1 - d / push) * 2.6; vx += (dx / d) * f; vy += (dy / d) * f; }
          vx = (vx + (hx - x) * 0.05) * 0.84; vy = (vy + (hy - y) * 0.05) * 0.84; // spring home, with damping
          x += vx; y += vy;
          if (Math.abs(vx) + Math.abs(vy) > 0.02 || Math.abs(x - hx) + Math.abs(y - hy) > 0.05) moving = true;
          else { x = hx; y = hy; vx = vy = 0; }
          dots[i] = x; dots[i + 1] = y; dots[i + 2] = vx; dots[i + 3] = vy;
        }
        const k = Math.min(1, Math.hypot(x - hx, y - hy) / 28);
        ctx.fillStyle = `rgb(${rest.map((c, j) => Math.round(c + (warm[j] - c) * k))})`;
        ctx.beginPath(); ctx.arc(x, y, dots[i + 6], 0, 6.2832); ctx.fill();
      }
      // Keep going while anything moves or the pointer is over the footer (sparkles twinkle); sleep otherwise.
      if (seen && (moving || growing || age < RING_MS || px > -1e4)) raf = requestAnimationFrame(frame);
    }
    function wake() { if (!raf && seen) raf = requestAnimationFrame(frame); }

    colours();
    layout();
    if (document.fonts) document.fonts.ready.then(layout); // re-set the word once Geist has loaded
    let lastW = w;
    new ResizeObserver(() => { const nw = Math.round(foot.getBoundingClientRect().width); if (nw !== lastW) { lastW = nw; layout(); } }).observe(foot);
    new IntersectionObserver((es) => { seen = es[0].isIntersecting; wake(); }).observe(foot);
    const recolour = () => { colours(); paintSky(); wake(); };
    new MutationObserver(recolour).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", recolour);
    if (reduced) return;
    const local = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    foot.addEventListener("pointermove", (e) => { [px, py] = local(e); wake(); });
    foot.addEventListener("pointerleave", () => { px = py = -1e5; wake(); });
    foot.addEventListener("pointerdown", (e) => {
      if (e.target.closest("a,button")) return; // links keep their clicks
      const [x, y] = local(e), now = performance.now();
      ring = { x, y, t: now };
      sparks.push({ x, y, reach: 18 + Math.random() * 30, core: Math.random() < 0.3 ? 4 : 2, tint: Math.random() < 0.35 ? 1 : 0, phase: Math.random() * 6.28, born: now, user: true });
      const users = sparks.filter((s) => s.user);
      if (users.length > MAX_USER_SPARKS) sparks.splice(sparks.indexOf(users[0]), 1); // the seeded sky stays; the oldest click goes
      wake();
    });
  }

  function stepper(root) {
    const items = [...root.querySelectorAll("[data-step]")];
    const svg = root.querySelector(".scene svg");
    const box = svg?.closest(".scene");
    const shown = [...root.querySelectorAll("[data-s]")], lit = [...root.querySelectorAll("[data-a]")], later = [...root.querySelectorAll("[data-from]")];
    const gotos = [...root.querySelectorAll("[data-goto]")];
    const prev = root.querySelector("[data-prev]"), next = root.querySelector("[data-next]");
    const bar = root.querySelector(".progress i");
    const n = items.length;
    let i = 0, raf = 0;

    svg?.classList.add("stepping");
    if (svg?.classList.contains("flat")) { const b = svg.getBBox(), p = 10; svg.setAttribute("viewBox", `${b.x - p} ${b.y - p} ${b.width + p * 2} ${b.height + p * 2}`); }
    root.classList.add("is-stepping");

    function show(k, { fromUser = false } = {}) {
      i = Math.max(0, Math.min(n - 1, k));
      const has = (el, attr) => el.dataset[attr].split(" ").includes(String(i));
      shown.forEach((el) => el.classList.toggle("on", has(el, "s")));
      later.forEach((el) => el.classList.toggle("on", i >= +el.dataset.from));
      lit.forEach((el) => el.classList.toggle("cur", has(el, "a")));
      items.forEach((el, j) => { el.classList.toggle("active", j === i); el.toggleAttribute("aria-current", j === i); });
      gotos.forEach((el, j) => { el.classList.toggle("active", j === i); el.classList.toggle("done", j < i); });
      if (bar) bar.style.width = `${((i + 1) / n) * 100}%`;
      if (prev) prev.disabled = i === 0;
      // On the last step, Next leads on to the next lesson.
      if (next) next.innerHTML = `${i < n - 1 ? `Next: ${items[i + 1].dataset.short}` : next.dataset.endLabel} <span aria-hidden="true">→</span>`;
      if (fromUser) history.replaceState(null, "", `#step-${i + 1}`);
      packets();
      follow(fromUser);
    }

    // A dot travels along each lit route of the current step.
    function packets() {
      cancelAnimationFrame(raf);
      svg?.querySelectorAll(".packet").forEach((p) => p.remove());
      if (!svg || reduced) return;
      const paths = [...svg.querySelectorAll(".lit.on")].map((p) => ({ p, len: p.getTotalLength() }));
      const dots = paths.map(({ p }) => {
        const c = document.createElementNS("http://www.w3.org/2000/svg", "circle");
        c.setAttribute("r", svg.classList.contains("iso") ? "6" : "5");
        c.setAttribute("class", "packet");
        (svg.querySelector(".packets") || p.parentNode).append(c);
        return c;
      });
      const t0 = performance.now();
      const tick = (t) => {
        const k = ((t - t0) / 1800) % 1;
        paths.forEach(({ p, len }, j) => { const pt = p.getPointAtLength(len * k); dots[j].setAttribute("cx", pt.x); dots[j].setAttribute("cy", pt.y); });
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    }

    // On narrow screens a wide scene scrolls sideways: bring the current step's highlighted parts into view.
    function follow(smooth) {
      if (!box || box.scrollWidth <= box.clientWidth) return;
      const xs = [...svg.querySelectorAll(".cur, .on")].map((el) => { const r = el.getBoundingClientRect(); return r.left + r.width / 2; }).filter((x) => x);
      if (!xs.length) return;
      const b = box.getBoundingClientRect();
      box.scrollBy({ left: (Math.min(...xs) + Math.max(...xs)) / 2 - (b.left + b.width / 2), behavior: smooth && !reduced ? "smooth" : "auto" });
    }

    prev?.addEventListener("click", () => show(i - 1, { fromUser: true }));
    next?.addEventListener("click", () => (i < n - 1 ? show(i + 1, { fromUser: true }) : location.assign(next.dataset.endHref)));
    gotos.forEach((el) => el.addEventListener("click", (e) => { e.preventDefault(); show(+el.dataset.goto, { fromUser: true }); }));

    if ("keys" in root.dataset) document.addEventListener("keydown", (e) => {
      if (e.target.closest("input, textarea, select, [role=tab]") || e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight") show(i + 1, { fromUser: true });
      if (e.key === "ArrowLeft") show(i - 1, { fromUser: true });
    });

    const fromHash = /^#step-(\d+)$/.exec(location.hash);
    show(fromHash ? +fromHash[1] - 1 : 0);
    // A #step-N link opens that step with the scene in view, not scrolled down to the step's text.
    if (fromHash) {
      const top = () => setTimeout(() => scrollTo(0, 0), 0);
      if (document.readyState === "complete") top(); else addEventListener("load", top, { once: true });
    }
  }
})();
