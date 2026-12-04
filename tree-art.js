/* BloomDecks painterly 3D Guardian Tree stage renderer, living canvas fireflies & blurred forest sanctuary */
import { TREE_STAGE_IMAGES } from './src/assets/tree/index.js';

const STAGE_BANDS = [
  null,
  [0, 10],
  [10, 25],
  [25, 45],
  [45, 65],
  [65, 75]
];

function stageForPoints(cp) {
  if (cp <= 9) return 1;
  if (cp <= 24) return 2;
  if (cp <= 44) return 3;
  if (cp <= 64) return 4;
  return 5;
}

function stageProgress(cp) {
  const st = stageForPoints(cp);
  const [min, max] = STAGE_BANDS[st];
  return Math.max(0, Math.min(1, (cp - min) / Math.max(1, max - min)));
}

function bgTierForPoints(cp) {
  if (cp <= 24) return 1;
  if (cp <= 54) return 2;
  return 3;
}

const STAGE_NAMES = [
  '',
  'Stage 1 of 5: Sunlit mossy clearing with a softly glowing golden forest seed',
  'Stage 2 of 5: Sturdy magical wooden sapling with emerald leaves and warm bark runes',
  'Stage 3 of 5: Thriving woodland tree with twisted trunk, mossy roots, and layered canopy',
  'Stage 4 of 5: Elder Guardian Tree with massive gnarled mossy trunk, vines, and overarching boughs',
  'Stage 5 of 5: Majestic Great Guardian Tree with glowing emerald-gold magic, sunlit canopy, and forest spirit wisps'
];

let preloaded = false;
function preloadStages() {
  if (preloaded || typeof Image === 'undefined') return;
  preloaded = true;
  TREE_STAGE_IMAGES.forEach((src) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = src;
    if (typeof img.decode === 'function') {
      img.decode().catch(() => {});
    }
  });
}

function fracHash(n) {
  const x = Math.sin(n * 12.9898 + 4.1414) * 43758.5453;
  return x - Math.floor(x);
}

