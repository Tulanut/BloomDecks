/* BloomDecks UI */
import { BloomArt } from './tree-art.js';
import { BloomAudio } from './kalimba.js';

(function () {
  'use strict';

  const E = window.BloomEngine;
  const I = window.BloomImporter;
  const KEY = 'bloomdecks.v1';
  const $ = (sel) => document.querySelector(sel);

  let state = load() || E.newCycle('daily');
  let justDrawn = null;

  const studio = {
    targetDeckId: 'study',
    builderTab: 'manual',
    mobilePane: 'decks',
    pts: 2,
    copies: 1,
    parsed: []
  };

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return null;
      return E.loadAndValidate(JSON.parse(raw));
    } catch (e) { return null; }
  }

  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage unavailable: keep in memory */ }
  }

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ---------- Main Screen Render ---------- */
  function setBar(sel, value, max) {
    const bar = $(sel);
    bar.setAttribute('aria-valuenow', String(value));
    bar.setAttribute('aria-valuemax', String(max));
    bar.querySelector('.fill').style.width = Math.min(100, (value / max) * 100) + '%';
  }

  const CHECK = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  const SWAP_ICON = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 3l4 4-4 4"/><path d="M20 7H7a4 4 0 0 0-4 4"/><path d="M8 21l-4-4 4-4"/><path d="M4 17h13a4 4 0 0 0 4-4"/></svg>';

  function renderHand(deck, ds) {
    const list = $('#hand');
    const existing = new Map([...list.children].map((li) => [li.dataset.uid, li]));
    const keep = new Set(ds.hand.map((h) => h.uid));
    existing.forEach((li, uid) => { if (!keep.has(uid)) li.remove(); });

    ds.hand.forEach((h) => {
      let li = existing.get(h.uid);
      if (!li) {
        const type = E.typeOf(deck, h.uid);
        const subj = type ? type.subject : (h._subject || '');
        const title = type ? type.name : (h._name || 'Task');
        const subjHtml = subj ? `<span class="card-subject">${esc(subj)}</span>` : '';
        li = document.createElement('li');
        li.className = 'hand-card';
        li.dataset.uid = h.uid;
        li.innerHTML = `<label><input type="checkbox"><span class="box">${CHECK}</span><span class="card-text">${subjHtml}<span class="name">${esc(title)}</span></span></label><button type="button" class="swap-btn" aria-label="Swap task">${SWAP_ICON}<span class="swap-label"></span></button>`;
        const cb = li.querySelector('input');
        cb.addEventListener('change', () => {
          const checkedNow = cb.checked;
          E.toggle(state, h.uid);
          if (checkedNow) BloomArt.pulseTree();
          save();
          render();
        });
        li.querySelector('.swap-btn').addEventListener('click', () => {
          const res = E.swap(state, h.uid);
          if (!res) return;
          justDrawn = res.newUid;
          const active = E.getActiveDeck(state);
          const nextType = E.typeOf(active, res.newUid);
          save();
          render();
          if (nextType) announce('Swapped for ' + nextType.name);
        });
        if (h.uid === justDrawn) li.classList.add('enter');
        list.appendChild(li);
      }
      li.querySelector('input').checked = h.done;
      li.classList.toggle('done', h.done);
      const swapBtn = li.querySelector('.swap-btn');
      swapBtn.querySelector('.swap-label').textContent = `Swap (${state.swapsLeft} left)`;
      swapBtn.hidden = h.done || !E.canSwap(state, h.uid);
    });
    justDrawn = null;
    $('#emptyHand').hidden = ds.hand.length > 0;
    list.hidden = ds.hand.length === 0;
  }

  function renderActions(deck) {
    const drawBtn = $('#drawBtn');
    const postBox = $('#postCapActions');

    if (E.isPostDailyCap(state)) {
      drawBtn.hidden = true;
      postBox.hidden = false;
      const extraBtn = $('#extraDrawBtn');
      const canExtra = E.canDrawExtra(state);
      extraBtn.disabled = !canExtra;
      extraBtn.textContent = canExtra ? '+ Draw 1 Extra Card' : (state.extraUsedToday ? 'Extra card drawn' : 'No cards left');
      $('#nextDayBtn').textContent = state.day >= E.CYCLE_DAYS ? 'Start New Cycle' : 'Next Day \u2192';
      return;
    }

    postBox.hidden = true;
    drawBtn.hidden = false;
    drawBtn.disabled = false;
    const drawLabel = $('#drawBtnLabel');
    if (E.isCycleComplete(state)) drawLabel.textContent = 'Start New Cycle';
    else if (E.canDraw(state)) drawLabel.textContent = 'Draw Card';
    else if (deck.types.length === 0) drawLabel.textContent = 'Add Cards in Deck Studio';
    else if (E.needsRestock(state)) drawLabel.textContent = 'Restock Deck';
    else { drawLabel.textContent = 'Draw Card'; drawBtn.disabled = true; }
  }

  function render() {
    const deck = E.getActiveDeck(state);
    const ds = E.getDeckState(state, deck.id);
    const total = E.CYCLE_TARGET;
    const cp = E.cyclePts(state);
    const dd = E.dailyDone(state);

    $('#dayLabel').textContent = `Day ${state.day} of ${E.CYCLE_DAYS}`;
    $('#cycleLabel').textContent = `${cp} / ${total} pts`;
    setBar('#cycleBar', cp, total);

    $('#deckName').textContent = deck.name;
    $('#deckBtnName').textContent = deck.name;
    const n = ds.stack.length;
    $('#remaining').textContent = `${n} ${n === 1 ? 'card' : 'cards'} left`;
    $('#dailyLabel').textContent = `${dd} / ${E.PER_DAY} pts`;
    setBar('#dailyBar', dd, E.PER_DAY);

    renderHand(deck, ds);
    renderActions(deck);
    BloomArt.updateScene(cp, total, E.isCycleComplete(state) || cp >= total);
    $('#dictDot').hidden = !state.unseen;
  }

  /* ---------- Dictionary ---------- */
  function renderDict() {
    const deck = E.getActiveDeck(state);
    const ds = E.getDeckState(state, deck.id);
    const disc = new Set(state.discovered);
    const found = deck.types.filter((t) => disc.has(deck.id + ':' + t.id)).length;
    $('#dexCount').textContent = `${found} / ${deck.types.length} discovered`;

    if (deck.types.length === 0) {
      $('#dex').innerHTML = '<li class="dex-item locked"><p class="dex-name">No cards yet</p><p class="dex-meta">Add cards inside Deck Studio</p></li>';
      return;
    }

    const pips = (on) => Array.from({ length: 5 }, (_, i) => `<span class="pip${i < on ? ' on' : ''}"></span>`).join('');
    $('#dex').innerHTML = deck.types.slice().sort((a, b) => a.pts - b.pts).map((t) => {
      if (!disc.has(deck.id + ':' + t.id)) {
        return `<li class="dex-item locked">
          <div class="dex-top"><span class="pips" aria-hidden="true">${pips(0)}</span><span class="dex-pts">? pts</span></div>
          <p class="dex-name" aria-label="Undiscovered card">???</p>
          <p class="dex-meta">Draw to discover</p>
        </li>`;
      }
      const done = ds.done[t.id] || 0;
      const subjHtml = t.subject ? `<p class="dex-subject">${esc(t.subject)}</p>` : '';
      return `<li class="dex-item">
        <div class="dex-top"><span class="pips" aria-hidden="true">${pips(t.pts)}</span><span class="dex-pts">${t.pts} ${t.pts === 1 ? 'pt' : 'pts'}</span></div>
        ${subjHtml}
        <p class="dex-name">${esc(t.name)}</p>
        <p class="dex-meta">${t.copies} in deck · ${done} done</p>
      </li>`;
    }).join('');
  }

  /* ---------- Deck Studio ---------- */
  function ensureEditableTarget() {
    const active = E.getActiveDeck(state);
    const editables = state.decks.filter((d) => d.editable);
    if (!editables.length) return;
    if (editables.some((d) => d.id === studio.targetDeckId)) return;
    studio.targetDeckId = active.editable ? active.id : editables[0].id;
  }

  function renderStudioDecks() {
    const list = $('#deckCards');
    list.innerHTML = '';
    state.decks.forEach((d) => {
      const ds = E.getDeckState(state, d.id);
      const isActive = d.id === state.activeDeckId;
      const label = d.builtin ? d.name + ' Deck' : d.name;
      const li = document.createElement('li');
      li.className = 'deck-card' + (isActive ? ' active' : '');
      li.innerHTML = `
        <button type="button" class="deck-card-select">
          <span class="deck-card-top">
            <span class="deck-card-name">${esc(label)}</span>
            ${isActive ? '<span class="deck-badge">Active</span>' : ''}
          </span>
          <span class="deck-card-meta">${ds.stack.length} / ${E.totalCards(d)} cards · ${E.totalPts(d)} pts</span>
        </button>
        ${d.editable ? '<button type="button" class="deck-card-manage">Manage</button>' : ''}`;

      li.querySelector('.deck-card-select').addEventListener('click', () => {
        E.switchDeck(state, d.id);
        save();
        render();
        closeStudio();
        announce(`Switched to ${d.name}`);
      });

      const manageBtn = li.querySelector('.deck-card-manage');
      if (manageBtn) {
        manageBtn.addEventListener('click', () => {
          studio.targetDeckId = d.id;
          studio.mobilePane = 'builder';
          renderStudio();
        });
      }
      list.appendChild(li);
    });
  }

  function renderSubjectHelpers(targetDeck) {
    const subjects = [...new Set(targetDeck.types.map((t) => t.subject).filter(Boolean))];
    $('#subjectDatalist').innerHTML = subjects.map((s) => `<option value="${esc(s)}">`).join('');
    const chips = $('#subjectChips');
    chips.innerHTML = '';
    const current = $('#cardSubject').value.trim();
    subjects.forEach((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'subj-chip' + (s === current ? ' active' : '');
      btn.textContent = s;
      btn.addEventListener('click', () => {
        $('#cardSubject').value = s;
        renderSubjectHelpers(targetDeck);
        refreshImportPreview();
      });
      chips.appendChild(btn);
    });
  }

  function renderImportPreview() {
    const wrap = $('#importPreviewWrap');
    const list = $('#importPreviewList');
    const commitBtn = $('#importCommitBtn');
    const items = studio.parsed;
    wrap.hidden = items.length === 0;
    commitBtn.disabled = items.length === 0;
    if (!items.length) {
      list.innerHTML = '';
      return;
    }
    const totalCopies = items.reduce((a, c) => a + c.copies, 0);
    const totalPts = items.reduce((a, c) => a + c.pts * c.copies, 0);
    $('#importPreviewMeta').textContent = `${items.length} card types · ${totalCopies} copies (${totalPts} pts)`;
    list.innerHTML = '';
    items.forEach((item, idx) => {
      const li = document.createElement('li');
      li.className = 'preview-item';
      li.innerHTML = `
        <div class="preview-main">
          ${item.subject ? `<span class="preview-subj">${esc(item.subject)}</span>` : ''}
          <span class="preview-title">${esc(item.name)}</span>
        </div>
        <div class="preview-right">
          <span class="preview-meta">${item.pts} pt · ${item.copies}×</span>
          <button type="button" class="icon-rm" aria-label="Remove parsed card">&times;</button>
        </div>`;
      li.querySelector('.icon-rm').addEventListener('click', () => {
        studio.parsed.splice(idx, 1);
        renderImportPreview();
      });
      list.appendChild(li);
    });
  }

  function refreshImportPreview() {
    const text = $('#importText').value;
    studio.parsed = text.trim() ? I.parseBulkLines(text, $('#cardSubject').value) : [];
    renderImportPreview();
  }

  function renderTargetCards(targetDeck) {
    const container = $('#targetCardsList');
    container.innerHTML = '';
    if (!targetDeck.types.length) {
      container.innerHTML = '<p class="empty">No cards in this deck yet. Add tasks manually or use Bulk AI Import.</p>';
      return;
    }

    const groups = new Map();
    targetDeck.types.forEach((t) => {
      const key = t.subject || 'Tasks';
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(t);
    });

    groups.forEach((types, subj) => {
      const block = document.createElement('div');
      block.innerHTML = `<p class="card-group-title">${esc(subj)}</p><ul class="card-group-list"></ul>`;
      const ul = block.querySelector('ul');
      types.forEach((t) => {
        const li = document.createElement('li');
        li.className = 'preview-item';
        li.innerHTML = `
          <div class="preview-main">
            <span class="preview-title">${esc(t.name)}</span>
          </div>
          <div class="preview-right">
            <span class="preview-meta">${t.pts} pt · ${t.copies}×</span>
            <button type="button" class="icon-rm" aria-label="Delete card">&times;</button>
          </div>`;
        li.querySelector('.icon-rm').addEventListener('click', () => {
          E.removeCardType(state, targetDeck.id, t.id);
          save();
          render();
          renderStudio();
        });
        ul.appendChild(li);
      });
      container.appendChild(block);
    });
  }

  function renderStudioRemaining() {
    const active = E.getActiveDeck(state);
    const ds = E.getDeckState(state, active.id);
    $('#studioRemCount').textContent = String(ds.stack.length);
    const list = $('#studioRemainingList');
    const summary = E.remainingSummary(state, active.id);
    if (!summary.length) {
      list.innerHTML = '<li class="rem-item"><span class="rem-name muted">No cards remaining in stack</span></li>';
      return;
    }
    list.innerHTML = summary.map(({ type, count }) => `
      <li class="rem-item">
        <span class="rem-name">${type.subject ? `<span class="rem-subj">${esc(type.subject)}</span>` : ''}${esc(type.name)}</span>
        <span class="rem-count">${count}&times;</span>
      </li>`).join('');
  }

  function renderStudio() {
    ensureEditableTarget();
    renderStudioDecks();
    renderStudioRemaining();

    const sel = $('#targetDeckSelect');
    const editables = state.decks.filter((d) => d.editable);
    sel.innerHTML = editables.map((d) => `<option value="${esc(d.id)}">${esc(d.name)}</option>`).join('');
    sel.value = studio.targetDeckId;

    const targetDeck = E.getDeck(state, studio.targetDeckId);
    $('#deckCardsCount').textContent = String(E.totalCards(targetDeck));
    renderSubjectHelpers(targetDeck);
    renderTargetCards(targetDeck);
    renderImportPreview();

    // Mobile pane toggle
    $('.studio-grid').dataset.activePane = studio.mobilePane;
    document.querySelectorAll('#studioMobileNav .seg-tab').forEach((b) => {
      const on = b.dataset.studioPane === studio.mobilePane;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });

    // Builder sub-tabs
    document.querySelectorAll('.b-tab').forEach((b) => {
      const on = b.dataset.builderTab === studio.builderTab;
      b.classList.toggle('active', on);
      b.setAttribute('aria-selected', String(on));
    });
    $('#tabManual').hidden = studio.builderTab !== 'manual';
    $('#tabImport').hidden = studio.builderTab !== 'import';
    $('#tabCards').hidden = studio.builderTab !== 'cards';
  }

  /* ---------- Events ---------- */
  function announce(msg) {
    const el = $('#live');
    el.textContent = '';
    setTimeout(() => { el.textContent = msg; }, 30);
  }

  function openDialog(d) {
    if (typeof d.showModal === 'function') d.showModal();
    else d.setAttribute('open', '');
  }

  function openStudio(defaultPane, defaultTab) {
    studio.mobilePane = defaultPane || 'decks';
    if (defaultTab) studio.builderTab = defaultTab;
    ensureEditableTarget();
    renderStudio();
    document.body.classList.add('studio-open');
    openDialog($('#studioDialog'));
    const focusTarget = $('#deckCards .deck-card-select') || $('#studioDialog .close');
    if (focusTarget) focusTarget.focus({ preventScroll: true });
  }

  function closeStudio() {
    document.body.classList.remove('studio-open');
    const dlg = $('#studioDialog');
    if (dlg.open) dlg.close();
  }

  $('#drawBtn').addEventListener('click', () => {
    const deck = E.getActiveDeck(state);
    if (E.isCycleComplete(state)) {
      E.restartCycle(state);
      announce('New cycle started');
    } else if (E.canDraw(state)) {
      const r = E.draw(state);
      if (r) { justDrawn = r.uid; announce('Drew ' + E.typeOf(deck, r.uid).name); }
    } else if (deck.types.length === 0) {
      openStudio('builder', 'manual');
      return;
    } else if (E.needsRestock(state)) {
      E.restockDeck(state, deck.id);
      announce(`${deck.name} restocked`);
    }
    save();
    render();
  });

  $('#extraDrawBtn').addEventListener('click', () => {
    const deck = E.getActiveDeck(state);
    const r = E.drawExtra(state);
    if (!r) return;
    justDrawn = r.uid;
    save();
    render();
    announce('Drew extra card: ' + E.typeOf(deck, r.uid).name);
  });

  $('#nextDayBtn').addEventListener('click', () => {
    if (state.day >= E.CYCLE_DAYS) {
      E.restartCycle(state);
      announce('New cycle started');
    } else {
      E.advance(state);
      announce(`Day ${state.day} of ${E.CYCLE_DAYS}`);
    }
    save();
    render();
  });

  // Dialog close hooks
  document.querySelectorAll('dialog').forEach((d) => {
    const closeThis = () => {
      if (d.id === 'studioDialog') closeStudio();
      else d.close();
    };
    d.addEventListener('click', (e) => { if (e.target === d) closeThis(); });
    d.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', closeThis));
  });
  $('#studioDialog').addEventListener('close', () => {
    document.body.classList.remove('studio-open');
  });

  const musicBtn = $('#musicBtn');
  if (musicBtn) {
    musicBtn.addEventListener('click', () => {
      const on = BloomAudio.toggle();
      musicBtn.setAttribute('aria-pressed', String(on));
      announce(on ? 'Kalimba music on' : 'Kalimba music off');
    });
  }
  $('#deckBtn').addEventListener('click', () => openStudio('decks'));
  $('#howBtn').addEventListener('click', () => openDialog($('#howDialog')));
  $('#dictBtn').addEventListener('click', () => {
    renderDict();
    openDialog($('#dictDialog'));
    if (state.unseen) { state.unseen = false; save(); render(); }
  });

  // Deck Studio navigation & controls
  document.querySelectorAll('#studioMobileNav .seg-tab').forEach((b) => {
    b.addEventListener('click', () => {
      studio.mobilePane = b.dataset.studioPane;
      renderStudio();
    });
  });

  document.querySelectorAll('.b-tab').forEach((b) => {
    b.addEventListener('click', () => {
      studio.builderTab = b.dataset.builderTab;
      renderStudio();
    });
  });

  $('#targetDeckSelect').addEventListener('change', (e) => {
    studio.targetDeckId = e.target.value;
    renderStudio();
  });

  $('#useTargetDeckBtn').addEventListener('click', () => {
    const deck = E.getDeck(state, studio.targetDeckId);
    E.switchDeck(state, deck.id);
    save();
    render();
    closeStudio();
    announce(`Switched to ${deck.name}`);
  });

  $('#newDeckForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = $('#newDeckName');
    const created = E.createCustomDeck(state, input.value);
    if (!created) return;
    input.value = '';
    studio.targetDeckId = created.id;
    studio.mobilePane = 'builder';
    studio.builderTab = 'manual';
    save();
    renderStudio();
    $('#cardSubject').focus();
  });

  function wirePicker(sel, key) {
    const group = $(sel);
    group.querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        studio[key] = parseInt(b.dataset.val, 10);
        group.querySelectorAll('button').forEach((x) => x.classList.toggle('active', x === b));
      });
    });
  }
  wirePicker('#ptsPicker', 'pts');
  wirePicker('#copiesPicker', 'copies');

  $('#tabManual').addEventListener('submit', (e) => {
    e.preventDefault();
    const titleInput = $('#cardTitle');
    const subjInput = $('#cardSubject');
    const name = titleInput.value.trim();
    if (!name) return;
    const deck = E.getDeck(state, studio.targetDeckId);
    const added = E.addCardsToDeck(state, deck.id, [{
      subject: subjInput.value.trim(),
      name,
      pts: studio.pts,
      copies: studio.copies
    }]);
    if (added.length) {
      titleInput.value = '';
      $('#manualStatus').textContent = `Added "${name}" (${studio.copies}×) to ${deck.name}.`;
      save();
      render();
      renderStudio();
      titleInput.focus();
    }
  });

  // Bulk AI Importer
  $('#aiPromptText').textContent = I.AI_PROMPT;

  $('#copyPromptBtn').addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(I.AI_PROMPT);
    } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = I.AI_PROMPT;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); } catch (err) { /* ignore */ }
      ta.remove();
    }
    $('#copyPromptStatus').textContent = 'Copied!';
    setTimeout(() => { $('#copyPromptStatus').textContent = ''; }, 2400);
  });

  $('#loadSampleBtn').addEventListener('click', () => {
    $('#importText').value = I.SAMPLE_AI_TEXT;
    $('#importFileStatus').textContent = '';
    $('#importStatus').textContent = '';
    refreshImportPreview();
  });

  $('#importText').addEventListener('input', () => {
    $('#importStatus').textContent = '';
    refreshImportPreview();
  });

  $('#importFile').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    $('#importFileStatus').textContent = `Reading ${file.name}...`;
    try {
      const text = await I.extractTextFromFile(file);
      if (!text) {
        $('#importFileStatus').textContent = 'No selectable text found in this PDF — paste lines below instead.';
      } else {
        $('#importText').value = text;
        $('#importFileStatus').textContent = `Loaded ${file.name}`;
        refreshImportPreview();
      }
    } catch (err) {
      $('#importFileStatus').textContent = 'Could not read file — try pasting text directly.';
    }
    e.target.value = '';
  });

  $('#clearImportBtn').addEventListener('click', () => {
    $('#importText').value = '';
    $('#importFileStatus').textContent = '';
    $('#importStatus').textContent = '';
    refreshImportPreview();
  });

  $('#importCommitBtn').addEventListener('click', () => {
    if (!studio.parsed.length) return;
    const deck = E.getDeck(state, studio.targetDeckId);
    const added = E.addCardsToDeck(state, deck.id, studio.parsed);
    const totalCopies = added.reduce((a, t) => a + t.copies, 0);
    $('#importText').value = '';
    $('#importFileStatus').textContent = '';
    studio.parsed = [];
    $('#importStatus').textContent = `Added ${added.length} cards (${totalCopies} copies) to ${deck.name}.`;
    save();
    render();
    renderStudio();
  });

  // Restart Cycle confirmation
  $('#restartBtn').addEventListener('click', () => openDialog($('#confirmDialog')));
  $('#confirmRestart').addEventListener('click', () => {
    E.restartCycle(state);
    save();
    render();
    $('#confirmDialog').close();
    closeStudio();
    announce('Cycle reset to Day 1');
  });

  BloomArt.initScene();
  render();
})();
