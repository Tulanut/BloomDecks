// Run: node test-engine.js
const assert = require('assert');
const E = require('./engine.js');

// 1. Pre-loaded Daily Life deck (32 cards, 75 pts) & 3000 simulated full cycles
const s0 = E.newCycle('daily');
const daily = E.getDeck(s0, 'daily');
assert.strictEqual(E.totalCards(daily), 32);
assert.strictEqual(E.totalPts(daily), 75);

let failures = 0;
for (let run = 0; run < 3000; run++) {
  const s = E.newCycle('daily');
  while (true) {
    while (E.canDraw(s)) E.draw(s);
    const ds = E.getDeckState(s, 'daily');
    if (E.handPts(s) > 5) { failures++; break; }
    ds.hand.forEach((h) => { if (!h.done) E.toggle(s, h.uid); });
    if (E.dailyDone(s) !== 5 || !E.isPostDailyCap(s)) { failures++; break; }
    if (E.isCycleComplete(s)) break;
    if (!E.advance(s)) { failures++; break; }
  }
  if (s.day !== 15 || E.cyclePts(s) !== 75 || E.getDeckState(s, 'daily').stack.length !== 0) failures++;
}
assert.strictEqual(failures, 0, '3000 Daily Life cycles must all complete cleanly at 15 days / 75 pts');

// 2. Smart point-capped draw & Daily Swap
const sw = E.newCycle('daily');
assert.strictEqual(sw.swapsLeft, 1);
const firstDraw = E.draw(sw);
assert.ok(firstDraw);
const firstPts = E.ptsOf(E.getActiveDeck(sw), firstDraw.uid);
assert.ok(firstPts <= 5);
if (E.canSwap(sw, firstDraw.uid)) {
  const res = E.swap(sw, firstDraw.uid);
  assert.ok(res && res.newUid !== firstDraw.uid);
  assert.strictEqual(sw.swapsLeft, 0);
  assert.strictEqual(E.canSwap(sw, res.newUid), false, 'Only 1 swap per day');
  assert.ok(E.getDeckState(sw, 'daily').stack.includes(firstDraw.uid), 'Swapped card returns to stack');
  assert.ok(E.handPts(sw) <= 5, 'Hand stays <= 5 pts after swap');
}

// Check off remaining cards to hit 5/5 -> Post-5/5 + Draw 1 Extra Card & Next Day
while (E.canDraw(sw)) E.draw(sw);
assert.strictEqual(E.handPts(sw), 5);
E.getDeckState(sw, 'daily').hand.forEach((h) => { if (!h.done) E.toggle(sw, h.uid); });
assert.strictEqual(E.dailyDone(sw), 5);
assert.strictEqual(E.isPostDailyCap(sw), true);
assert.strictEqual(E.canDraw(sw), false);
assert.strictEqual(E.canDrawExtra(sw), true);

const extra = E.drawExtra(sw);
assert.ok(extra);
assert.strictEqual(sw.extraUsedToday, true);
assert.strictEqual(E.canDrawExtra(sw), false, 'Only 1 extra card per day');

// Unchecked extra card returns to stack on Next Day, and swap/extra flags reset
const extraUid = extra.uid;
assert.strictEqual(E.advance(sw), true);
assert.strictEqual(sw.day, 2);
assert.strictEqual(sw.banked, 5);
assert.strictEqual(sw.swapsLeft, 1);
assert.strictEqual(sw.extraUsedToday, false);
assert.ok(E.getDeckState(sw, 'daily').stack.includes(extraUid), 'Unchecked extra card returns to stack on Next Day');

// 3. Remaining summary check
const summary = E.remainingSummary(sw, 'daily');
const sumTotal = summary.reduce((a, e) => a + e.count, 0);
assert.strictEqual(sumTotal, E.getDeckState(sw, 'daily').stack.length);

// 4. Pre-loaded University Study deck exact counts & shared Guardian Tree
const study = E.getDeck(s0, 'study');
assert.strictEqual(E.totalCards(study), 12);
assert.strictEqual(E.totalPts(study), 29);
assert.deepStrictEqual([...new Set(study.types.map((t) => t.subject))], ['KT34302 Technopreneurship', 'Database Systems']);

E.switchDeck(sw, 'study');
while (E.canDraw(sw)) E.draw(sw);
E.getDeckState(sw, 'study').hand.forEach((h) => { if (!h.done) E.toggle(sw, h.uid); });
assert.strictEqual(E.cyclePts(sw), 5 + E.dailyDone(sw));

const custom = E.createCustomDeck(sw, 'Finals Sprint');
E.addCardsToDeck(sw, custom.id, [{ subject: 'Algorithms', name: 'Trace DP Table', pts: 2, copies: 3 }]);
assert.strictEqual(E.totalCards(custom), 3);

// Reset 15-Day Cycle preserves custom deck and resets to Day 1 (0 pts)
E.restartCycle(sw);
assert.strictEqual(sw.day, 1);
assert.strictEqual(sw.banked, 0);
assert.strictEqual(sw.swapsLeft, 1);
assert.strictEqual(sw.extraUsedToday, false);
assert.strictEqual(E.cyclePts(sw), 0);
assert.ok(E.getDeck(sw, custom.id));

console.log('OK: 3000 cycles, smart point-capped draw, daily swap, post-5/5 extra draw & next day, remaining summary, and reset all passed');