function buildBlurredGrassLayers() {
  const farPalette = ['#3E6E4D', '#4F805B', '#2F583D', '#629265'];
  const nearPalette = ['#295439', '#3A6F4B', '#6EA363', '#8CB870'];

  // 65 far grass blades & soft fern silhouettes peaking gently toward left/right edges
  const farBlades = [];
  for (let i = 0; i < 65; i++) {
    const t = i / 64;
    const x = Math.round(t * 1440 + (fracHash(i + 1) - 0.5) * 18);
    const edgeDist = Math.abs(t - 0.5) * 2; // 0 in center, 1 at flanks
    const h = Math.round(135 + edgeDist * 145 + fracHash(i + 101) * 115);
    const baseY = 420;
    const halfW = 8 + Math.round(fracHash(i + 201) * 9);
    const lean = Math.round((fracHash(i + 301) - 0.48) * 105);
    const tipX = x + lean;
    const tipY = baseY - h;
    const ctrlX = x + Math.round(lean * 0.42);
    const ctrlY = baseY - Math.round(h * 0.56);
    const fill = farPalette[i % farPalette.length];
    farBlades.push(
      `<path d="M${x - halfW},${baseY} Q${ctrlX - Math.round(halfW * 0.35)},${ctrlY} ${tipX},${tipY} Q${ctrlX + Math.round(halfW * 0.55)},${ctrlY} ${x + halfW},${baseY}Z" fill="${fill}" opacity="${(0.68 + fracHash(i + 401) * 0.28).toFixed(2)}"/>`
    );
  }
  // Soft fern clusters along the base edges
  for (let k = 0; k < 10; k++) {
    const cx = k < 5 ? 60 + k * 95 : 960 + (k - 5) * 105;
    const cy = 415;
    const r = 68 + Math.round(fracHash(k + 501) * 48);
    farBlades.push(`<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${Math.round(r * 0.72)}" fill="${farPalette[(k + 1) % farPalette.length]}" opacity="0.72"/>`);
  }

  // 45 near sweeping grass blades + 14 soft warm wildflower bokeh orbs
  const nearBlades = [];
  for (let i = 0; i < 45; i++) {
    const t = i / 44;
    const x = Math.round(t * 1440 + (fracHash(i + 601) - 0.5) * 24);
    const edgeDist = Math.abs(t - 0.5) * 2;
    const h = Math.round(105 + edgeDist * 110 + fracHash(i + 701) * 85);
    const baseY = 320;
    const halfW = 10 + Math.round(fracHash(i + 801) * 11);
    const lean = Math.round((fracHash(i + 901) - 0.52) * 130);
    const tipX = x + lean;
    const tipY = baseY - h;
    const ctrlX = x + Math.round(lean * 0.38);
    const ctrlY = baseY - Math.round(h * 0.54);
    const fill = nearPalette[i % nearPalette.length];
    nearBlades.push(
      `<path d="M${x - halfW},${baseY} Q${ctrlX - Math.round(halfW * 0.4)},${ctrlY} ${tipX},${tipY} Q${ctrlX + Math.round(halfW * 0.6)},${ctrlY} ${x + halfW},${baseY}Z" fill="${fill}" opacity="${(0.7 + fracHash(i + 1001) * 0.25).toFixed(2)}"/>`
    );
  }
  const bokehColors = ['#F5DE93', '#FFF5D6'];
  const bokehDots = [];
  for (let b = 0; b < 14; b++) {
    const bx = Math.round(45 + fracHash(b + 1101) * 1350);
    const by = Math.round(165 + fracHash(b + 1201) * 125);
    const br = (4.5 + fracHash(b + 1301) * 5.5).toFixed(1);
    const col = bokehColors[b % bokehColors.length];
    bokehDots.push(`<circle cx="${bx}" cy="${by}" r="${br}" fill="${col}" opacity="${(0.45 + fracHash(b + 1401) * 0.35).toFixed(2)}"/>`);
  }

  return `
    <svg class="bg-grass-far" viewBox="0 0 1440 420" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${farBlades.join('')}</svg>
    <svg class="bg-grass-near" viewBox="0 0 1440 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${nearBlades.join('')}${bokehDots.join('')}</svg>
  `;
}

function buildForestBackground() {
  const ffSpots = [
    [8, 24], [14, 48], [9, 72], [18, 84], [26, 32], [38, 16], [48, 88],
    [64, 15], [76, 28], [84, 79], [91, 22], [88, 54], [93, 70], [72, 86]
  ];
  const fireflies = ffSpots.map(([left, top], idx) => {
    const dur = 18 + (idx % 5) * 2.5;
    const delay = -(idx * 3.1);
    const size = 4 + (idx % 3) * 1.5;
    return `<span class="bg-ff" style="left:${left}%;top:${top}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s"></span>`;
  }).join('');

  return `
    <div class="bg-atmo bg-atmo-1"></div>
    <div class="bg-atmo bg-atmo-2"></div>
    <div class="bg-atmo bg-atmo-3"></div>
    <img class="bg-clearing-blur" src="${TREE_STAGE_IMAGES[0]}" alt="" aria-hidden="true" decoding="async">
    <div class="bg-sunwash"></div>
    ${buildBlurredGrassLayers()}
    <div class="bg-top-veil"></div>
    <div class="bg-fireflies">${fireflies}</div>
  `;
}

/* ---------- Lightweight 2D Canvas Spirit Fireflies & Check-off Motes ---------- */
const particleState = {
  canvas: null,
  ctx: null,
  width: 0,
  height: 0,
  targetCount: 4,
  ambient: [],
  bursts: [],
  rafId: null,
  lastTs: 0,
  reducedMotion: false
};

function makeAmbientMote(w, h) {
  const isCyan = Math.random() < 0.34;
  return {
    x: Math.random() * (w || 400),
    y: (0.12 + Math.random() * 0.78) * (h || 360),
    vx: (Math.random() - 0.5) * 9,
    vy: -4 - Math.random() * 7,
    r: 1.5 + Math.random() * 2.1,
    phase: Math.random() * Math.PI * 2,
    speed: 0.7 + Math.random() * 0.8,
    color: isCyan ? '140, 240, 220' : '255, 224, 130'
  };
}

