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
  "/opt/pw-browsers/chromium-1243/chrome-linux64/chrome",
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

// Home card: the Dhaka pixel scene from the hero, with the name on top. WhatsApp, Telegram and Slack often show only
// a square thumbnail cut from the middle (x 285–915), so everything that matters sits in that square: the name on
// two lines, the role above it and the stack below it.
const heroJs = pathToFileURL(join(root, "assets/hero.js")).href;
const [first, ...rest] = PERSON.name.split(" "), nameLines = [first, rest.join(" ")];
if (rest.length > 1) nameLines.splice(0, 2, `${first} ${rest[0]}`, rest.slice(1).join(" ")); // "Sifat Ullah" / "Sharkar"
const homeCard = () => page(`
.hero{min-height:630px;height:630px}.hero-inner{padding:0}
.hero-kicker{font-size:19px;padding:7px 14px}
.wordmark{font-size:98px;line-height:.92;margin:20px 0 26px;letter-spacing:-.05em}
.hero-lead{margin:0;font-size:21px;padding:10px 18px}`,
`<section class="hero" data-hero><canvas class="hero-art" width="320" height="180"></canvas><div class="hero-inner">
<p class="hero-kicker">${esc(PERSON.jobTitle)}</p><h1 class="wordmark">${nameLines.map(esc).join("<br>")}</h1><p class="hero-lead">${esc(PERSON.shareStack)}</p></div></section>
<script>try{localStorage.setItem("heroScene","dhaka")}catch(e){}</script><script src="${heroJs}"></script>`);

// node tools/og.mjs home   renders only the cards whose names start with the given words.
const only = process.argv.slice(2);
const jobs = [{ name: "home", html: homeCard() }, ...LESSONS.map((l) => ({ name: ogName(l), html: lessonCard(l) }))]
  .filter((j) => !only.length || only.some((o) => j.name.startsWith(o)));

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
