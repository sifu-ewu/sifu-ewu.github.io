// Renders the 1200x630 share images (og/*.png) with headless Chrome or Edge, from the same scenes as the pages.
// Usage: node tools/og.mjs   (re-run after changing a scene or a title)
import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PERSON, LESSONS } from "../src/data.mjs";
import { esc } from "../src/html.mjs";
import { logo, FONTS_URLS } from "../src/layout.mjs";
import { chapterOf, ogName, lastStep } from "../src/pages.mjs";
import { renderScene } from "../src/scenes/index.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const BROWSERS = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
].filter(Boolean);
const browser = BROWSERS.find((b) => existsSync(b));
if (!browser) throw new Error("No Chrome or Edge found. Set CHROME to its path.");

const css = readFileSync(join(root, "assets/site.css"), "utf8");
const FONTS = FONTS_URLS.map((u) => `<link rel="stylesheet" href="${u.replace("display=swap", "display=block")}">`).join("");
const page = (style, body, theme = "light") => `<!doctype html><html data-theme="${theme}" class="js"><head><meta charset="utf-8">${FONTS}
<style>${css}
html,body{margin:0;width:1200px;height:630px;overflow:hidden}${style}</style></head><body>${body}</body></html>`;

// Lesson cards: title on the left, the lesson's scene at its last step on the right.
const lessonCard = (l) => page(`
.og{display:grid;grid-template-columns:430px 1fr;height:630px;background-color:var(--bg);
  background-image:linear-gradient(var(--grid) 1px,transparent 1px),linear-gradient(90deg,var(--grid) 1px,transparent 1px);background-size:26px 26px}
.og-text{padding:60px 0 52px 60px;display:flex;flex-direction:column;gap:16px}
.og-text h1{font-size:50px;line-height:1.05}
.og-text p.sub{font-size:21px;color:var(--muted);line-height:1.4}
.og-foot{margin-top:auto;display:flex;align-items:center;gap:12px;font:600 18px var(--mono)}
.og-scene{display:flex;align-items:center;padding:28px 36px 28px 12px}
.og-scene .scene{width:100%;border:1px solid var(--line);padding:8px}`,
`<div class="og"><div class="og-text"><p class="kicker" style="font-size:15px">${esc(chapterOf(l).title)} · ${l.steps.length} steps</p><h1>${esc(l.title)}</h1><p class="sub">${esc(l.stack.slice(0, 4).join(" · "))}</p>
<p class="og-foot">${logo(30)}${esc(PERSON.name)}</p></div><div class="og-scene"><figure class="scene">${renderScene(l, { step: lastStep(l) })}</figure></div></div>`);

// Home card: the Dhaka pixel scene from the hero, with the name on top.
const heroJs = pathToFileURL(join(root, "assets/hero.js")).href;
const homeCard = () => page(`
.hero{min-height:630px;height:630px}.hero-inner{padding:0}.wordmark{font-size:84px;white-space:nowrap}.hero-lead{margin-bottom:0}`,
`<section class="hero" data-hero><canvas class="hero-art" width="320" height="180"></canvas><div class="hero-inner">
<p class="hero-kicker">${esc(PERSON.jobTitle)}</p><h1 class="wordmark">${esc(PERSON.name)}</h1><p class="hero-lead">${esc(PERSON.lead)}</p></div></section>
<script>try{localStorage.setItem("heroScene","dhaka")}catch(e){}</script><script src="${heroJs}"></script>`);

const jobs = [{ name: "home", html: homeCard() }, ...LESSONS.map((l) => ({ name: ogName(l), html: lessonCard(l) }))];

const tmp = join(root, "og", ".tmp");
mkdirSync(tmp, { recursive: true });
for (const { name, html } of jobs) {
  const file = join(tmp, `${name}.html`), out = join(root, "og", `${name}.png`);
  writeFileSync(file, html);
  execFileSync(browser, ["--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1", "--window-size=1200,630",
    "--allow-file-access-from-files", "--virtual-time-budget=4000", `--screenshot=${out}`, pathToFileURL(file).href], { stdio: "ignore" });
  console.log(`wrote og/${name}.png`);
}
rmSync(tmp, { recursive: true, force: true });
