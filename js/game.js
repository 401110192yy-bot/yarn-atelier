/**
 * Fine Yarn Atelier · Core Game Engine
 * - STRICT physical unraveling rules:
 *     1. NEVER pulls invisible/buried yarn hidden beneath an upper layer! (120x120 rasterized coverage masks)
 *     2. Only pulls the topmost raised relief layer (Layer 2) OR the bottom-most exposed frontier of Layer 1 / Layer 0!
 * - Taut live braided yarn threads connecting active tapestry strands directly to moving yarn buckets ("线桶")
 * - Any-3-same-color auto-merge into Golden Master Yarn Basket (frees 2 slots, pulls multiple simultaneous threads)
 */
(function () {
  const MASK_N = 120; // 120x120 raster coverage mask (1 mask px = 4 art px)
  const MASK_SCALE = MASK_N / YarnWeaver.CANVAS_SIZE;
  const BELT_SPEED = 0.076;     // smooth rhythmic glide (~13s/loop) for hypnotic ASMR unraveling
  const NORMAL_RATE = 44;       // ~0.4-0.65s per horizontal row: lush visible S-turn unzip without dead waits
  const MEGA_RATE = 104;        // Golden Master Basket briskly pulls up to 3 simultaneous crimped threads
  const PULL_WINDOW = 9999;     // full-loom reach on strictly-exposed bottom strands -> instant pull on click!
  const CONTINUE_WINDOW = 9999; // zero mid-row disconnects while a continuous region zig-zags S-turns
  const MEGA_PULL_WINDOW = 9999;// 3-in-1 Golden Mega Basket reaches ANY exposed strand across the full loom!
  const MAX_EXPANDED_SLOTS = 7;

  // Optional debug URL parameters: ?level=N&autoplay=1&speed=K
  const urlParams = new URLSearchParams(window.location.search);
  const PARAM_LEVEL = urlParams.has('level') ? Math.max(1, parseInt(urlParams.get('level'), 10) || 1) : null;
  const AUTOPLAY = urlParams.get('autoplay') === '1';
  const SIM_SPEED = Math.max(1, Math.min(6, parseInt(urlParams.get('speed'), 10) || 1));

  // DOM References
  const stageWrap = document.getElementById('stageWrap');
  const stageCanvas = document.getElementById('stageCanvas');
  const spoolRackEl = document.getElementById('spoolRack');
  const levelBadgeText = document.getElementById('levelBadgeText');
  const themeChip = document.getElementById('themeChip');
  const scoreValueEl = document.getElementById('scoreValue');
  const progressPctEl = document.getElementById('progressPct');
  const progressFillEl = document.getElementById('progressFill');
  const comboBoxEl = document.getElementById('comboBox');
  const comboValueEl = document.getElementById('comboValue');
  const slotPillEl = document.getElementById('slotPill');
  const slotTextEl = document.getElementById('slotText');
  const btnQuickExpand = document.getElementById('btnQuickExpand');
  const floatingToastEl = document.getElementById('floatingToast');

  const btnExpand = document.getElementById('btnExpand');
  const btnShuffle = document.getElementById('btnShuffle');
  const btnShears = document.getElementById('btnShears');
  const countExpandEl = document.getElementById('countExpand');
  const countShuffleEl = document.getElementById('countShuffle');
  const countShearsEl = document.getElementById('countShears');

  const btnLevels = document.getElementById('btnLevels');
  const btnHelp = document.getElementById('btnHelp');
  const btnBgm = document.getElementById('btnBgm');
  const btnSound = document.getElementById('btnSound');
  const btnRestart = document.getElementById('btnRestart');

  const levelModal = document.getElementById('levelModal');
  const chapterTabsEl = document.getElementById('chapterTabs');
  const chapterBannerEl = document.getElementById('chapterBanner');
  const levelGridEl = document.getElementById('levelGrid');
  const clearedTotalPillEl = document.getElementById('clearedTotalPill');
  const closeLevelModal = document.getElementById('closeLevelModal');
  const helpModal = document.getElementById('helpModal');
  const closeHelpModal = document.getElementById('closeHelpModal');
  const btnGotIt = document.getElementById('btnGotIt');
  const resultModal = document.getElementById('resultModal');
  const resultEmoji = document.getElementById('resultEmoji');
  const resultTitle = document.getElementById('resultTitle');
  const resultDesc = document.getElementById('resultDesc');
  const finalScoreEl = document.getElementById('finalScore');
  const finalComboEl = document.getElementById('finalCombo');
  const resultActionsEl = document.getElementById('resultActions');

  const renderer = YarnRenderer.create(stageCanvas);

  // ---- Offscreen 120x120 Raster Coverage Masks (Watertight Physical Occlusion!) ----
  const maskCanvases = [0, 1, 2].map(() => {
    const c = document.createElement('canvas');
    c.width = MASK_N;
    c.height = MASK_N;
    return c;
  });
  const maskCtxs = maskCanvases.map((c) => c.getContext('2d', { willReadFrequently: true }));
  const layerAlpha = [new Uint8Array(MASK_N * MASK_N), new Uint8Array(MASK_N * MASK_N), new Uint8Array(MASK_N * MASK_N)];
  const aboveMask = [new Uint8Array(MASK_N * MASK_N), new Uint8Array(MASK_N * MASK_N), new Uint8Array(MASK_N * MASK_N)];

  // Persistent progress
  const completedLevels = new Set();
  try {
    const saved = JSON.parse(localStorage.getItem('fine_yarn_atelier_cleared') || '[]');
    saved.forEach((id) => completedLevels.add(id));
  } catch (_) {}

  function saveCompleted() {
    try {
      localStorage.setItem('fine_yarn_atelier_cleared', JSON.stringify([...completedLevels]));
    } catch (_) {}
  }

  // ---- Game State ----
  const state = {
    levelIndex: 0,
    levelDef: null,
    compiled: null,
    columns: [],
    beltSpools: [],
    beltMaxSlots: 6,
    activeThreads: [],
    launchAnims: [],
    mergeAnims: [],
    particles: [],
    popups: [],
    score: 0,
    combo: 0,
    maxCombo: 0,
    comboDecayTimer: 0,
    comboAccUnits: 0,
    clearedUnits: 0,
    layer0RevealedNotified: false,
    powerups: { expand: 2, shuffle: 2, shears: 2 },
    exposedColors: new Set(),
    exposedStrands: [],
    hoverColor: null,
    exposureDirty: true,
    exposureAge: 0,
    lastExposureMs: 0,
    forceRepaint: true,
    jamTimer: 0,
    jamWarn: false,
    noPullTimer: 0,
    stallRefreshed: false,
    simTime: 0,
    autoplayAcc: 0,
    autoplayStatusAcc: 0,
    status: 'playing',
  };

  let autoplayStatusEl = null;
  if (AUTOPLAY) {
    autoplayStatusEl = document.createElement('div');
    autoplayStatusEl.id = 'autoplayStatus';
    autoplayStatusEl.style.cssText =
      'position:fixed;top:4px;left:4px;z-index:50;font:10px/1.35 monospace;' +
      'background:rgba(255,255,255,0.88);color:#2b1e14;padding:4px 6px;' +
      'border-radius:6px;pointer-events:none;max-width:96vw;white-space:pre-wrap;' +
      'box-shadow:0 1px 4px rgba(0,0,0,0.18);';
    document.body.appendChild(autoplayStatusEl);
  }

  function updateAutoplayStatus() {
    if (!autoplayStatusEl || !state.levelDef || !state.compiled) return;
    const pct = Math.min(100, Math.round((state.clearedUnits / Math.max(1, state.compiled.totalUnits)) * 100));
    const beltStr = state.beltSpools
      .map((s) => `${s.color}:${Math.ceil(s.capacity)}${s.isMega ? 'M' : ''}`)
      .join(', ');
    const frontStr = state.columns
      .map((col, idx) => {
        if (!col || col.length === 0) return `[${idx}:-]`;
        const c = col[0].color;
        const lock = state.exposedColors.has(c) ? '' : '🔒';
        return `[${idx}:${c}:${Math.ceil(col[0].capacity)}${lock}]`;
      })
      .join(' ');
    const expStr = [...state.exposedColors].join(', ');
    autoplayStatusEl.textContent =
      `L${state.levelDef.id} t=${state.simTime.toFixed(1)}s ${pct}% status=${state.status} noPull=${state.noPullTimer.toFixed(1)}s\n` +
      `belt(${state.beltSpools.length}/${state.beltMaxSlots}): ${beltStr || 'empty'}\n` +
      `row0: ${frontStr}\n` +
      `exposed: ${expStr || 'none'}`;
  }

  let toastTimer = null;
  let lastFrameTime = performance.now();

  function showToast(msg, duration = 2200) {
    floatingToastEl.textContent = msg;
    floatingToastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      floatingToastEl.classList.remove('show');
    }, duration);
  }

  // =========================================================================
  // STRICT PHYSICAL EXPOSURE ENGINE
  //   1. Rasterizes each layer's real yarn thickness into a 120x120 solid mask
  //   2. Any strand covered by a higher layer (aboveMask) is 100% LOCKED (never pulls invisible yarn!)
  //   3. Layer 2 (topmost relief) is pullable from the top surface
  //   4. Layer 1 & Layer 0 ONLY peel from their bottom-most exposed frontier upward!
  // =========================================================================
  function toMaskCoord(v) {
    return Math.max(0, Math.min(MASK_N - 1, Math.floor(v * MASK_SCALE)));
  }

  function rasterizeLayerMask(L) {
    const mctx = maskCtxs[L];
    mctx.clearRect(0, 0, MASK_N, MASK_N);
    mctx.save();
    mctx.scale(MASK_SCALE, MASK_SCALE);
    mctx.strokeStyle = '#ffffff';
    mctx.lineCap = 'round';
    mctx.lineJoin = 'round';

    const list = state.compiled.layers[L];
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s.done) continue;
      const geom = YarnWeaver.getRemainingGeometry(s);
      if (!geom || geom.points.length < 2) continue;
      // Slightly inflated physical width eliminates micro-pinholes between adjacent threads
      mctx.lineWidth = Math.max(7.2, s.width * 1.38);
      if (geom.fullPath) {
        mctx.stroke(geom.fullPath);
      } else {
        const pts = geom.points;
        mctx.beginPath();
        mctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) {
          mctx.lineTo(pts[k].x, pts[k].y);
        }
        mctx.stroke();
      }
    }
    mctx.restore();

    const data = mctx.getImageData(0, 0, MASK_N, MASK_N).data;
    const out = layerAlpha[L];
    for (let i = 0, p = 3; i < out.length; i++, p += 4) {
      out[i] = data[p] > 50 ? 1 : 0;
    }
  }

  function recomputeExposure() {
    rasterizeLayerMask(0);
    rasterizeLayerMask(1);
    rasterizeLayerMask(2);

    // Build strict higher-layer occlusion masks:
    // aboveMask[2] = none; aboveMask[1] = L2; aboveMask[0] = L1 | L2
    aboveMask[2].fill(0);
    const a1 = aboveMask[1];
    const a0 = aboveMask[0];
    const m2 = layerAlpha[2];
    const m1 = layerAlpha[1];
    for (let i = 0; i < MASK_N * MASK_N; i++) {
      a1[i] = m2[i];
      a0[i] = m1[i] | m2[i];
    }

    const prevExposed = state.exposedColors;
    const exposedColors = new Set();
    const exposedStrands = [];
    let exposedL0Count = 0;
    const BOTTOM_EDGE_Y = YarnWeaver.CANVAS_SIZE - YarnWeaver.MARGIN - 16; // y >= 446 touches bottom edge!

    for (let L = 0; L <= 2; L++) {
      const list = state.compiled.layers[L];
      const ownMask = layerAlpha[L];
      const covMask = aboveMask[L];
      const visibleCandidates = [];
      let exposedInLayer = 0;

      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (s.done) {
          s.exposed = false;
          continue;
        }
        const geom = YarnWeaver.getRemainingGeometry(s);
        if (!geom || geom.points.length < 2) {
          s.exposed = false;
          continue;
        }
        const pts = geom.points;

        // 1. STRICT VISIBILITY CHECK: Is this strand physically uncovered by higher layers?
        let uncoveredPts = 0;
        const sampleCount = Math.min(9, pts.length);
        for (let k = 0; k < sampleCount; k++) {
          const idx = Math.floor((k * (pts.length - 1)) / Math.max(1, sampleCount - 1));
          const pt = pts[idx];
          const mx = toMaskCoord(pt.x);
          const my = toMaskCoord(pt.y);
          if (covMask[my * MASK_N + mx] === 0) uncoveredPts++;
        }
        const visibleFrac = uncoveredPts / sampleCount;

        const pStart = pts[0];
        const pEnd = pts[pts.length - 1];
        const startUncovered = covMask[toMaskCoord(pStart.y) * MASK_N + toMaskCoord(pStart.x)] === 0;
        const endUncovered = covMask[toMaskCoord(pEnd.y) * MASK_N + toMaskCoord(pEnd.x)] === 0;

        // If covered by a higher layer -> STRICTLY LOCKED! Never pull invisible yarn!
        if (visibleFrac < 0.72 || (!startUncovered && !endUncovered)) {
          s.exposed = false;
          continue;
        }

        // Remember which end is uncovered so we only ever pull from a visible loose end
        s.startUncovered = startUncovered;
        s.endUncovered = endUncovered;
        visibleCandidates.push(s);

        // 2. LAYER 2 (Topmost Relief Embroidery): Physically sits on the very top surface -> exposed!
        if (L === 2) {
          s.exposed = true;
          exposedInLayer++;
          exposedColors.add(s.color);
          exposedStrands.push(s);
          continue;
        }

        // 3. LAYER 1 & LAYER 0 (Continuous Serpentine Regions): STRICTLY bottom-most exposed frontier!
        // Probe along the CURRENT bottom-most remaining row of this region (near the live peeling tail)!
        let bottomExposed = false;
        const isAlreadyStarted = s.remainingUnits < s.totalUnits - 0.01;
        let curMaxY = -Infinity;
        for (let k = Math.max(0, pts.length - 75); k < pts.length; k++) {
          if (pts[k].y > curMaxY) curMaxY = pts[k].y;
        }
        s.curMaxY = curMaxY;

        if (isAlreadyStarted && endUncovered) {
          // Once a continuous region's exposed bottom loose tail is actively pulled,
          // keep unzipping that unbroken single thread cleanly without mid-thread lockups!
          bottomExposed = true;
        } else {
          const bottomPts = [];
          for (let k = Math.max(0, pts.length - 75); k < pts.length; k++) {
            if (pts[k].y >= curMaxY - 8) bottomPts.push(pts[k]);
          }
          if (bottomPts.length === 0) bottomPts.push(pts[pts.length - 1]);

          const probeCount = Math.min(10, bottomPts.length);
          for (let k = 0; k < probeCount && !bottomExposed; k++) {
            const idx = Math.floor((k * (bottomPts.length - 1)) / Math.max(1, probeCount - 1));
            const pt = bottomPts[idx];
            if (pt.y >= BOTTOM_EDGE_Y) {
              bottomExposed = true;
              break;
            }
            const mx = toMaskCoord(pt.x);
            const my = toMaskCoord(pt.y);
            // Probe 10..20px strictly downward (dy = +3..+5 mask cells) for open cleared space
            let clearBelow = true;
            let probed = 0;
            for (let dy = 3; dy <= 5; dy++) {
              const ny = my + dy;
              if (ny >= MASK_N - 4) {
                bottomExposed = true;
                break;
              }
              probed++;
              if (ownMask[ny * MASK_N + mx] !== 0 || covMask[ny * MASK_N + mx] !== 0) {
                clearBelow = false;
                break;
              }
            }
            if (!bottomExposed && probed > 0 && clearBelow) {
              bottomExposed = true;
            }
          }
        }

        s.exposed = bottomExposed;
        if (bottomExposed) {
          exposedInLayer++;
          exposedColors.add(s.color);
          exposedStrands.push(s);
          if (L === 0) exposedL0Count++;
        }
      }

      // Strictly-visible safety valve (ONLY operates on already-visible uncovered strands,
      // NEVER unlocks buried/invisible strands!)
      if (visibleCandidates.length > 0 && exposedInLayer === 0) {
        visibleCandidates.sort((a, b) => (b.curMaxY ?? b.maxY) - (a.curMaxY ?? a.maxY));
        const unlockN = Math.min(visibleCandidates.length, 10);
        for (let i = 0; i < unlockN; i++) {
          const vs = visibleCandidates[i];
          vs.exposed = true;
          exposedColors.add(vs.color);
          exposedStrands.push(vs);
          if (L === 0) exposedL0Count++;
        }
      }
    }

    if (exposedL0Count >= 6 && !state.layer0RevealedNotified && state.clearedUnits > 40) {
      state.layer0RevealedNotified = true;
      SoundFX.layerReveal();
      showToast('✨ 底层隐藏绣画已揭开！', 2500);
    }

    let exposedChanged = prevExposed.size !== exposedColors.size;
    if (!exposedChanged) {
      for (const c of exposedColors) {
        if (!prevExposed.has(c)) {
          exposedChanged = true;
          break;
        }
      }
    }

    state.exposedColors = exposedColors;
    state.exposedStrands = exposedStrands;
    state.exposureDirty = false;
    state.lastExposureMs = performance.now();

    if (exposedChanged && state.columns.length > 0) {
      renderSpoolRack();
    }
  }

  // ---- Load Level ----
  function loadLevel(index) {
    state.levelIndex = (index + YARN_LEVELS.LIST.length) % YARN_LEVELS.LIST.length;
    state.levelDef = YARN_LEVELS.LIST[state.levelIndex];
    YARN_PALETTE.loadLevelPalette(state.levelDef.pal);
    renderer.setLevelBacking(state.levelDef.pal);
    state.compiled = YarnWeaver.compileLevel(state.levelDef);
    state.beltSpools = [];
    state.beltMaxSlots = state.levelDef.beltSlots || 5;
    state.activeThreads = [];
    state.launchAnims = [];
    state.mergeAnims = [];
    state.particles = [];
    state.popups = [];
    state.score = 0;
    state.combo = 0;
    state.maxCombo = 0;
    state.comboDecayTimer = 0;
    state.comboAccUnits = 0;
    state.clearedUnits = 0;
    state.layer0RevealedNotified = false;
    state.powerups = { expand: 2, shuffle: 2, shears: 2 };
    state.jamTimer = 0;
    state.jamWarn = false;
    state.noPullTimer = 0;
    state.stallRefreshed = false;
    state.exposureAge = 0;
    state.simTime = 0;
    state.autoplayAcc = 0;
    state.autoplayStatusAcc = 0;
    state.hoverColor = null;
    state.exposedStrands = [];
    state.columns = [];
    state.status = 'playing';
    SoundFX.setUnravelActivity(0);

    // Strictly evaluate t=0 bottom-edge exposure first so rack starts cleanly solvable
    recomputeExposure();
    state.columns = YARN_LEVELS.buildSpoolRack(state.compiled, [...state.exposedColors], state.levelDef.diffRatio || 0);

    renderer.markLayerDirty(null);
    state.forceRepaint = true;

    resultModal.classList.add('hidden');
    levelModal.classList.add('hidden');

    updateHUD();
    renderSpoolRack();
    showToast(`🧵 第 ${state.levelDef.id} 关 · ${state.levelDef.title}（${state.levelDef.pal.length}色 · ${state.levelDef.difficulty}）`, 2300);
  }

  // ---- Miniature Boutique Yarn Bucket SVG for 5-Column Rack ----
  function buildBucketSVG(spool) {
    const pal = YARN_PALETTE[spool.color] || YARN_PALETTE.cream;
    const cap = Math.max(0, Math.ceil(spool.capacity));
    return `
      <svg class="spool-svg" viewBox="0 0 64 56" aria-hidden="true">
        <defs>
          <radialGradient id="dm_${spool.id}" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stop-color="${pal.light}" />
            <stop offset="65%" stop-color="${pal.base}" />
            <stop offset="100%" stop-color="${pal.dark}" />
          </radialGradient>
          <linearGradient id="bk_${spool.id}" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="${pal.dark}" />
            <stop offset="30%" stop-color="${pal.light}" />
            <stop offset="68%" stop-color="${pal.base}" />
            <stop offset="100%" stop-color="${pal.dark}" />
          </linearGradient>
          <linearGradient id="rm_${spool.id}" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#8b613c" />
            <stop offset="35%" stop-color="#e2be94" />
            <stop offset="72%" stop-color="#b98b5d" />
            <stop offset="100%" stop-color="#7a512f" />
          </linearGradient>
        </defs>
        <!-- Plush coiled yarn dome rising softly out of bucket -->
        <circle cx="32" cy="18" r="14.5" fill="url(#dm_${spool.id})" />
        <path d="M21 15 Q32 21 43 15 M20 20 Q32 25 44 20" stroke="rgba(255,255,255,0.38)" stroke-width="1.5" stroke-linecap="round" fill="none" />
        <!-- Tiny brass thread-guide eyelet -->
        <circle cx="32" cy="5.5" r="3" fill="#f3d280" stroke="#8a5e1c" stroke-width="1" />
        <circle cx="32" cy="5.5" r="1.1" fill="#4f3318" />
        <!-- Tapered yarn bucket body -->
        <path d="M13 22 L51 22 L47 48 Q32 52 17 48 Z" fill="url(#bk_${spool.id})" stroke="rgba(72,46,24,0.34)" stroke-width="1.1" />
        <!-- Walnut wooden bucket lip -->
        <rect x="10.5" y="18.5" width="43" height="6" rx="3" fill="url(#rm_${spool.id})" stroke="rgba(92,58,30,0.45)" stroke-width="0.9" />
        <!-- Crisp numeric badge -->
        <rect x="17" y="28" width="30" height="16" rx="8" fill="rgba(50,33,21,0.84)" stroke="rgba(255,249,238,0.55)" stroke-width="0.9" />
        <text x="32" y="39.5" text-anchor="middle" fill="#fffaf2" font-size="11" font-weight="800" font-family="system-ui, sans-serif">${cap}</text>
      </svg>
    `;
  }

  function renderSpoolRack() {
    state.hoverColor = null;
    spoolRackEl.innerHTML = '';

    for (let colIdx = 0; colIdx < state.columns.length; colIdx++) {
      const col = state.columns[colIdx];
      const colEl = document.createElement('div');
      colEl.className = 'rack-col';

      if (col.length === 0) {
        const empty = document.createElement('div');
        empty.className = 'col-empty-mark';
        empty.textContent = '✓';
        colEl.appendChild(empty);
      } else {
        // Lay out ALL backup buckets in every column in 100% vivid color (never hidden behind +N!)
        for (let row = 0; row < col.length; row++) {
          const sp = col[row];
          const btn = document.createElement('button');
          btn.type = 'button';
          const isFront = row === 0;
          const isLocked = isFront && !state.exposedColors.has(sp.color);
          btn.className = 'spool-card ' + (isFront ? 'is-front' : 'is-backup') + (isLocked ? ' is-locked' : '');
          const pal = YARN_PALETTE[sp.color] || YARN_PALETTE.cream;
          btn.title = isFront
            ? (isLocked ? `「${pal.name}」当前被遮挡` : `派出「${pal.name}」线桶（容量 ${Math.ceil(sp.capacity)}）`)
            : `备用桶：${pal.name}（容量 ${Math.ceil(sp.capacity)}）`;
          btn.innerHTML = buildBucketSVG(sp);

          if (isFront) {
            if (window.matchMedia && window.matchMedia('(hover: hover)').matches) {
              btn.addEventListener('mouseenter', () => {
                state.hoverColor = sp.color;
              });
              btn.addEventListener('mouseleave', () => {
                if (state.hoverColor === sp.color) state.hoverColor = null;
              });
            }
            btn.addEventListener('click', (e) => {
              state.hoverColor = null;
              onPickRackSpool(colIdx, e.currentTarget);
            });
          }
          colEl.appendChild(btn);
        }
      }
      spoolRackEl.appendChild(colEl);
    }
  }

  // ---- Dispatch Yarn Bucket onto Conveyor Belt ----
  function findBestBeltU(color = null) {
    // If belt is empty, spawn right under the target color's exposed tip (or comfy center-left 0.34)
    if (state.beltSpools.length === 0) {
      if (color) {
        const s = state.exposedStrands.find((st) => !st.done && st.exposed && st.color === color);
        if (s) {
          const g = YarnWeaver.getRemainingGeometry(s);
          if (g) return Math.max(0.14, Math.min(0.86, g.tip.x / YarnWeaver.CANVAS_SIZE));
        }
      }
      return 0.34;
    }
    const sorted = state.beltSpools.map((s) => s.u).sort((a, b) => a - b);
    let bestGap = -1;
    let bestU = 0.28;
    for (let i = 0; i < sorted.length; i++) {
      const a = sorted[i];
      const b = i + 1 < sorted.length ? sorted[i + 1] : sorted[0] + 1;
      const gap = b - a;
      if (gap > bestGap) {
        bestGap = gap;
        bestU = (a + gap * 0.5) % 1;
      }
    }
    return bestU;
  }

  function onPickRackSpool(colIdx, btnEl) {
    if (state.status !== 'playing') return;
    const col = state.columns[colIdx];
    if (!col || col.length === 0) return;

    const candidate = col[0];
    const sameColorOnBelt = state.beltSpools.filter((s) => s.color === candidate.color).length;
    const canClutchMerge = sameColorOnBelt >= 2;

    if (state.beltSpools.length >= state.beltMaxSlots && !canClutchMerge) {
      SoundFX.bump();
      showToast('⚠️ 织带已满！凑齐 3 个同色可合大桶，或用道具解围', 1900);
      slotPillEl.classList.add('warn');
      return;
    }

    const spool = col.shift();
    SoundFX.spoolPick();

    // Ensure exposure state is 100% fresh on player click so newly revealed colors catch immediately!
    if (state.exposureDirty) recomputeExposure();

    const targetU = findBestBeltU(spool.color);
    const beltSpool = {
      id: spool.id,
      color: spool.color,
      capacity: spool.capacity,
      maxCapacity: spool.maxCapacity,
      u: targetU,
      isMega: false,
      mergeLevel: 0,
      spinPhase: 0,
      activeThreads: 0,
      scalePop: 1.24,
      screenX: 0,
      screenY: 0,
    };

    const stageRect = stageCanvas.getBoundingClientRect();
    const btnRect = btnEl.getBoundingClientRect();
    const toPos = renderer.beltUtoScreen(targetU);
    state.launchAnims.push({
      spool: { ...beltSpool },
      fromX: btnRect.left + btnRect.width * 0.5 - stageRect.left,
      fromY: btnRect.top + btnRect.height * 0.5 - stageRect.top,
      toX: toPos.x,
      toY: toPos.y,
      t: 0,
    });

    state.beltSpools.push(beltSpool);
    state.jamTimer = 0;
    state.jamWarn = false;

    // Gentle hint if user dropped a color that is currently covered/unreachable
    if (!state.exposedColors.has(beltSpool.color) && !canClutchMerge) {
      const palName = YARN_PALETTE[beltSpool.color]?.name || '';
      showToast(`「${palName}」当前被下方毛线挡住，需先从下往上拆开`, 1800);
    }

    checkAutoMerge(beltSpool.color);
    renderSpoolRack();
    updateHUD();
  }

  // ---- Any-3-Same-Color Auto-Merge into Golden Master Basket ----
  function checkAutoMerge(colorHint = null) {
    const colorsToCheck = colorHint ? [colorHint] : [...new Set(state.beltSpools.map((s) => s.color))];

    for (const color of colorsToCheck) {
      let matching = state.beltSpools.filter((s) => s.color === color);
      while (matching.length >= 3) {
        matching.sort((a, b) => {
          if (a.isMega !== b.isMega) return a.isMega ? -1 : 1;
          return Math.abs(a.u - 0.5) - Math.abs(b.u - 0.5);
        });
        const survivor = matching[0];
        const absorbed = [matching[1], matching[2]];

        const targetPos = renderer.beltUtoScreen(survivor.u);
        for (const ab of absorbed) {
          const fromPos = renderer.beltUtoScreen(ab.u);
          state.mergeAnims.push({
            spool: { ...ab },
            fromX: fromPos.x,
            fromY: fromPos.y,
            toX: targetPos.x,
            toY: targetPos.y,
            t: 0,
          });
          survivor.capacity += ab.capacity;
          survivor.maxCapacity += ab.maxCapacity;
        }

        survivor.isMega = true;
        survivor.mergeLevel = (survivor.mergeLevel || 0) + 1;
        survivor.scalePop = 1.46;

        const absorbedIds = new Set(absorbed.map((a) => a.id));
        state.beltSpools = state.beltSpools.filter((s) => !absorbedIds.has(s.id));
        // Clear any in-flight launch animations for absorbed buckets so no ghost bucket lingers
        state.launchAnims = state.launchAnims.filter((anim) => !absorbedIds.has(anim.spool.id));
        state.exposureDirty = true;

        SoundFX.merge();
        spawnBurst(targetPos.x, targetPos.y, YARN_PALETTE[color]?.glow || '#ffe599', 18, true);
        state.popups.push({
          x: targetPos.x,
          y: targetPos.y - 26,
          text: '★ 三合一鎏金大桶!',
          color: '#ffe89c',
          size: 14.5,
          life: 1.2,
          maxLife: 1.2,
          vy: -32,
        });

        matching = state.beltSpools.filter((s) => s.color === color);
      }
    }
  }

  function spawnBurst(x, y, colorHex, count = 10, includeStars = false) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 26 + Math.random() * 82;
      state.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - 18,
        size: includeStars && i % 2 === 0 ? 3.8 + Math.random() * 3.2 : 2.2 + Math.random() * 2.4,
        color: includeStars && i % 3 === 0 ? '#ffd86b' : colorHex,
        kind: includeStars && i % 2 === 0 ? 'star' : 'fluff',
        rot: Math.random() * Math.PI,
        life: 0.42 + Math.random() * 0.36,
        maxLife: 0.78,
      });
    }
  }

  // ---- Power-Ups ----
  function useExpand() {
    if (state.status !== 'playing' && state.status !== 'stuck') return;
    if (state.powerups.expand <= 0 || state.beltMaxSlots >= MAX_EXPANDED_SLOTS) {
      SoundFX.bump();
      showToast(state.beltMaxSlots >= MAX_EXPANDED_SLOTS ? `织带已达最大容量 (${MAX_EXPANDED_SLOTS}格)` : '加槽位道具已用完', 1500);
      return;
    }
    state.powerups.expand--;
    state.beltMaxSlots++;
    state.jamTimer = 0;
    state.jamWarn = false;
    if (state.status === 'stuck') {
      state.status = 'playing';
      resultModal.classList.add('hidden');
    }
    SoundFX.powerup();
    showToast(`➕ 织带扩容至 ${state.beltMaxSlots} 格！`, 1800);
    updateHUD();
  }

  function useShuffle() {
    if (state.status !== 'playing' && state.status !== 'stuck') return;
    if (state.powerups.shuffle <= 0) {
      SoundFX.bump();
      return;
    }
    const allRack = state.columns.flat();
    if (allRack.length === 0) return;

    state.powerups.shuffle--;
    state.jamTimer = 0;
    state.jamWarn = false;
    if (state.status === 'stuck') {
      state.status = 'playing';
      resultModal.classList.add('hidden');
    }

    const beltCounts = {};
    for (const bs of state.beltSpools) {
      beltCounts[bs.color] = (beltCounts[bs.color] || 0) + 1;
    }

    allRack.sort((a, b) => {
      const aMerge = (beltCounts[a.color] || 0) >= 2 ? 3 : 0;
      const bMerge = (beltCounts[b.color] || 0) >= 2 ? 3 : 0;
      const aExp = state.exposedColors.has(a.color) ? 2 : 0;
      const bExp = state.exposedColors.has(b.color) ? 2 : 0;
      const diff = (bMerge + bExp) - (aMerge + aExp);
      if (diff !== 0) return diff;
      return Math.random() - 0.5;
    });

    const cols = Array.from({ length: 5 }, () => []);
    allRack.forEach((sp, i) => cols[i % 5].push(sp));
    state.columns = cols;

    SoundFX.powerup();
    showToast('🔀 已将当前可抽颜色与可三合线桶调至前排！', 1900);
    renderSpoolRack();
    updateHUD();
  }

  function useMagicShears() {
    if (state.status !== 'playing' && state.status !== 'stuck') return;
    if (state.powerups.shears <= 0) {
      SoundFX.bump();
      return;
    }

    recomputeExposure();
    const exposedByColor = {};
    for (const s of state.compiled.strands) {
      if (!s.done && s.exposed) {
        exposedByColor[s.color] = (exposedByColor[s.color] || 0) + s.remainingUnits;
      }
    }
    const bestEntry = Object.entries(exposedByColor).sort((a, b) => b[1] - a[1])[0];
    if (!bestEntry) return;

    const targetColor = bestEntry[0];
    let budget = 220;
    let totalSnipped = 0;

    // Only snip strictly exposed strands (topmost layer first, then bottom-most frontier)
    const targets = state.compiled.strands
      .filter((s) => !s.done && s.exposed && s.color === targetColor)
      .sort((a, b) => (b.layer !== a.layer ? b.layer - a.layer : b.maxY - a.maxY));

    for (const s of targets) {
      if (budget <= 0) break;
      const geom = YarnWeaver.getRemainingGeometry(s);
      const take = Math.min(budget, s.remainingUnits);
      s.remainingUnits -= take;
      budget -= take;
      totalSnipped += take;
      state.clearedUnits += take;
      renderer.markLayerDirty(s.layer);

      if (geom) {
        const pt = renderer.artToScreen(geom.tip.x, geom.tip.y);
        spawnBurst(pt.x, pt.y, YARN_PALETTE[targetColor]?.light || '#ffe49e', 4, true);
      }
      if (s.remainingUnits <= 0.05) {
        s.remainingUnits = 0;
        s.done = true;
      }
    }

    if (totalSnipped <= 0) return;

    // Keep exact yarn-capacity invariant by deducting totalSnipped from matching buckets
    let toDeduct = totalSnipped;
    for (const bs of state.beltSpools) {
      if (bs.color !== targetColor || toDeduct <= 0) continue;
      const d = Math.min(bs.capacity, toDeduct);
      bs.capacity -= d;
      toDeduct -= d;
    }
    state.beltSpools = state.beltSpools.filter((bs) => bs.capacity > 0.05);

    if (toDeduct > 0.05) {
      for (let colIdx = 0; colIdx < state.columns.length && toDeduct > 0.05; colIdx++) {
        const col = state.columns[colIdx];
        for (let r = col.length - 1; r >= 0 && toDeduct > 0.05; r--) {
          if (col[r].color !== targetColor) continue;
          const d = Math.min(col[r].capacity, toDeduct);
          col[r].capacity -= d;
          toDeduct -= d;
          if (col[r].capacity <= 0.05) col.splice(r, 1);
        }
      }
    }

    state.powerups.shears--;
    state.score += Math.round(totalSnipped * 2);
    state.exposureDirty = true;
    state.jamTimer = 0;
    state.jamWarn = false;
    if (state.status === 'stuck') {
      state.status = 'playing';
      resultModal.classList.add('hidden');
    }
    SoundFX.powerup();
    const palName = YARN_PALETTE[targetColor]?.name || '';
    showToast(`✂️ 金剪抽丝！理顺外露「${palName}」${Math.round(totalSnipped)} 单位`, 2000);
    renderSpoolRack();
    updateHUD();
  }

  // ---- Simulation Tick ----
  function update(dt, nowMs) {
    for (let i = state.launchAnims.length - 1; i >= 0; i--) {
      state.launchAnims[i].t += dt * 4.4;
      if (state.launchAnims[i].t >= 1) state.launchAnims.splice(i, 1);
    }
    for (let i = state.mergeAnims.length - 1; i >= 0; i--) {
      state.mergeAnims[i].t += dt * 3.0;
      if (state.mergeAnims[i].t >= 1) state.mergeAnims.splice(i, 1);
    }
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 115 * dt;
      if (p.rot !== undefined) p.rot += dt * 4;
      if (p.life <= 0) state.particles.splice(i, 1);
    }
    for (let i = state.popups.length - 1; i >= 0; i--) {
      const pop = state.popups[i];
      pop.life -= dt;
      pop.y += (pop.vy || -28) * dt;
      if (pop.life <= 0) state.popups.splice(i, 1);
    }

    if (state.status !== 'playing') {
      SoundFX.setUnravelActivity(0);
      if (AUTOPLAY) updateAutoplayStatus();
      return;
    }

    state.simTime += dt;
    state.exposureAge += dt;
    const expInterval = state.activeThreads.length > 0 ? 0.20 : 0.45;
    if (state.exposureAge >= expInterval) {
      state.exposureDirty = true;
      state.exposureAge = 0;
    }

    if (state.exposureDirty && nowMs - state.lastExposureMs > 80) {
      recomputeExposure();
    }

    // 1. Move yarn buckets along conveyor belt + clean circular spacing
    for (const sp of state.beltSpools) {
      sp.u = (sp.u + BELT_SPEED * dt) % 1;
      if (sp.scalePop > 1) sp.scalePop = Math.max(1, sp.scalePop - dt * 2.4);
      sp.activeThreads = 0;
    }

    const n = state.beltSpools.length;
    if (n > 1) {
      const minDist = Math.min(0.145, 0.88 / n);
      for (let i = 0; i < n; i++) {
        for (let j = i + 1; j < n; j++) {
          let diff = state.beltSpools[j].u - state.beltSpools[i].u;
          if (diff > 0.5) diff -= 1;
          if (diff < -0.5) diff += 1;
          const absD = Math.abs(diff);
          if (absD < minDist) {
            const push = (minDist - absD) * dt * 2.5;
            const dir = diff >= 0 ? 1 : -1;
            state.beltSpools[j].u = (state.beltSpools[j].u + dir * push + 1) % 1;
            state.beltSpools[i].u = (state.beltSpools[i].u - dir * push + 1) % 1;
          }
        }
      }
    }

    // Optional debug autoplay (smart column-lookahead testing real strategic human play, zero power-ups!)
    if (AUTOPLAY) {
      state.autoplayAcc += dt;
      state.autoplayStatusAcc += dt;
      if (state.autoplayAcc >= 0.28) {
        state.autoplayAcc = 0;
        const freeSlots = state.beltMaxSlots - state.beltSpools.length;
        const nonEmpty = [];
        for (let c = 0; c < state.columns.length; c++) {
          if (state.columns[c] && state.columns[c].length > 0) nonEmpty.push(c);
        }
        const anyRow0Exp = nonEmpty.some((k) => state.exposedColors.has(state.columns[k][0].color));
        const beltWorking = state.beltSpools.some((b) => state.exposedColors.has(b.color));
        let pickCol = -1;
        let bestSc = -1e9;

        for (const c of nonEmpty) {
          const col = state.columns[c];
          const sp0 = col[0];
          const onBelt = state.beltSpools.filter((bs) => bs.color === sp0.color).length;
          const isMerge = onBelt >= 2;
          if (freeSlots <= 0 && !isMerge) continue;
          const isExp = state.exposedColors.has(sp0.color);
          const sp1 = col[1], sp2 = col[2], sp3 = col[3];
          const r1Merge = sp1 && (state.beltSpools.filter((b) => b.color === sp1.color).length + (sp1.color === sp0.color ? 1 : 0) >= 2);
          const r1Exp = sp1 && state.exposedColors.has(sp1.color);
          const r2Exp = sp2 && state.exposedColors.has(sp2.color);
          const r3Exp = sp3 && state.exposedColors.has(sp3.color);
          if (!isMerge && !isExp && freeSlots <= 1 && !r1Merge) continue;

          let sc = 0;
          if (isMerge) sc += 600 + (isExp ? 120 : 0);
          else if (isExp) sc += 250;
          else {
            if (anyRow0Exp) continue;
            if (beltWorking && freeSlots <= 1) continue;
            if (beltWorking && !r1Exp && !r1Merge) continue;
            sc += (onBelt === 1 ? 85 : 0);
          }
          if (r1Merge) sc += 180;
          if (r1Exp) sc += 130;
          if (r2Exp) sc += 45;
          if (r3Exp) sc += 15;
          sc += col.length * 2;
          if (sc > bestSc) {
            bestSc = sc;
            pickCol = c;
          }
        }
        if (pickCol !== -1) {
          const btnEl = spoolRackEl.children[pickCol]?.querySelector('.spool-card.is-front') || stageCanvas;
          onPickRackSpool(pickCol, btnEl);
        }
      }
      if (state.autoplayStatusAcc >= 0.5) {
        state.autoplayStatusAcc = 0;
        updateAutoplayStatus();
      }
    }

    // 2. Pull ONLY strictly exposed strands!
    // Process 3-in-1 Golden Mega Baskets FIRST so normal buckets never starve a Mega Basket!
    state.activeThreads = [];
    const claimedStrandIds = new Set();
    let unitsUnraveledThisFrame = 0;
    let anyStrandCompleted = false;
    const lay = renderer.getLayout();

    const orderedBelt = [...state.beltSpools].sort((a, b) => {
      if (a.isMega !== b.isMega) return a.isMega ? -1 : 1;
      return b.capacity - a.capacity;
    });

    for (const sp of orderedBelt) {
      if (sp.capacity <= 0.01) continue;
      const pos = renderer.beltUtoScreen(sp.u);
      sp.screenX = pos.x;
      sp.screenY = pos.y;

      // Clamp to [0, 480] instead of skipping buckets on desktop/shorter viewports!
      const rawArtX = (pos.x - lay.innerX) / Math.max(1, lay.artScale);
      const spoolArtX = Math.max(0, Math.min(YarnWeaver.CANVAS_SIZE, rawArtX));

      const maxStreams = sp.isMega ? 3 : 1;
      const unclaimedCands = [];
      const sharedCands = [];

      for (let i = 0; i < state.exposedStrands.length; i++) {
        const s = state.exposedStrands[i];
        if (s.done || !s.exposed || s.color !== sp.color) continue;

        const isStarted = s.remainingUnits < s.totalUnits - 0.01;
        const geom = YarnWeaver.getRemainingGeometry(s);
        if (!geom) continue;
        const tipX = geom.tip.x;
        const dx = Math.abs(tipX - spoolArtX);
        const reach = sp.isMega ? MEGA_PULL_WINDOW : (isStarted ? CONTINUE_WINDOW : PULL_WINDOW);
        if (dx <= reach) {
          const item = { s, isStarted, dx, chosenStart: false };
          if (!claimedStrandIds.has(s.id)) unclaimedCands.push(item);
          else sharedCands.push(item);
        }
      }
      // Prefer unclaimed exposed strands first; if a color only has 1 continuous exposed strand,
      // allow additional same-color buckets to co-pull immediately instead of spinning idle!
      const candidates = unclaimedCands.length > 0 ? unclaimedCands : sharedCands;
      if (candidates.length === 0) continue;

      // Priority:
      // 1) Already-started strand (continuous silky peeling!)
      // 2) Higher layer first (Layer 2 relief -> Layer 1 main -> Layer 0 revealed bottom)
      // 3) Bottom-most exposed strand (highest maxY)
      // 4) Nearest horizontally to the bucket
      candidates.sort((a, b) => {
        if (a.isStarted !== b.isStarted) return a.isStarted ? -1 : 1;
        if (a.s.layer !== b.s.layer) return b.s.layer - a.s.layer;
        const yDiff = (b.s.curMaxY ?? b.s.maxY) - (a.s.curMaxY ?? a.s.maxY);
        if (Math.abs(yDiff) > 18) return yDiff;
        return a.dx - b.dx;
      });

      const chosen = candidates.slice(0, maxStreams);
      const totalRate = sp.isMega ? MEGA_RATE : NORMAL_RATE;
      const perStrandPull = (totalRate / chosen.length) * dt;

      for (const item of chosen) {
        const strand = item.s;
        if (sp.capacity <= 0.01) break;
        claimedStrandIds.add(strand.id);

        const wasUnstarted = strand.remainingUnits >= strand.totalUnits - 0.01;
        if (wasUnstarted) {
          strand.pullFromStart = item.chosenStart;
        }

        const pull = Math.min(sp.capacity, strand.remainingUnits, perStrandPull);
        if (pull <= 0) continue;

        if (wasUnstarted) {
          renderer.markLayerDirty(strand.layer);
        }

        strand.remainingUnits -= pull;
        sp.capacity -= pull;
        state.clearedUnits += pull;
        unitsUnraveledThisFrame += pull;
        sp.activeThreads++;
        sp.spinPhase += dt * (sp.isMega ? 10 : 8);

        const geom = YarnWeaver.getRemainingGeometry(strand);
        const tip = geom ? geom.tip : strand.points[0];
        state.activeThreads.push({
          strandId: strand.id,
          color: strand.color,
          isMega: sp.isMega,
          tipX: tip.x,
          tipY: tip.y,
          spoolX: pos.x,
          spoolY: pos.y,
        });

        if (Math.random() < 0.32) {
          const tipScreen = renderer.artToScreen(tip.x, tip.y);
          const pal = YARN_PALETTE[strand.color] || YARN_PALETTE.cream;
          state.particles.push({
            x: tipScreen.x + (Math.random() - 0.5) * 6,
            y: tipScreen.y + (Math.random() - 0.5) * 6,
            vx: (Math.random() - 0.5) * 26,
            vy: -10 - Math.random() * 20,
            size: 1.9 + Math.random() * 1.8,
            color: Math.random() < 0.5 ? pal.light : pal.glow,
            kind: 'fluff',
            life: 0.42 + Math.random() * 0.25,
            maxLife: 0.67,
          });
        }

        if (strand.remainingUnits <= 0.05) {
          const residual = strand.remainingUnits;
          if (residual > 0) {
            sp.capacity = Math.max(0, sp.capacity - residual);
            state.clearedUnits += residual;
          }
          const endScreen = renderer.artToScreen(tip.x, tip.y);
          const pal = YARN_PALETTE[strand.color] || YARN_PALETTE.cream;
          spawnBurst(endScreen.x, endScreen.y, pal.light, 4, false);
          strand.remainingUnits = 0;
          strand.done = true;
          anyStrandCompleted = true;
          SoundFX.strandFinish();
        }
      }
    }

    // Drive continuous ASMR wool-friction rustle smoothly by number of live unraveling threads
    SoundFX.setUnravelActivity(state.activeThreads.length);

    // 3. Complete full yarn buckets
    const remByColor = {};
    for (const s of state.compiled.strands) {
      if (!s.done) remByColor[s.color] = (remByColor[s.color] || 0) + s.remainingUnits;
    }

    for (let i = state.beltSpools.length - 1; i >= 0; i--) {
      const sp = state.beltSpools[i];
      const noYarnLeft = !remByColor[sp.color] || remByColor[sp.color] <= 0.01;
      if (sp.capacity <= 0.08 || noYarnLeft) {
        const pos = renderer.beltUtoScreen(sp.u);
        const pal = YARN_PALETTE[sp.color] || YARN_PALETTE.cream;
        spawnBurst(pos.x, pos.y, pal.light, sp.isMega ? 16 : 9, sp.isMega);
        state.popups.push({
          x: pos.x,
          y: pos.y - 20,
          text: sp.isMega ? '大桶收满 ✓' : '收线完成 ✓',
          color: '#fff4cf',
          size: 12.5,
          life: 0.85,
          maxLife: 0.85,
          vy: -28,
        });
        state.beltSpools.splice(i, 1);
        state.exposureDirty = true;
        SoundFX.spoolDone();
      }
    }

    // End-game rounding guard: clear tiny stranded remainders (< 6) with zero matching buckets anywhere
    const bucketColorsAlive = new Set();
    for (const bs of state.beltSpools) bucketColorsAlive.add(bs.color);
    for (const col of state.columns) {
      for (const sp of col) bucketColorsAlive.add(sp.color);
    }
    for (const color of Object.keys(remByColor)) {
      const rem = remByColor[color];
      if (rem > 0 && rem < 6 && !bucketColorsAlive.has(color)) {
        for (const s of state.compiled.strands) {
          if (!s.done && s.color === color) {
            state.clearedUnits += s.remainingUnits;
            s.remainingUnits = 0;
            s.done = true;
            renderer.markLayerDirty(s.layer);
          }
        }
        anyStrandCompleted = true;
      }
    }

    // 4. Score, Combo & Exposure Refresh
    if (unitsUnraveledThisFrame > 0) {
      state.comboDecayTimer = 2.6;
      state.comboAccUnits += unitsUnraveledThisFrame;
      if (state.comboAccUnits >= 1) {
        const gained = Math.floor(state.comboAccUnits);
        state.comboAccUnits -= gained;
        state.combo += gained;
        if (state.combo > state.maxCombo) state.maxCombo = state.combo;
        const mult = 1 + Math.min(2, Math.floor(state.combo / 250) * 0.25);
        state.score += Math.round(gained * 2 * mult);
        SoundFX.yarnStitchPop(state.combo);
        comboBoxEl.classList.add('pop');
      }
      if (anyStrandCompleted) {
        state.exposureDirty = true;
      }
      state.jamTimer = 0;
      state.jamWarn = false;
      state.noPullTimer = 0;
      state.stallRefreshed = false;
    } else {
      state.noPullTimer += dt;
      comboBoxEl.classList.remove('pop');
      if (state.combo > 0) {
        state.comboDecayTimer -= dt;
        if (state.comboDecayTimer <= 0) state.combo = 0;
      }
    }

    // 5. Win Check
    if (state.compiled.strands.every((s) => s.done)) {
      state.clearedUnits = state.compiled.totalUnits;
      state.beltSpools = [];
      state.activeThreads = [];
      renderer.markLayerDirty(null);
      state.forceRepaint = true;
      onVictory();
      return;
    }

    // 6. Strict Jam Detection + Stall-based Safety Net
    const beltFull = state.beltSpools.length >= state.beltMaxSlots;
    const anyActive = state.activeThreads.length > 0;
    const anyBeltBucketExposed = state.beltSpools.some((bs) => state.exposedColors.has(bs.color));
    const rackHasClutchMerge = state.columns.some((col) => {
      if (col.length === 0) return false;
      const c = col[0].color;
      return state.beltSpools.filter((s) => s.color === c).length >= 2;
    });
    const noAnims = state.launchAnims.length === 0 && state.mergeAnims.length === 0;

    if (beltFull && !anyActive && !anyBeltBucketExposed && !rackHasClutchMerge && noAnims) {
      // Force one fresh exposure check before declaring jam
      if (nowMs - state.lastExposureMs > 200) recomputeExposure();
      if (!state.beltSpools.some((bs) => state.exposedColors.has(bs.color))) {
        state.jamTimer += dt;
        if (state.jamTimer > 0.9) state.jamWarn = true;
        if (state.jamTimer > 2.8) onStuck();
      } else {
        state.jamTimer = 0;
        state.jamWarn = false;
      }
    } else if (beltFull && !rackHasClutchMerge && noAnims && state.noPullTimer > 2 / BELT_SPEED) {
      if (!state.stallRefreshed) {
        state.stallRefreshed = true;
        recomputeExposure();
      }
      if (state.noPullTimer > 3 / BELT_SPEED) {
        onStuck();
      } else {
        state.jamWarn = true;
      }
    } else {
      state.jamTimer = 0;
      state.jamWarn = false;
    }

    updateHUD();
  }

  // ---- HUD & Modals ----
  function updateHUD() {
    levelBadgeText.textContent = `第 ${state.levelDef.id} 关`;
    themeChip.textContent = `${state.levelDef.pal.length}色 · ${state.levelDef.title}`;
    scoreValueEl.textContent = state.score.toLocaleString();

    const pct = Math.min(100, Math.round((state.clearedUnits / Math.max(1, state.compiled.totalUnits)) * 100));
    progressPctEl.textContent = `${pct}%`;
    progressFillEl.style.width = `${pct}%`;
    comboValueEl.textContent = `×${state.combo}`;

    const used = state.beltSpools.length;
    const maxS = state.beltMaxSlots;
    slotTextEl.textContent = `${used} / ${maxS}`;
    slotPillEl.classList.toggle('warn', used >= maxS);

    countExpandEl.textContent = state.powerups.expand;
    countShuffleEl.textContent = state.powerups.shuffle;
    countShearsEl.textContent = state.powerups.shears;

    const canExpand = state.powerups.expand > 0 && state.beltMaxSlots < MAX_EXPANDED_SLOTS;
    btnExpand.disabled = !canExpand;
    btnQuickExpand.disabled = !canExpand;
    btnShuffle.disabled = state.powerups.shuffle <= 0 || state.columns.every((c) => c.length === 0);
    btnShears.disabled = state.powerups.shears <= 0;
  }

  function onVictory() {
    state.status = 'won';
    completedLevels.add(state.levelDef.id);
    saveCompleted();
    SoundFX.victory();

    const lay = renderer.getLayout();
    for (let i = 0; i < 4; i++) {
      const rx = lay.innerX + lay.innerSize * (0.2 + i * 0.2);
      const ry = lay.innerY + lay.innerSize * (0.28 + (i % 2) * 0.32);
      const colKey = state.levelDef.palette[i % state.levelDef.palette.length];
      spawnBurst(rx, ry, YARN_PALETTE[colKey]?.light || '#ffd876', 16, true);
    }

    updateHUD();

    setTimeout(() => {
      resultEmoji.textContent = state.levelDef.icon;
      resultTitle.textContent = `第 ${state.levelDef.id} 关「${state.levelDef.title}」完成！`;
      resultDesc.textContent = '整幅精细丝绒刺绣已从下往上完美收线～';
      finalScoreEl.textContent = state.score.toLocaleString();
      finalComboEl.textContent = `×${state.maxCombo}`;
      resultActionsEl.innerHTML = '';

      const replayBtn = document.createElement('button');
      replayBtn.className = 'secondary-btn';
      replayBtn.textContent = '再玩一次';
      replayBtn.addEventListener('click', () => loadLevel(state.levelIndex));

      const nextBtn = document.createElement('button');
      nextBtn.className = 'primary-btn';
      const hasNext = state.levelIndex < YARN_LEVELS.LIST.length - 1;
      nextBtn.textContent = hasNext ? `下一关 (第 ${state.levelDef.id + 1} 关) →` : '回到第 1 关 ↻';
      nextBtn.addEventListener('click', () => loadLevel(state.levelIndex + 1));

      resultActionsEl.append(replayBtn, nextBtn);
      resultModal.classList.remove('hidden');
    }, 550);
  }

  function onStuck() {
    state.status = 'stuck';
    SoundFX.bump();
    resultEmoji.textContent = '🧵';
    resultTitle.textContent = '织带槽位卡住啦';
    resultDesc.textContent = '当前织带上的线桶都对应被遮挡的毛线，可以使用道具解围或重玩调整出桶顺序。';
    finalScoreEl.textContent = state.score.toLocaleString();
    finalComboEl.textContent = `×${state.maxCombo}`;
    resultActionsEl.innerHTML = '';

    const retryBtn = document.createElement('button');
    retryBtn.className = 'secondary-btn';
    retryBtn.textContent = '重玩本关';
    retryBtn.addEventListener('click', () => loadLevel(state.levelIndex));
    resultActionsEl.appendChild(retryBtn);

    if (state.powerups.expand > 0 && state.beltMaxSlots < MAX_EXPANDED_SLOTS) {
      const rescueBtn = document.createElement('button');
      rescueBtn.className = 'primary-btn';
      rescueBtn.textContent = '使用「加槽位」继续';
      rescueBtn.addEventListener('click', () => useExpand());
      resultActionsEl.appendChild(rescueBtn);
    } else if (state.powerups.shears > 0) {
      const rescueBtn = document.createElement('button');
      rescueBtn.className = 'primary-btn';
      rescueBtn.textContent = '使用「金剪抽丝」破局';
      rescueBtn.addEventListener('click', () => useMagicShears());
      resultActionsEl.appendChild(rescueBtn);
    }

    resultModal.classList.remove('hidden');
  }

  let activeModalChapter = 0;

  function renderChapterLevels(chIdx) {
    activeModalChapter = chIdx;
    const ch = YARN_LEVELS.CHAPTERS[chIdx] || { id: chIdx + 1, name: '精选关卡', icon: '🧶', diff: '' };

    // Update active tab highlight
    Array.from(chapterTabsEl.children).forEach((el, i) => {
      el.classList.toggle('active', i === chIdx);
    });

    const startId = chIdx * 10 + 1;
    const endId = Math.min(YARN_LEVELS.LIST.length, startId + 9);
    let chCleared = 0;
    for (let id = startId; id <= endId; id++) {
      if (completedLevels.has(id)) chCleared++;
    }
    chapterBannerEl.innerHTML = `
      <span class="cb-title">${ch.icon} 第 ${ch.id} 章 · ${ch.name}（第 ${startId}-${endId} 关）</span>
      <span class="diff-tag">${ch.diff} · ${chCleared}/10</span>
    `;

    levelGridEl.innerHTML = '';
    const slice = YARN_LEVELS.LIST.slice(chIdx * 10, chIdx * 10 + 10);
    slice.forEach((lvl) => {
      const idx = lvl.id - 1;
      const btn = document.createElement('button');
      btn.type = 'button';
      const isActive = idx === state.levelIndex;
      const isCleared = completedLevels.has(lvl.id);
      btn.className = 'lvl-tile' + (isActive ? ' active' : '') + (isCleared ? ' cleared' : '');
      const swatches = lvl.pal
        .map((hex) => `<span class="level-swatch" style="background:${hex}"></span>`)
        .join('');
      btn.innerHTML = `
        <div class="lvl-tile-top">
          <span class="lvl-num">#${lvl.id} · ${lvl.pal.length}色</span>
          <span class="lvl-badge">${isCleared ? '✓' : isActive ? '当前' : ''}</span>
        </div>
        <div class="lvl-tile-body">
          <span class="lvl-emoji">${lvl.icon}</span>
          <span class="lvl-name">${lvl.title}</span>
        </div>
        <div class="level-swatches">${swatches}</div>
      `;
      btn.addEventListener('click', () => loadLevel(idx));
      levelGridEl.appendChild(btn);
    });
  }

  function openLevelModal() {
    clearedTotalPillEl.textContent = `已通 ${completedLevels.size} / ${YARN_LEVELS.LIST.length}`;
    chapterTabsEl.innerHTML = '';
    YARN_LEVELS.CHAPTERS.forEach((ch, chIdx) => {
      const tab = document.createElement('button');
      tab.type = 'button';
      tab.className = 'chapter-tab';
      tab.innerHTML = `<span>${ch.icon}</span><span>${ch.name.slice(0, 2)}</span>`;
      tab.addEventListener('click', () => renderChapterLevels(chIdx));
      chapterTabsEl.appendChild(tab);
    });

    const curCh = state.levelDef?.ch ?? Math.floor(state.levelIndex / 10);
    renderChapterLevels(curCh);
    levelModal.classList.remove('hidden');

    // Scroll active chapter tab into view smoothly
    const activeTab = chapterTabsEl.children[curCh];
    if (activeTab && activeTab.scrollIntoView) {
      activeTab.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }

  // ---- Events ----
  btnExpand.addEventListener('click', useExpand);
  btnQuickExpand.addEventListener('click', useExpand);
  btnShuffle.addEventListener('click', useShuffle);
  btnShears.addEventListener('click', useMagicShears);

  btnLevels.addEventListener('click', openLevelModal);
  closeLevelModal.addEventListener('click', () => levelModal.classList.add('hidden'));
  levelModal.addEventListener('click', (e) => {
    if (e.target === levelModal) levelModal.classList.add('hidden');
  });

  btnHelp.addEventListener('click', () => helpModal.classList.remove('hidden'));
  closeHelpModal.addEventListener('click', () => helpModal.classList.add('hidden'));
  btnGotIt.addEventListener('click', () => helpModal.classList.add('hidden'));
  helpModal.addEventListener('click', (e) => {
    if (e.target === helpModal) helpModal.classList.add('hidden');
  });

  if (btnBgm) {
    btnBgm.addEventListener('click', () => {
      const on = SoundFX.toggleBgm();
      btnBgm.classList.toggle('is-off', !on);
      showToast(on ? '🎵 背景音乐已开启' : '🎵 背景音乐已关闭', 1400);
    });
  }

  btnSound.addEventListener('click', () => {
    const on = SoundFX.toggleSfx();
    btnSound.textContent = on ? '🔊' : '🔇';
    btnSound.classList.toggle('is-off', !on);
    showToast(on ? '🔊 拆线音效已开启' : '🔇 拆线音效已静音', 1400);
  });

  btnRestart.addEventListener('click', () => loadLevel(state.levelIndex));

  function handleResize() {
    const rect = stageWrap.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      renderer.resize(rect.width, rect.height);
    }
  }

  const ro = new ResizeObserver(handleResize);
  ro.observe(stageWrap);
  window.addEventListener('resize', handleResize);

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastFrameTime) / 1000));
    lastFrameTime = now;
    const steps = AUTOPLAY ? SIM_SPEED : 1;
    for (let s = 0; s < steps; s++) {
      update(dt, now);
    }
    renderer.render(state, now);
    requestAnimationFrame(frame);
  }

  window.__YARN_GAME__ = { state, loadLevel, recomputeExposure };

  handleResize();
  loadLevel(PARAM_LEVEL !== null ? PARAM_LEVEL - 1 : 0);
  requestAnimationFrame(frame);
})();
