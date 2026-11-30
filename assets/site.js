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

  // Arriving with a #section link (e.g. "Back to the tour"): glide down to it instead of landing there.
  const target = !/^#step-/.test(location.hash) && location.hash.length > 1 && document.getElementById(decodeURIComponent(location.hash.slice(1)));
  if (target && !reduced) addEventListener("load", () => { scrollTo({ top: 0, behavior: "instant" }); setTimeout(() => target.scrollIntoView({ behavior: "smooth" }), 250); }, { once: true });

  // [data-reveal] blocks get .in once they scroll into view (CSS does the animating).
  const io = "IntersectionObserver" in window && new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -12% 0px" }); // any part in view counts, so tall blocks on phones still reveal
  document.querySelectorAll("[data-reveal]").forEach((el) => (io ? io.observe(el) : el.classList.add("in")));
  document.documentElement.classList.add("reveal-ready"); // hiding before reveal starts only now, so a failed script never hides content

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
