// The page shell shared by every page: head (SEO, share cards, structured data), top bar and footer.
import { SITE, LINKS, PROFILES, PERSON, PAPER, VOLUNTEER, HERO_SCENES, JOBS } from "./data.mjs";
import { esc } from "./html.mjs";
import { svgIcon } from "./icons.mjs";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

// GitHub Pages lets browsers keep a file for 10 minutes, so a fresh page could pair with yesterday's
// stylesheet or script. Every asset link carries a hash of the file's content: a change gets a new URL.
const ROOT = new URL("../", import.meta.url);
export const asset = (path) => `${path}?v=${createHash("sha1").update(readFileSync(new URL(path.slice(1), ROOT))).digest("hex").slice(0, 8)}`;

// Geist for text and headings, Geist Mono for code and labels, Pixelify Sans only for small pixel-art accents.
const PIXEL_TEXT = [...new Set(PERSON.jobTitle.toUpperCase() + HERO_SCENES.map(([, l]) => l).join(""))].sort().join("");
export const FONTS_URLS = [
  "https://fonts.googleapis.com/css2?family=Geist:wght@400;600;700&family=Geist+Mono:wght@400;500;600&display=swap",
  `https://fonts.googleapis.com/css2?family=Pixelify+Sans:wght@600&display=swap&text=${encodeURIComponent(PIXEL_TEXT)}`,
];
export const abs = (path) => `${SITE.url}/${path.replace(/^\//, "")}`;
export const ogPath = (name) => `/og/${name}.png`;

// Work history as schema.org roles (title, employer, start and end month), read from JOBS, so search engines and
// AI answers can state the jobs instead of guessing them from other profiles. "Mar 2025 – present" → 2025-03, no end.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const isoMonth = (s = "") => { const [m, y] = s.trim().split(" "), i = MONTHS.indexOf(m); return i < 0 || !y ? undefined : `${y}-${String(i + 1).padStart(2, "0")}`; };
const jobRole = (j) => {
  const [start, end] = j.when.split("–");
  return {
    "@type": "EmployeeRole", roleName: j.role, startDate: isoMonth(start), ...(isoMonth(end) && { endDate: isoMonth(end) }),
    worksFor: { "@type": "Organization", name: j.org, ...(j.url && { url: j.url }), ...(j.where && { location: j.where }) },
  };
};

// The Person node every page points to, so search engines tie all pages to one entity.
export const personRef = { "@type": "Person", "@id": `${SITE.url}/#person`, name: PERSON.name, url: `${SITE.url}/` };
export const personNode = {
  ...personRef,
  alternateName: PERSON.alternateNames,
  image: PERSON.avatar,
  jobTitle: PERSON.jobTitle,
  description: PERSON.description,
  hasOccupation: { "@type": "Occupation", name: PERSON.jobTitle },
  worksFor: JOBS.map(jobRole), // current job first; past ones carry an endDate
  address: { "@type": "PostalAddress", addressLocality: "Dhaka", addressCountry: "BD" },
  alumniOf: { "@type": "CollegeOrUniversity", name: "East West University" },
  memberOf: { "@type": "Organization", name: VOLUNTEER.org, url: VOLUNTEER.url, sameAs: [VOLUNTEER.github] },
  email: `mailto:${LINKS.email}`,
  knowsAbout: PERSON.knowsAbout,
  sameAs: PROFILES.map((p) => p.url),
};
export const paperNode = {
  "@type": "ScholarlyArticle", headline: PAPER.title, datePublished: PAPER.year,
  isPartOf: { "@type": "PublicationVolume", volumeNumber: PAPER.volume, isPartOf: { "@type": "Periodical", name: PAPER.journal } },
  pagination: PAPER.article, url: PAPER.url, sameAs: `https://doi.org/${PAPER.doi}`,
  identifier: { "@type": "PropertyValue", propertyID: "DOI", value: PAPER.doi }, author: { "@id": personRef["@id"] },
};

