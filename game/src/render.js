// Canvas renderer: every object in the five landings is drawn from code —
// no images, no fonts, no network. Panels are 590x290 in scene coordinates.
import { panelObjects, differenceSpot } from "./scenes.js";

export const PANEL_W = 590, PANEL_H = 290;
export const PANEL_X = { left: 10, right: 640 }, PANEL_Y = 6;

const rr = (g, x, y, w, h, r = 4) => { g.beginPath(); g.roundRect(x, y, w, h, r); };
const circ = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); };
const tri = (g, x1, y1, x2, y2, x3, y3) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineTo(x3, y3); g.closePath(); };
const line = (g, x1, y1, x2, y2, w = 2) => { g.lineWidth = w; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };
function shade(hex, f) { // darken/lighten a #rrggbb colour
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * f))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ---- backdrop layers per landing (sky, far bank, water, deck) ----
function backdrop(g, scene) {
  const p = scene.palette;
  const sky = g.createLinearGradient(0, 0, 0, 200);
  sky.addColorStop(0, p.sky1); sky.addColorStop(1, p.sky2);
  g.fillStyle = sky; g.fillRect(0, 0, PANEL_W, PANEL_H);
  // far treeline silhouette
  g.fillStyle = p.far; g.beginPath(); g.moveTo(0, 150);
  for (let x = 0; x <= PANEL_W; x += 30) g.lineTo(x, 138 + 14 * Math.abs(Math.sin(x * 0.37)));
  g.lineTo(PANEL_W, 190); g.lineTo(0, 190); g.closePath(); g.fill();
  g.globalAlpha = 0.55;
  for (let x = 18; x < PANEL_W; x += 46) { circ(g, x, 142 + (x % 3) * 4, 17); g.fill(); }
  g.globalAlpha = 1;
  // river
  g.fillStyle = p.water; g.fillRect(0, 196, PANEL_W, PANEL_H - 196);
  g.strokeStyle = p.waterLine; g.globalAlpha = 0.5;
  for (let i = 0; i < 26; i++) {
    const y = 206 + (i * 37) % 76, x = (i * 83) % 540;
    line(g, x, y, x + 26 + (i % 4) * 9, y, 2);
  }
  g.globalAlpha = 1;
  if (scene.backdrop === "dock" || scene.backdrop === "jetty") {
    // plank deck across the foreground
    g.fillStyle = p.ground; g.fillRect(0, 238, PANEL_W, 52);
    g.fillStyle = p.plank;
    for (let x = 0; x < PANEL_W; x += 42) g.fillRect(x + 2, 240, 38, 48);
    g.strokeStyle = shade(p.plank.startsWith("#") ? p.plank : "#8a6234", 0.6);
    line(g, 0, 238, PANEL_W, 238, 3);
    for (let x = 30; x < PANEL_W; x += 92) { g.fillStyle = "#4a3010"; g.fillRect(x, 222, 9, 30); }
  }
  if (scene.backdrop === "market") {
    g.fillStyle = p.far; g.globalAlpha = 0.8; // distant canoes on the channel
    for (const [x, y, w] of [[60, 196, 90], [250, 190, 110], [440, 198, 96]]) {
      tri(g, x, y, x + w, y, x + w - 16, y + 12); g.fill(); g.fillRect(x + 8, y, w - 32, 12);
    }
    g.globalAlpha = 1;
  }
  if (scene.backdrop === "longhouse") {
    g.fillStyle = p.ground; g.fillRect(0, 232, PANEL_W, 58); // porch planks
    g.fillStyle = p.plank;
    for (let x = 0; x < PANEL_W; x += 38) g.fillRect(x + 2, 234, 34, 54);
    g.fillStyle = "#5a3410"; g.fillRect(0, 228, PANEL_W, 7);
  }
  if (scene.backdrop === "ferry") {
    g.fillStyle = "#2a3a55"; g.fillRect(0, 236, PANEL_W, 54); // steel deck
    g.fillStyle = "#3a4f70";
    for (let x = 0; x < PANEL_W; x += 52) g.fillRect(x + 2, 238, 48, 50);
    g.strokeStyle = "#c9d4e4"; // rail
    line(g, 0, 214, PANEL_W, 214, 3); line(g, 0, 228, PANEL_W, 228, 2);
    for (let x = 14; x < PANEL_W; x += 44) line(g, x, 212, x, 238, 2.5);
    g.strokeStyle = "#ffd98a"; g.globalAlpha = 0.75; // string-light wires
    g.beginPath(); g.moveTo(20, 104); g.quadraticCurveTo(300, 148, 580, 108); g.stroke();
    g.globalAlpha = 1;
    g.fillStyle = "#ffe9a8";
    for (let i = 0; i <= 14; i++) { const t = i / 14, x = 20 + 560 * t, y = 104 + 44 * Math.sin(t * Math.PI) + 4 * t; circ(g, x, y + 6, 3.4); g.fill(); }
  }
}

