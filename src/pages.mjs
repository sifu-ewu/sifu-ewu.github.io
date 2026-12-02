// Page templates. All text comes from data.mjs; scenes come from scenes/.
import { SITE, LINKS, MAIN_PROFILES, PERSON, JOBS, MORE_PROJECTS, MILESTONES, LESSONS, CHAPTERS, ASK, VOLUNTEER, HERO_SCENES } from "./data.mjs";
import { ENDPOINTS, jsonLines } from "./api.mjs";
import { MINIS } from "./scenes/mini.mjs";
import { esc, map } from "./html.mjs";
import { svgIcon } from "./icons.mjs";
import { renderScene } from "./scenes/index.mjs";
import { readDiagram, lightName } from "./diagrams.mjs";
import { layout, abs, ogPath, personRef, personNode, paperNode, logo, profileLink } from "./layout.mjs";

export const BUILD_DATE = new Date().toLocaleDateString("sv"); // local YYYY-MM-DD, for the sitemap
// Structured data wants a full ISO 8601 date-time with a zone (Google flags a bare date as invalid).
const BUILD_TIME = new Date().toISOString().replace(/\.\d+Z$/, "Z");
export const ogName = (lesson) => lesson.slug.replace(/\/$/, "").replace(/\//g, "-");
export const chapterOf = (lesson) => CHAPTERS.find((c) => c.id === lesson.chapter);
const pad2 = (n) => String(n).padStart(2, "0");
const lessonHref = (slug) => `/${slug}`;
const minutes = (lesson) => Math.max(2, Math.round(lesson.steps.length * 0.4));
export const lastStep = (lesson) => lesson.steps.length - 1;
const mail = `mailto:${LINKS.email}`;

// A chapter's animated overview, shared with the GitHub profile README (copied by tools/sync-diagrams.mjs).
function workDiagram(file) {
  const svg = readDiagram(file);
  const [, w, h] = /width="(\d+)" height="(\d+)"/.exec(svg), [, alt] = /<title[^>]*>([^<]*)<\/title>/.exec(svg);
  // Both themes ship; CSS shows the one that matches (only that one is downloaded, the other stays display:none).
  const img = (src, cls, a) => `<img class="${cls}" src="/assets/diagrams/${src}" width="${w}" height="${h}" loading="lazy" decoding="async" alt="${a}">`;
  return `<figure class="work-diagram">${img(lightName(file), "wd-light", alt)}${img(file, "wd-dark", "")}</figure>`;
}

// The tour menu in the lesson sidebar.
function chapterList(currentSlug) {
  return map(CHAPTERS, (c, ci) => `<div class="chapter">
  <p class="chapter-t"><span class="num">${pad2(ci + 1)}</span>${esc(c.title)}</p>
  <ol>${map([...(c.links || []), ...(c.lessons || [])], (item) => {
    const cur = item.slug && item.slug === currentSlug ? ' aria-current="page"' : "";
    return `<li><a href="${item.slug ? lessonHref(item.slug) : item.href}"${cur}>${esc(item.title)}</a></li>`;
  })}</ol>
</div>`);
}

// The hero's API console: GET /profile, POST /ask, GET /stack. Everything is real text in the HTML (lines stream in
// with CSS), and the two GET endpoints are published as JSON files by build.mjs.
function apiConsole() {
  const host = SITE.url.replace(/^https?:\/\//, "");
  const status = (type, note = "") => `<p class="cv-status"><span class="ok">200 OK</span> · ${type}${note ? ` · <span class="c-dim">${note}</span>` : ""}</p>`;
  const panel = (id, cmd, inner) => `<div class="cv-panel" id="cv-${id}" role="tabpanel" aria-labelledby="tab-${id}" data-panel="${id}">
    <p class="cv-cmd"><span class="c-dollar">$</span> ${cmd}</p>${inner}</div>`;
  const get = (id) => panel(id, `curl ${host}/v1/${id}.json`,
    `${status("application/json")}<ol class="cv-out json">${jsonLines(ENDPOINTS[id], { links: { email: mail, github: LINKS.github, linkedin: LINKS.linkedin } })}</ol>`);
  const ask = panel("ask", `curl -X POST ${host}/v1/ask`, `
    <div class="ask-live">
      <div class="ask-chips">${map(ASK, (x, i) => `<button type="button" class="chip" data-q="${i}">${esc(x.q)}</button>`)}</div>
      ${status("text/event-stream", "preset answers from my CV, no model call")}
      <p class="ask-out" aria-live="polite"></p>
    </div>
    <dl class="qa">${map(ASK, (x) => `<dt>${esc(x.q)}</dt><dd>${esc(x.a)}</dd>`)}</dl>`);
  const tabs = [["profile", "GET", "/profile"], ["ask", "POST", "/ask"], ["stack", "GET", "/stack"]];
  return `<div class="cvterm" data-tabs>
  <div class="cv-tabs" role="tablist" aria-label="Résumé API">
    ${map(tabs, ([id, m, path], j) => `<button type="button" role="tab" id="tab-${id}" aria-controls="cv-${id}" aria-selected="${j === 0}" data-tab="${id}"><span class="m m-${m.toLowerCase()}">${m}</span>${path}</button>`)}
    <a class="cv-tour" href="${lessonHref(LESSONS[0].slug)}">Take the tour →</a>
  </div>
  ${get("profile")}
  ${ask}
  ${get("stack")}
  <button type="button" class="copy cv-copy" data-copy="${esc(LINKS.email)}">copy email</button>
</div>`;
}

// ---------- Home ----------
export function homePage() {
  const jobOf = (c) => (c.job === undefined ? null : JOBS[c.job]);
  const chapters = CHAPTERS.filter((c) => c.lessons);
  const body = `<main id="main">
<canvas class="page-lattice" aria-hidden="true"></canvas>
<section class="hero" data-hero>
  <canvas class="hero-art" width="320" height="180" aria-hidden="true"></canvas>
  <a class="brand hero-badge" href="/" aria-hidden="true" tabindex="-1">${logo()}<span>${esc(PERSON.name)}</span></a>
  <div class="hero-inner">
    <p class="hero-kicker">${esc(PERSON.jobTitle)}</p>
    <h1 class="wordmark">${esc(PERSON.name)}</h1>
    <p class="hero-lead">${esc(PERSON.lead)}</p>
    ${apiConsole()}
  </div>
  <div class="scene-switch" role="group" aria-label="Background scene">${map(HERO_SCENES, ([id, label], j) => `<button type="button" data-scene="${id}" aria-pressed="${j === 0}">${label}</button>`)}</div>
  <a class="scroll-cue" href="#tour" aria-label="Scroll to the tour">${svgIcon("arrow", { size: 18 })}</a>
</section>
<div class="hero-spacer"></div>

<section id="tour" class="wrap section">
  <header class="section-head" data-reveal><p class="kicker">The tour</p><h2>Under the hood of my work</h2>
    <p>${LESSONS.length} short lessons. Each one opens up a problem I solved, shows how it works step by step, and the edge case that made it interesting.</p></header>
  ${map(chapters, (c) => {
    const j = jobOf(c);
    return `<div class="tour-chapter" id="${c.id}" data-reveal>
    <div class="tour-head">
      <h3>${esc(c.title)}</h3>
      <p class="muted">${j ? `${esc(j.role)} · ${esc(j.when)} · ${esc(j.where)}` : esc(c.line)}</p>
      ${j?.products ? `<p class="products">${map(j.products, ([n, href]) => `<a href="${href}">${esc(n)}</a>`)}</p>` : ""}
    </div>
    <div class="tour-body">
    ${c.diagram ? workDiagram(c.diagram) : ""}
    <ol class="lesson-cards">${map(c.lessons, (l, k) => `<li><a class="lesson-card" href="${lessonHref(l.slug)}">
      <span class="thumb" aria-hidden="true">${renderScene(l, { step: lastStep(l) })}</span>
      <span class="lc-meta"><span class="kicker">${pad2(k + 1)} · ${l.steps.length} steps</span><strong>${esc(l.title)}</strong><span class="lc-lede">${esc(l.lede)}</span></span>
    </a></li>`)}</ol>
    </div>
  </div>`;
  })}
</section>

<section id="more" class="wrap section">
  <header class="section-head" data-reveal><p class="kicker">Also built</p><h2>More projects</h2></header>
  <ul class="more" data-reveal>${map(MORE_PROJECTS, (p) => `<li><a class="more-card" href="${p.url}">
    <span class="mini-wrap" aria-hidden="true">${MINIS[p.mini]()}</span>
    <span class="more-meta"><span class="kicker">${esc(p.kind || "project")} · ${esc(p.tech)}</span><strong>${esc(p.name)}</strong><span class="more-text">${esc(p.text)}</span></span>
  </a></li>`)}</ul>
</section>

<section id="volunteer" class="wrap section">
  <header class="section-head" data-reveal><p class="kicker">Volunteering</p><h2>${esc(VOLUNTEER.org)}</h2><p>${esc(VOLUNTEER.lead)} Click around the room.</p></header>
  <div class="room" data-room data-reveal>
    <div class="room-stage">
      <canvas class="room-art" width="320" height="180" data-scene-fixed="room" aria-hidden="true"></canvas>
      ${map(VOLUNTEER.spots, (s) => `<button type="button" class="spot" data-spot="${s.id}" aria-controls="room-info" aria-pressed="false" aria-label="${esc(s.title)}" style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%"><span class="spot-dot"></span></button>`)}
    </div>
    <div class="room-info" id="room-info" aria-live="polite">
      ${map(VOLUNTEER.spots, (s) => `<article class="spot-card" data-card="${s.id}"><p class="kicker">${esc(s.tag)}</p><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p>${s.link ? `<a href="${s.link[1]}">${esc(s.link[0])} →</a>` : ""}</article>`)}
      <p class="room-links"><a href="${VOLUNTEER.url}">thepenguins.club</a> · <a href="${VOLUNTEER.github}">GitHub</a></p>
    </div>
  </div>
</section>

<section id="about" class="wrap section">
  <header class="section-head" data-reveal><p class="kicker">Milestones</p><h2>Degree, research and awards</h2></header>
  <ol class="milestones" data-reveal>${map(MILESTONES, (m, k) => `<li style="--i:${k}"><span class="when">${esc(m.when)}</span><span class="dot" aria-hidden="true"></span>
    <h3>${m.href ? `<a href="${m.href}">${esc(m.title)}</a>` : esc(m.title)}</h3><p>${esc(m.text)}</p></li>`)}</ol>
</section>

<section class="closing" aria-labelledby="hire">
  <canvas class="closing-art" width="320" height="180" data-scene-fixed="dhaka" aria-hidden="true"></canvas>
  <div class="closing-inner wrap"><div class="closing-card" data-reveal>
    <h2 id="hire">Hiring for backend or AI work?</h2>
    <p>Email is the fastest way to reach me.</p>
    <div class="cta"><a class="btn primary" href="${mail}">${svgIcon("mail")}${esc(LINKS.email)}</a>${MAIN_PROFILES.map((p) => profileLink(p, "btn ghost-light")).join("")}</div>
  </div></div>
</section>
</main>`;

  return layout({
    path: "/",
    // The name is already the site name and on the image, so the text says what's here instead of repeating it.
    title: `${PERSON.name} (${PERSON.nickname}) · ${PERSON.jobTitle}`,
    // No tool names: the stack changes, the search terms people use (backend engineer, AI engineer, APIs, LLM) don't.
    // Names first, so a search for the full name, "Sifat Ullah" or the nickname matches the snippet.
    description: `${PERSON.name}, known as ${PERSON.nickname}. I build scalable APIs and the LLM-powered features that run on them. ${LESSONS.length} interactive case studies from real production work.`,
    image: ogPath("home"),
    imageAlt: `${PERSON.name}, ${PERSON.jobTitle}: ${PERSON.shareStack}`,
    ogType: "profile",
    ogExtra: [["profile:first_name", PERSON.name.split(" ").slice(0, -1).join(" ")], ["profile:last_name", PERSON.name.split(" ").at(-1)]],
    jsonld: [
      { "@type": "ProfilePage", "@id": `${SITE.url}/#page`, url: `${SITE.url}/`, name: `${PERSON.name} (${PERSON.nickname}) · ${PERSON.jobTitle}`, mainEntity: { "@id": personRef["@id"] }, dateModified: BUILD_TIME,
        hasPart: LESSONS.map((l) => ({ "@type": "TechArticle", "@id": `${abs(l.slug)}#article`, headline: l.seoTitle, url: abs(l.slug) })) },
      personNode,
      paperNode,
      { "@type": "WebSite", "@id": `${SITE.url}/#site`, url: `${SITE.url}/`, name: SITE.name, about: { "@id": personRef["@id"] } },
    ],
    bodyClass: "home",
    scripts: ["/assets/hero.js"],
    body,
  });
}