function makeBurstMote(w, h) {
  return {
    x: (0.28 + Math.random() * 0.44) * (w || 400),
    y: (0.68 + Math.random() * 0.22) * (h || 360),
    vx: (Math.random() - 0.5) * 22,
    vy: -48 - Math.random() * 44,
    r: 2.0 + Math.random() * 2.0,
    life: 0,
    maxLife: 1.25 + Math.random() * 0.45
  };
}

function resizeCanvas() {
  const canvas = particleState.canvas;
  if (!canvas) return;
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const targetW = Math.round(rect.width * dpr);
  const targetH = Math.round(rect.height * dpr);
  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }
  particleState.width = rect.width;
  particleState.height = rect.height;
  particleState.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawGlowDot(ctx, x, y, r, rgb, alpha) {
  if (alpha <= 0.01) return;
  const haloR = r * 4.2;
  const grad = ctx.createRadialGradient(x, y, 0, x, y, haloR);
  grad.addColorStop(0, `rgba(255, 250, 226, ${alpha.toFixed(3)})`);
  grad.addColorStop(0.35, `rgba(${rgb}, ${(alpha * 0.65).toFixed(3)})`);
  grad.addColorStop(1, `rgba(${rgb}, 0)`);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, haloR, 0, Math.PI * 2);
  ctx.fill();
}

function stepParticles(ts) {
  particleState.rafId = null;
  if (!particleState.canvas || !particleState.ctx) return;
  if (document.hidden || particleState.reducedMotion) return;

  resizeCanvas();
  const dt = particleState.lastTs ? Math.min(0.08, (ts - particleState.lastTs) / 1000) : 0.016;
  particleState.lastTs = ts;

  const w = particleState.width;
  const h = particleState.height;
  const ctx = particleState.ctx;
  ctx.clearRect(0, 0, w, h);

  while (particleState.ambient.length < particleState.targetCount) {
    particleState.ambient.push(makeAmbientMote(w, h));
  }
  if (particleState.ambient.length > particleState.targetCount) {
    particleState.ambient.length = particleState.targetCount;
  }

  for (const m of particleState.ambient) {
    m.phase += dt * m.speed;
    m.x += (m.vx + Math.sin(m.phase) * 5) * dt;
    m.y += m.vy * dt;
    if (m.y < -12) {
      m.y = h + 10;
      m.x = Math.random() * w;
    }
    if (m.x < -12) m.x = w + 10;
    else if (m.x > w + 12) m.x = -10;

    const alpha = 0.25 + 0.55 * (0.5 + 0.5 * Math.sin(m.phase * 1.3));
    drawGlowDot(ctx, m.x, m.y, m.r, m.color, alpha);
  }

  for (let i = particleState.bursts.length - 1; i >= 0; i--) {
    const b = particleState.bursts[i];
    b.life += dt;
    if (b.life >= b.maxLife) {
      particleState.bursts.splice(i, 1);
      continue;
    }
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    const progress = b.life / b.maxLife;
    const alpha = Math.sin(progress * Math.PI) * 0.92;
    drawGlowDot(ctx, b.x, b.y, b.r, '255, 224, 130', alpha);
  }

  particleState.rafId = requestAnimationFrame(stepParticles);
}

function ensureParticleLoop() {
  if (!particleState.canvas || particleState.reducedMotion || document.hidden) return;
  if (!particleState.rafId) {
    particleState.lastTs = 0;
    particleState.rafId = requestAnimationFrame(stepParticles);
  }
}

