// The hero's "API": the same objects are shown in the console and published as real JSON files
// (/v1/profile.json, /v1/stack.json), so the curl commands on the page actually work.
import { PERSON, JOBS, PAPER, SKILLS, LINKS } from "./data.mjs";
import { esc } from "./html.mjs";

export const PROFILE = {
  name: PERSON.name,
  role: PERSON.jobTitle,
  experience: JOBS.map((j) => [j.years, j.as, j.org, j.stat]),
  paper: `${PAPER.journal}, ${PAPER.year}`,
  email: LINKS.email,
};

export const STACK = Object.fromEntries(SKILLS.map(([k, v]) => [k.toLowerCase(), v.split(", ")]));

export const ENDPOINTS = { profile: PROFILE, stack: STACK };

// Pretty-printed, syntax-highlighted JSON as one <li> per line (so the lines can stream in one by one).
// Arrays of plain values stay on one line; `links` turns string values of those keys into links.
export function jsonLines(value, { links = {} } = {}) {
  const str = (v, key) => {
    const s = `<span class="j-str">"${esc(v)}"</span>`;
    return links[key] ? `<a href="${links[key]}">${s}</a>` : s;
  };
  const prim = (v, key) => (typeof v === "string" ? str(v, key) : `<span class="j-num">${esc(String(v))}</span>`);
  const out = [];
  const walk = (v, indent, key, last) => {
    const pad = "  ".repeat(indent), k = key !== undefined ? `<span class="j-key">"${esc(key)}"</span>: ` : "", c = last ? "" : ",";
    if (Array.isArray(v) && v.every((x) => typeof x !== "object")) out.push(`${pad}${k}[${v.map((x) => prim(x)).join(", ")}]${c}`);
    else if (Array.isArray(v)) { out.push(`${pad}${k}[`); v.forEach((x, i) => walk(x, indent + 1, undefined, i === v.length - 1)); out.push(`${pad}]${c}`); }
    else if (v && typeof v === "object") { const ks = Object.keys(v); out.push(`${pad}${k}{`); ks.forEach((kk, i) => walk(v[kk], indent + 1, kk, i === ks.length - 1)); out.push(`${pad}}${c}`); }
    else out.push(`${pad}${k}${prim(v, key)}${c}`);
  };
  walk(value, 0, undefined, true);
  return out.map((line, i) => `<li style="--i:${i}">${line}</li>`).join("");
}
