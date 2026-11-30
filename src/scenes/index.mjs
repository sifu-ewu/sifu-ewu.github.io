// Picks the scene renderer for a lesson. `step` bakes one step's state into the markup for previews.
import { isoScene } from "../iso.mjs";
import { freeze } from "./kit.mjs";
import { sequence, pipeline } from "./generic.mjs";
import { scan, chart, vectors, chain, devices, bitmap, exam, ladder, checkout } from "./bespoke.mjs";

const KINDS = { sequence, pipeline, scan, chart, vectors, chain, devices, bitmap, exam, ladder, checkout };
const iso = (l) => isoScene({ label: `${l.title}: ${l.description}`, nodes: l.nodes, edges: l.edges, steps: l.steps });

export function renderScene(lesson, { step } = {}) {
  const markup = lesson.scene ? KINDS[lesson.scene.kind](lesson) : iso(lesson);
  return step === undefined ? markup : freeze(markup, step);
}