// ---------- Lesson ----------
export function lessonPage(lesson) {
  const chapter = chapterOf(lesson);
  const index = chapter.lessons.findIndex((l) => l.slug === lesson.slug);
  const n = lesson.steps.length;
  const url = abs(lesson.slug);
  const at = LESSONS.findIndex((l) => l.slug === lesson.slug);
  const prevL = LESSONS[at - 1], nextL = LESSONS[at + 1];
  const end = nextL ? { href: lessonHref(nextL.slug), label: `Next lesson: ${nextL.title}` } : { href: "/#tour", label: "Back to the tour" };
  const ext = lesson.link || (lesson.repo && { label: "Code on GitHub", url: lesson.repo });
  const body = `<div class="app">
<aside class="course" aria-label="Tour contents">
  <p class="course-h">The tour</p>
  ${chapterList(lesson.slug)}
</aside>
<main id="main" class="lesson" data-stepper data-keys>
  <section class="stage">
    <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a href="/">Home</a></li><li><a href="/#tour">Tour</a></li><li><a href="/#${chapter.id}">${esc(chapter.title)}</a></li><li aria-current="page">${index + 1} of ${chapter.lessons.length}</li></ol></nav>
    <div class="stage-head">
      <div>
        <h1>${esc(lesson.title)}</h1>
        <p class="lede">${esc(lesson.lede)}</p>
      </div>
      <ul class="chips"><li>${n} steps</li><li>${minutes(lesson)} min</li><li>${esc(lesson.when)}</li></ul>
    </div>
    <dl class="metrics">${map(lesson.metrics, (m) => `<div data-from="${m.from}"><dt>${esc(m.label)}</dt><dd><span class="val">${esc(m.value)}</span><span class="pending" aria-hidden="true">—</span></dd></div>`)}</dl>
    <figure class="scene">${renderScene(lesson)}</figure>
    <ol class="timeline">${map(lesson.steps, (s, i) => `<li><a href="#step-${i + 1}" data-goto="${i}"><span class="n">${i + 1}</span><span class="t">${esc(s.short)}</span></a></li>`)}</ol>
  </section>
  <aside class="panel" aria-label="Lesson steps">
    <div class="panel-card">
      <div class="progress" aria-hidden="true"><i></i></div>
      <ol class="steps">${map(lesson.steps, (s, i) => `<li id="step-${i + 1}" data-step data-short="${esc(s.short)}">
        <p class="step-meta">Step ${i + 1} of ${n}<span class="tag${s.tag === "Edge case" ? " edge" : ""}">${esc(s.tag)}</span></p>
        <h2>${esc(s.title)}</h2>
        <p>${esc(s.text)}</p>
      </li>`)}</ol>
      <div class="controls">
        <button type="button" class="btn" data-prev>${svgIcon("back")}Back</button>
        <button type="button" class="btn primary" data-next data-end-href="${end.href}" data-end-label="${esc(end.label)}">Next</button>
      </div>
      <p class="hint">Tip: the ← and → keys work too.</p>
    </div>
    <div class="panel-card">
      <h2 class="h-sm">Stack</h2>
      <ul class="tags">${map(lesson.stack, (t) => `<li>${esc(t)}</li>`)}</ul>
      ${ext ? `<p class="ext"><a href="${ext.url}">${esc(ext.label)} ${svgIcon("link")}</a></p>` : ""}
    </div>
    <nav class="panel-card pager" aria-label="More lessons">
      ${nextL ? `<a class="next" href="${lessonHref(nextL.slug)}"><span class="pg-text"><span class="kicker">Next lesson</span>${esc(nextL.title)}</span>${svgIcon("arrow", { size: 18 })}</a>` : ""}
      ${prevL ? `<a class="prev" href="${lessonHref(prevL.slug)}">${svgIcon("arrow", { size: 18 })}<span class="pg-text"><span class="kicker">Previous</span>${esc(prevL.title)}</span></a>` : ""}
    </nav>
    <div class="panel-card hire">
      <p class="hire-kicker">Like how this was built?</p>
      <h2>Let's talk backend and AI.</h2>
      <div class="cta"><a class="btn primary small" href="${mail}">${svgIcon("mail")}Email me</a>${MAIN_PROFILES.map((p) => profileLink(p, "btn ghost-light small")).join("")}</div>
    </div>
  </aside>
</main>
</div>`;

  return layout({
    path: lesson.slug,
    title: `${lesson.seoTitle} · ${PERSON.name}`,
    description: lesson.description,
    image: ogPath(ogName(lesson)),
    imageAlt: `Diagram: ${lesson.title}`,
    ogType: "article",
    jsonld: [
      { "@type": "TechArticle", "@id": `${url}#article`, url, headline: lesson.seoTitle, name: lesson.title, description: lesson.description,
        author: personRef, about: { "@type": "Thing", name: chapter.title }, keywords: lesson.stack.join(", "), dateModified: BUILD_TIME,
        image: abs(ogPath(ogName(lesson))), isPartOf: { "@id": `${SITE.url}/#site` },
        hasPart: lesson.steps.map((s, i) => ({ "@type": "WebPageElement", name: `Step ${i + 1}: ${s.title}`, text: s.text, url: `${url}#step-${i + 1}` })) },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${SITE.url}/` },
        { "@type": "ListItem", position: 2, name: chapter.title, item: `${SITE.url}/#${chapter.id}` },
        { "@type": "ListItem", position: 3, name: lesson.title, item: url },
      ] },
    ],
    bodyClass: "lesson-page",
    body,
  });
}

// ---------- 404 ----------
export function notFoundPage() {
  return layout({
    path: "/404.html", title: `Page not found · ${PERSON.name}`, description: "This page doesn't exist.", image: ogPath("home"), imageAlt: PERSON.name,
    jsonld: [], bodyClass: "notfound", robots: "noindex", canonical: false,
    body: `<main id="main" class="wrap section"><p class="kicker">404</p><h1>This page doesn't exist</h1><p><a class="btn primary" href="/">Go to the home page ${svgIcon("arrow")}</a></p></main>`,
  });
}