// ---- one drawn object; (x,y) is its base centre, s its scale ----
function drawObject(g, o) {
  const s = o.s, c = o.c, dark = shade(c, 0.62), lite = shade(c, 1.25);
  g.save(); g.translate(o.x, o.y); if (o.flip) g.scale(-1, 1); g.scale(s, s);
  g.fillStyle = "rgba(0,0,0,0.22)"; g.beginPath(); g.ellipse(0, 2, 20, 4.5, 0, 0, Math.PI * 2); g.fill();
  switch (o.kind) {
    case "sun": {
      const glow = g.createRadialGradient(0, 0, 4, 0, 0, 42);
      glow.addColorStop(0, "rgba(255,220,140,0.85)"); glow.addColorStop(1, "rgba(255,220,140,0)");
      g.fillStyle = glow; circ(g, 0, 0, 42); g.fill();
      g.fillStyle = c; circ(g, 0, 0, 19); g.fill();
      g.fillStyle = lite; circ(g, -5, -5, 12); g.fill(); break; }
    case "moon":
      g.fillStyle = c; circ(g, 0, 0, 17); g.fill();
      g.fillStyle = "rgba(20,30,70,0.88)"; circ(g, 8, -5, 14); g.fill();
      g.fillStyle = "#fff"; circ(g, 26, -14, 2); g.fill(); circ(g, -24, 8, 1.6); g.fill(); break;
    case "stars":
      g.fillStyle = c;
      for (const [x, y, r] of [[-26, -8, 2.2], [-8, 6, 1.6], [10, -14, 2.4], [28, 2, 1.7], [2, -2, 1.4], [-34, 12, 1.5], [38, -10, 1.5]]) { circ(g, x, y, r); g.fill(); }
      break;
    case "cloud":
      g.fillStyle = c; g.globalAlpha = 0.92;
      circ(g, -20, 4, 13); g.fill(); circ(g, 0, -4, 17); g.fill(); circ(g, 22, 4, 13); g.fill();
      rr(g, -30, 0, 60, 12, 6); g.fill(); g.globalAlpha = 1; break;
    case "birds":
      g.strokeStyle = c; g.lineWidth = 2.4; g.lineCap = "round";
      for (const [x, y, w] of [[-24, 0, 11], [0, -9, 13], [26, 2, 10]]) {
        g.beginPath(); g.arc(x - w / 2, y, w / 2, Math.PI * 1.15, Math.PI * 1.95); g.stroke();
        g.beginPath(); g.arc(x + w / 2, y, w / 2, Math.PI * 1.05, Math.PI * 1.85); g.stroke();
      } break;
    case "palm":
      g.strokeStyle = "#6b4a26"; line(g, 0, 0, 7, -58, 6);
      g.strokeStyle = c; g.lineWidth = 4; g.lineCap = "round";
      for (let i = 0; i < 7; i++) { const a = -0.3 - i * 0.42;
        g.beginPath(); g.moveTo(7, -58); g.quadraticCurveTo(7 + Math.cos(a) * 26, -58 + Math.sin(a) * 22 - 8, 7 + Math.cos(a) * 42, -58 + Math.sin(a) * 30 + 12); g.stroke(); }
      g.fillStyle = "#8a6234"; circ(g, 3, -54, 4.5); g.fill(); circ(g, 12, -52, 4); g.fill(); break;
    case "tree":
      g.fillStyle = "#5a3c1a"; g.fillRect(-4, -34, 8, 34);
      g.fillStyle = c; circ(g, 0, -52, 24); g.fill(); circ(g, -19, -38, 16); g.fill(); circ(g, 19, -38, 16); g.fill();
      g.fillStyle = lite; circ(g, -8, -58, 13); g.fill(); break;
    case "house":
      g.fillStyle = c; rr(g, -34, -44, 68, 44, 3); g.fill();
      g.fillStyle = dark; tri(g, -42, -44, 42, -44, 0, -74); g.fill();
      g.fillStyle = "#3a2410"; rr(g, -9, -30, 18, 30, 3); g.fill();
      g.strokeStyle = dark; for (let x = -28; x <= 28; x += 14) line(g, x, -44, x, 0, 1.6); break;
    case "longhouse":
      g.fillStyle = c; rr(g, -190, -78, 380, 78, 4); g.fill();
      g.fillStyle = "#4a2a12"; tri(g, -212, -78, 212, -78, 150, -128); g.fill();
      tri(g, -212, -78, -150, -128, 150, -128); g.fill();
      g.fillStyle = "#6b3f16"; g.fillRect(-212, -84, 424, 9);
      g.fillStyle = "#d94f30"; for (let x = -196; x <= 196; x += 28) { tri(g, x, -75, x + 14, -75, x + 7, -62); g.fill(); }
      g.strokeStyle = shade(c, 0.6);
      for (let x = -170; x <= 170; x += 34) line(g, x, -78, x, 0, 2.5);
      g.fillStyle = "#3a2410"; rr(g, -16, -52, 32, 52, 4); g.fill(); break;
    case "window":
      g.fillStyle = "#4a3010"; rr(g, -13, -17, 26, 34, 3); g.fill();
      g.fillStyle = c; rr(g, -10, -14, 20, 28, 2); g.fill();
      g.strokeStyle = "#4a3010"; line(g, 0, -14, 0, 14, 2.4); line(g, -10, 0, 10, 0, 2.4); break;
    case "sign":
      g.fillStyle = "#5a3c1a"; g.fillRect(-3, -26, 6, 26);
      g.fillStyle = c; rr(g, -34, -52, 68, 27, 4); g.fill();
      g.strokeStyle = "#ffd98a"; g.lineWidth = 2; rr(g, -34, -52, 68, 27, 4); g.stroke();
      g.fillStyle = "#ffe9bd"; g.font = "bold 15px Georgia, serif"; g.textAlign = "center";
      g.fillText(o.label || "", 0, -33);
      tri(g, 34, -52, 48, -38, 34, -25); g.fillStyle = c; g.fill(); break;
    case "lamp": {
      const glow = g.createRadialGradient(0, -34, 2, 0, -34, 30);
      glow.addColorStop(0, "rgba(255,190,90,0.8)"); glow.addColorStop(1, "rgba(255,190,90,0)");
      g.fillStyle = glow; circ(g, 0, -34, 30); g.fill();
      g.fillStyle = "#3a2a14"; g.fillRect(-2.5, -26, 5, 26);
      g.fillStyle = c; rr(g, -8, -46, 16, 21, 4); g.fill();
      g.fillStyle = "#fff3c8"; rr(g, -4.5, -42, 9, 13, 3); g.fill();
      g.fillStyle = "#3a2a14"; tri(g, -11, -46, 11, -46, 0, -56); g.fill(); break; }
    case "boat": // klotok: long hull, raised bow, canopy stripe
      g.fillStyle = c; g.beginPath();
      g.moveTo(-78, -16); g.lineTo(66, -16); g.lineTo(86, -34); g.lineTo(58, -2); g.lineTo(-56, -2); g.lineTo(-78, -16);
      g.closePath(); g.fill();
      g.fillStyle = lite; g.fillRect(-78, -20, 146, 6);
      g.fillStyle = dark; g.fillRect(-56, -4, 116, 5);
      g.strokeStyle = "#3a2410"; line(g, 66, -16, 86, -40, 4);
      g.fillStyle = "#ffd98a"; circ(g, 86, -42, 4); g.fill(); break;
    case "canoe":
      g.fillStyle = c; g.beginPath();
      g.moveTo(-62, -12); g.lineTo(62, -12); g.lineTo(44, 2); g.lineTo(-44, 2); g.closePath(); g.fill();
      g.fillStyle = lite; g.fillRect(-62, -15, 124, 5);
      g.strokeStyle = dark; line(g, -40, -4, 40, -4, 2); break;
    case "cabin":
      g.fillStyle = c; rr(g, -52, -42, 104, 42, 5); g.fill();
      g.fillStyle = "#8a4a26"; tri(g, -60, -42, 60, -42, 38, -62); g.fill();
      tri(g, -60, -42, -38, -62, 38, -62); g.fill();
      g.fillStyle = "#2e4a5a";
      for (let x = -38; x <= 38; x += 26) { rr(g, x - 8, -34, 16, 20, 3); g.fill(); }
      g.fillStyle = "#ffd98a"; g.globalAlpha = 0.85;
      for (let x = -38; x <= 38; x += 26) { rr(g, x - 6, -32, 12, 16, 2); g.fill(); }
      g.globalAlpha = 1; break;
    case "flag":
      g.strokeStyle = "#5a3c1a"; line(g, 0, 0, 0, -44, 3);
      g.fillStyle = c; g.beginPath(); g.moveTo(0, -44);
      g.quadraticCurveTo(18, -40, 32, -36); g.quadraticCurveTo(18, -30, 0, -28); g.closePath(); g.fill(); break;
    case "heron":
      g.strokeStyle = "#8a8a92"; line(g, -3, 0, -3, -18, 2.4); line(g, 4, 0, 4, -18, 2.4);
      g.fillStyle = c; g.beginPath(); g.ellipse(0, -26, 17, 10, -0.25, 0, Math.PI * 2); g.fill();
      g.strokeStyle = c; g.lineWidth = 5; g.lineCap = "round";
      g.beginPath(); g.moveTo(12, -30); g.quadraticCurveTo(24, -42, 20, -52); g.stroke();
      g.fillStyle = c; circ(g, 20, -53, 5.5); g.fill();
      g.fillStyle = "#e8a83a"; tri(g, 24, -55, 42, -50, 24, -48); g.fill();
      g.fillStyle = "#1c2440"; circ(g, 21, -54, 1.6); g.fill();
      g.strokeStyle = shade(c, 0.75); line(g, -14, -28, 8, -20, 3); break;
    case "post":
      g.fillStyle = c; rr(g, -6, -44, 12, 44, 3); g.fill();
      g.fillStyle = lite; g.fillRect(-6, -44, 12, 6);
      g.strokeStyle = "#c9a86a"; line(g, -8, -34, 8, -34, 3); line(g, -8, -27, 8, -27, 3); break;
    case "rope":
      g.strokeStyle = c; g.lineWidth = 4;
      for (const r of [15, 10.5, 6]) { g.beginPath(); g.ellipse(0, -4, r, r * 0.45, 0, 0, Math.PI * 2); g.stroke(); } break;
    case "sack":
      g.fillStyle = c; g.beginPath(); g.ellipse(0, -15, 17, 16, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = dark; rr(g, -8, -36, 16, 9, 4); g.fill();
      g.strokeStyle = dark; line(g, -14, -18, 14, -18, 2); line(g, -12, -9, 12, -9, 2); break;
    case "crate":
      g.fillStyle = c; rr(g, -20, -30, 40, 30, 2); g.fill();
      g.strokeStyle = dark; g.lineWidth = 3; rr(g, -20, -30, 40, 30, 2); g.stroke();
      line(g, -20, -30, 20, 0, 2.4); line(g, 20, -30, -20, 0, 2.4); break;
    case "barrel":
      g.fillStyle = c; rr(g, -14, -36, 28, 36, 7); g.fill();
      g.fillStyle = lite; g.beginPath(); g.ellipse(0, -36, 14, 5, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = dark; line(g, -14, -24, 14, -24, 3); line(g, -14, -10, 14, -10, 3); break;
    case "basket":
      g.fillStyle = c; g.beginPath();
      g.moveTo(-20, -22); g.lineTo(20, -22); g.lineTo(14, 0); g.lineTo(-14, 0); g.closePath(); g.fill();
      g.strokeStyle = dark; line(g, -18, -14, 18, -14, 2); line(g, -16, -6, 16, -6, 2);
      g.beginPath(); g.arc(0, -22, 15, Math.PI, 0); g.lineWidth = 3; g.stroke(); break;
    case "fruitpile":
      g.fillStyle = c;
      for (const [x, y] of [[-13, -6], [0, -6], [13, -6], [-7, -15], [7, -15], [0, -23]]) { circ(g, x, y, 8); g.fill(); }
      g.fillStyle = lite; circ(g, -3, -26, 3.4); g.fill();
      g.fillStyle = "#2e7a44"; g.beginPath(); g.ellipse(4, -30, 6, 3, 0.6, 0, Math.PI * 2); g.fill(); break;
    case "durian":
      g.fillStyle = c; circ(g, 0, -14, 15); g.fill();
      g.strokeStyle = dark; g.lineWidth = 2.4;
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2;
        line(g, Math.cos(a) * 12, -14 + Math.sin(a) * 12, Math.cos(a) * 19, -14 + Math.sin(a) * 19, 2.4); }
      g.strokeStyle = "#5a3c1a"; line(g, 0, -28, 3, -36, 3.4); break;
    case "bananas":
      g.strokeStyle = c; g.lineWidth = 6; g.lineCap = "round";
      for (const dx of [-14, -5, 5, 14]) { g.beginPath(); g.arc(dx, -26, 15, Math.PI * 0.15, Math.PI * 0.85); g.stroke(); }
      g.strokeStyle = "#7a9a3a"; line(g, 0, -30, 0, -38, 4); break;
    case "greens":
      g.fillStyle = c;
      for (const [x, y, r] of [[-14, -8, 10], [0, -13, 12], [14, -8, 10], [-6, -20, 9], [8, -20, 9]]) { circ(g, x, y, r); g.fill(); }
      g.fillStyle = lite; circ(g, -4, -17, 6); g.fill(); break;
    case "person":
      g.strokeStyle = "#3a2a1a"; line(g, -5, -16, -7, 0, 5); line(g, 5, -16, 7, 0, 5);
      g.fillStyle = c; rr(g, -10, -40, 20, 26, 7); g.fill();
      g.strokeStyle = c; line(g, -10, -34, -19, -18, 5); line(g, 10, -34, 19, -20, 5);
      g.fillStyle = "#c98a5a"; circ(g, 0, -48, 8.5); g.fill();
      g.fillStyle = "#241407"; g.beginPath(); g.arc(0, -51, 8.5, Math.PI, 0); g.fill(); break;
    case "hat":
      g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, 19, 5.5, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(0, -1, 11, Math.PI, 0); g.fill();
      g.strokeStyle = dark; line(g, -11, -3, 11, -3, 2.6); break;
    case "dog":
      g.fillStyle = c; g.beginPath(); g.ellipse(0, -14, 19, 10, 0, 0, Math.PI * 2); g.fill();
      circ(g, 19, -22, 8.5); g.fill();
      g.fillStyle = dark; g.beginPath(); g.ellipse(15, -27, 4, 7, 0.5, 0, Math.PI * 2); g.fill();
      g.strokeStyle = c; line(g, -17, -18, -27, -28, 4);
      g.strokeStyle = dark; for (const x of [-12, -4, 8, 15]) line(g, x, -8, x, 0, 4);
      g.fillStyle = "#1c1206"; circ(g, 24, -23, 1.8); g.fill(); break;
    case "cat":
      g.fillStyle = c; g.beginPath(); g.ellipse(0, -10, 14, 8.5, 0, 0, Math.PI * 2); g.fill();
      circ(g, 13, -17, 7); g.fill();
      tri(g, 7, -22, 10, -30, 13, -23); g.fill(); tri(g, 14, -23, 18, -30, 20, -21); g.fill();
      g.strokeStyle = c; g.lineWidth = 3.6; g.beginPath(); g.moveTo(-13, -12);
      g.quadraticCurveTo(-24, -16, -22, -28); g.stroke();
      g.fillStyle = "#2e7a44"; circ(g, 15, -17, 1.5); g.fill(); break;
    case "chicken":
      for (const [x, sc] of [[-14, 1], [8, 0.85], [24, 0.7]]) {
        g.save(); g.translate(x, 0); g.scale(sc, sc);
        g.fillStyle = c; g.beginPath(); g.ellipse(0, -9, 11, 8, 0, 0, Math.PI * 2); g.fill();
        circ(g, 10, -16, 5); g.fill();
        g.fillStyle = "#d94f30"; circ(g, 10, -21, 3); g.fill();
        g.fillStyle = "#e8a83a"; tri(g, 14, -17, 21, -14, 14, -12); g.fill();
        g.strokeStyle = dark; line(g, -10, -12, -17, -20, 3);
        g.restore();
      } break;
    case "oar":
      g.strokeStyle = c; line(g, -6, 0, 14, -52, 4.4);
      g.fillStyle = c; g.save(); g.translate(16, -56); g.rotate(0.36);
      g.beginPath(); g.ellipse(0, 0, 6, 14, 0, 0, Math.PI * 2); g.fill(); g.restore(); break;
    case "net":
      g.strokeStyle = c; g.globalAlpha = 0.85; g.lineWidth = 1.6;
      for (let i = -3; i <= 3; i++) { line(g, i * 8, -46, i * 11, 0, 1.6); line(g, -26, -46 + (i + 3) * 7.5, 26, -46 + (i + 3) * 7.5, 1.6); }
      g.globalAlpha = 1; g.fillStyle = "#c23b2e";
      for (const x of [-24, 0, 24]) { circ(g, x, -47, 3.6); g.fill(); } break;
    case "jar":
      g.fillStyle = c; g.beginPath(); g.ellipse(0, -16, 14, 17, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = dark; rr(g, -8, -38, 16, 8, 3); g.fill();
      g.strokeStyle = lite; g.beginPath(); g.ellipse(0, -18, 10, 12, 0, Math.PI * 0.6, Math.PI * 1.3); g.lineWidth = 2.6; g.stroke(); break;
    case "bucket":
      g.fillStyle = c; g.beginPath();
      g.moveTo(-14, -26); g.lineTo(14, -26); g.lineTo(10, 0); g.lineTo(-10, 0); g.closePath(); g.fill();
      g.strokeStyle = dark; g.beginPath(); g.arc(0, -26, 13, Math.PI, 0); g.lineWidth = 2.6; g.stroke();
      g.fillStyle = lite; g.fillRect(-14, -26, 28, 5); break;
    case "umbrella":
      g.strokeStyle = "#5a3c1a"; line(g, 0, 0, 0, -34, 3.4);
      g.fillStyle = c; g.beginPath(); g.arc(0, -32, 40, Math.PI, 0); g.closePath(); g.fill();
      g.fillStyle = lite; g.beginPath(); g.moveTo(0, -72); g.lineTo(-40, -32); g.lineTo(-14, -32); g.closePath(); g.fill();
      g.fillStyle = dark; g.beginPath(); g.moveTo(0, -72); g.lineTo(14, -32); g.lineTo(40, -32); g.closePath(); g.fill();
      g.strokeStyle = "#5a3c1a"; line(g, 0, -72, 0, -80, 3); break;
    case "scale":
      g.strokeStyle = c; line(g, 0, 0, 0, -52, 4.4); line(g, -30, -52, 30, -52, 3.6);
      g.fillStyle = dark; tri(g, -10, 0, 10, 0, 0, -14); g.fill();
      for (const dx of [-30, 30]) {
        g.strokeStyle = c; line(g, dx, -52, dx - 11, -34, 1.8); line(g, dx, -52, dx + 11, -34, 1.8);
        g.fillStyle = "#c9973a"; g.beginPath(); g.arc(dx, -34, 13, 0, Math.PI); g.fill();
      }
      g.fillStyle = "#d94f30"; circ(g, 0, -52, 4.4); g.fill(); break;
    case "rubbersheet":
      g.fillStyle = c; rr(g, -21, -58, 42, 58, 4); g.fill();
      g.strokeStyle = dark; g.lineWidth = 2; rr(g, -21, -58, 42, 58, 4); g.stroke();
      g.globalAlpha = 0.5; g.strokeStyle = dark;
      for (let y = -46; y < -6; y += 11) line(g, -18, y, 18, y, 1.6);
      g.globalAlpha = 1; break;
    case "rail":
      g.strokeStyle = c; line(g, -240, 0, 240, 0, 4);
      for (const x of [-220, -110, 0, 110, 220]) line(g, x, 0, x, 66, 4); break;
    case "bicycle":
      g.strokeStyle = "#2a2a32"; g.lineWidth = 3;
      circ(g, -24, -13, 13); g.stroke(); circ(g, 24, -13, 13); g.stroke();
      g.strokeStyle = c; g.lineWidth = 3.4;
      line(g, -24, -13, -4, -34, 3.4); line(g, -4, -34, 18, -34, 3.4);
      line(g, 18, -34, 24, -13, 3.4); line(g, -4, -34, 2, -13, 3.4); line(g, 2, -13, -24, -13, 3.4);
      g.strokeStyle = "#2a2a32"; line(g, -12, -38, 2, -38, 4); line(g, 18, -34, 22, -42, 3.4);
      line(g, 14, -43, 28, -41, 3.4); break;
    case "table":
      g.fillStyle = c; rr(g, -32, -26, 64, 7, 2); g.fill();
      g.fillStyle = dark; g.fillRect(-27, -19, 6, 19); g.fillRect(21, -19, 6, 19);
      g.fillStyle = "#c23b4a"; g.fillRect(-32, -26, 64, 3); break;
    case "cup":
      g.fillStyle = c; rr(g, -8, -14, 16, 14, 3); g.fill();
      g.strokeStyle = dark; g.beginPath(); g.arc(10, -7, 5.5, -1.2, 1.2); g.lineWidth = 2.6; g.stroke();
      g.fillStyle = "#5a3410"; g.fillRect(-8, -14, 16, 4); break;
    case "thermos":
      g.fillStyle = c; rr(g, -8, -30, 16, 30, 5); g.fill();
      g.fillStyle = lite; rr(g, -8, -38, 16, 9, 3); g.fill();
      g.fillStyle = "rgba(255,255,255,0.75)"; g.fillRect(-8, -20, 16, 4); break;
    case "carving":
      g.fillStyle = "#5a3410"; rr(g, -11, -64, 22, 64, 3); g.fill();
      g.strokeStyle = c; g.lineWidth = 3.4;
      for (let y = -56; y <= -12; y += 15) {
        g.beginPath(); g.moveTo(-8, y); g.lineTo(0, y - 8); g.lineTo(8, y); g.lineTo(0, y + 7); g.closePath(); g.stroke();
      }
      g.fillStyle = c; circ(g, 0, -68, 6); g.fill(); break;
    case "gong":
      g.strokeStyle = "#5a3410"; line(g, -24, 0, -24, -58, 5); line(g, 24, 0, 24, -58, 5);
      line(g, -28, -58, 28, -58, 5);
      g.fillStyle = c; circ(g, 0, -32, 21); g.fill();
      g.fillStyle = lite; circ(g, 0, -32, 14); g.fill();
      g.fillStyle = dark; circ(g, 0, -32, 6.5); g.fill();
      g.strokeStyle = "#8a2e2e"; line(g, -10, -56, -6, -46, 2.4); line(g, 10, -56, 6, -46, 2.4); break;
    case "mat":
      g.fillStyle = c; g.beginPath();
      g.moveTo(-40, 0); g.lineTo(40, 0); g.lineTo(30, -13); g.lineTo(-30, -13); g.closePath(); g.fill();
      g.strokeStyle = "rgba(255,240,210,0.8)"; g.lineWidth = 2;
      for (let x = -30; x <= 30; x += 12) line(g, x, -1, x * 0.78, -12, 2); break;
    case "textile":
      g.fillStyle = c; rr(g, -17, -62, 34, 62, 3); g.fill();
      g.fillStyle = "rgba(255,233,189,0.9)";
      for (let y = -52; y <= -12; y += 14) { tri(g, -12, y, 0, y - 8, 12, y); g.fill(); }
      g.strokeStyle = dark; line(g, -17, -62, 17, -62, 4); break;
    case "mast":
      g.strokeStyle = c; line(g, 0, 0, 0, -104, 5); line(g, -34, -78, 34, -78, 3.4);
      g.strokeStyle = "rgba(220,232,255,0.6)"; line(g, 0, -104, -58, -6, 1.6); line(g, 0, -104, 58, -6, 1.6); break;
    case "bench":
      g.fillStyle = c; rr(g, -44, -24, 88, 7, 2); g.fill(); rr(g, -44, -44, 88, 6, 2); g.fill();
      g.fillStyle = dark; g.fillRect(-38, -17, 6, 17); g.fillRect(32, -17, 6, 17);
      g.fillRect(-38, -44, 5, 24); g.fillRect(33, -44, 5, 24); break;
    case "suitcase":
      g.fillStyle = c; rr(g, -24, -30, 48, 30, 5); g.fill();
      g.strokeStyle = dark; g.lineWidth = 3; rr(g, -24, -30, 48, 30, 5); g.stroke();
      line(g, -24, -15, 24, -15, 2.4);
      g.strokeStyle = "#3a2410"; g.beginPath(); g.arc(0, -30, 10, Math.PI, 0); g.lineWidth = 3.4; g.stroke();
      g.fillStyle = "#ffd98a"; rr(g, 8, -24, 11, 8, 2); g.fill(); break;
    case "lifering":
      g.fillStyle = c; circ(g, 0, -18, 19); g.fill();
      g.fillStyle = "#2a3a55"; circ(g, 0, -18, 10); g.fill();
      g.fillStyle = "#d94f30";
      for (const a of [0.4, 1.97, 3.54, 5.11]) {
        g.save(); g.translate(Math.cos(a) * 14.5, -18 + Math.sin(a) * 14.5); g.rotate(a);
        g.fillRect(-5, -6, 10, 12); g.restore();
      } break;
    default:
      g.fillStyle = c; circ(g, 0, -14, 13); g.fill();
  }
  g.restore();
}

// ---- one panel: backdrop, objects back-to-front, labels, gold rings ----
export function drawPanel(g, scene, side, state) {
  g.save();
  rr(g, 0, 0, PANEL_W, PANEL_H, 10); g.clip();
  backdrop(g, scene);
  // Structures first (so their windows/signs paint over them), then back-to-front by base line.
  const layer = { longhouse: -3, house: -2, cabin: -2, rail: -1, mast: -1 };
  const objects = [...panelObjects(scene, side)]
    .sort((a, b) => (layer[a.kind] || 0) - (layer[b.kind] || 0) || a.y - b.y);
  for (const o of objects) drawObject(g, o);
  // panel label ribbon
  g.fillStyle = "rgba(20,10,2,0.78)"; rr(g, 10, 8, side === "left" ? 118 : 218, 26, 7); g.fill();
  g.fillStyle = "#ffd98a"; g.font = "bold 15px Georgia, serif"; g.textAlign = "left";
  g.fillText(side === "left" ? "ORIGINAL" : `WITH ${scene.differences.length} DIFFERENCES`, 20, 26);
  // gold rings on both panels for every find
  for (const i of state.found) {
    const spot = differenceSpot(scene, scene.differences[i]);
    g.strokeStyle = "#ffd94d"; g.lineWidth = 4;
    circ(g, spot.x, spot.y - 16, 27); g.stroke();
    g.strokeStyle = "rgba(120,70,0,0.9)"; g.lineWidth = 1.6;
    circ(g, spot.x, spot.y - 16, 30); g.stroke();
  }
  // hint pulse
  if (state.hintIndex != null && !state.found.has(state.hintIndex)) {
    const spot = differenceSpot(scene, scene.differences[state.hintIndex]);
    const r = 30 + 7 * Math.sin(state.now / 160);
    g.strokeStyle = "#7ef0d4"; g.lineWidth = 4; g.setLineDash([8, 6]);
    circ(g, spot.x, spot.y - 16, r); g.stroke(); g.setLineDash([]);
  }
  // wrong-click flash
  if (state.flash && state.flash.side === side && state.now - state.flash.at < 650) {
    const { x, y } = state.flash;
    g.strokeStyle = "#ff5040"; g.lineWidth = 5; g.lineCap = "round";
    line(g, x - 13, y - 13, x + 13, y + 13, 5); line(g, x + 13, y - 13, x - 13, y + 13, 5);
  }
  g.restore();
  g.strokeStyle = "#d9a441"; g.lineWidth = 2.5; rr(g, 0, 0, PANEL_W, PANEL_H, 10); g.stroke();
}

// ---- whole stage: two panels, magnifier lens, keyboard crosshair ----
export function drawStage(g, scene, state) {
  g.fillStyle = "#1c0f03"; g.fillRect(0, 0, 1240, 302);
  for (const side of ["left", "right"]) {
    g.save(); g.translate(PANEL_X[side], PANEL_Y);
    drawPanel(g, scene, side, state);
    g.restore();
  }
  if (state.lens && state.mouse) {
    const { x, y, side } = state.mouse, R = 74, Z = 1.9;
    g.save(); circ(g, x, y, R); g.clip();
    g.translate(x, y); g.scale(Z, Z);
    g.translate(-(x - PANEL_X[side]), -(y - PANEL_Y));
    drawPanel(g, scene, side, state);
    g.restore();
    g.strokeStyle = "#ffd98a"; g.lineWidth = 4; circ(g, x, y, R); g.stroke();
    g.strokeStyle = "#5a3410"; g.lineWidth = 7; line(g, x + R * 0.72, y + R * 0.72, x + R * 1.12, y + R * 1.12, 7);
  }
  if (state.crosshair) {
    const { side, x, y } = state.crosshair;
    const cx = PANEL_X[side] + x, cy = PANEL_Y + y;
    g.strokeStyle = "#7ef0d4"; g.lineWidth = 2.6;
    circ(g, cx, cy, 17); g.stroke();
    line(g, cx - 26, cy, cx - 8, cy, 2.6); line(g, cx + 8, cy, cx + 26, cy, 2.6);
    line(g, cx, cy - 26, cx, cy - 8, 2.6); line(g, cx, cy + 8, cx, cy + 26, 2.6);
  }
}