function buildTreeScene(container) {
  const imgsHtml = TREE_STAGE_IMAGES.map((src, idx) =>
    `<img class="stage-img${idx === 0 ? ' active' : ''}" data-stage-idx="${idx + 1}" src="${src}" alt="" draggable="false" decoding="async">`
  ).join('');

  container.innerHTML = `
    ${imgsHtml}
    <div class="tree-sunbeams" aria-hidden="true"></div>
    <canvas class="tree-fireflies" aria-hidden="true"></canvas>
    <div class="tree-shimmer" aria-hidden="true"></div>
    <div class="tree-vignette" aria-hidden="true"></div>
  `;

  const canvas = container.querySelector('.tree-fireflies');
  particleState.canvas = canvas;
  particleState.ctx = canvas ? canvas.getContext('2d') : null;
  const mq = typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  particleState.reducedMotion = Boolean(mq && mq.matches);

  if (mq && typeof mq.addEventListener === 'function') {
    mq.addEventListener('change', (e) => {
      particleState.reducedMotion = e.matches;
      if (e.matches && particleState.ctx) {
        particleState.ctx.clearRect(0, 0, particleState.width, particleState.height);
      } else {
        ensureParticleLoop();
      }
    });
  }

  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) ensureParticleLoop();
  });

  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => resizeCanvas()).observe(container);
  }
  ensureParticleLoop();
}

function initScene() {
  preloadStages();

  const bgEl = document.getElementById('forestBg');
  if (bgEl && !bgEl.dataset.built) {
    bgEl.innerHTML = buildForestBackground();
    bgEl.dataset.built = '1';
  }

  const treeEl = document.getElementById('tree');
  if (treeEl && !treeEl.dataset.built) {
    buildTreeScene(treeEl);
    treeEl.dataset.built = '1';
  }
}

function updateScene(cp, total, complete) {
  initScene();
  const stage = stageForPoints(cp);
  const bgTier = bgTierForPoints(cp);
  const cycleRatio = Math.max(0, Math.min(1, cp / Math.max(1, total || 75)));
  const sp = stageProgress(cp);

  const bgEl = document.getElementById('forestBg');
  if (bgEl) {
    bgEl.dataset.bgStage = String(bgTier);
    bgEl.style.setProperty('--cycle-p', cycleRatio.toFixed(3));
    bgEl.style.setProperty('--stage-p', sp.toFixed(3));
  }

  const treeEl = document.getElementById('tree');
  if (treeEl) {
    treeEl.dataset.stage = String(stage);
    treeEl.style.setProperty('--cycle-p', cycleRatio.toFixed(3));
    treeEl.style.setProperty('--stage-p', sp.toFixed(3));
    treeEl.classList.toggle('complete', Boolean(complete));
    treeEl.classList.toggle('peak', cp >= Math.max(65, total - 10));
    treeEl.setAttribute('aria-label', `Forest Guardian Tree, ${STAGE_NAMES[stage]}`);

    treeEl.querySelectorAll('.stage-img').forEach((img) => {
      img.classList.toggle('active', Number(img.dataset.stageIdx) === stage);
    });
  }

  particleState.targetCount = Math.round(3 + cycleRatio * 23);
  ensureParticleLoop();
}

let pulseTimer = null;

function pulseTree() {
  const treeEl = document.getElementById('tree');
  if (!treeEl) return;
  const wrapEl = treeEl.closest('.tree-wrap');
  if (pulseTimer) {
    clearTimeout(pulseTimer);
    pulseTimer = null;
  }
  treeEl.classList.remove('pulsing');
  if (wrapEl) wrapEl.classList.remove('pulsing');
  void treeEl.getBoundingClientRect();
  treeEl.classList.add('pulsing');
  if (wrapEl) wrapEl.classList.add('pulsing');

  if (!particleState.reducedMotion) {
    resizeCanvas();
    for (let i = 0; i < 8; i++) {
      particleState.bursts.push(makeBurstMote(particleState.width, particleState.height));
    }
    ensureParticleLoop();
  }

  pulseTimer = setTimeout(() => {
    treeEl.classList.remove('pulsing');
    if (wrapEl) wrapEl.classList.remove('pulsing');
    pulseTimer = null;
  }, 1550);
}

export const BloomArt = {
  initScene,
  updateScene,
  pulseTree,
  preloadStages,
  stageForPoints,
  stageProgress,
  bgTierForPoints
};

if (typeof window !== 'undefined') {
  window.BloomArt = BloomArt;
}
