// Game engine: timer, score, streak multiplier, hints, clicks, keyboard
// crosshair and the magnifier lens state for Five Landings.
// Rules: click either panel; wrong click −5s; 3 hints a scene at −10s each;
// finds within 6 seconds chain the streak up to ×5; beat the clock or retry.
import { SCENES, differenceSpot } from "./scenes.js";
import { sfx } from "./audio.js";

export const HINTS_PER_SCENE = 3, WRONG_PENALTY = 5, HINT_COST = 10, HIT_RADIUS = 34;

export class Engine {
  constructor(onChange) {
    this.onChange = onChange;
    this.sceneIndex = 0;
    this.totalScore = 0; this.totalClicks = 0; this.totalFound = 0; this.totalTime = 0;
    this.cleared = new Set();
    this.mouse = null; this.lens = true; this.crosshair = null;
    this.startScene(0);
  }
  get scene() { return SCENES[this.sceneIndex]; }
  get left() { return this.scene.differences.length - this.found.size; }
  get multiplier() { return Math.min(5, 1 + this.streak); }

  startScene(i) {
    this.sceneIndex = i;
    this.found = new Set();
    this.hintsLeft = HINTS_PER_SCENE;
    this.hintIndex = null;
    this.timeLeft = this.scene.seconds;
    this.sceneScore = 0; this.streak = 0; this.lastFindAt = -Infinity;
    this.paused = false; this.over = null; this.flash = null;
    this.log = [];
    this.emit();
  }
  emit() { this.onChange?.(this); }

  tick(dt, now) {
    this.now = now;
    if (this.frozen) return; // screenshot staging holds the clock still
    if (!this.paused && !this.over) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) {
        this.timeLeft = 0; this.over = "failed"; sfx.fail();
        this.log.push(`the klotok left ${this.scene.name} without you — retry the landing`);
      }
      this.emit();
    }
  }

  guess(side, x, y) {
    if (this.paused || this.over) return;
    this.totalClicks++;
    let best = -1, bestDist = HIT_RADIUS;
    this.scene.differences.forEach((diff, i) => {
      if (this.found.has(i)) return;
      const spot = differenceSpot(this.scene, diff);
      const d = Math.hypot(spot.x - x, spot.y - 16 - y);
      if (d < bestDist) { bestDist = d; best = i; }
    });
    if (best >= 0) {
      const now = performance.now();
      this.streak = now - this.lastFindAt < 6000 ? this.streak + 1 : 0;
      this.lastFindAt = now;
      const points = 100 * this.multiplier + Math.round(this.timeLeft / 3);
      this.found.add(best); this.totalFound++;
      this.sceneScore += points; this.totalScore += points;
      if (this.hintIndex === best) this.hintIndex = null;
      const bonus = this.streak > 0 ? ` Streak bonus ×${this.multiplier}` : "";
      this.log.push(`Found: ${this.scene.differences[best].name} (+${points})${bonus}`);
      sfx.found(this.streak);
      if (this.left === 0) {
        this.over = "cleared"; this.cleared.add(this.sceneIndex);
        this.totalTime += this.scene.seconds - this.timeLeft;
        const timeBonus = Math.round(this.timeLeft) * 2;
        this.sceneScore += timeBonus; this.totalScore += timeBonus;
        this.log.push(`${this.scene.name} cleared with ${Math.ceil(this.timeLeft)}s to spare (+${timeBonus} time bonus)`);
        sfx.clear();
      }
    } else {
      this.streak = 0;
      this.timeLeft = Math.max(0, this.timeLeft - WRONG_PENALTY);
      this.flash = { side, x, y, at: performance.now() };
      this.log.push(`nothing changed there (−${WRONG_PENALTY}s)`);
      sfx.wrong();
      if (this.timeLeft <= 0) { this.over = "failed"; sfx.fail(); }
    }
    this.emit();
  }

  hint() {
    if (this.paused || this.over || this.hintsLeft <= 0) return;
    const remaining = this.scene.differences.map((_, i) => i).filter((i) => !this.found.has(i));
    if (!remaining.length) return;
    this.hintsLeft--;
    this.timeLeft = Math.max(0, this.timeLeft - HINT_COST);
    this.hintIndex = remaining[Math.floor(Math.random() * remaining.length)];
    this.log.push(`the ferryman points (−${HINT_COST}s, ${this.hintsLeft} hints left)`);
    sfx.hint();
    this.emit();
  }

  moveCrosshair(dx, dy) {
    if (!this.crosshair) this.crosshair = { side: "right", x: 295, y: 150 };
    const c = this.crosshair;
    c.x += dx; c.y += dy;
    if (c.x < 8 && c.side === "right") { c.side = "left"; c.x = 582; }
    if (c.x > 582 && c.side === "left") { c.side = "right"; c.x = 8; }
    c.x = Math.max(8, Math.min(582, c.x));
    c.y = Math.max(10, Math.min(282, c.y));
    this.emit();
  }
  guessCrosshair() {
    if (this.crosshair) this.guess(this.crosshair.side, this.crosshair.x, this.crosshair.y);
  }

  grade() {
    const accuracy = this.totalClicks ? this.totalFound / this.totalClicks : 1;
    if (this.totalScore >= 9000 && accuracy >= 0.85) return "S";
    if (this.totalScore >= 7000) return "A";
    if (this.totalScore >= 5000) return "B";
    return "C";
  }
  get finished() { return this.cleared.size === SCENES.length; }
}
