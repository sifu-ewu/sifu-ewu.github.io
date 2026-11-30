// The work diagrams come from the GitHub profile README, drawn for a dark background. The site also needs a
// light copy, so build.mjs writes one next to each original by swapping the dark palette for the site's light
// tokens (src: assets/site.css :root). The page shows the copy that matches the theme (see .wd-light / .wd-dark).
import { readFileSync } from "node:fs";

// Dark colour in the README diagrams → its light-theme counterpart. One pass, so no colour is mapped twice.
const LIGHT = {
  "#1a1d24": "#fbfaf7", // card            → --paper
  "#3a404b": "#cfc8ba", // card border     → --line-strong
  "#2b313b": "#ddd7ca", // dot grid
  "#1c2029": "#fffdf8", // node base       → --tile
  "#1f232b": "#f3f1ec", // label box
  "#12151a": "#f3f1ec", // caption box
  "#262b33": "#e3dfd6", // caption border  → --line
  "#e6edf3": "#1c222b", // main text       → --ink
  "#c9d1d9": "#3a414c", // label text
  "#8b949e": "#5f6875", // step text       → --muted
  "#3d4450": "#cfc8ba", // progress dots
  "#4b5260": "#b9b2a3", // wires
  "#ffd166": "#f2b51d", // highlight, lit route, progress
  "#7ee787": "#1f9d55", // packet
  "#0d1117": "#ffffff", // packet outline
  // node tones, darkened so icons and borders hold up on white
  "#63c987": "#1f9d55", "#f87171": "#d93636", "#f5a35c": "#d26a12", "#f07cb4": "#cc3a7f",
  "#dcc95c": "#9a7f00", "#c4a3ff": "#7a4fd6", "#a0a8b4": "#6b7480", "#8b9cff": "#4a5fe0",
};

export const lightName = (file) => file.replace(/\.svg$/, "-light.svg");
export const readDiagram = (file) => readFileSync(new URL(`../assets/diagrams/${file}`, import.meta.url), "utf8");
export const lightDiagram = (svg) => svg.replace(/#[0-9a-f]{6}\b/gi, (c) => LIGHT[c.toLowerCase()] || c);
