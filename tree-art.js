/* BloomDecks painterly SVG Guardian Tree & Evolving Forest Sanctuary Background */
(function (root) {
  'use strict';

  function mulberry32(seed) {
    let a = seed | 0;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function stageForPoints(cp) {
    if (cp <= 0) return 1;
    if (cp <= 4) return 2;
    if (cp <= 19) return 3;
    if (cp <= 49) return 4;
    return 5;
  }

  function bgTierForPoints(cp) {
    if (cp <= 19) return 1;
    if (cp <= 49) return 2;
    return 3;
  }

  /* ---------- Painterly SVG Geometry Helpers ---------- */

  function scallopedCloud(cx, cy, rx, ry, lobes, wobble, rnd) {
    const pts = [];
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      const rScale = 1 + (rnd() - 0.5) * wobble;
      pts.push({
        x: cx + Math.cos(a) * rx * rScale,
        y: cy + Math.sin(a) * ry * rScale
      });
    }
    let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < lobes; i++) {
      const p1 = pts[i];
      const p2 = pts[(i + 1) % lobes];
      const mx = (p1.x + p2.x) * 0.5;
      const my = (p1.y + p2.y) * 0.5;
      const lift = 1.18 + rnd() * 0.14;
      const ctrlX = cx + (mx - cx) * lift;
      const ctrlY = cy + (my - cy) * lift;
      d += ` Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
    }
    return d + ' Z';
  }

  function fernFrond(x, y, len, angleDeg, pinnaeCount, flip, fill) {
    const rad = (angleDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const dir = flip ? -1 : 1;
    const tx = (u, v) => x + u * cos - v * sin * dir;
    const ty = (u, v) => y + u * sin + v * cos * dir;

    const tipX = tx(len, -len * 0.16);
    const tipY = ty(len, -len * 0.16);
    const c1x = tx(len * 0.4, -len * 0.18);
    const c1y = ty(len * 0.4, -len * 0.18);
    const stem = `M ${x.toFixed(1)} ${y.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${tipX.toFixed(1)} ${tipY.toFixed(1)}`;

    let leaflets = '';
    for (let i = 1; i <= pinnaeCount; i++) {
      const t = i / (pinnaeCount + 1);
      const bx = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * c1x + t * t * tipX;
      const by = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * c1y + t * t * tipY;
      const w = len * 0.21 * Math.sin(t * Math.PI * 0.92);
      const fwd = len * 0.085;
      for (const side of [-1, 1]) {
        const lx = bx + (fwd * cos - side * w * sin);
        const ly = by + (fwd * sin + side * w * cos);
        const mx = bx + (fwd * 0.55 * cos - side * w * 0.6 * sin);
        const my = by + (fwd * 0.55 * sin + side * w * 0.6 * cos);
        leaflets += `<path d="M ${bx.toFixed(1)} ${by.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${lx.toFixed(1)} ${ly.toFixed(1)} Q ${(bx + side * w * 0.2 * sin).toFixed(1)} ${(by - side * w * 0.2 * cos).toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)} Z" fill="${fill}"/>`;
      }
    }
    return `<g class="fern"><path d="${stem}" fill="none" stroke="${fill}" stroke-width="1.5" stroke-linecap="round"/>${leaflets}</g>`;
  }

  function blossom(cx, cy, r, rotDeg, petalFill, centerFill) {
    const f = petalFill || 'url(#blossomGrad)';
    const c = centerFill || 'url(#blossomCenter)';
    let petals = '';
    for (let i = 0; i < 5; i++) {
      const a = rotDeg + i * 72;
      petals += `<path d="M 0 0 C ${(-r * 0.55).toFixed(1)} ${(-r * 0.45).toFixed(1)} ${(-r * 0.45).toFixed(1)} ${(-r * 1.15).toFixed(1)} 0 ${(-r * 1.2).toFixed(1)} C ${(r * 0.45).toFixed(1)} ${(-r * 1.15).toFixed(1)} ${(r * 0.55).toFixed(1)} ${(-r * 0.45).toFixed(1)} 0 0 Z" transform="rotate(${a})" fill="${f}"/>`;
    }
    return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})">${petals}<circle cx="0" cy="0" r="${(r * 0.3).toFixed(1)}" fill="${c}"/></g>`;
  }

  function blossomCluster(cx, cy, count, baseR, rnd, cls) {
    let items = '';
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2 + rnd() * 0.8;
      const dist = i === 0 ? 0 : baseR * (1.2 + rnd() * 1.4);
      const r = baseR * (i === 0 ? 1 : 0.62 + rnd() * 0.36);
      items += blossom(cx + Math.cos(a) * dist, cy + Math.sin(a) * dist * 0.78, r, rnd() * 72);
    }
    if (count >= 3) {
      const ba = rnd() * Math.PI * 2;
      const br = baseR * 2.1;
      items += `<circle cx="${(cx + Math.cos(ba) * br).toFixed(1)}" cy="${(cy + Math.sin(ba) * br * 0.7).toFixed(1)}" r="${(baseR * 0.42).toFixed(1)}" fill="#F6DFA2"/>`;
    }
    return `<g class="${cls || 'crown-blossom'}">${items}</g>`;
  }

  function vineStrand(x, y, len, swayX, leafPairs, withBlossoms, rnd) {
    const cx1 = x + swayX * 0.7;
    const cy1 = y + len * 0.45;
    const ex = x + swayX;
    const ey = y + len;
    let out = `<g class="vine-sway" style="transform-origin:${x.toFixed(1)}px ${y.toFixed(1)}px">`;
    out += `<path d="M ${x.toFixed(1)} ${y.toFixed(1)} Q ${cx1.toFixed(1)} ${cy1.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}" fill="none" stroke="#4D6D53" stroke-width="1.65" stroke-linecap="round"/>`;
    for (let i = 1; i <= leafPairs; i++) {
      const t = i / (leafPairs + 0.6);
      const px = (1 - t) * (1 - t) * x + 2 * (1 - t) * t * cx1 + t * t * ex;
      const py = (1 - t) * (1 - t) * y + 2 * (1 - t) * t * cy1 + t * t * ey;
      const side = i % 2 === 0 ? 1 : -1;
      const sz = (1 - t * 0.38) * (4.6 + rnd() * 2.0);
      const shade = i % 3 === 0 ? '#6E9172' : i % 2 === 0 ? '#55795D' : '#85A783';
      out += `<path d="M ${px.toFixed(1)} ${py.toFixed(1)} Q ${(px + side * sz * 1.3).toFixed(1)} ${(py + sz * 0.25).toFixed(1)} ${(px + side * sz * 1.5).toFixed(1)} ${(py + sz * 1.15).toFixed(1)} Q ${(px + side * sz * 0.35).toFixed(1)} ${(py + sz * 1.0).toFixed(1)} ${px.toFixed(1)} ${py.toFixed(1)} Z" fill="${shade}"/>`;
      if (withBlossoms && (i === Math.floor(leafPairs * 0.55) || i === leafPairs)) {
        out += blossom(px + side * sz * 0.9, py + sz * 0.9, 3.4 + rnd() * 1.1, rnd() * 60);
      }
    }
    if (withBlossoms) {
      out += blossom(ex, ey + 1.5, 3.8, rnd() * 72);
    }
    out += '</g>';
    return out;
  }

  function veinedLeaf(x, y, len, width, angleDeg, fill, veinColor) {
    return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${angleDeg.toFixed(1)})">
      <path d="M 0 0 C ${(-width).toFixed(1)} ${(-len * 0.28).toFixed(1)} ${(-width * 0.85).toFixed(1)} ${(-len * 0.78).toFixed(1)} 0 ${(-len).toFixed(1)} C ${(width * 0.85).toFixed(1)} ${(-len * 0.78).toFixed(1)} ${width.toFixed(1)} ${(-len * 0.28).toFixed(1)} 0 0 Z" fill="${fill}"/>
      <path d="M 0 -2 Q 1 ${(-len * 0.5).toFixed(1)} 0 ${(-len * 0.88).toFixed(1)}" fill="none" stroke="${veinColor}" stroke-width="1.15" stroke-linecap="round" opacity="0.65"/>
      <path d="M 0 ${(-len * 0.35).toFixed(1)} L ${(-width * 0.42).toFixed(1)} ${(-len * 0.5).toFixed(1)} M 0 ${(-len * 0.55).toFixed(1)} L ${(width * 0.42).toFixed(1)} ${(-len * 0.7).toFixed(1)}" fill="none" stroke="${veinColor}" stroke-width="0.85" stroke-linecap="round" opacity="0.45"/>
    </g>`;
  }

  function distantTree(x, baseY, h, w, fill, isConifer) {
    if (isConifer) {
      const topY = baseY - h;
      const t1 = topY + h * 0.34;
      const t2 = topY + h * 0.64;
      return `<path d="M ${x} ${topY} L ${(x + w * 0.32).toFixed(1)} ${t1.toFixed(1)} L ${(x + w * 0.16).toFixed(1)} ${t1.toFixed(1)} L ${(x + w * 0.44).toFixed(1)} ${t2.toFixed(1)} L ${(x + w * 0.24).toFixed(1)} ${t2.toFixed(1)} L ${(x + w * 0.54).toFixed(1)} ${baseY} L ${(x - w * 0.54).toFixed(1)} ${baseY} L ${(x - w * 0.24).toFixed(1)} ${t2.toFixed(1)} L ${(x - w * 0.44).toFixed(1)} ${t2.toFixed(1)} L ${(x - w * 0.16).toFixed(1)} ${t1.toFixed(1)} L ${(x - w * 0.32).toFixed(1)} ${t1.toFixed(1)} Z" fill="${fill}"/>`;
    }
    const trunkW = Math.max(4, w * 0.12);
    const cy = baseY - h * 0.62;
    return `<g fill="${fill}">
      <rect x="${(x - trunkW * 0.5).toFixed(1)}" y="${(cy + h * 0.1).toFixed(1)}" width="${trunkW.toFixed(1)}" height="${(h * 0.54).toFixed(1)}"/>
      <ellipse cx="${x}" cy="${cy.toFixed(1)}" rx="${(w * 0.5).toFixed(1)}" ry="${(h * 0.38).toFixed(1)}"/>
      <ellipse cx="${(x - w * 0.28).toFixed(1)}" cy="${(cy + h * 0.1).toFixed(1)}" rx="${(w * 0.34).toFixed(1)}" ry="${(h * 0.28).toFixed(1)}"/>
      <ellipse cx="${(x + w * 0.28).toFixed(1)}" cy="${(cy + h * 0.12).toFixed(1)}" rx="${(w * 0.32).toFixed(1)}" ry="${(h * 0.26).toFixed(1)}"/>
    </g>`;
  }

  /* ---------- Full-Page Evolving Forest Background ---------- */

  function buildForestBackground() {
    const rnd = mulberry32(409);

    let t1Trees = '';
    for (let x = 20; x <= 1180; x += 38) {
      t1Trees += distantTree(Math.round(x + (rnd() - 0.5) * 18), 435, 110 + rnd() * 95, 44 + rnd() * 34, '#CFDACC', rnd() > 0.38);
    }

    let t2Trees = '';
    for (let x = 15; x <= 1190; x += 48) {
      t2Trees += distantTree(Math.round(x + (rnd() - 0.5) * 20), 475, 150 + rnd() * 125, 68 + rnd() * 52, rnd() > 0.5 ? '#A2B99E' : '#8FA88C', rnd() > 0.65);
    }

    let t3Trees = '';
    for (let x = 10; x <= 1190; x += 62) {
      t3Trees += distantTree(Math.round(x + (rnd() - 0.5) * 24), 515, 210 + rnd() * 165, 96 + rnd() * 68, rnd() > 0.45 ? '#66846B' : '#53715A', rnd() > 0.72);
    }

    const horizonSvg = `
      <svg class="bg-horizon" viewBox="0 0 1200 520" preserveAspectRatio="xMidYMax slice">
        <defs>
          <linearGradient id="bgMist" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#F2F5EE" stop-opacity="0"/>
            <stop offset="55%" stop-color="#E7EEE2" stop-opacity="0.52"/>
            <stop offset="100%" stop-color="#DCE6D7" stop-opacity="0.88"/>
          </linearGradient>
        </defs>
        <g class="bg-tier-1">
          <path d="M0 390 Q260 350 520 385 T1020 370 L1200 385 L1200 520 L0 520 Z" fill="#E0E8DB"/>
          <g opacity="0.65">${t1Trees}</g>
          <path d="M0 432 Q310 402 640 426 T1200 416 L1200 520 L0 520 Z" fill="#D5DFD0" opacity="0.72"/>
          <rect x="0" y="340" width="1200" height="180" fill="url(#bgMist)"/>
        </g>
        <g class="bg-tier-2">
          <g opacity="0.78">${t2Trees}</g>
          <path d="M0 456 Q280 428 600 452 T1200 442 L1200 520 L0 520 Z" fill="#9BB298" opacity="0.75"/>
          <path d="M0 478 Q350 456 720 476 T1200 468 L1200 520 L0 520 Z" fill="#829D80" opacity="0.8"/>
        </g>
        <g class="bg-tier-3">
          <g opacity="0.82">${t3Trees}</g>
          <path d="M0 484 Q300 458 620 482 T1200 474 L1200 520 L0 520 Z" fill="#4D6A54" opacity="0.76"/>
        </g>
      </svg>`;

    const edgeLeftSvg = `
      <svg class="bg-edge bg-edge-left" viewBox="0 0 260 900" preserveAspectRatio="none">
        <g class="edge-base">
          <path d="M-20 0 L62 0 C50 220 46 420 54 640 C60 760 80 845 112 900 L-20 900 Z" fill="#5D7761" opacity="0.65"/>
          <path d="M-20 0 L28 0 C22 240 20 520 30 900 L-20 900 Z" fill="#47614C" opacity="0.76"/>
          <path d="M46 150 Q106 132 152 164" fill="none" stroke="#5D7761" stroke-width="9" stroke-linecap="round" opacity="0.58"/>
          <path d="M42 330 Q102 310 144 340" fill="none" stroke="#5D7761" stroke-width="7.5" stroke-linecap="round" opacity="0.54"/>
          <path d="${scallopedCloud(82, 162, 74, 42, 9, 0.2, rnd)}" fill="#6E8D72" opacity="0.7"/>
          <path d="${scallopedCloud(68, 336, 68, 38, 8, 0.2, rnd)}" fill="#628267" opacity="0.64"/>
          ${fernFrond(8, 886, 118, -50, 7, false, '#4E6D54')}
          ${fernFrond(20, 896, 98, -26, 6, false, '#628366')}
        </g>
        <g class="edge-deep">
          <path d="M-16 0 L84 0 C68 260 60 490 72 720 C80 815 108 868 148 900 L-16 900 Z" fill="#3B5442" opacity="0.7"/>
          <path d="${scallopedCloud(84, 116, 86, 48, 9, 0.22, rnd)}" fill="#4A6852" opacity="0.74"/>
          <path d="${scallopedCloud(76, 282, 76, 44, 8, 0.2, rnd)}" fill="#3E5B46" opacity="0.7"/>
          ${vineStrand(86, 148, 160, 7, 6, false, rnd)}
          ${vineStrand(132, 168, 134, -6, 5, false, rnd)}
          ${fernFrond(4, 898, 132, -40, 8, false, '#3C5944')}
        </g>
      </svg>`;

    const edgeRightSvg = `
      <svg class="bg-edge bg-edge-right" viewBox="0 0 260 900" preserveAspectRatio="none">
        <g class="edge-base">
          <path d="M280 0 L198 0 C210 220 214 420 206 640 C200 760 180 845 148 900 L280 900 Z" fill="#5D7761" opacity="0.65"/>
          <path d="M280 0 L232 0 C238 240 240 520 230 900 L280 900 Z" fill="#47614C" opacity="0.76"/>
          <path d="M214 176 Q154 158 108 190" fill="none" stroke="#5D7761" stroke-width="9" stroke-linecap="round" opacity="0.58"/>
          <path d="M218 360 Q158 340 116 370" fill="none" stroke="#5D7761" stroke-width="7.5" stroke-linecap="round" opacity="0.54"/>
          <path d="${scallopedCloud(178, 188, 74, 42, 9, 0.2, rnd)}" fill="#6E8D72" opacity="0.7"/>
          <path d="${scallopedCloud(192, 366, 68, 38, 8, 0.2, rnd)}" fill="#628267" opacity="0.64"/>
          ${fernFrond(252, 886, 118, -130, 7, true, '#4E6D54')}
          ${fernFrond(240, 896, 98, -154, 6, true, '#628366')}
        </g>
        <g class="edge-deep">
          <path d="M276 0 L176 0 C192 260 200 490 188 720 C180 815 152 868 112 900 L276 900 Z" fill="#3B5442" opacity="0.7"/>
          <path d="${scallopedCloud(176, 132, 86, 48, 9, 0.22, rnd)}" fill="#4A6852" opacity="0.74"/>
          <path d="${scallopedCloud(184, 304, 76, 44, 8, 0.2, rnd)}" fill="#3E5B46" opacity="0.7"/>
          ${vineStrand(174, 162, 162, -7, 6, false, rnd)}
          ${vineStrand(128, 184, 128, 6, 5, false, rnd)}
          ${fernFrond(256, 898, 132, -140, 8, true, '#3C5944')}
        </g>
      </svg>`;

    const canopySvg = `
      <svg class="bg-canopy" viewBox="0 0 1200 260" preserveAspectRatio="xMidYMin slice">
        <g fill="#425E48">
          <path d="${scallopedCloud(30, 42, 130, 56, 9, 0.2, rnd)}" opacity="0.46"/>
          <path d="${scallopedCloud(1170, 42, 130, 56, 9, 0.2, rnd)}" opacity="0.46"/>
        </g>
        <g fill="#56755B">
          <path d="${scallopedCloud(24, 72, 108, 44, 8, 0.2, rnd)}" opacity="0.4"/>
          <path d="${scallopedCloud(1176, 72, 108, 44, 8, 0.2, rnd)}" opacity="0.4"/>
        </g>
      </svg>`;

    const raysSvg = `
      <svg class="bg-rays" viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="bgBeam" x1="0.15" y1="0" x2="0.65" y2="1">
            <stop offset="0%" stop-color="#FFF5D6" stop-opacity="0.4"/>
            <stop offset="55%" stop-color="#F6E8BE" stop-opacity="0.15"/>
            <stop offset="100%" stop-color="#F6E8BE" stop-opacity="0"/>
          </linearGradient>
        </defs>
        <polygon points="120,0 260,0 640,900 410,900" fill="url(#bgBeam)"/>
        <polygon points="310,0 440,0 890,900 670,900" fill="url(#bgBeam)"/>
        <polygon points="520,0 610,0 1070,900 900,900" fill="url(#bgBeam)" opacity="0.7"/>
        <polygon points="690,0 760,0 1190,880 1050,900" fill="url(#bgBeam)" opacity="0.48"/>
      </svg>`;

    const ffSpots = [
      [7, 22], [13, 46], [8, 68], [16, 82], [24, 34], [34, 18], [46, 86],
      [63, 14], [76, 30], [84, 78], [91, 24], [88, 52], [94, 68], [72, 88]
    ];
    const firefliesHtml = ffSpots.map(([left, top], idx) => {
      const dur = 18 + (idx % 5) * 2.5;
      const delay = -(idx * 3.1);
      const size = 4 + (idx % 3) * 1.5;
      return `<span class="bg-ff" style="left:${left}%;top:${top}%;width:${size}px;height:${size}px;animation-duration:${dur}s;animation-delay:${delay}s"></span>`;
    }).join('');

    return `
      <div class="bg-sky bg-sky-1"></div>
      <div class="bg-sky bg-sky-2"></div>
      <div class="bg-sky bg-sky-3"></div>
      ${horizonSvg}
      ${raysSvg}
      ${edgeLeftSvg}
      ${edgeRightSvg}
      <div class="bg-top-veil"></div>
      ${canopySvg}
      <div class="bg-fireflies">${firefliesHtml}</div>`;
  }

  /* ---------- 5-Stage Guardian Tree SVG (Mound crest y = 406) ---------- */

  function buildTreeSvg() {
    const rnd = mulberry32(97);

    let clearingTrees = '';
    for (let x = -180; x <= 700; x += 56) {
      clearingTrees += distantTree(x + (rnd() - 0.5) * 20, 416, 150 + rnd() * 110, 60 + rnd() * 44, '#B6C8B3', rnd() > 0.5);
    }

    const mossyFloor = `
      <g class="mossy-floor">
        <path d="M-240 414 Q10 384 260 396 Q510 384 760 414 L760 630 L-240 630 Z" fill="url(#mossHill3)"/>
        <path d="M-240 426 Q40 390 260 402 Q480 390 760 426 L760 630 L-240 630 Z" fill="url(#mossHill2)"/>
        <path d="M-240 440 Q-10 410 155 408 Q260 404 365 408 Q530 410 760 440 L760 630 L-240 630 Z" fill="url(#mossHill1)"/>
        <path d="M-220 468 Q-30 434 118 446 Q210 456 270 444 Q380 430 510 452 Q640 468 760 458 L760 630 L-220 630 Z" fill="#3B563F" opacity="0.88"/>
        <path d="M-220 492 Q20 458 180 474 Q320 488 470 466 Q610 450 760 486 L760 630 L-220 630 Z" fill="url(#loamGrad)" opacity="0.72"/>
        <ellipse cx="260" cy="416" rx="140" ry="20" fill="#9BB98D" opacity="0.28"/>
        <ellipse cx="260" cy="409" rx="76" ry="11" fill="#CBE0B6" opacity="0.26"/>
        <ellipse cx="145" cy="436" rx="44" ry="10" fill="#638764" opacity="0.45"/>
        <ellipse cx="378" cy="438" rx="48" ry="10" fill="#638764" opacity="0.45"/>
        <ellipse cx="96" cy="426" rx="34" ry="11" fill="#5D7F60" opacity="0.84"/>
        <ellipse cx="108" cy="422" rx="22" ry="7" fill="#789B75" opacity="0.74"/>
        <ellipse cx="424" cy="427" rx="36" ry="11" fill="#5D7F60" opacity="0.84"/>
        <ellipse cx="412" cy="423" rx="22" ry="7" fill="#789B75" opacity="0.74"/>
        <path d="M126 440 Q140 424 158 431 Q166 436 160 444 Q138 446 126 440 Z" fill="#6D7A6E"/>
        <path d="M130 434 Q142 424 156 430 Q142 434 130 434 Z" fill="#6E916C"/>
        <path d="M358 441 Q374 427 390 434 Q396 441 384 446 Q366 446 358 441 Z" fill="#69776A"/>
        <path d="M362 435 Q376 427 388 433 Q374 437 362 435 Z" fill="#6E916C"/>
        ${fernFrond(86, 434, 62, -148, 7, true, '#4A6E52')}
        ${fernFrond(96, 438, 48, -124, 6, true, '#648966')}
        ${fernFrond(434, 434, 62, -32, 7, false, '#4A6E52')}
        ${fernFrond(424, 438, 48, -56, 6, false, '#648966')}
        ${fernFrond(44, 466, 56, -158, 6, true, '#486A4F')}
        ${fernFrond(476, 466, 56, -22, 6, false, '#486A4F')}
        ${fernFrond(196, 468, 36, -146, 5, true, '#557A5B')}
        ${fernFrond(324, 468, 36, -34, 5, false, '#557A5B')}
      </g>`;

    /* ----- STAGE 1 (0 pts) ----- */
    const stage1 = `
      <g class="tree-stage tree-stage-1">
        <polygon points="150,-120 265,-120 340,450 190,450" fill="url(#beamSoft)" opacity="0.48"/>
        <path d="M112 430 C138 398 176 380 218 390 C200 406 176 422 148 436 Z" fill="url(#barkMid)"/>
        <path d="M122 426 C150 398 180 385 210 392" fill="none" stroke="#392A1F" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M154 392 Q180 378 206 388 Q180 398 154 392 Z" fill="#648865"/>

        <path d="M168 446 C188 422 214 406 238 408 C226 422 206 438 186 450 Z" fill="url(#barkDark)"/>
        <path d="M180 438 C198 420 216 410 232 411" fill="none" stroke="#2D2018" stroke-width="1.8" stroke-linecap="round"/>

        <path d="M408 432 C380 398 342 382 300 392 C318 408 344 424 374 438 Z" fill="url(#barkMid)"/>
        <path d="M398 428 C370 400 338 387 308 394" fill="none" stroke="#392A1F" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M366 394 Q340 380 314 390 Q340 400 366 394 Z" fill="#648865"/>

        <path d="M350 448 C332 424 306 408 282 410 C294 424 314 440 334 452 Z" fill="url(#barkDark)"/>
        <path d="M338 440 C320 422 302 412 286 413" fill="none" stroke="#2D2018" stroke-width="1.8" stroke-linecap="round"/>

        <ellipse cx="260" cy="404" rx="56" ry="14" fill="#416147"/>
        <ellipse cx="260" cy="400" rx="40" ry="10" fill="#5B815E"/>
        ${fernFrond(204, 412, 44, -138, 6, true, '#6B916B')}
        ${fernFrond(316, 412, 44, -42, 6, false, '#6B916B')}
        ${fernFrond(220, 424, 34, -154, 5, true, '#557A5B')}
        ${fernFrond(300, 424, 34, -26, 5, false, '#557A5B')}
        <path d="M224 405 C220 390 228 382 234 388 C237 392 232 397 229 394" fill="none" stroke="#85AB81" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M296 405 C300 390 292 382 286 388 C283 392 288 397 291 394" fill="none" stroke="#85AB81" stroke-width="2.4" stroke-linecap="round"/>

        <g class="seed-glow">
          <circle cx="260" cy="390" r="44" fill="url(#seedAura)" filter="url(#haloGlow)"/>
          <path d="M252 388 C246 364 252 342 256 322" fill="none" stroke="#F8E2A0" stroke-width="1.4" opacity="0.45" stroke-linecap="round"/>
          <path d="M268 388 C274 366 268 346 264 328" fill="none" stroke="#F8E2A0" stroke-width="1.2" opacity="0.4" stroke-linecap="round"/>
          <circle cx="260" cy="390" r="20" fill="url(#seedAura)"/>
          <path d="M260 370 C271 380 273 394 260 402 C247 394 249 380 260 370 Z" fill="url(#seedGold)" filter="url(#softGlow)"/>
          <path d="M260 370 C271 380 273 394 260 402 C247 394 249 380 260 370 Z" fill="url(#seedGold)"/>
          <path d="M260 374 C264 382 264 392 260 399 M255 379 C254 386 255 393 258 398" fill="none" stroke="#FFF7D8" stroke-width="1.15" opacity="0.78"/>
          <circle cx="256" cy="383" r="2.3" fill="#FFFBE6" opacity="0.9"/>
          <circle cx="240" cy="364" r="1.9" fill="#F2D48A" opacity="0.76"/>
          <circle cx="278" cy="358" r="1.6" fill="#F2D48A" opacity="0.7"/>
          <circle cx="262" cy="342" r="1.5" fill="#FFF2C4" opacity="0.65"/>
          <circle cx="249" cy="332" r="1.3" fill="#FFF2C4" opacity="0.52"/>
        </g>
      </g>`;

    /* ----- STAGE 2 (1–4 pts) ----- */
    const stage2 = `
      <g class="tree-stage tree-stage-2">
        <polygon points="140,-120 275,-120 355,450 185,450" fill="url(#beamSoft)" opacity="0.58"/>
        <path d="M245 396 C224 404 198 414 180 426 C204 422 226 414 248 410 Z" fill="url(#barkDark)"/>
        <path d="M275 396 C296 404 322 414 340 426 C316 422 294 414 272 410 Z" fill="url(#barkDark)"/>
        <path d="M254 406 C244 416 236 426 230 436 L243 434 C249 424 256 416 260 410 Z" fill="url(#barkMid)"/>
        <path d="M266 406 C276 416 284 426 290 436 L277 434 C271 424 264 416 260 410 Z" fill="url(#barkMid)"/>
        <ellipse cx="260" cy="408" rx="36" ry="9" fill="#5D815E"/>
        <ellipse cx="248" cy="405" rx="18" ry="6" fill="#71966F"/>

        <path d="M244 409 C249 376 244 344 254 312 C263 280 255 256 254 232 L265 232 C267 256 275 282 266 314 C258 346 268 378 276 409 Z" fill="url(#barkMid)"/>
        <path d="M249 405 C253 374 250 344 258 312 C264 282 258 258 257 234" fill="none" stroke="#856851" stroke-width="2.4" stroke-linecap="round" opacity="0.68"/>
        <path d="M260 398 C258 370 261 342 262 316 M256 296 C261 276 261 258 259 238" fill="none" stroke="#36271D" stroke-width="2.2" stroke-linecap="round"/>

        <path d="M255 322 C236 308 220 292 208 274" fill="none" stroke="#5A4435" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M266 298 C284 284 300 270 314 254" fill="none" stroke="#5A4435" stroke-width="5" stroke-linecap="round"/>
        <path d="M256 266 C244 254 234 244 226 232" fill="none" stroke="#644C3B" stroke-width="3.8" stroke-linecap="round"/>

        <g class="rune-glow" fill="none" stroke="#E8C270" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" filter="url(#softGlow)">
          <path d="M260 384 L260 368 M256 375 L260 370 L264 375"/>
          <path d="M261 356 L261 342 M257 349 L265 349"/>
          <circle cx="261.5" cy="326" r="2.5"/>
          <path d="M260 292 L260 278 M256 283 L264 287"/>
        </g>

        ${veinedLeaf(208, 276, 38, 13, -76, '#486B4E', '#BDD5AC')}
        ${veinedLeaf(314, 256, 38, 13, 74, '#486B4E', '#BDD5AC')}
        ${veinedLeaf(228, 234, 34, 12, -38, '#4F7354', '#C5DCB4')}
        ${veinedLeaf(212, 276, 48, 17, -46, '#5D8561', '#D4E6C3')}
        ${veinedLeaf(220, 286, 34, 12, -96, '#749B74', '#E1EED2')}
        ${veinedLeaf(310, 256, 48, 17, 44, '#628A66', '#D4E6C3')}
        ${veinedLeaf(304, 266, 34, 12, 92, '#85A980', '#E4F1D3')}
        ${veinedLeaf(259, 234, 54, 19, -14, '#7CA17A', '#E4F1D3')}
        ${veinedLeaf(262, 236, 46, 16, 22, '#96B88D', '#EDF6DF')}
        <path d="M259 234 C258 214 265 200 272 206 C276 210 273 218 266 215" fill="none" stroke="#90B589" stroke-width="2.8" stroke-linecap="round"/>
      </g>`;

    /* ----- STAGE 3 (5–19 pts) ----- */
    const stage3 = `
      <g class="tree-stage tree-stage-3">
        <polygon points="85,-120 205,-120 350,450 190,450" fill="url(#beamSoft)" opacity="0.65"/>
        <polygon points="240,-120 330,-120 460,450 340,450" fill="url(#beamSoft)" opacity="0.48"/>

        <g fill="url(#canopyDeep)">
          <path d="${scallopedCloud(158, 168, 66, 44, 9, 0.22, rnd)}"/>
          <path d="${scallopedCloud(258, 122, 86, 52, 10, 0.22, rnd)}"/>
          <path d="${scallopedCloud(356, 164, 68, 46, 9, 0.22, rnd)}"/>
        </g>

        <g>
          <path d="M234 374 C210 394 172 414 136 428 C166 424 202 412 242 402 Z" fill="url(#barkDark)"/>
          <path d="M286 374 C310 394 348 414 384 428 C354 424 318 412 278 402 Z" fill="url(#barkDark)"/>
          <path d="M248 390 C234 410 212 428 192 442 C218 436 240 420 256 406 Z" fill="url(#barkMid)"/>
          <path d="M272 390 C286 410 308 428 328 442 C302 436 280 420 264 406 Z" fill="url(#barkMid)"/>
          <path d="M256 396 C254 414 252 430 258 444 L268 442 C266 426 266 412 264 396 Z" fill="url(#barkLight)"/>
          <ellipse cx="216" cy="412" rx="16" ry="5.5" fill="#638764"/>
          <ellipse cx="304" cy="412" rx="16" ry="5.5" fill="#638764"/>
        </g>

        <path d="M232 405 C244 366 234 322 246 276 C255 242 248 214 242 190 L276 190 C272 216 278 244 282 280 C288 324 276 368 288 405 Z" fill="url(#barkMid)"/>
        <path d="M244 396 C255 358 246 316 258 272 C264 244 260 218 254 194" fill="none" stroke="#856851" stroke-width="3.2" stroke-linecap="round" opacity="0.62"/>
        <path d="M258 398 C266 356 259 314 268 272 M246 360 C252 336 254 312 252 288" fill="none" stroke="#39291E" stroke-width="2.2" stroke-linecap="round"/>
        <ellipse cx="264" cy="306" rx="4.5" ry="9.5" fill="#2E2017"/>

        <path d="M248 238 C220 212 184 196 144 184" fill="none" stroke="#574133" stroke-width="11" stroke-linecap="round"/>
        <path d="M188 202 C172 182 158 164 142 150" fill="none" stroke="#574133" stroke-width="6.5" stroke-linecap="round"/>
        <path d="M262 212 C264 176 268 148 260 112" fill="none" stroke="#5E4737" stroke-width="10" stroke-linecap="round"/>
        <path d="M264 162 C250 144 238 130 226 118" fill="none" stroke="#5E4737" stroke-width="5.5" stroke-linecap="round"/>
        <path d="M274 234 C304 208 338 192 378 182" fill="none" stroke="#574133" stroke-width="10.5" stroke-linecap="round"/>
        <path d="M332 198 C348 178 364 162 380 148" fill="none" stroke="#574133" stroke-width="6.5" stroke-linecap="round"/>

        <g fill="url(#canopyMid)">
          <path d="${scallopedCloud(146, 174, 58, 38, 9, 0.22, rnd)}"/>
          <path d="${scallopedCloud(374, 170, 58, 38, 9, 0.22, rnd)}"/>
          <path d="${scallopedCloud(210, 134, 58, 38, 9, 0.22, rnd)}"/>
          <path d="${scallopedCloud(312, 134, 58, 38, 9, 0.22, rnd)}"/>
        </g>
        <g fill="url(#canopyLush)">
          <path d="${scallopedCloud(150, 152, 46, 30, 8, 0.22, rnd)}"/>
          <path d="${scallopedCloud(370, 148, 46, 30, 8, 0.22, rnd)}"/>
          <path d="${scallopedCloud(260, 102, 68, 40, 10, 0.22, rnd)}"/>
        </g>
        <g fill="url(#canopySun)" opacity="0.82">
          <path d="${scallopedCloud(248, 88, 36, 22, 8, 0.22, rnd)}"/>
          <path d="${scallopedCloud(144, 142, 26, 17, 7, 0.22, rnd)}"/>
          <path d="${scallopedCloud(364, 138, 28, 18, 7, 0.22, rnd)}"/>
          <path d="${scallopedCloud(296, 118, 24, 16, 7, 0.22, rnd)}"/>
        </g>
        ${veinedLeaf(96, 176, 19, 6.5, -72, '#739873', '#D6E7C8')}
        ${veinedLeaf(422, 170, 19, 6.5, 70, '#739873', '#D6E7C8')}
        ${veinedLeaf(258, 62, 21, 7.5, 6, '#92B58D', '#E8F2DA')}
      </g>`;

    /* ----- STAGE 4 (20–49 pts) ----- */
    const vines4 = [
      [58, 178, 74, -4, 5], [88, 192, 96, 5, 6], [122, 204, 68, -3, 5],
      [158, 210, 56, 4, 4], [198, 198, 46, -2, 3], [242, 188, 48, 3, 4],
      [278, 188, 44, -3, 4], [322, 200, 54, 4, 4], [362, 208, 72, -4, 5],
      [398, 200, 98, 5, 6], [430, 188, 78, -4, 5], [458, 174, 58, 3, 4]
    ].map(([vx, vy, len, sw, lp]) => vineStrand(vx, vy, len, sw, lp, false, rnd)).join('');

    const stage4 = `
      <g class="tree-stage tree-stage-4">
        <polygon points="30,-120 185,-120 385,460 165,460" fill="url(#beamSoft)" opacity="0.62"/>
        <polygon points="210,-120 325,-120 510,460 355,460" fill="url(#beamSoft)" opacity="0.46"/>

        <g fill="url(#canopyDeep)">
          <path d="${scallopedCloud(102, 152, 76, 48, 10, 0.24, rnd)}"/>
          <path d="${scallopedCloud(418, 152, 76, 48, 10, 0.24, rnd)}"/>
          <path d="${scallopedCloud(260, 108, 134, 72, 12, 0.24, rnd)}"/>
          <path d="${scallopedCloud(176, 132, 78, 52, 10, 0.22, rnd)}"/>
          <path d="${scallopedCloud(344, 132, 78, 52, 10, 0.22, rnd)}"/>
        </g>

        <g fill="none" stroke-linecap="round">
          <path d="M214 218 C166 184 114 166 48 158" stroke="#483528" stroke-width="19"/>
          <path d="M134 176 C112 150 88 134 62 122" stroke="#483528" stroke-width="10"/>
          <path d="M306 218 C354 184 406 166 472 158" stroke="#483528" stroke-width="19"/>
          <path d="M386 176 C408 150 432 134 458 122" stroke="#483528" stroke-width="10"/>
          <path d="M234 196 C216 154 198 118 178 88" stroke="#523D2F" stroke-width="15"/>
          <path d="M286 196 C304 154 322 118 342 88" stroke="#523D2F" stroke-width="15"/>
          <path d="M260 186 C258 148 262 112 260 76" stroke="#5B4435" stroke-width="13"/>
        </g>

        <g opacity="0.92">${vines4}</g>

        <path d="M68 424 C118 396 158 364 182 318 C198 286 202 230 196 184 L324 184 C318 230 322 286 338 318 C362 364 402 396 452 424 C408 422 370 412 344 400 C338 416 328 430 318 442 C304 426 292 412 282 404 C272 416 266 428 260 442 C254 428 248 416 238 404 C228 412 216 426 202 442 C192 430 182 416 176 400 C150 412 112 422 68 424 Z" fill="url(#barkMid)"/>
        <path d="M98 418 C134 396 168 372 192 344 L204 358 C184 386 152 408 124 426 Z" fill="url(#barkDark)" opacity="0.72"/>
        <path d="M422 418 C386 396 352 372 328 344 L316 358 C336 386 368 408 396 426 Z" fill="url(#barkDark)" opacity="0.72"/>
        <g fill="none" stroke-linecap="round">
          <path d="M122 414 C162 390 194 358 210 310 C218 284 220 242 218 196" stroke="#34251C" stroke-width="4"/>
          <path d="M398 414 C358 390 326 358 310 310 C302 284 300 242 302 196" stroke="#34251C" stroke-width="4"/>
          <path d="M168 412 C194 382 214 350 224 306" stroke="#7A5E4A" stroke-width="3" opacity="0.65"/>
          <path d="M352 412 C326 382 306 350 296 306" stroke="#7A5E4A" stroke-width="3" opacity="0.65"/>
          <path d="M210 426 C222 394 232 362 232 328" stroke="#3A2A20" stroke-width="2.6"/>
          <path d="M310 426 C298 394 288 362 288 328" stroke="#3A2A20" stroke-width="2.6"/>
          <path d="M242 400 C246 370 246 344 244 316" stroke="#2D2018" stroke-width="2.2"/>
          <path d="M278 400 C274 370 274 344 276 316" stroke="#2D2018" stroke-width="2.2"/>
          <path d="M206 276 C204 252 204 226 202 204" stroke="#3B2B21" stroke-width="2.2"/>
          <path d="M314 276 C316 252 316 226 318 204" stroke="#3B2B21" stroke-width="2.2"/>
          <path d="M260 324 L260 364" stroke="#36271E" stroke-width="2.4"/>
          <path d="M150 400 C166 386 184 372 198 358" stroke="#2D2018" stroke-width="2"/>
          <path d="M370 400 C354 386 336 372 322 358" stroke="#2D2018" stroke-width="2"/>
          <path d="M260 206 C258 196 262 188 260 180" stroke="#36271E" stroke-width="2"/>
        </g>
        <ellipse cx="208" cy="316" rx="4.5" ry="9" fill="#2A1F18"/>
        <ellipse cx="314" cy="306" rx="4" ry="8" fill="#2A1F18"/>
        <path d="M244 408 C246 382 274 382 276 408 C266 404 254 404 244 408 Z" fill="#261B15"/>

        <path d="M208 242 C224 226 244 226 255 240 C242 238 224 240 208 242 Z" fill="#32231A"/>
        <path d="M312 242 C296 226 276 226 265 240 C278 238 296 240 312 242 Z" fill="#32231A"/>
        <path d="M210 237 Q232 222 254 236" fill="none" stroke="#628663" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M310 237 Q288 222 266 236" fill="none" stroke="#628663" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M218 250 Q234 257 250 248" fill="none" stroke="#261B14" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M270 248 Q286 257 302 250" fill="none" stroke="#261B14" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M260 232 C256 254 254 276 260 294 C266 276 264 254 260 232 Z" fill="#7B604C" opacity="0.88"/>
        <path d="M242 288 C230 300 220 316 216 334 M278 288 C290 300 300 316 304 334" fill="none" stroke="#423024" stroke-width="2.4" stroke-linecap="round"/>

        <path d="M116 408 Q148 390 178 398 Q148 412 116 408 Z" fill="#5D8060"/>
        <path d="M404 408 Q372 390 342 398 Q372 412 404 408 Z" fill="#5D8060"/>
        <path d="M202 210 Q226 198 250 206 Q226 216 202 210 Z" fill="#688B68" opacity="0.9"/>
        <path d="M318 210 Q294 198 270 206 Q294 216 318 210 Z" fill="#688B68" opacity="0.9"/>

        <g fill="url(#canopyMid)">
          <path d="${scallopedCloud(96, 138, 66, 42, 9, 0.22, rnd)}"/>
          <path d="${scallopedCloud(424, 138, 66, 42, 9, 0.22, rnd)}"/>
          <path d="${scallopedCloud(184, 114, 78, 48, 10, 0.22, rnd)}"/>
          <path d="${scallopedCloud(336, 114, 78, 48, 10, 0.22, rnd)}"/>
          <path d="${scallopedCloud(260, 136, 86, 44, 10, 0.2, rnd)}"/>
        </g>
        <g fill="url(#canopyLush)">
          <path d="${scallopedCloud(112, 118, 52, 34, 8, 0.2, rnd)}"/>
          <path d="${scallopedCloud(408, 118, 52, 34, 8, 0.2, rnd)}"/>
          <path d="${scallopedCloud(204, 96, 60, 38, 9, 0.2, rnd)}"/>
          <path d="${scallopedCloud(316, 96, 60, 38, 9, 0.2, rnd)}"/>
          <path d="${scallopedCloud(260, 72, 74, 42, 10, 0.2, rnd)}"/>
        </g>
        <g fill="url(#canopySun)" opacity="0.78">
          <path d="${scallopedCloud(254, 58, 48, 24, 8, 0.2, rnd)}"/>
          <path d="${scallopedCloud(116, 106, 32, 18, 7, 0.2, rnd)}"/>
          <path d="${scallopedCloud(402, 106, 32, 18, 7, 0.2, rnd)}"/>
          <path d="${scallopedCloud(196, 84, 34, 18, 7, 0.2, rnd)}"/>
          <path d="${scallopedCloud(324, 84, 34, 18, 7, 0.2, rnd)}"/>
        </g>
        ${fernFrond(160, 434, 44, -134, 6, true, '#557B5A')}
        ${fernFrond(360, 434, 44, -46, 6, false, '#557B5A')}
      </g>`;

    /* ----- STAGE 5 (50–75+ pts) ----- */
    const vines5 = [
      [44, 170, 92, -5, 6], [74, 186, 110, 6, 7], [108, 198, 86, -4, 6],
      [142, 206, 72, 5, 5], [178, 212, 56, -3, 4], [216, 194, 48, 3, 4],
      [252, 182, 46, -2, 4], [282, 186, 44, 2, 4], [312, 198, 52, -3, 4],
      [348, 210, 66, 4, 5], [382, 202, 80, -4, 5], [416, 196, 98, 5, 6],
      [446, 184, 108, -5, 7], [474, 168, 86, 4, 6], [260, 146, 42, 2, 4]
    ].map(([vx, vy, len, sw, lp], idx) =>
      vineStrand(vx, vy, len, sw, lp, idx % 2 === 0, rnd)
    ).join('');

    const crownClusters = [
      [98, 124, 3, 5.0, ''], [148, 92, 3, 5.6, ''], [208, 72, 4, 5.8, ''],
      [260, 48, 4, 6.4, ''], [316, 74, 3, 5.6, ''], [376, 94, 3, 5.4, ''],
      [424, 126, 3, 4.8, ''], [254, 114, 3, 5.2, ''], [172, 140, 2, 4.6, 'peak-blossom'],
      [348, 138, 2, 4.6, 'peak-blossom'], [118, 152, 2, 4.2, 'peak-blossom'], [402, 150, 2, 4.2, 'peak-blossom']
    ].map(([cx, cy, cnt, r, cls]) => blossomCluster(cx, cy, cnt, r, rnd, cls)).join('');

    const spiritSpots = [
      [58, 306, 3.1, 16, 0], [88, 166, 2.7, 19, -4], [122, 370, 3.3, 21, -7],
      [158, 240, 2.5, 15, -2], [186, 98, 2.9, 22, -9], [228, 326, 2.7, 18, -5],
      [258, 38, 3.2, 20, -11], [292, 188, 2.6, 17, -3], [332, 86, 3.0, 23, -8],
      [362, 268, 2.7, 16, -6], [396, 368, 3.3, 20, -10], [430, 172, 2.8, 18, -1],
      [460, 298, 3.1, 22, -12], [198, 412, 2.6, 19, -4], [324, 410, 2.6, 21, -7],
      [260, 156, 2.4, 24, -14]
    ];
    const spiritOrbs = spiritSpots.map(([sx, sy, r, dur, del]) => `
      <g class="spirit-orb" style="animation-duration:${dur}s;animation-delay:${del}s">
        <circle cx="${sx}" cy="${sy}" r="${(r * 3.4).toFixed(1)}" fill="url(#spiritGlow)"/>
        <circle cx="${sx}" cy="${sy}" r="${r.toFixed(1)}" fill="#FFF6D6"/>
      </g>`).join('');

    const stage5 = `
      <g class="tree-stage tree-stage-5">
        <circle cx="260" cy="196" r="236" fill="url(#sanctuaryHalo)"/>
        <polygon points="10,-120 165,-120 385,460 155,460" fill="url(#beamWarm)" opacity="0.72"/>
        <polygon points="190,-120 335,-120 530,460 365,460" fill="url(#beamWarm)" opacity="0.56"/>

        <g fill="url(#canopyDeep)">
          <path d="${scallopedCloud(86, 146, 78, 50, 10, 0.24, rnd)}"/>
          <path d="${scallopedCloud(434, 146, 78, 50, 10, 0.24, rnd)}"/>
          <path d="${scallopedCloud(260, 102, 152, 78, 14, 0.24, rnd)}"/>
          <path d="${scallopedCloud(172, 128, 86, 56, 10, 0.22, rnd)}"/>
          <path d="${scallopedCloud(348, 128, 86, 56, 10, 0.22, rnd)}"/>
        </g>

        <g fill="none" stroke-linecap="round">
          <path d="M210 214 C156 178 100 158 36 150" stroke="#453226" stroke-width="21"/>
          <path d="M124 170 C98 142 72 122 44 108" stroke="#453226" stroke-width="11"/>
          <path d="M310 214 C364 178 420 158 484 150" stroke="#453226" stroke-width="21"/>
          <path d="M396 170 C422 142 448 122 476 108" stroke="#453226" stroke-width="11"/>
          <path d="M230 190 C212 144 192 104 170 72" stroke="#4E3A2C" stroke-width="16"/>
          <path d="M290 190 C308 144 328 104 350 72" stroke="#4E3A2C" stroke-width="16"/>
          <path d="M260 178 C258 134 262 90 260 48" stroke="#564132" stroke-width="14"/>
        </g>

        <g>${vines5}</g>

        <path d="M44 428 C102 398 148 364 174 314 C190 280 194 224 188 176 L332 176 C326 224 330 280 346 314 C372 364 418 398 476 428 C424 426 380 416 350 404 C342 420 332 434 320 446 C306 428 294 414 282 406 C272 418 266 432 260 446 C254 432 248 418 238 406 C226 414 214 428 200 446 C188 434 178 420 170 404 C140 416 96 426 44 428 Z" fill="url(#barkMid)"/>
        <path d="M84 422 C124 398 160 374 186 344 L200 360 C178 390 144 412 112 430 Z" fill="url(#barkDark)" opacity="0.74"/>
        <path d="M436 422 C396 398 360 374 334 344 L320 360 C342 390 376 412 408 430 Z" fill="url(#barkDark)" opacity="0.74"/>
        <g fill="none" stroke-linecap="round">
          <path d="M102 418 C148 392 184 356 202 306 C212 278 214 232 212 188" stroke="#302118" stroke-width="4.2"/>
          <path d="M418 418 C372 392 336 356 318 306 C308 278 306 232 308 188" stroke="#302118" stroke-width="4.2"/>
          <path d="M158 416 C188 384 208 350 218 302" stroke="#7E624D" stroke-width="3.2" opacity="0.65"/>
          <path d="M362 416 C332 384 312 350 302 302" stroke="#7E624D" stroke-width="3.2" opacity="0.65"/>
          <path d="M204 430 C218 398 228 364 228 328" stroke="#35251C" stroke-width="2.6"/>
          <path d="M316 430 C302 398 292 364 292 328" stroke="#35251C" stroke-width="2.6"/>
          <path d="M240 404 C244 374 244 344 242 316" stroke="#2D2018" stroke-width="2.2"/>
          <path d="M280 404 C276 374 276 344 278 316" stroke="#2D2018" stroke-width="2.2"/>
          <path d="M240 412 C244 382 276 382 280 412 C268 408 252 408 240 412 Z" fill="#231812"/>
        </g>

        <g class="ley-glow" fill="none" stroke="url(#leyEmeraldGold)" stroke-linecap="round" filter="url(#softGlow)">
          <path d="M126 418 C160 394 188 362 206 314 C216 284 218 248 214 212" stroke-width="2.2"/>
          <path d="M394 418 C360 394 332 362 314 314 C304 284 302 248 306 212" stroke-width="2.2"/>
          <path d="M174 372 C156 352 138 336 122 326" stroke-width="1.5"/>
          <path d="M346 372 C364 352 382 336 398 326" stroke-width="1.5"/>
          <path d="M210 206 C174 178 134 160 92 152" stroke-width="1.9"/>
          <path d="M310 206 C346 178 386 160 428 152" stroke-width="1.9"/>
          <path d="M232 374 C236 346 242 324 252 312 C258 306 262 306 268 312 C278 324 284 346 288 374" stroke-width="1.8"/>
          <path d="M180 390 C188 380 198 382 196 392 C194 398 184 396 186 390" stroke-width="1.5"/>
          <path d="M340 390 C332 380 322 382 324 392 C326 398 336 396 334 390" stroke-width="1.5"/>
          <path d="M260 210 L260 184 M253 196 L260 189 L267 196" stroke-width="1.8"/>
        </g>

        <path d="M204 238 C222 220 244 220 255 236 C242 233 222 236 204 238 Z" fill="#2D1F17"/>
        <path d="M316 238 C298 220 276 220 265 236 C278 233 298 236 316 238 Z" fill="#2D1F17"/>
        <path d="M206 233 Q232 216 254 232" fill="none" stroke="#668D67" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M314 233 Q288 216 266 232" fill="none" stroke="#668D67" stroke-width="3.4" stroke-linecap="round"/>
        <path d="M260 228 C256 250 254 274 260 292 C266 274 264 250 260 228 Z" fill="#826651" opacity="0.88"/>
        <path d="M242 284 C230 296 218 314 214 334 M278 284 C290 296 302 314 306 334" fill="none" stroke="#3B2B20" stroke-width="2.4" stroke-linecap="round"/>
        <path d="M218 247 Q234 254 249 245 Q234 242 218 247 Z" fill="#221811"/>
        <path d="M271 245 Q286 254 302 247 Q286 242 271 245 Z" fill="#221811"/>
        <path d="M222 247 Q234 252 246 246" fill="none" stroke="url(#leyEmeraldGold)" stroke-width="2.6" stroke-linecap="round" filter="url(#softGlow)"/>
        <path d="M274 246 Q286 252 298 247" fill="none" stroke="url(#leyEmeraldGold)" stroke-width="2.6" stroke-linecap="round" filter="url(#softGlow)"/>
        <path d="M226 247 Q234 250 242 247" fill="none" stroke="#FFF7D8" stroke-width="1.2" stroke-linecap="round"/>
        <path d="M278 247 Q286 250 294 247" fill="none" stroke="#FFF7D8" stroke-width="1.2" stroke-linecap="round"/>

        <path d="M98 412 Q136 390 174 400 Q136 416 98 412 Z" fill="#5D8260"/>
        <path d="M422 412 Q384 390 346 400 Q384 416 422 412 Z" fill="#5D8260"/>
        ${blossomCluster(136, 402, 2, 3.3, rnd, '')}
        ${blossomCluster(384, 402, 2, 3.3, rnd, '')}
        ${blossom(184, 416, 3.1, 24)}
        ${blossom(336, 416, 3.1, 60)}

        <g fill="url(#canopyMid)">
          <path d="${scallopedCloud(82, 132, 68, 44, 9, 0.22, rnd)}"/>
          <path d="${scallopedCloud(438, 132, 68, 44, 9, 0.22, rnd)}"/>
          <path d="${scallopedCloud(174, 104, 84, 52, 10, 0.22, rnd)}"/>
          <path d="${scallopedCloud(346, 104, 84, 52, 10, 0.22, rnd)}"/>
          <path d="${scallopedCloud(260, 128, 96, 48, 11, 0.2, rnd)}"/>
        </g>
        <g fill="url(#canopyLush)">
          <path d="${scallopedCloud(98, 110, 56, 36, 8, 0.2, rnd)}"/>
          <path d="${scallopedCloud(422, 110, 56, 36, 8, 0.2, rnd)}"/>
          <path d="${scallopedCloud(196, 86, 66, 42, 9, 0.2, rnd)}"/>
          <path d="${scallopedCloud(324, 86, 66, 42, 9, 0.2, rnd)}"/>
          <path d="${scallopedCloud(260, 58, 84, 44, 10, 0.2, rnd)}"/>
        </g>
        <g fill="url(#canopySun)" opacity="0.82">
          <path d="${scallopedCloud(256, 44, 54, 24, 8, 0.2, rnd)}"/>
          <path d="${scallopedCloud(108, 96, 36, 20, 7, 0.2, rnd)}"/>
          <path d="${scallopedCloud(410, 96, 36, 20, 7, 0.2, rnd)}"/>
          <path d="${scallopedCloud(190, 74, 38, 20, 7, 0.2, rnd)}"/>
          <path d="${scallopedCloud(330, 74, 38, 20, 7, 0.2, rnd)}"/>
        </g>

        <g>${crownClusters}</g>
        <g>${spiritOrbs}</g>
        ${fernFrond(142, 438, 48, -138, 6, true, '#557B5A')}
        ${fernFrond(378, 438, 48, -42, 6, false, '#557B5A')}
      </g>`;

    return `
      <defs>
        <linearGradient id="treeSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#EBF1E6"/>
          <stop offset="55%" stop-color="#DFEAD9"/>
          <stop offset="100%" stop-color="#CFDFCA"/>
        </linearGradient>
        <linearGradient id="treeSkyDeep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#DCE7D8"/>
          <stop offset="55%" stop-color="#C8DBC5"/>
          <stop offset="100%" stop-color="#B0C9AF"/>
        </linearGradient>
        <linearGradient id="gladeMist" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#EAF0E5" stop-opacity="0"/>
          <stop offset="55%" stop-color="#E4ECE0" stop-opacity="0.5"/>
          <stop offset="100%" stop-color="#DCE6D6" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="beamSoft" x1="0.1" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stop-color="#FFF7DC" stop-opacity="0.56"/>
          <stop offset="65%" stop-color="#F6E8BE" stop-opacity="0.18"/>
          <stop offset="100%" stop-color="#F6E8BE" stop-opacity="0"/>
        </linearGradient>
        <linearGradient id="beamWarm" x1="0.1" y1="0" x2="0.6" y2="1">
          <stop offset="0%" stop-color="#FFF5D2" stop-opacity="0.64"/>
          <stop offset="65%" stop-color="#EED596" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#EED596" stop-opacity="0"/>
        </linearGradient>
        <radialGradient id="sanctuaryHalo" cx="50%" cy="46%" r="50%">
          <stop offset="0%" stop-color="#F7E8BC" stop-opacity="0.46"/>
          <stop offset="52%" stop-color="#A8D0B1" stop-opacity="0.22"/>
          <stop offset="100%" stop-color="#A8D0B1" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="seedAura" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF6D2" stop-opacity="0.88"/>
          <stop offset="45%" stop-color="#E5BC68" stop-opacity="0.4"/>
          <stop offset="100%" stop-color="#C89D54" stop-opacity="0"/>
        </radialGradient>
        <radialGradient id="pulseGoldGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF5D2" stop-opacity="0.58"/>
          <stop offset="52%" stop-color="#E4BC66" stop-opacity="0.24"/>
          <stop offset="100%" stop-color="#C89D54" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="seedGold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#FFF4C8"/>
          <stop offset="45%" stop-color="#E6BF6F"/>
          <stop offset="100%" stop-color="#AD7E35"/>
        </linearGradient>
        <linearGradient id="leyEmeraldGold" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0%" stop-color="#76CFA0"/>
          <stop offset="55%" stop-color="#BBE09A"/>
          <stop offset="100%" stop-color="#F0CA76"/>
        </linearGradient>
        <radialGradient id="spiritGlow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFF2BD" stop-opacity="0.72"/>
          <stop offset="55%" stop-color="#8FD4AC" stop-opacity="0.28"/>
          <stop offset="100%" stop-color="#8FD4AC" stop-opacity="0"/>
        </radialGradient>
        <linearGradient id="blossomGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFF7E2"/>
          <stop offset="100%" stop-color="#EAC67A"/>
        </linearGradient>
        <radialGradient id="blossomCenter" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stop-color="#FFEBA8"/>
          <stop offset="100%" stop-color="#C28D3A"/>
        </radialGradient>
        <linearGradient id="barkDark" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#3E2E23"/>
          <stop offset="50%" stop-color="#564133"/>
          <stop offset="100%" stop-color="#37281E"/>
        </linearGradient>
        <linearGradient id="barkMid" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#4F3C2F"/>
          <stop offset="38%" stop-color="#745A46"/>
          <stop offset="76%" stop-color="#5E4737"/>
          <stop offset="100%" stop-color="#3E2E23"/>
        </linearGradient>
        <linearGradient id="barkLight" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="#6B5340"/>
          <stop offset="100%" stop-color="#4A372B"/>
        </linearGradient>
        <linearGradient id="mossHill3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#84A282"/>
          <stop offset="100%" stop-color="#5E7E60"/>
        </linearGradient>
        <linearGradient id="mossHill2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#6F906D"/>
          <stop offset="100%" stop-color="#4B6A50"/>
        </linearGradient>
        <linearGradient id="mossHill1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#5E815E"/>
          <stop offset="52%" stop-color="#47664B"/>
          <stop offset="100%" stop-color="#344B38"/>
        </linearGradient>
        <linearGradient id="loamGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#324635"/>
          <stop offset="100%" stop-color="#253428"/>
        </linearGradient>
        <linearGradient id="canopyDeep" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#314D3B"/>
          <stop offset="100%" stop-color="#22382B"/>
        </linearGradient>
        <linearGradient id="canopyMid" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#4E7257"/>
          <stop offset="100%" stop-color="#375641"/>
        </linearGradient>
        <linearGradient id="canopyLush" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#709771"/>
          <stop offset="100%" stop-color="#4D7155"/>
        </linearGradient>
        <linearGradient id="canopySun" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#9BBF92"/>
          <stop offset="100%" stop-color="#729873"/>
        </linearGradient>
        <filter id="softGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.5" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
        <filter id="haloGlow" x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="10"/>
        </filter>
      </defs>

      <rect x="-260" y="-160" width="1040" height="800" fill="url(#treeSky)"/>
      <rect class="tree-sky-deep" x="-260" y="-160" width="1040" height="800" fill="url(#treeSkyDeep)"/>
      <g class="clearing-trees" opacity="0.52">${clearingTrees}</g>
      <rect x="-260" y="190" width="1040" height="230" fill="url(#gladeMist)"/>

      ${mossyFloor}
      ${stage1}
      ${stage2}
      ${stage3}
      ${stage4}
      ${stage5}
      <g id="treePulse" class="tree-pulse" aria-hidden="true">
        <ellipse class="pulse-wave" cx="260" cy="410" rx="150" ry="38" fill="url(#pulseGoldGrad)"/>
        <circle class="pulse-mote pm-1" cx="216" cy="404" r="2.8" fill="#FFF4C8"/>
        <circle class="pulse-mote pm-2" cx="242" cy="396" r="2.4" fill="#F2D07E"/>
        <circle class="pulse-mote pm-3" cx="260" cy="410" r="3.1" fill="#FFF7D8"/>
        <circle class="pulse-mote pm-4" cx="278" cy="394" r="2.3" fill="#F2D07E"/>
        <circle class="pulse-mote pm-5" cx="304" cy="406" r="2.6" fill="#FFF4C8"/>
      </g>
    `;
  }

  /* ---------- Public API ---------- */

  const STAGE_NAMES = [
    '',
    'Stage 1 of 5: Mossy clearing with a glowing golden seed',
    'Stage 2 of 5: Young sprout with unfurling leaves and warm stem runes',
    'Stage 3 of 5: Growing woodland tree with spreading roots and dappled sunbeams',
    'Stage 4 of 5: Elder guardian tree with ancient gnarled bark and hanging vines',
    'Stage 5 of 5: Great Guardian Tree in full blossom with glowing emerald-gold markings and spirit lights'
  ];

  function initScene() {
    const bgEl = document.getElementById('forestBg');
    if (bgEl && !bgEl.dataset.built) {
      bgEl.innerHTML = buildForestBackground();
      bgEl.dataset.built = '1';
    }
    const treeEl = document.getElementById('tree');
    if (treeEl && !treeEl.dataset.built) {
      treeEl.innerHTML = buildTreeSvg();
      treeEl.dataset.built = '1';
    }
  }

  function updateScene(cp, total, complete) {
    initScene();
    const stage = stageForPoints(cp);
    const bgTier = bgTierForPoints(cp);

    const bgEl = document.getElementById('forestBg');
    if (bgEl) bgEl.dataset.bgStage = String(bgTier);

    const treeEl = document.getElementById('tree');
    if (treeEl) {
      treeEl.dataset.stage = String(stage);
      treeEl.classList.toggle('complete', Boolean(complete));
      treeEl.classList.toggle('peak', cp >= Math.max(65, total - 10));
      treeEl.setAttribute('aria-label', `Forest Guardian Tree, ${STAGE_NAMES[stage]}`);
      for (let i = 1; i <= 5; i++) {
        const g = treeEl.querySelector('.tree-stage-' + i);
        if (g) g.classList.toggle('active', i === stage);
      }
    }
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
    pulseTimer = setTimeout(() => {
      treeEl.classList.remove('pulsing');
      if (wrapEl) wrapEl.classList.remove('pulsing');
      pulseTimer = null;
    }, 1600);
  }

  root.BloomArt = { initScene, updateScene, pulseTree, stageForPoints, bgTierForPoints };
})(typeof globalThis !== 'undefined' ? globalThis : this);
