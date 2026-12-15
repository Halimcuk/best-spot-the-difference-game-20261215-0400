// Five Landings — bootstrap, HUD wiring and game flow.
// Five Landings — a Kahayan River spot-the-difference: 5 scenes, 60 differences,
// 3 hints a scene, streak scoring, magnifier + keyboard play.
import { SCENES, TOTAL_DIFFERENCES } from "./scenes.js";
import { Engine } from "./engine.js";
import { drawStage, PANEL_X, PANEL_Y, PANEL_W, PANEL_H } from "./render.js";
import { sfx } from "./audio.js";
import { applyShot } from "./shots.js";

const $ = (id) => document.getElementById(id);
const canvas = $("stage"), g = canvas.getContext("2d");
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.ceil(s % 60) % 60).padStart(2, "0")}`;

let bannerFor = null;
let engine = null; // assigned below; updateHud guards the constructor's first emit
engine = new Engine(updateHud);

function buildSceneMap() {
  const nav = $("scene-map"); nav.innerHTML = "";
  SCENES.forEach((scene, i) => {
    const b = document.createElement("button");
    b.innerHTML = `<span class="t">${scene.time}</span> <span class="n">${scene.name}</span>` +
      `<span class="d">${scene.differences.length} differences${engine.cleared.has(i) ? " · cleared ✓" : ""}</span>`;
    b.className = [i === engine.sceneIndex ? "active" : "", engine.cleared.has(i) ? "done" : ""].join(" ");
    b.onclick = () => { engine.startScene(i); bannerFor = null; };
    nav.appendChild(b);
  });
  $("howto-scenes").innerHTML = SCENES.map((s) =>
    `<li><b>${s.time} ${s.name}</b> — ${s.differences.length} differences</li>`).join("");
}

function updateHud() {
  if (!engine) return;
  const scene = engine.scene;
  $("scene-kicker").textContent = `SCENE ${engine.sceneIndex + 1} OF 5 · ${TOTAL_DIFFERENCES} DIFFERENCES IN ALL`;
  $("scene-name").textContent = `${scene.time} ${scene.name}`;
  $("counter-big").textContent = engine.left;
  $("hud-time").textContent = fmt(Math.max(0, engine.timeLeft));
  $("time-bar").style.width = `${(engine.timeLeft / scene.seconds) * 100}%`;
  $("hud-score").textContent = engine.totalScore;
  $("hud-streak").textContent = `×${engine.multiplier}`;
  $("hud-found").textContent = `${engine.found.size} / ${scene.differences.length}`;
  $("btn-hint").textContent = `Hint (${engine.hintsLeft}) · −10s`;
  $("btn-pause").textContent = engine.paused && !engine.over ? "Resume" : "Pause";
  const log = engine.log.slice(-3);
  $("log").textContent = log.length
    ? log.join("  ·  ")
    : "Found so far: nothing yet — the klotok is waiting.";
  buildSceneMap();
  showBanner();
}

function showBanner() {
  const banner = $("banner");
  const key = engine.over ? `${engine.sceneIndex}:${engine.over}:${engine.finished}` : null;
  if (key === bannerFor) return;
  bannerFor = key;
  if (!engine.over) { banner.hidden = true; return; }
  const scene = engine.scene;
  if (engine.over === "failed") {
    banner.innerHTML = `<div>The klotok left ${scene.name}…</div>` +
      `<div>${engine.left} differences were still hiding. The ferryman waits for no one — but he will wait for a retry.</div>` +
      `<button id="banner-btn">Retry ${scene.name}</button>`;
    banner.hidden = false;
    $("banner-btn").onclick = () => { bannerFor = null; engine.startScene(engine.sceneIndex); };
  } else if (engine.finished) {
    const acc = engine.totalClicks ? Math.round((engine.totalFound / engine.totalClicks) * 100) : 100;
    banner.innerHTML = `<div>All five landings cleared — the Kahayan is yours.</div>` +
      `<div class="grade">Grade ${engine.grade()}</div>` +
      `<div>Score ${engine.totalScore} · ${TOTAL_DIFFERENCES} differences · accuracy ${acc}% · ` +
      `river time ${fmt(engine.totalTime)}</div><button id="banner-btn">Ride the river again</button>`;
    banner.hidden = false;
    $("banner-btn").onclick = () => location.reload();
  } else {
    const next = SCENES[engine.sceneIndex + 1];
    banner.innerHTML = `<div>${scene.time} ${scene.name} — cleared!</div>` +
      `<div>Score ${engine.totalScore} · next landing ${next.time} ${next.name}, ${next.differences.length} differences</div>` +
      `<button id="banner-btn">Sail to ${next.name}</button>`;
    banner.hidden = false;
    $("banner-btn").onclick = () => { bannerFor = null; engine.startScene(engine.sceneIndex + 1); };
  }
}

const ui = { showHowto(show) { $("howto").hidden = !show; } };
$("btn-hint").onclick = () => engine.hint();
$("btn-restart").onclick = () => { bannerFor = null; engine.startScene(engine.sceneIndex); };
$("btn-pause").onclick = () => { engine.paused = !engine.paused; updateHud(); };
$("btn-how").onclick = () => ui.showHowto($("howto").hidden);
$("btn-how-close").onclick = () => ui.showHowto(false);
$("btn-mute").onclick = (e) => { e.target.textContent = sfx.toggleMute() ? "Sound off" : "Sound on"; };

function panelPoint(ev) {
  const r = canvas.getBoundingClientRect();
  const x = (ev.clientX - r.left) * (canvas.width / r.width);
  const y = (ev.clientY - r.top) * (canvas.height / r.height);
  for (const side of ["left", "right"]) {
    const px = x - PANEL_X[side], py = y - PANEL_Y;
    if (px >= 0 && px <= PANEL_W && py >= 0 && py <= PANEL_H) return { side, x, y, px, py };
  }
  return null;
}
canvas.addEventListener("mousemove", (ev) => {
  const p = panelPoint(ev);
  engine.mouse = p ? { x: p.x, y: p.y, side: p.side } : null;
});
canvas.addEventListener("mouseleave", () => { engine.mouse = null; });
canvas.addEventListener("click", (ev) => {
  const p = panelPoint(ev);
  if (p) engine.guess(p.side, p.px, p.py);
});

const STEP = 14;
addEventListener("keydown", (ev) => {
  const k = ev.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) ev.preventDefault();
  if (k === "arrowleft" || k === "a") engine.moveCrosshair(-STEP, 0);
  else if (k === "arrowright" || k === "d") engine.moveCrosshair(STEP, 0);
  else if (k === "arrowup" || k === "w") engine.moveCrosshair(0, -STEP);
  else if (k === "arrowdown" || k === "s") engine.moveCrosshair(0, STEP);
  else if (k === "enter" || k === " ") engine.guessCrosshair();
  else if (k === "h") engine.hint();
  else if (k === "r") { bannerFor = null; engine.startScene(engine.sceneIndex); }
  else if (k === "p") { engine.paused = !engine.paused; updateHud(); }
  else if (k === "l") engine.lens = !engine.lens;
  else if (k === "m") $("btn-mute").click();
  else if (k >= "1" && k <= "5") { bannerFor = null; engine.startScene(Number(k) - 1); }
});

applyShot(engine, ui);
updateHud();

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  engine.now = now;
  engine.tick(dt, now);
  drawStage(g, engine.scene, engine);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
