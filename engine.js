/* BloomDecks engine — pure, client-side multi-deck logic (no DOM). */
(function (root) {
  'use strict';

  const CYCLE_DAYS = 15;
  const PER_DAY = 5;
  const CYCLE_TARGET = 75;

  const BUILTIN_DECKS = [
    {
      id: 'daily',
      name: 'Daily Life',
      builtin: true,
      editable: false,
      types: [
        { id: 'sweep',    subject: '', name: 'Sweep Kitchen Floor',          pts: 1, copies: 5 },
        { id: 'dishes',   subject: '', name: 'Wash Dishes & Wipe Sink',      pts: 1, copies: 5 },
        { id: 'trash',    subject: '', name: 'Take Out Trash',               pts: 2, copies: 5 },
        { id: 'tidy',     subject: '', name: 'Tidy Desk & Bed',              pts: 2, copies: 4 },
        { id: 'vacuum',   subject: '', name: 'Vacuum Bedroom',               pts: 3, copies: 3 },
        { id: 'bathroom', subject: '', name: 'Clean Bathroom',               pts: 3, copies: 4 },
        { id: 'laundry',  subject: '', name: 'Do Laundry & Fold Clothes',    pts: 4, copies: 4 },
        { id: 'sheets',   subject: '', name: 'Change Bedsheets & Meal Prep', pts: 5, copies: 2 }
      ]
    },
    {
      id: 'study',
      name: 'University Study',
      builtin: true,
      editable: true,
      types: [
        { id: 'kt_slides',    subject: 'KT34302 Technopreneurship', name: 'Review Lecture Slides',     pts: 1, copies: 3 },
        { id: 'kt_interview', subject: 'KT34302 Technopreneurship', name: 'Draft Interview Notes',     pts: 3, copies: 2 },
        { id: 'kt_proto',     subject: 'KT34302 Technopreneurship', name: 'Build Prototype Iteration', pts: 4, copies: 2 },
        { id: 'db_sql',       subject: 'Database Systems',          name: 'Practice SQL Queries',      pts: 2, copies: 3 },
        { id: 'db_lab',       subject: 'Database Systems',          name: 'Complete Lab Tutorial',     pts: 3, copies: 2 }
      ]
    }
  ];

  const clone = (o) => JSON.parse(JSON.stringify(o));
  const clampInt = (n, min, max, fallback) => {
    const v = parseInt(n, 10);
    if (Number.isNaN(v)) return fallback;
    return Math.max(min, Math.min(max, v));
  };

  const typeIdOf = (uid) => uid.slice(0, uid.lastIndexOf('-'));
  const typeOf = (deck, uid) => deck && deck.types.find((t) => t.id === typeIdOf(uid));
  const ptsOf = (deck, uid, handItem) => {
    const t = typeOf(deck, uid);
    if (t) return t.pts;
    return handItem && typeof handItem._pts === 'number' ? handItem._pts : 0;
  };
  const totalPts = (deck) => deck.types.reduce((a, t) => a + t.pts * t.copies, 0);
  const totalCards = (deck) => deck.types.reduce((a, t) => a + t.copies, 0);

  function buildStack(deck) {
    const s = [];
    deck.types.forEach((t) => {
      for (let i = 1; i <= t.copies; i++) s.push(t.id + '-' + i);
    });
    return s;
  }

  function getDeck(s, deckId) {
    if (!s || !Array.isArray(s.decks)) {
      return clone(BUILTIN_DECKS.find((d) => d.id === deckId) || BUILTIN_DECKS[0]);
    }
    return s.decks.find((d) => d.id === deckId) || s.decks[0];
  }

  const getActiveDeck = (s) => getDeck(s, s.activeDeckId);

  function getDeckState(s, deckId) {
    if (!s.deckStates[deckId]) {
      const d = getDeck(s, deckId);
      s.deckStates[deckId] = { stack: buildStack(d), hand: [], done: {} };
    }
    return s.deckStates[deckId];
  }

  function newCycle(deckId, discovered) {
    const decks = clone(BUILTIN_DECKS);
    const active = decks.some((d) => d.id === deckId) ? deckId : 'daily';
    const deckStates = {};
    decks.forEach((d) => {
      deckStates[d.id] = { stack: buildStack(d), hand: [], done: {} };
    });
    return {
      v: 2,
      activeDeckId: active,
      day: 1,
      banked: 0,
      swapsLeft: 1,
      extraUsedToday: false,
      decks,
      deckStates,
      discovered: Array.isArray(discovered) ? discovered.slice() : [],
      unseen: false
    };
  }

  function dailyDone(s) {
    let sum = 0;
    s.decks.forEach((d) => {
      const ds = s.deckStates[d.id];
      if (!ds) return;
      ds.hand.forEach((c) => {
        if (c.done) sum += ptsOf(d, c.uid, c);
      });
    });
    return sum;
  }

  function activeUncheckedPts(s) {
    const d = getActiveDeck(s);
    const ds = getDeckState(s, d.id);
    return ds.hand.reduce((a, c) => a + (c.done ? 0 : ptsOf(d, c.uid, c)), 0);
  }

  const handPts = (s) => {
    const d = getActiveDeck(s);
    const ds = getDeckState(s, d.id);
    return ds.hand.reduce((a, c) => a + ptsOf(d, c.uid, c), 0);
  };

  const cyclePts = (s) => s.banked + dailyDone(s);
  const remainingBudget = (s) => Math.max(0, PER_DAY - dailyDone(s) - activeUncheckedPts(s));
  const isDayComplete = (s) => dailyDone(s) >= PER_DAY;
  const isCycleComplete = (s) => s.day >= CYCLE_DAYS && (isDayComplete(s) || isPostDailyCap(s));

  const memo = new Map();
  function feasible(counts, r, perDay) {
    const key = counts.join(',') + '|' + r + '|' + perDay;
    if (memo.has(key)) return memo.get(key);
    let total = 0;
    for (let v = 1; v < counts.length; v++) total += counts[v];
    let res = false;
    if (total === 0) res = r === 0;
    else if (r === 0) res = feasible(counts, perDay, perDay);
    else {
      for (let v = 1; v <= Math.min(r, counts.length - 1); v++) {
        if (counts[v] > 0) {
          counts[v]--;
          const ok = feasible(counts, r - v, perDay);
          counts[v]++;
          if (ok) { res = true; break; }
        }
      }
    }
    if (memo.size > 40000) memo.clear();
    memo.set(key, res);
    return res;
  }

  function countsByPts(deck, uids) {
    const c = new Array(PER_DAY + 1).fill(0);
    uids.forEach((u) => {
      const p = ptsOf(deck, u);
      if (p >= 1 && p <= PER_DAY) c[p]++;
    });
    return c;
  }

  function drawablePool(s) {
    if (isDayComplete(s)) return [];
    const deck = getActiveDeck(s);
    const ds = getDeckState(s, deck.id);
    const budget = remainingBudget(s);
    if (budget <= 0 || ds.stack.length === 0) return [];
    const candidates = ds.stack.filter((uid) => ptsOf(deck, uid) <= budget);
    if (!candidates.length) return [];

    const counts = countsByPts(deck, ds.stack);
    const exact = candidates.filter((uid) => {
      const p = ptsOf(deck, uid);
      counts[p]--;
      const ok = feasible(counts, budget - p, PER_DAY);
      counts[p]++;
      return ok;
    });
    return exact.length ? exact : candidates;
  }

  const canDraw = (s) => drawablePool(s).length > 0;

  function isPostDailyCap(s) {
    const deck = getActiveDeck(s);
    if (deck.types.length === 0) return false;
    const ds = getDeckState(s, deck.id);
    return !canDraw(s) && (remainingBudget(s) === 0 || ds.hand.length > 0 || dailyDone(s) > 0);
  }

  function canDrawExtra(s) {
    const deck = getActiveDeck(s);
    const ds = getDeckState(s, deck.id);
    return isPostDailyCap(s) && !s.extraUsedToday && ds.stack.length > 0;
  }

  function canAdvanceEarly(s) {
    return !isDayComplete(s) &&
      dailyDone(s) > 0 &&
      activeUncheckedPts(s) === 0 &&
      !canDraw(s) &&
      s.day < CYCLE_DAYS;
  }

  function needsRestock(s) {
    const deck = getActiveDeck(s);
    const ds = getDeckState(s, deck.id);
    return deck.types.length > 0 && ds.stack.length === 0 && ds.hand.length === 0 && dailyDone(s) === 0;
  }

  function recordDiscovery(s, deckId, uid) {
    const tid = typeIdOf(uid);
    const key = deckId + ':' + tid;
    const first = s.discovered.indexOf(key) === -1;
    if (first) {
      s.discovered.push(key);
      s.unseen = true;
    }
    return first;
  }

  function draw(s, rng) {
    rng = rng || Math.random;
    const pool = drawablePool(s);
    if (!pool.length) return null;
    const deck = getActiveDeck(s);
    const ds = getDeckState(s, deck.id);
    const uid = pool[Math.floor(rng() * pool.length)];
    ds.stack.splice(ds.stack.indexOf(uid), 1);
    ds.hand.push({ uid, done: false });
    const first = recordDiscovery(s, deck.id, uid);
    return { uid, first };
  }

  function drawExtra(s, rng) {
    rng = rng || Math.random;
    if (!canDrawExtra(s)) return null;
    const deck = getActiveDeck(s);
    const ds = getDeckState(s, deck.id);
    const uid = ds.stack[Math.floor(rng() * ds.stack.length)];
    ds.stack.splice(ds.stack.indexOf(uid), 1);
    ds.hand.push({ uid, done: false, extra: true });
    s.extraUsedToday = true;
    const first = recordDiscovery(s, deck.id, uid);
    return { uid, first };
  }

  function swapPool(s, uid) {
    if (!s || (s.swapsLeft || 0) <= 0) return [];
    const deck = getActiveDeck(s);
    const ds = getDeckState(s, deck.id);
    const idx = ds.hand.findIndex((h) => h.uid === uid);
    if (idx === -1 || ds.hand[idx].done) return [];
    const card = ds.hand[idx];
    const cardPts = ptsOf(deck, uid, card);
    const otherUnchecked = activeUncheckedPts(s) - cardPts;
    const budget = Math.max(cardPts, PER_DAY - dailyDone(s) - otherUnchecked);
    const fitting = ds.stack.filter((c) => ptsOf(deck, c) <= budget);
    if (!fitting.length) return [];

    const diffType = fitting.filter((c) => typeIdOf(c) !== typeIdOf(uid));
    if (diffType.length) {
      const counts = countsByPts(deck, ds.stack);
      if (typeOf(deck, uid) && cardPts >= 1 && cardPts <= PER_DAY) counts[cardPts]++;
      const exactDiff = diffType.filter((c) => {
        const p = ptsOf(deck, c);
        counts[p]--;
        const ok = feasible(counts, Math.max(0, budget - p), PER_DAY);
        counts[p]++;
        return ok;
      });
      if (exactDiff.length) return exactDiff;
      return diffType;
    }
    return fitting.filter((c) => c !== uid);
  }

  const canSwap = (s, uid) => swapPool(s, uid).length > 0;

  function swap(s, uid, rng) {
    rng = rng || Math.random;
    const pool = swapPool(s, uid);
    if (!pool.length) return null;
    const deck = getActiveDeck(s);
    const ds = getDeckState(s, deck.id);
    const idx = ds.hand.findIndex((h) => h.uid === uid);
    const oldCard = ds.hand[idx];
    const newUid = pool[Math.floor(rng() * pool.length)];

    ds.stack.splice(ds.stack.indexOf(newUid), 1);
    if (typeOf(deck, uid)) ds.stack.push(uid);

    const replacement = { uid: newUid, done: false };
    if (oldCard.extra) replacement.extra = true;
    ds.hand[idx] = replacement;
    s.swapsLeft = Math.max(0, (s.swapsLeft || 0) - 1);
    const first = recordDiscovery(s, deck.id, newUid);
    return { oldUid: uid, newUid, first };
  }

  function toggle(s, uid) {
    const deck = getActiveDeck(s);
    const ds = getDeckState(s, deck.id);
    const c = ds.hand.find((h) => h.uid === uid);
    if (!c) return;
    c.done = !c.done;
    const t = typeIdOf(uid);
    ds.done[t] = Math.max(0, (ds.done[t] || 0) + (c.done ? 1 : -1));
  }

  function advance(s) {
    if (s.day >= CYCLE_DAYS || (!isDayComplete(s) && !isPostDailyCap(s) && !canAdvanceEarly(s))) return false;
    s.banked += dailyDone(s);
    s.decks.forEach((d) => {
      const ds = getDeckState(s, d.id);
      ds.hand.forEach((h) => {
        if (!h.done && typeOf(d, h.uid)) ds.stack.push(h.uid);
      });
      ds.hand = [];
    });
    s.day += 1;
    s.swapsLeft = 1;
    s.extraUsedToday = false;
    return true;
  }

  function switchDeck(s, deckId) {
    if (!s.decks.some((d) => d.id === deckId)) return false;
    s.activeDeckId = deckId;
    getDeckState(s, deckId);
    return true;
  }

  function createCustomDeck(s, name) {
    const clean = String(name || '').trim().slice(0, 48);
    if (!clean) return null;
    let id = 'custom-' + Date.now().toString(36);
    while (s.decks.some((d) => d.id === id)) id += 'x';
    const deck = { id, name: clean, builtin: false, editable: true, types: [] };
    s.decks.push(deck);
    s.deckStates[id] = { stack: [], hand: [], done: {} };
    return deck;
  }

  function uniqueTypeId(deck, ds) {
    const used = new Set(deck.types.map((t) => t.id));
    if (ds) {
      ds.stack.forEach((u) => used.add(typeIdOf(u)));
      ds.hand.forEach((h) => used.add(typeIdOf(h.uid)));
    }
    let idx = deck.types.length + 1;
    let candidate = 't' + Date.now().toString(36) + '_' + idx;
    while (used.has(candidate)) {
      idx++;
      candidate = 't' + Date.now().toString(36) + '_' + idx;
    }
    return candidate;
  }

  function addCardsToDeck(s, deckId, items) {
    const deck = getDeck(s, deckId);
    if (!deck || !deck.editable || !Array.isArray(items)) return [];
    const ds = getDeckState(s, deck.id);
    const added = [];
    items.forEach((item) => {
      const name = String((item && item.name) || '').trim().slice(0, 120);
      if (!name) return;
      const subject = String((item && item.subject) || '').trim().slice(0, 60);
      const pts = clampInt(item.pts, 1, 5, 2);
      const copies = clampInt(item.copies, 1, 5, 1);
      const id = uniqueTypeId(deck, ds);
      const type = { id, subject, name, pts, copies };
      deck.types.push(type);
      for (let i = 1; i <= copies; i++) ds.stack.push(id + '-' + i);
      added.push(type);
    });
    return added;
  }

  function removeCardType(s, deckId, typeId) {
    const deck = getDeck(s, deckId);
    if (!deck || !deck.editable) return false;
    const idx = deck.types.findIndex((t) => t.id === typeId);
    if (idx === -1) return false;
    const type = deck.types[idx];
    const ds = getDeckState(s, deck.id);
    ds.stack = ds.stack.filter((u) => typeIdOf(u) !== typeId);
    ds.hand = ds.hand.filter((h) => {
      if (typeIdOf(h.uid) !== typeId) return true;
      if (h.done) {
        h._pts = type.pts;
        h._name = type.name;
        h._subject = type.subject;
        return true;
      }
      return false;
    });
    deck.types.splice(idx, 1);
    return true;
  }

  function restockDeck(s, deckId) {
    const deck = getDeck(s, deckId);
    if (!deck) return false;
    const ds = getDeckState(s, deck.id);
    const inHand = new Set(ds.hand.map((h) => h.uid));
    ds.stack = buildStack(deck).filter((u) => !inHand.has(u));
    return true;
  }

  function remainingSummary(s, deckId) {
    const deck = getDeck(s, deckId);
    const ds = getDeckState(s, deck.id);
    const counts = Object.create(null);
    ds.stack.forEach((u) => {
      const tid = typeIdOf(u);
      counts[tid] = (counts[tid] || 0) + 1;
    });
    return deck.types
      .map((t) => ({ type: t, count: counts[t.id] || 0 }))
      .filter((entry) => entry.count > 0);
  }

  function restartCycle(s) {
    s.day = 1;
    s.banked = 0;
    s.swapsLeft = 1;
    s.extraUsedToday = false;
    s.decks.forEach((d) => {
      s.deckStates[d.id] = { stack: buildStack(d), hand: [], done: {} };
    });
  }

  function validateV1(o) {
    try {
      if (!o || o.v !== 1 || o.deckId !== 'daily') return false;
      const daily = BUILTIN_DECKS[0];
      const valid = new Set(buildStack(daily));
      if (!Array.isArray(o.stack) || !o.stack.every((u) => valid.has(u))) return false;
      if (!Array.isArray(o.hand) || !o.hand.every((h) => h && valid.has(h.uid) && typeof h.done === 'boolean')) return false;
      if (!Number.isInteger(o.day) || o.day < 1 || o.day > CYCLE_DAYS) return false;
      if (typeof o.banked !== 'number' || !o.done || !Array.isArray(o.discovered)) return false;
      return true;
    } catch (e) { return false; }
  }

  function migrate(o) {
    if (!validateV1(o)) return null;
    const s = newCycle('daily', o.discovered.map((id) => 'daily:' + id));
    s.day = o.day;
    s.banked = o.banked;
    s.unseen = Boolean(o.unseen);
    s.deckStates.daily = {
      stack: o.stack.slice(),
      hand: o.hand.map((h) => ({ uid: h.uid, done: Boolean(h.done) })),
      done: Object.assign({}, o.done)
    };
    return s;
  }

  function loadAndValidate(o) {
    try {
      if (!o || typeof o !== 'object') return null;
      if (o.v === 1) return migrate(o);
      if (o.v !== 2) return null;
      if (!Array.isArray(o.decks) || !o.deckStates || typeof o.deckStates !== 'object') return null;
      if (!Number.isInteger(o.day) || o.day < 1 || o.day > CYCLE_DAYS) return null;
      if (typeof o.banked !== 'number' || o.banked < 0 || !Array.isArray(o.discovered)) return null;

      const decks = [];
      const seenIds = new Set();
      for (const d of o.decks) {
        if (!d || typeof d.id !== 'string' || typeof d.name !== 'string' || !Array.isArray(d.types)) return null;
        if (seenIds.has(d.id)) continue;
        seenIds.add(d.id);
        const cleanTypes = [];
        for (const t of d.types) {
          if (!t || typeof t.id !== 'string' || typeof t.name !== 'string') return null;
          if (!Number.isInteger(t.pts) || t.pts < 1 || t.pts > 5) return null;
          if (!Number.isInteger(t.copies) || t.copies < 1 || t.copies > 50) return null;
          cleanTypes.push({
            id: t.id,
            subject: typeof t.subject === 'string' ? t.subject : '',
            name: t.name,
            pts: t.pts,
            copies: t.copies
          });
        }
        decks.push({
          id: d.id,
          name: d.name,
          builtin: Boolean(d.builtin),
          editable: d.id === 'daily' ? false : d.id === 'study' ? true : Boolean(d.editable),
          types: cleanTypes
        });
      }

      BUILTIN_DECKS.forEach((bd) => {
        if (!seenIds.has(bd.id)) {
          decks.unshift(clone(bd));
          seenIds.add(bd.id);
        }
      });

      const deckStates = {};
      for (const d of decks) {
        const valid = new Set(buildStack(d));
        const rawDs = o.deckStates[d.id];
        if (!rawDs) {
          deckStates[d.id] = { stack: buildStack(d), hand: [], done: {} };
          continue;
        }
        if (!Array.isArray(rawDs.stack) || !Array.isArray(rawDs.hand)) return null;
        const cleanStack = rawDs.stack.filter((u) => typeof u === 'string' && valid.has(u));
        const cleanHand = [];
        for (const h of rawDs.hand) {
          if (!h || typeof h.uid !== 'string' || typeof h.done !== 'boolean') return null;
          if (valid.has(h.uid) || (h.done && typeof h._pts === 'number')) {
            const item = { uid: h.uid, done: h.done };
            if (h.extra) item.extra = true;
            if (typeof h._pts === 'number') {
              item._pts = h._pts;
              item._name = h._name || '';
              item._subject = h._subject || '';
            }
            cleanHand.push(item);
          }
        }
        deckStates[d.id] = {
          stack: cleanStack,
          hand: cleanHand,
          done: rawDs.done && typeof rawDs.done === 'object' ? Object.assign({}, rawDs.done) : {}
        };
      }

      const activeDeckId = seenIds.has(o.activeDeckId) ? o.activeDeckId : 'daily';
      return {
        v: 2,
        activeDeckId,
        day: o.day,
        banked: o.banked,
        swapsLeft: Number.isInteger(o.swapsLeft) && o.swapsLeft >= 0 ? o.swapsLeft : 1,
        extraUsedToday: Boolean(o.extraUsedToday),
        decks,
        deckStates,
        discovered: o.discovered.filter((x) => typeof x === 'string'),
        unseen: Boolean(o.unseen)
      };
    } catch (e) { return null; }
  }

  const validate = (o) => Boolean(loadAndValidate(o));

  const api = {
    CYCLE_DAYS, PER_DAY, CYCLE_TARGET, BUILTIN_DECKS,
    typeIdOf, typeOf, ptsOf, totalPts, totalCards, buildStack,
    getDeck, getActiveDeck, getDeckState,
    newCycle, handPts, activeUncheckedPts, dailyDone, cyclePts, remainingBudget,
    isDayComplete, isCycleComplete, canDraw, isPostDailyCap, canDrawExtra, canAdvanceEarly, needsRestock,
    canSwap, swapPool, swap, draw, drawExtra, toggle, advance, switchDeck, createCustomDeck, addCardsToDeck,
    removeCardType, restockDeck, remainingSummary, restartCycle, migrate, loadAndValidate, validate
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.BloomEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