// One profile as an icon + label link; the footer and the contact buttons both use it.
export const profileLink = (p, cls) => `<a class="${cls}" href="${p.url}" rel="me">${svgIcon(p.icon)}<span>${esc(p.label)}</span></a>`;

// Small isometric cube used as the logo.
export const logo = (size = 26) => `<svg class="logo" width="${size}" height="${size}" viewBox="0 0 26 26" aria-hidden="true"><polygon points="13,2 24,8 13,14 2,8" fill="var(--accent)"/><polygon points="2,8 13,14 13,25 2,19" fill="var(--accent)" opacity=".55"/><polygon points="13,14 24,8 24,19 13,25" fill="var(--accent)" opacity=".8"/></svg>`;

const FAVICON = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 26 26"><polygon points="13,2 24,8 13,14 2,8" fill="#0e8f86"/><polygon points="2,8 13,14 13,25 2,19" fill="#0e8f86" opacity=".55"/><polygon points="13,14 24,8 24,19 13,25" fill="#0e8f86" opacity=".8"/></svg>')}`;

export function layout({ path, title, shareTitle = title, description, image, imageAlt, ogType = "website", ogExtra = [], jsonld, bodyClass = "", body, scripts = [], robots = "index, follow, max-image-preview:large", canonical = true }) {
  const url = abs(path);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta name="author" content="${esc(PERSON.name)}">
<meta name="robots" content="${robots}">
${SITE.verification.map((v) => `<meta name="google-site-verification" content="${v}">`).join("\n")}
${canonical ? `<link rel="canonical" href="${url}">` : ""}
${PROFILES.map((p) => `<link rel="me" href="${p.url}">`).join("\n")}
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:title" content="${esc(shareTitle)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${abs(image)}">
<meta property="og:image:secure_url" content="${abs(image)}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${esc(imageAlt)}">
<meta property="og:locale" content="en_US">
${ogExtra.map(([k, v]) => `<meta property="${k}" content="${esc(v)}">\n`).join("")}<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(shareTitle)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${abs(image)}">
<meta name="twitter:image:alt" content="${esc(imageAlt)}">
<meta name="theme-color" content="#f3f1ec" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#101318" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${FAVICON}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
${FONTS_URLS.map((u) => `<link rel="preload" as="style" href="${esc(u)}" onload="this.onload=null;this.rel='stylesheet'"><noscript><link rel="stylesheet" href="${esc(u)}"></noscript>`).join("")}
<link rel="stylesheet" href="${asset("/assets/site.css")}">
<script>document.documentElement.classList.add("js");try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
${["/assets/site.js", ...scripts].map((src) => `<script src="${asset(src)}" defer></script>`).join("")}
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": jsonld })}</script>
</head>
<body class="${bodyClass}">
<a class="skip" href="#main">Skip to content</a>
<header class="topbar">
  <a class="brand" href="/">${logo()}<span>${esc(PERSON.name)}</span></a>
  <nav class="topnav" aria-label="Site">
    <a href="/#tour">Tour</a>
    <a href="/#more">Projects</a>
    <a href="/#about">About</a>
    <a href="mailto:${LINKS.email}">Contact</a>
  </nav>
  <button class="theme-btn" type="button" aria-label="Switch between light and dark theme">${svgIcon("contrast")}</button>
</header>
${body}
<footer class="footer">
  <canvas class="footer-sky" aria-hidden="true"></canvas>
  <div class="footer-bottom">
    <p>© ${new Date().getFullYear()} ${esc(PERSON.name)} (${esc(PERSON.nickname)})</p>
    <p>Plain HTML and SVG, built from one data file. <a href="https://github.com/sifu-ewu/sifu-ewu.github.io">Source</a> · <a href="#">Back to top ↑</a></p>
  </div>
  <div class="footer-mark" data-word="${esc(PERSON.nickname.toLowerCase())}" aria-hidden="true"><span>${esc(PERSON.nickname.toLowerCase())}</span></div>
</footer>
</body>
</html>
`;
}
