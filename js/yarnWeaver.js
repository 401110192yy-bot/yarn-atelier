/**
 * Single-Layer Fine Silk-Merino Satin-Stitch Yarn Weaver (480x480)
 * Compiles compact 96x96 RLE-encoded illustrations into ~84 silky undulating
 * horizontal fine embroidery rows with smooth sub-pixel boundary refinement
 * and exact multiple-of-10 unit accounting per vertical band.
 */
window.YarnWeaver = (function () {
  const CANVAS_SIZE = 480;
  const MARGIN = 18;
  const WEAVE_W = CANVAS_SIZE - MARGIN * 2; // 444px
  const ROWS = 84;                          // 84 fine silk-merino rows across frame
  const ROW_STEP = WEAVE_W / ROWS;          // ~5.285px
  const YARN_WIDTH = 5.85;
  const UNITS_PER_PX = 0.085;               // ~3000-3500 total units per single-layer level
  const MAX_STRAND_PX = 132;                // crisp length for silky 0.35-0.5s ASMR unraveling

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
   * Smoothly sample the 96x96 grid with anti-staircase vertical interpolation:
   * returns the color at continuous (gxFloat, gyFloat).
   */
  function sampleGrid(grid, G, gxFloat, gyFloat) {
    const gx = Math.max(0, Math.min(G - 1, Math.floor(gxFloat)));
    const gy = Math.max(0, Math.min(G - 1, Math.floor(gyFloat)));
    return grid[gy * G + gx];
  }

  function buildWavePoints(xStart, xEnd, yBase, rowIdx) {
    const len = xEnd - xStart;
    const steps = Math.max(2, Math.ceil(len / 5.5));
    const pts = [];
    const phase = rowIdx * 0.42;
    for (let i = 0; i <= steps; i++) {
      const x = xStart + (len * i) / steps;
      const y = yBase + Math.sin(x * 0.032 + phase) * 1.05;
      pts.push({ x, y });
    }
    return pts;
  }

  function compileLevel(levelDef) {
    const { G, grid } = decodeRLEGrid(levelDef);
    const layer1 = [];
    let nextId = 1;
    const cellW = WEAVE_W / G;

    for (let rIdx = 0; rIdx < ROWS; rIdx++) {
      const yBase = MARGIN + (rIdx + 0.5) * ROW_STEP;
      const gyFloat = ((rIdx + 0.5) / ROWS) * G;
      const gy0 = Math.max(0, Math.min(G - 1, Math.floor(gyFloat)));
      const gyPrev = Math.max(0, gy0 - 1);
      const gyNext = Math.min(G - 1, gy0 + 1);
      const fracY = gyFloat - (gy0 + 0.5); // -0.5 .. +0.5

      // Scan contiguous horizontal runs across row gy0
      let xCell = 0;
      while (xCell < G) {
        const cIdx = grid[gy0 * G + xCell];
        let xEndCell = xCell + 1;
        while (xEndCell < G && grid[gy0 * G + xEndCell] === cIdx) {
          xEndCell++;
        }

        // Smooth sub-pixel boundary nudge using adjacent row neighbor to remove staircase edges!
        let leftEdge = xCell;
        let rightEdge = xEndCell;
        const adjRow = fracY < 0 ? gyPrev : gyNext;
        const wAdj = Math.abs(fracY) * 0.48;

        if (xCell > 0 && grid[adjRow * G + xCell] !== cIdx) {
          leftEdge += wAdj;
        } else if (xCell > 0 && grid[adjRow * G + (xCell - 1)] === cIdx) {
          leftEdge -= wAdj;
        }
        if (xEndCell < G && grid[adjRow * G + (xEndCell - 1)] !== cIdx) {
          rightEdge -= wAdj;
        } else if (xEndCell < G && grid[adjRow * G + xEndCell] === cIdx) {
          rightEdge += wAdj;
        }

        let pxStart = MARGIN + Math.max(0, leftEdge) * cellW;
        let pxEnd = MARGIN + Math.min(G, rightEdge) * cellW;

        // Slight inward cap inset at internal color transitions so round caps kiss cleanly
        const capInset = 1.4;
        if (xCell > 0) pxStart += capInset;
        if (xEndCell < G) pxEnd -= capInset;

        if (pxEnd - pxStart >= 3.2) {
          const runLen = pxEnd - pxStart;
          const chunks = Math.max(1, Math.ceil(runLen / MAX_STRAND_PX));
          const chunkW = runLen / chunks;

          for (let ch = 0; ch < chunks; ch++) {
            const sx = pxStart + ch * chunkW;
            const ex = pxStart + (ch + 1) * chunkW;
            const pts = buildWavePoints(sx, ex, yBase, rIdx);

            const cumLen = [0];
            let totalPx = 0;
            let maxY = -Infinity;
            let minY = Infinity;
            for (let p = 0; p < pts.length; p++) {
              if (pts[p].y > maxY) maxY = pts[p].y;
              if (pts[p].y < minY) minY = pts[p].y;
              if (p > 0) {
                totalPx += Math.hypot(pts[p].x - pts[p - 1].x, pts[p].y - pts[p - 1].y);
                cumLen.push(totalPx);
              }
            }
            if (totalPx < 2.5) continue;

            const totalUnits = Math.max(2, Math.round(totalPx * UNITS_PER_PX));
            const id = nextId++;
            const midPt = pts[Math.floor(pts.length / 2)];
            // Vertical band for smart bottom-to-top bucket rack distribution:
            //   0 = bottom band (y >= 312), 1 = mid band (168 <= y < 312), 2 = top band (y < 168)
            const band = yBase >= 312 ? 0 : yBase >= 168 ? 1 : 2;

            layer1.push({
              id,
              layer: 1,
              band,
              color: 'c' + cIdx,
              width: YARN_WIDTH,
              points: pts,
              cumLen,
              totalPx,
              totalUnits,
              remainingUnits: totalUnits,
              fullPath: buildPath2D(pts),
              pullFromStart: false,
              phase: (id * 2.7 + rIdx * 1.9) % 18,
              toneShift: ((rIdx + ch) % 3) - 1,
              midX: midPt.x,
              midY: midPt.y,
              maxY,
              minY,
              exposed: false,
              done: false,
            });
          }
        }

        xCell = xEndCell;
      }
    }

    // Round each (band, color) group total to an exact multiple of 10!
    const groups = {};
    for (const s of layer1) {
      const key = s.band + '|' + s.color;
      if (!groups[key]) groups[key] = [];
      groups[key].push(s);
    }
    for (const key of Object.keys(groups)) {
      const grp = groups[key];
      const sum = grp.reduce((acc, s) => acc + s.totalUnits, 0);
      const target = Math.max(10, Math.round(sum / 10) * 10);
      let delta = target - sum;
      if (delta === 0) continue;
      grp.sort((a, b) => b.totalUnits - a.totalUnits);
      if (delta > 0) {
        grp[0].totalUnits += delta;
        grp[0].remainingUnits = grp[0].totalUnits;
      } else {
        const totalReducible = grp.reduce((acc, s) => acc + Math.max(0, s.totalUnits - 2), 0);
        if (totalReducible < -delta) {
          // Cannot subtract down to target without dropping below min 2/strand; round up to next multiple of 10 instead
          const upDelta = delta + 10;
          grp[0].totalUnits += upDelta;
          grp[0].remainingUnits = grp[0].totalUnits;
        } else {
          for (let i = 0; i < grp.length && delta < 0; i++) {
            const maxTake = Math.max(0, grp[i].totalUnits - 2);
            const take = Math.min(maxTake, -delta);
            grp[i].totalUnits -= take;
            grp[i].remainingUnits = grp[i].totalUnits;
            delta += take;
          }
        }
      }
    }

    // Compute exact totals per color and per vertical height band
    const colorTotals = {};
    const bandTotals = [{}, {}, {}]; // [bottom, mid, top]
    const colorMaxY = {};

    for (const s of layer1) {
      colorTotals[s.color] = (colorTotals[s.color] || 0) + s.totalUnits;
      bandTotals[s.band][s.color] = (bandTotals[s.band][s.color] || 0) + s.totalUnits;
      if (colorMaxY[s.color] === undefined || s.maxY > colorMaxY[s.color]) {
        colorMaxY[s.color] = s.maxY;
      }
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
        tip: strand.pullFromStart ? pts[0] : pts[pts.length - 1],
      };
    }

    if (!strand.pullFromStart) {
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
    } else {
      const cutLen = total * (1 - ratio);
      const out = [];
      let tip = pts[pts.length - 1];
      for (let i = 1; i < pts.length; i++) {
        if (cum[i] >= cutLen) {
          if (out.length === 0) {
            const segLen = Math.max(1e-5, cum[i] - cum[i - 1]);
            const f = (cutLen - cum[i - 1]) / segLen;
            tip = {
              x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * f,
              y: pts[i - 1].y + (pts[i].y - pts[i - 1].y) * f,
            };
            out.push(tip);
          }
          out.push(pts[i]);
        }
      }
      if (out.length < 2) return null;
      return { points: out, fullPath: null, tip };
    }
  }

  return {
    CANVAS_SIZE,
    MARGIN,
    compileLevel,
    getRemainingGeometry,
  };
})();
