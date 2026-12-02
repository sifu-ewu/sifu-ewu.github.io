// Progressive enhancement: without this script every lesson is a readable document with all steps listed.
// With it, a lesson shows one step at a time and its scene follows along. Scene markup conventions
// (see src/scenes/kit.mjs): data-s = shown on those steps, data-from = shown from that step on,
// data-a = highlighted on those steps.
(() => {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Theme toggle (the saved choice is applied by an inline script in <head> before paint).
  document.querySelector(".theme-btn")?.addEventListener("click", () => {
    const root = document.documentElement;
    const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    root.dataset.theme = dark ? "light" : "dark";
    try { localStorage.setItem("theme", root.dataset.theme); } catch (e) {}
  });

  document.querySelectorAll("[data-stepper]").forEach(stepper);
  document.querySelectorAll(".footer-mark").forEach(halftone);

  // Arriving with a #section link (e.g. "Back to the tour"): glide down to it instead of landing there.
  const target = !/^#step-/.test(location.hash) && location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target && !reduced) addEventListener("load", () => { scrollTo({ top: 0, behavior: "instant" }); setTimeout(() => target.scrollIntoView({ behavior: "smooth" }), 250); }, { once: true });

  // [data-reveal] blocks get .in once they scroll into view (CSS does the animating).
  const io = "IntersectionObserver" in window && new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" }); // any part in view counts, so tall blocks on phones still reveal
  document.querySelectorAll("[data-reveal]").forEach((el) => (io ? io.observe(el) : el.classList.add("in")));
  document.documentElement.classList.add("reveal-ready"); // hiding before reveal starts only now, so a failed script never hides content

  // The footer wordmark, printed as halftone dots: each dot is sized by how much of the letter covers its cell,
  // so the type keeps its edges. Dots spring away from the pointer and warm from the rest colour (CSS color)
  // toward the warm one (CSS border-top-color) while displaced; a click or tap sends a ring through the word.
  // Colours come from the theme, so the dots follow the light/dark switch. Without this script the plain word shows.
  function halftone(box) {
    const canvas = box.querySelector("canvas"), ctx = canvas.getContext("2d");
    if (!ctx) return;
    const word = box.dataset.word, CROP = 0.3, RING_MS = 900, MAX_SIZE = 420;
    let w = 0, h = 0, dpr = 1, gap = 7, n = 0, dots = new Float32Array(0), rest, warm;
    let px = -1e5, py = -1e5, ring = { x: 0, y: 0, t: -1 }, raf = 0, seen = true;
    // Computed colours arrive as rgb(0–255) or, from color-mix(), as color(srgb 0–1).
    const rgb = (c) => c.match(/[\d.]+/g).slice(0, 3).map((v) => (c.startsWith("color(") ? v * 255 : +v));
    const colours = () => { const cs = getComputedStyle(box); rest = rgb(cs.color); warm = rgb(cs.borderTopColor); };

    function layout() {
      const width = Math.round(box.getBoundingClientRect().width);
      if (!width) return;
      const font = getComputedStyle(box).fontFamily, m = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      m.font = `700 100px ${font}`;
      // A signature, not a billboard: about 60% of the width on wide screens (capped), nearly full width on phones.
      const size = Math.min(MAX_SIZE, (100 * width * (width < 640 ? 0.9 : 0.6)) / m.measureText(word).width);
      m.font = `700 ${size}px ${font}`;
      const t = m.measureText(word), cap = t.actualBoundingBoxAscent || size * 0.72;
      w = width; h = Math.round(cap * (1 - CROP) + size * 0.06);
      box.style.height = `${h}px`;
      dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      m.canvas.width = w; m.canvas.height = h; // resizing clears the context state, so set the font again
      m.font = `700 ${size}px ${font}`;
      m.fillText(word, (w - t.width) / 2, h + cap * CROP);
      const alpha = m.getImageData(0, 0, w, h).data, list = [];
      gap = w < 640 ? 6 : 9;
      for (let y0 = 0; y0 < h; y0 += gap) for (let x0 = 0; x0 < w; x0 += gap) {
        let sum = 0; // coverage: average alpha over a 3x3 sample of the cell
        for (let sy = 0; sy < 3; sy++) for (let sx = 0; sx < 3; sx++) {
          const x = Math.min(w - 1, Math.floor(x0 + ((sx + 0.5) * gap) / 3)), y = Math.min(h - 1, Math.floor(y0 + ((sy + 0.5) * gap) / 3));
          sum += alpha[(y * w + x) * 4 + 3];
        }
        const cov = sum / (9 * 255);
        if (cov < 0.06) continue;
        const hx = x0 + gap / 2, hy = y0 + gap / 2;
        list.push(hx, hy, 0, 0, hx, hy, Math.sqrt(cov) * gap * 0.5); // area-true radius keeps the tone even
      }
      dots = new Float32Array(list); n = list.length / 7;
      box.classList.add("dotted");
      wake();
    }

    function frame(now) {
      raf = 0;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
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
      if (seen && (moving || age < RING_MS || px > -1e4)) raf = requestAnimationFrame(frame); // sleep once every dot is home
    }
    function wake() { if (!raf && seen) raf = requestAnimationFrame(frame); }

    colours();
    layout();
    if (document.fonts) document.fonts.ready.then(layout); // re-set the word once Geist has loaded
    let lastW = w;
    new ResizeObserver(() => { const nw = Math.round(box.getBoundingClientRect().width); if (nw !== lastW) { lastW = nw; layout(); } }).observe(box);
    new IntersectionObserver((es) => { seen = es[0].isIntersecting; wake(); }).observe(box);
    const recolour = () => { colours(); wake(); };
    new MutationObserver(recolour).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    matchMedia("(prefers-color-scheme: dark)").addEventListener?.("change", recolour);
    if (reduced) return;
    const local = (e) => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    box.addEventListener("pointermove", (e) => { [px, py] = local(e); wake(); });
    box.addEventListener("pointerleave", () => { px = py = -1e5; wake(); });
    box.addEventListener("pointerdown", (e) => { const [x, y] = local(e); ring = { x, y, t: performance.now() }; wake(); });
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
