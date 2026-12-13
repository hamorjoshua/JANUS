import test from "node:test";
import assert from "node:assert/strict";
import { initRun, simulateAction, legalActions } from "../src/engine.js";
test("seeded runs replay exactly through JSON and only legal actions advance play", () => {
  for (const seed of [1, 19, 75]) {
    let original = initRun(seed),
      random = seed;
    assert.deepEqual(original, initRun(seed));
    assert.throws(() => simulateAction(original, ["invalid"]));
    for (let turn = 0; turn < 380 && !original.result; turn++) {
      const snapshot = JSON.stringify(original),
        actions = legalActions(original);
      assert.ok(actions.length, "nonterminal position has a move");
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      const a = actions[random % actions.length],
        next = simulateAction(original, a);
      assert.equal(JSON.stringify(original), snapshot);
      assert.deepEqual(next, simulateAction(JSON.parse(snapshot), a));
      original = next;
    }
    assert.ok(["Victory", "Defeat"].includes(original.result));
    assert.deepEqual(legalActions(original), []);
  }
});

test("a fast shield stops detonation and preserves deferred targeting", () => {
  const s = initRun();
  const a = legalActions(s).find(
    (a) => a[0] === "Shield 2" && a[1] === "C0" && a[3] === "Damage 3",
  );
  const next = simulateAction(s, a);
  assert.equal(next.pool, 6);
  assert.equal(next.phase, "Slow");
  assert.equal(next.lock, 3);
  const after = simulateAction(next, ["Damage 3", "C0", "Resolve"]);
  assert.deepEqual(after.cooldown, [1, 3]);
  assert.equal(after.turn, 2);
});
