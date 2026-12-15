// Deterministic screenshot staging via ?shot=1..4 — real mid-game states of
// the real game (found rings, HUD, log), never a mock-up or a menu cover.
//  1 cover:   05:40 Sampit Dawn Dock, 4 found, 6 left, full HUD + log
//  2 dense:   17:45 Longhouse Porch, 5 found, 8 left, hint pulsing
//  3 map:     Floating Market behind the 5-landing map + How to play panel
//  4 night:   21:20 Night Ferry Deck, 6 found, 8 left, streak running

function stage(engine, sceneIndex, foundIdx, { score, streak, timeLeft, hintsLeft, hintIndex = null }) {
  engine.startScene(sceneIndex);
  engine.found = new Set(foundIdx);
  engine.sceneScore = score; engine.totalScore = score;
  engine.totalFound = foundIdx.length; engine.totalClicks = foundIdx.length + 1;
  engine.streak = streak; engine.timeLeft = timeLeft;
  engine.hintsLeft = hintsLeft; engine.hintIndex = hintIndex;
  engine.log = foundIdx.map((i, k) =>
    `Found: ${engine.scene.differences[i].name} (+${100 + k * 40})${k > 1 ? " Streak bonus" : ""}`);
  engine.emit();
}

export function applyShot(engine, ui) {
  const shot = new URLSearchParams(location.search).get("shot");
  if (!shot) return false;
  engine.lens = false; // keep the staged panels clean of the magnifier
  if (shot === "1" || shot === "cover") {
    stage(engine, 0, [0, 1, 3, 6], { score: 460, streak: 2, timeLeft: 103, hintsLeft: 2 });
  } else if (shot === "2" || shot === "dense") {
    stage(engine, 3, [0, 1, 3, 5, 9], { score: 1240, streak: 3, timeLeft: 128, hintsLeft: 2, hintIndex: 2 });
    engine.cleared = new Set([0, 1, 2]);
  } else if (shot === "3" || shot === "map") {
    stage(engine, 1, [0, 1, 4], { score: 380, streak: 1, timeLeft: 121, hintsLeft: 3 });
    engine.cleared = new Set([0]);
    ui.showHowto(true);
  } else if (shot === "4" || shot === "night") {
    stage(engine, 4, [0, 1, 4, 6, 10, 13], { score: 2180, streak: 4, timeLeft: 141, hintsLeft: 1 });
    engine.cleared = new Set([0, 1, 2, 3]);
  } else return false;
  engine.frozen = true; // freeze the clock so the shot is byte-stable
  engine.emit();
  return true;
}
