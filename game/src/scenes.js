// Scene registry — the five Kahayan landings in klotok order.
// Escalation: 10 + 11 + 12 + 13 + 14 = 60 named differences in total.
import { dawnDock } from "./scene-dawn-dock.js";
import { floatingMarket } from "./scene-floating-market.js";
import { rubberJetty } from "./scene-rubber-jetty.js";
import { longhouse } from "./scene-longhouse.js";
import { nightFerry } from "./scene-night-ferry.js";

export const SCENES = [dawnDock, floatingMarket, rubberJetty, longhouse, nightFerry];

export const TOTAL_DIFFERENCES = SCENES.reduce((n, s) => n + s.differences.length, 0);

// Where a difference sits in panel coordinates (for clicks, rings and hints):
// the changed object in the right panel, or the original spot when removed.
export function differenceSpot(scene, diff) {
  if (diff.type === "added") return { x: diff.add.x, y: diff.add.y };
  const obj = scene.objects.find((o) => o.id === diff.id);
  const to = diff.to || {};
  return { x: to.x ?? obj.x, y: to.y ?? obj.y };
}

// The object list a panel draws: original on the left; on the right every
// difference is applied (removed / recoloured / moved / resized / flipped / added).
export function panelObjects(scene, side) {
  if (side === "left") return scene.objects;
  const byId = new Map(scene.differences.filter((d) => d.id).map((d) => [d.id, d]));
  const out = [];
  for (const obj of scene.objects) {
    const diff = byId.get(obj.id);
    if (!diff) { out.push(obj); continue; }
    if (diff.type === "removed") continue;
    out.push({ ...obj, ...(diff.to || {}) });
  }
  for (const diff of scene.differences) if (diff.type === "added") out.push(diff.add);
  return out;
}
