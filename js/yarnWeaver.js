/**
 * Single-Strand Continuous Serpentine Region Weaver (480x480)
 * Each contiguous monotone color region is woven as ONE unbroken continuous
 * back-and-forth (boustrophedon S-turn) silk-merino yarn strand from Top -> Bottom,
 * with smooth semicircular U-turn loops along the region's contour — ZERO chop seams!
 * Unraveling pulls cleanly from the bottom loose tail upward row by row, U-turn by U-turn!
 */
window.YarnWeaver = (function () {
  const CANVAS_SIZE = 480;
  const MARGIN = 18;
  const WEAVE_W = CANVAS_SIZE - MARGIN * 2; // 444px
  const ROWS = 108;                         // 108 ultra-fine silky embroidery rows for razor-sharp details!
  const ROW_STEP = WEAVE_W / ROWS;          // 4.11px
  const YARN_WIDTH = 4.42;                  // refined fine silk-merino thread gauge
  const UNITS_PER_PX = 0.062;               // keeps total level units balanced at ~2900-3250

  function decodeRLEGrid(levelDef) {
    const G = levelDef.g || 96;
    const grid = new Uint8Array(G * G);
    const rowStrs = levelDef.r.split(';');
    for (let y = 0; y < G && y < rowStrs.length; y++) {
      const s = rowStrs[y];
      let x = 0;
      for (let i = 0; i + 2 < s.length; i += 3) {
        const col = parseInt(s[i], 16);
        const len = parseInt(s.slice(i + 1, i + 3), 36);
        const end = Math.min(G, x + len);
        for (; x < end; x++) {
          grid[y * G + x] = col;
        }
      }
    }
    return { G, grid };
  }

  function buildPath2D(pts) {
    if (typeof Path2D === 'undefined') return null;
    const p = new Path2D();
    p.moveTo(pts[0].x, pts[0].y);
    if (pts.length === 2) {
      p.lineTo(pts[1].x, pts[1].y);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const xc = (pts[i].x + pts[i + 1].x) * 0.5;
        const yc = (pts[i].y + pts[i + 1].y) * 0.5;
        p.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
      }
      const last = pts[pts.length - 1];
      p.lineTo(last.x, last.y);
    }
    return p;
  }

  /**
   * Build ONE continuous smooth boustrophedon (S-winding) yarn polyline for a vertical chain
   * of monotone horizontal spans ordered strictly Top -> Bottom.
   * The final point pts[pts.length - 1] is ALWAYS at the bottom-most row of the region!
   */
  function buildSerpentinePoints(spans, startRight) {
    const pts = [];
    for (let i = 0; i < spans.length; i++) {
      const sp = spans[i];
      const goRight = (i % 2 === 0) ? !startRight : startRight;
      const xA = goRight ? sp.xStart : sp.xEnd;
      const xB = goRight ? sp.xEnd : sp.xStart;
      const runLen = Math.abs(xB - xA);
      const steps = Math.max(2, Math.ceil(runLen / 11));
      const phase = sp.r * 0.38;

      // Connect previous row to this row with a flush smooth rounded turn (ZERO sawtooth outward bulge!)
      if (i > 0 && pts.length > 0) {
        const prev = pts[pts.length - 1];
        const midY = (prev.y + sp.yBase) * 0.5;
        const turnX = (prev.x + xA) * 0.5;
        pts.push({
          x: Math.max(MARGIN, Math.min(CANVAS_SIZE - MARGIN, turnX)),
          y: midY,
        });
      }

      for (let k = 0; k <= steps; k++) {
        const t = k / steps;
        const x = xA + (xB - xA) * t;
        // Very subtle silk-stitch wave (damped at row ends so silhouettes stay ultra crisp & smooth)
        const waveEnv = Math.sin(t * Math.PI);
        const y = sp.yBase + Math.sin(x * 0.036 + phase) * 0.45 * waveEnv;
        pts.push({ x, y });
      }
    }
    return pts;
  }

  function compileLevel(levelDef) {
    const { G, grid } = decodeRLEGrid(levelDef);
    const cellW = WEAVE_W / G;

    // 1. Extract smooth anti-staircase horizontal spans for all 80 rows
    const rowSpans = [];
    for (let rIdx = 0; rIdx < ROWS; rIdx++) {
      const yBase = MARGIN + (rIdx + 0.5) * ROW_STEP;
      const gyFloat = ((rIdx + 0.5) / ROWS) * G;
      const gy0 = Math.max(0, Math.min(G - 1, Math.floor(gyFloat)));
      const gyPrev = Math.max(0, gy0 - 1);
      const gyNext = Math.min(G - 1, gy0 + 1);
      const fracY = gyFloat - (gy0 + 0.5);
      const adjRow = fracY < 0 ? gyPrev : gyNext;
      const wAdj = Math.abs(fracY) * 0.48;

      const spans = [];
      let xCell = 0;
      while (xCell < G) {
        const cIdx = grid[gy0 * G + xCell];
        let xEndCell = xCell + 1;
        while (xEndCell < G && grid[gy0 * G + xEndCell] === cIdx) {
          xEndCell++;
        }

        let leftEdge = xCell;
        let rightEdge = xEndCell;
        if (xCell > 0 && grid[adjRow * G + xCell] !== cIdx) leftEdge += wAdj;
        else if (xCell > 0 && grid[adjRow * G + (xCell - 1)] === cIdx) leftEdge -= wAdj;

        if (xEndCell < G && grid[adjRow * G + (xEndCell - 1)] !== cIdx) rightEdge -= wAdj;
        else if (xEndCell < G && grid[adjRow * G + xEndCell] === cIdx) rightEdge += wAdj;

        let xStart = MARGIN + Math.max(0, leftEdge) * cellW;
        let xEnd = MARGIN + Math.min(G, rightEdge) * cellW;

        // Delicate inner cap inset between neighboring color regions so contours kiss crisply without jagged bleed
        const capInset = 0.55;
        if (xCell > 0) xStart += capInset;
        if (xEndCell < G) xEnd -= capInset;

        if (xEnd - xStart >= 2.0) {
          spans.push({ r: rIdx, cIdx, xStart, xEnd, yBase });
        }
        xCell = xEndCell;
      }
      rowSpans.push(spans);
    }

    // 2. Vertically stitch monotone same-color spans into ONE continuous chain per region!
    const finishedChains = [];
    let openChains = []; // { cIdx, spans: [...] }

    for (let rIdx = 0; rIdx < ROWS; rIdx++) {
      const spans = rowSpans[rIdx];
      const chainMatches = openChains.map(() => []);
      const spanMatches = spans.map(() => []);

      for (let ci = 0; ci < openChains.length; ci++) {
        const ch = openChains[ci];
        const prev = ch.spans[ch.spans.length - 1];
        for (let si = 0; si < spans.length; si++) {
          const sp = spans[si];
          if (sp.cIdx !== ch.cIdx) continue;
          const overlap = Math.min(prev.xEnd, sp.xEnd) - Math.max(prev.xStart, sp.xStart);
          if (overlap >= 1.5) {
            chainMatches[ci].push(si);
            spanMatches[si].push(ci);
          }
        }
      }

      const nextOpen = [];
      const usedSpans = new Uint8Array(spans.length);

      for (let ci = 0; ci < openChains.length; ci++) {
        const ch = openChains[ci];
        const prev = ch.spans[ch.spans.length - 1];
        // Clean 1-to-1 continuation without huge abrupt horizontal shelf jump
        if (chainMatches[ci].length === 1) {
          const si = chainMatches[ci][0];
          const sp = spans[si];
          // Check that the U-turn side stays reasonably close (no awkward string bridging across empty space)
          const leftJump = Math.abs(sp.xStart - prev.xStart);
          const rightJump = Math.abs(sp.xEnd - prev.xEnd);
          const maxJump = Math.max(leftJump, rightJump);
          if (spanMatches[si].length === 1 && maxJump <= 44) {
            ch.spans.push(sp);
            usedSpans[si] = 1;
            nextOpen.push(ch);
            continue;
          }
        }
        finishedChains.push(ch);
      }

      for (let si = 0; si < spans.length; si++) {
        if (!usedSpans[si]) {
          nextOpen.push({ cIdx: spans[si].cIdx, spans: [spans[si]] });
        }
      }
      openChains = nextOpen;
    }
    for (const ch of openChains) finishedChains.push(ch);

    // 3. Compile each continuous region chain into ONE silky serpentine yarn strand!
    const layer1 = [];
    let nextId = 1;
    for (let i = 0; i < finishedChains.length; i++) {
      const ch = finishedChains[i];
      // Alternate start direction cleanly so bottom loose tails distribute evenly left & right
      const startRight = (i % 2 === 1);
      const pts = buildSerpentinePoints(ch.spans, startRight);
      if (pts.length < 2) continue;

      const cumLen = [0];
      let totalPx = 0;
      let maxY = -Infinity;
      let minY = Infinity;
      let bandPx = [0, 0, 0]; // track exact pixel length in [bottom, mid, top] bands!

      for (let p = 0; p < pts.length; p++) {
        if (pts[p].y > maxY) maxY = pts[p].y;
        if (pts[p].y < minY) minY = pts[p].y;
        if (p > 0) {
          const seg = Math.hypot(pts[p].x - pts[p - 1].x, pts[p].y - pts[p - 1].y);
          totalPx += seg;
          cumLen.push(totalPx);
          const my = (pts[p].y + pts[p - 1].y) * 0.5;
          const bIdx = my >= 312 ? 0 : my >= 168 ? 1 : 2;
          bandPx[bIdx] += seg;
        }
      }
      if (totalPx < 3) continue;

      const totalUnits = Math.max(2, Math.round(totalPx * UNITS_PER_PX));
      const id = nextId++;
      const bottomSpan = ch.spans[ch.spans.length - 1];
      const midX = (bottomSpan.xStart + bottomSpan.xEnd) * 0.5;
      const midY = (minY + maxY) * 0.5;

      layer1.push({
        id,
        layer: 1,
        color: 'c' + ch.cIdx,
        width: YARN_WIDTH,
        points: pts,
        cumLen,
        totalPx,
        totalUnits,
        remainingUnits: totalUnits,
        bandPx,
        fullPath: buildPath2D(pts),
        pullFromStart: false, // ALWAYS unzips smoothly from bottom loose tail (points[last]) upward!
        phase: (id * 3.1) % 18,
        toneShift: (id % 3) - 1,
        midX,
        midY,
        maxY,
        minY,
        exposed: false,
        done: false,
      });
    }

    // 4. Round EVERY color's totalUnits to an exact multiple of 10!
    const byColor = {};
    for (const s of layer1) {
      if (!byColor[s.color]) byColor[s.color] = [];
      byColor[s.color].push(s);
    }
    for (const color of Object.keys(byColor)) {
      const grp = byColor[color];
      const sum = grp.reduce((acc, s) => acc + s.totalUnits, 0);
      const target = Math.max(10, Math.round(sum / 10) * 10);
      let delta = target - sum;
      if (delta === 0) continue;
      grp.sort((a, b) => b.totalUnits - a.totalUnits);
      if (delta > 0) {
        grp[0].totalUnits += delta;
        grp[0].remainingUnits = grp[0].totalUnits;
      } else {
        const reducible = grp.reduce((acc, s) => acc + Math.max(0, s.totalUnits - 2), 0);
        if (reducible < -delta) {
          grp[0].totalUnits += delta + 10;
          grp[0].remainingUnits = grp[0].totalUnits;
        } else {
          for (let i = 0; i < grp.length && delta < 0; i++) {
            const take = Math.min(Math.max(0, grp[i].totalUnits - 2), -delta);
            grp[i].totalUnits -= take;
            grp[i].remainingUnits = grp[i].totalUnits;
            delta += take;
          }
        }
      }
    }

    // 5. Compute exact colorTotals & exact multiple-of-10 vertical bandTotals [bottom, mid, top]
    const colorTotals = {};
    const rawBand = [{}, {}, {}];
    const colorMaxY = {};

    for (const s of layer1) {
      colorTotals[s.color] = (colorTotals[s.color] || 0) + s.totalUnits;
      const totPx = Math.max(1, s.totalPx);
      for (let b = 0; b < 3; b++) {
        rawBand[b][s.color] = (rawBand[b][s.color] || 0) + (s.bandPx[b] / totPx) * s.totalUnits;
      }
      if (colorMaxY[s.color] === undefined || s.maxY > colorMaxY[s.color]) {
        colorMaxY[s.color] = s.maxY;
      }
    }

    // Quantize each color's 3 band shares to exact multiples of 10 summing strictly to colorTotals[color]
    const bandTotals = [{}, {}, {}];
    for (const color of Object.keys(colorTotals)) {
      const total = colorTotals[color]; // already guaranteed multiple of 10!
      let b0 = Math.round((rawBand[0][color] || 0) / 10) * 10;
      let b1 = Math.round((rawBand[1][color] || 0) / 10) * 10;
      let b2 = total - b0 - b1;
      if (b2 < 0) {
        // Re-balance cleanly from whichever band is larger
        const take1 = Math.min(b1, -b2);
        b1 -= take1;
        b2 += take1;
        if (b2 < 0) {
          b0 += b2;
          b2 = 0;
        }
      }
      // If color reaches bottom edge but got 0 in b0 due to rounding, ensure >= 10 in b0
      if (colorMaxY[color] >= 446 && b0 === 0 && total >= 10) {
        b0 = 10;
        if (b1 >= 10) b1 -= 10;
        else if (b2 >= 10) b2 -= 10;
      }
      bandTotals[0][color] = b0;
      bandTotals[1][color] = b1;
      bandTotals[2][color] = b2;
    }

    const layer0 = [];
    const layer2 = [];
    return {
      size: CANVAS_SIZE,
      margin: MARGIN,
      strands: layer1,
      layers: [layer0, layer1, layer2],
      layer0,
      layer1,
      layer2,
      colorTotals,
      bandTotals,
      colorMaxY,
      totalUnits: Object.values(colorTotals).reduce((a, b) => a + b, 0),
    };
  }

  function getRemainingGeometry(strand) {
    if (strand.done || strand.remainingUnits <= 0.001) return null;
    const ratio = Math.max(0, Math.min(1, strand.remainingUnits / strand.totalUnits));
    const pts = strand.points;
    const cum = strand.cumLen;
    const total = strand.totalPx;

    if (ratio >= 0.999) {
      return {
        points: pts,
        fullPath: strand.fullPath,
        tip: pts[pts.length - 1],
      };
    }

    // Always unzips cleanly from bottom tail (points[last]) backward toward top (points[0])!
    const targetLen = total * ratio;
    const out = [pts[0]];
    for (let i = 1; i < pts.length; i++) {
      if (cum[i] < targetLen) {
        out.push(pts[i]);
      } else {
        const segLen = Math.max(1e-5, cum[i] - cum[i - 1]);
        const f = (targetLen - cum[i - 1]) / segLen;
        const tip = {
          x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f,
          y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f,
        };
        out.push(tip);
        return { points: out, fullPath: null, tip };
      }
    }
    return { points: out, fullPath: null, tip: out[out.length - 1] };
  }

  return {
    CANVAS_SIZE,
    MARGIN,
    compileLevel,
    getRemainingGeometry,
  };
})();
