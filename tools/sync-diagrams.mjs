// Copies the animated work diagrams from the GitHub profile README (sifu-ewu/sifu-ewu, built by its
// scripts/build-work.mjs) into assets/diagrams/, so both places show the same drawings.
// Usage: node tools/sync-diagrams.mjs   (re-run after the README diagrams change)
import { writeFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";

const FILES = ["work-cocoon.svg", "work-ieltsbd.svg"];
const out = fileURLToPath(new URL("../assets/diagrams/", import.meta.url));
mkdirSync(out, { recursive: true });
for (const f of FILES) {
  const res = await fetch(`https://raw.githubusercontent.com/sifu-ewu/sifu-ewu/main/assets/${f}`);
  if (!res.ok) throw new Error(`${f}: HTTP ${res.status}`);
  writeFileSync(out + f, await res.text());
  console.log(`wrote assets/diagrams/${f}`);
}
