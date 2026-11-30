// Builds the static site into this folder (GitHub Pages serves it as is): node build.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { SITE, LESSONS, CHAPTERS } from "./src/data.mjs";
import { homePage, lessonPage, notFoundPage, BUILD_DATE } from "./src/pages.mjs";
import { ENDPOINTS } from "./src/api.mjs";
import { readDiagram, lightDiagram, lightName } from "./src/diagrams.mjs";

const root = dirname(fileURLToPath(import.meta.url));
const write = (path, text) => {
  const file = join(root, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, text);
  console.log(`wrote ${path}`);
};

write("index.html", homePage());
for (const lesson of LESSONS) write(`${lesson.slug}index.html`, lessonPage(lesson));
write("404.html", notFoundPage());
// Light copies of the README work diagrams, for the light theme.
for (const c of CHAPTERS.filter((c) => c.diagram)) write(`assets/diagrams/${lightName(c.diagram)}`, lightDiagram(readDiagram(c.diagram)));
// The curl commands in the hero console fetch these.
for (const [name, body] of Object.entries(ENDPOINTS)) write(`v1/${name}.json`, `${JSON.stringify(body, null, 2)}\n`);

const urls = ["", ...LESSONS.map((l) => l.slug)];
write("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${SITE.url}/${u}</loc><lastmod>${BUILD_DATE}</lastmod></url>`).join("\n")}
</urlset>
`);
