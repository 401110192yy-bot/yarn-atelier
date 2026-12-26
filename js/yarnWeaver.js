/**
 * Fine Silk-Merino Yarn Weaver Compiler (480x480 High-Detail 3-Layer Engine)
 * Compiles smooth vector shapes into delicate, fine-gauge curved embroidery strands
 * across 3 physical layers:
 *   - Layer 0: Hidden Under-Tapestry (strictly locked until Layer 1 above clears)
 *   - Layer 1: Main Tapestry Canvas (strictly peels from exposed bottom-edge upward)
 *   - Layer 2: Top Surface Relief Embroidery (pullable from the top surface!)
 */
window.YarnWeaver = (function () {
  const CANVAS_SIZE = 480;
  const MARGIN = 18;
  // Fine yarn means ~3x more total length; 12.5px of fine yarn = 1 unit -> crisp 4500-6500 units/level
  const UNITS_PER_PX = 0.082;
  const DEFAULT_SPACING = 5.4;
  const DEFAULT_WIDTH = 5.9;

  // ---- Smooth 2D Point-in-Shape Evaluators ----
  function pointInPolygon(x, y, pts) {
    let inside = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const xi = pts[i][0], yi = pts[i][1];
      const xj = pts[j][0], yj = pts[j][1];
      const intersect = (yi > y) !== (yj > y) &&
        x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-9) + xi;
      if (intersect) inside = !inside;
    }
    return inside;
  }

  function distToSegment(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
    let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
  }

  function pointInShape(x, y, s) {
    switch (s.type) {
      case 'rect': {
        const r = s.r || 0;
        const x1 = s.x, y1 = s.y, x2 = s.x + s.w, y2 = s.y + s.h;
        if (x < x1 || x > x2 || y < y1 || y > y2) return false;
        if (r <= 0) return true;
        if (x < x1 + r && y < y1 + r) return Math.hypot(x - (x1 + r), y - (y1 + r)) <= r;
        if (x > x2 - r && y < y1 + r) return Math.hypot(x - (x2 - r), y - (y1 + r)) <= r;
        if (x < x1 + r && y > y2 - r) return Math.hypot(x - (x1 + r), y - (y2 - r)) <= r;
        if (x > x2 - r && y > y2 - r) return Math.hypot(x - (x2 - r), y - (y2 - r)) <= r;
        return true;
      }
      case 'circle':
        return Math.hypot(x - s.cx, y - s.cy) <= s.r;
      case 'ellipse': {
        const dx = x - s.cx;
        const dy = y - s.cy;
        const rot = s.rot || 0;
        const cos = Math.cos(-rot);
        const sin = Math.sin(-rot);
        const lx = dx * cos - dy * sin;
        const ly = dx * sin + dy * cos;
        return (lx * lx) / (s.rx * s.rx) + (ly * ly) / (s.ry * s.ry) <= 1;
      }
      case 'polygon':
        return pointInPolygon(x, y, s.points);
      case 'capsule':
        return distToSegment(x, y, s.x1, s.y1, s.x2, s.y2) <= s.r;
      case 'crescent': {
        const inOuter = Math.hypot(x - s.cx, y - s.cy) <= s.r;
        if (!inOuter) return false;
        return Math.hypot(x - (s.cx + s.ox), y - (s.cy + s.oy)) > s.ir;
      }
      case 'heart': {
        const nx = (x - s.cx) / s.size;
        const ny = -(y - s.cy) / s.size;
        const v = nx * nx + ny * ny - 1;
        return v * v * v - nx * nx * ny * ny * ny <= 0;
      }
      case 'petal': {
        // Pointed botanical petal / leaf (lens/vesica shape rotated by rot)
        const dx = x - s.cx;
        const dy = y - s.cy;
        const rot = s.rot || 0;
        const cos = Math.cos(-rot);
        const sin = Math.sin(-rot);
        const lx = dx * cos - dy * sin;
        const ly = dx * sin + dy * cos;
        const nx = lx / s.len;
        const ny = ly / s.wid;
        if (Math.abs(nx) > 1) return false;
        const env = Math.cos(nx * Math.PI * 0.5);
        return Math.abs(ny) <= env * env * 0.85 + env * 0.15;
      }
      case 'waveBand': {
        const yTop = s.yTop + Math.sin(x * (s.freq || 0.028) + (s.phase || 0)) * (s.amp || 10);
        const ampB = s.ampBot !== undefined ? s.ampBot : (s.amp || 10);
        const yBot = s.yBot + Math.sin(x * (s.freqBot || s.freq || 0.028) + (s.phaseBot || s.phase || 0)) * ampB;
        return x >= (s.xMin ?? MARGIN) && x <= (s.xMax ?? (CANVAS_SIZE - MARGIN)) && y >= yTop && y <= yBot;
      }
      case 'arcBand': {
        const dx = x - s.cx;
        const dy = y - s.cy;
        const d = Math.hypot(dx, dy);
        if (d < s.rInner || d > s.rOuter) return false;
        if (s.aStart === undefined || s.aEnd === undefined) return true;
        let a = Math.atan2(dy, dx);
        while (a < s.aStart) a += Math.PI * 2;
        return a <= s.aEnd;
      }
      case 'star': {
        const pts = [];
        const n = s.spikes || 5;
        const rot = s.rot || -Math.PI / 2;
        for (let i = 0; i < n * 2; i++) {
          const r = i % 2 === 0 ? s.rOuter : s.rInner;
          const a = rot + (i * Math.PI) / n;
          pts.push([s.cx + Math.cos(a) * r, s.cy + Math.sin(a) * r]);
        }
        return pointInPolygon(x, y, pts);
      }
      case 'diamond': {
        return Math.abs(x - s.cx) / s.rx + Math.abs(y - s.cy) / s.ry <= 1;
      }
      default:
        return false;
    }
  }

  function getShapeBounds(s) {
    switch (s.type) {
      case 'rect':
        return { x1: s.x, y1: s.y, x2: s.x + s.w, y2: s.y + s.h };
      case 'circle':
      case 'crescent':
        return { x1: s.cx - s.r, y1: s.cy - s.r, x2: s.cx + s.r, y2: s.cy + s.r };
      case 'ellipse':
      case 'diamond': {
        const m = Math.max(s.rx, s.ry);
        return { x1: s.cx - m, y1: s.cy - m, x2: s.cx + m, y2: s.cy + m };
      }
      case 'petal': {
        const m = Math.max(s.len, s.wid) * 1.05;
        return { x1: s.cx - m, y1: s.cy - m, x2: s.cx + m, y2: s.cy + m };
      }
      case 'polygon': {
        let x1 = Infinity, y1 = Infinity, x2 = -Infinity, y2 = -Infinity;
        for (const [px, py] of s.points) {
          if (px < x1) x1 = px;
          if (py < y1) y1 = py;
          if (px > x2) x2 = px;
          if (py > y2) y2 = py;
        }
        return { x1, y1, x2, y2 };
      }
      case 'capsule':
        return {
          x1: Math.min(s.x1, s.x2) - s.r,
          y1: Math.min(s.y1, s.y2) - s.r,
          x2: Math.max(s.x1, s.x2) + s.r,
          y2: Math.max(s.y1, s.y2) + s.r,
        };
      case 'heart':
        return { x1: s.cx - s.size * 1.3, y1: s.cy - s.size * 1.3, x2: s.cx + s.size * 1.3, y2: s.cy + s.size * 1.3 };
      case 'waveBand':
        return {
          x1: s.xMin ?? MARGIN,
          y1: Math.min(s.yTop, s.yBot) - (s.amp || 14) - 4,
          x2: s.xMax ?? (CANVAS_SIZE - MARGIN),
          y2: Math.max(s.yTop, s.yBot) + (s.amp || 14) + 4,
        };
      case 'arcBand':
        return { x1: s.cx - s.rOuter, y1: s.cy - s.rOuter, x2: s.cx + s.rOuter, y2: s.cy + s.rOuter };
      case 'star':
        return { x1: s.cx - s.rOuter, y1: s.cy - s.rOuter, x2: s.cx + s.rOuter, y2: s.cy + s.rOuter };
      default:
        return { x1: MARGIN, y1: MARGIN, x2: CANVAS_SIZE - MARGIN, y2: CANVAS_SIZE - MARGIN };
    }
  }

  function inFrame(x, y) {
    return x >= MARGIN && x <= CANVAS_SIZE - MARGIN && y >= MARGIN && y <= CANVAS_SIZE - MARGIN;
  }

  // ---- Generate Smooth Fine-Gauge Embroidery Curves ----
  function generateCurvesForShape(shape) {
    const style = shape.type === 'polyline' ? 'polyline' : (shape.stitch || 'horizontalWave');
    const spacing = shape.spacing || DEFAULT_SPACING;
    const b = getShapeBounds(shape);
    const x1 = Math.max(MARGIN, b.x1 - 3);
    const y1 = Math.max(MARGIN, b.y1 - 3);
    const x2 = Math.min(CANVAS_SIZE - MARGIN, b.x2 + 3);
    const y2 = Math.min(CANVAS_SIZE - MARGIN, b.y2 + 3);
    const curves = [];
    const STEP = 4.5;

    if (style === 'polyline') {
      const raw = shape.path || [];
      if (raw.length >= 2) {
        const dense = [];
        for (let i = 0; i < raw.length - 1; i++) {
          const [ax, ay] = raw[i];
          const [bx, by] = raw[i + 1];
          const dist = Math.hypot(bx - ax, by - ay);
          const steps = Math.max(2, Math.ceil(dist / 3.8));
          for (let k = 0; k < steps; k++) {
            const t = k / steps;
            dense.push({ x: ax + (bx - ax) * t, y: ay + (by - ay) * t });
          }
        }
        const last = raw[raw.length - 1];
        dense.push({ x: last[0], y: last[1] });
        curves.push(dense);
      }
      return curves;
    }

    if (style === 'horizontalWave') {
      const amp = shape.waveAmp !== undefined ? shape.waveAmp : 2.1;
      const freq = shape.waveFreq || 0.036;
      let rowIdx = 0;
      for (let y0 = y1 + spacing * 0.45; y0 <= y2; y0 += spacing) {
        const pts = [];
        const phase = (shape.wavePhase || 0) + rowIdx * 0.35;
        for (let x = x1; x <= x2; x += STEP) {
          pts.push({ x, y: y0 + Math.sin(x * freq + phase) * amp });
        }
        curves.push(pts);
        rowIdx++;
      }
    } else if (style === 'verticalWave') {
      const amp = shape.waveAmp !== undefined ? shape.waveAmp : 1.8;
      const freq = shape.waveFreq || 0.038;
      let colIdx = 0;
      for (let x0 = x1 + spacing * 0.45; x0 <= x2; x0 += spacing) {
        const pts = [];
        const phase = (shape.wavePhase || 0) + colIdx * 0.35;
        for (let y = y1; y <= y2; y += STEP) {
          pts.push({ x: x0 + Math.sin(y * freq + phase) * amp, y });
        }
        curves.push(pts);
        colIdx++;
      }
    } else if (style === 'diagonal') {
      const deg = shape.angle !== undefined ? shape.angle : 36;
      const rad = (deg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const cx = (x1 + x2) * 0.5;
      const cy = (y1 + y2) * 0.5;
      const diag = Math.hypot(x2 - x1, y2 - y1) * 0.65;
      const amp = shape.waveAmp !== undefined ? shape.waveAmp : 1.4;
      let idx = 0;
      for (let v = -diag; v <= diag; v += spacing) {
        const pts = [];
        for (let u = -diag; u <= diag; u += STEP) {
          const wv = Math.sin(u * 0.045 + idx * 0.4) * amp;
          pts.push({
            x: cx + u * cos - (v + wv) * sin,
            y: cy + u * sin + (v + wv) * cos,
          });
        }
        curves.push(pts);
        idx++;
      }
    } else if (style === 'spiral') {
      const cx = shape.cx ?? (x1 + x2) * 0.5;
      const cy = shape.cy ?? (y1 + y2) * 0.5;
      const rx = shape.rx ?? shape.r ?? (x2 - x1) * 0.5;
      const ry = shape.ry ?? shape.r ?? (y2 - y1) * 0.5;
      const ratioY = ry / Math.max(1, rx);
      const maxR = Math.max(rx, ry) * 1.06;
      const bCoef = spacing / (Math.PI * 2);
      const pts = [];
      let theta = 0.5;
      const maxTheta = maxR / bCoef;
      while (theta < maxTheta) {
        const r = bCoef * theta;
        pts.push({
          x: cx + Math.cos(theta) * r,
          y: cy + Math.sin(theta) * r * ratioY,
        });
        const stepTheta = 4.4 / Math.max(5, r);
        theta += Math.min(0.42, stepTheta);
      }
      // Split spirals into silky medium-length unraveling ribbons (from outer -> inner)
      pts.reverse();
      const maxChunk = 58;
      for (let i = 0; i < pts.length; i += maxChunk - 1) {
        const chunk = pts.slice(i, i + maxChunk);
        if (chunk.length >= 3) curves.push(chunk);
      }
    } else if (style === 'radialArc') {
      const cx = shape.arcCx ?? shape.cx ?? (x1 + x2) * 0.5;
      const cy = shape.arcCy ?? shape.cy ?? y2 + 30;
      const rMin = shape.rInner ?? spacing;
      const rMax = shape.rOuter ?? Math.hypot(x2 - x1, y2 - y1) * 1.1;
      for (let r = rMin; r <= rMax; r += spacing) {
        const pts = [];
        const stepA = 4.4 / Math.max(8, r);
        const a0 = shape.aStart !== undefined ? shape.aStart : 0;
        const a1 = shape.aEnd !== undefined ? shape.aEnd : Math.PI * 2;
        for (let a = a0; a <= a1; a += stepA) {
          pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
        }
        curves.push(pts);
      }
    }
    return curves;
  }

  function buildPath2D(pts) {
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

  function refineBoundary(outPt, inPt, isInsideFn, yarnWidth) {
    let lo = { x: inPt.x, y: inPt.y };
    let hi = { x: outPt.x, y: outPt.y };
    for (let iter = 0; iter < 8; iter++) {
      const mid = { x: (lo.x + hi.x) * 0.5, y: (lo.y + hi.y) * 0.5 };
      if (isInsideFn(mid.x, mid.y)) {
        lo = mid;
      } else {
        hi = mid;
      }
    }
    const dx = inPt.x - lo.x;
    const dy = inPt.y - lo.y;
    const segLen = Math.hypot(dx, dy);
    if (segLen > 1e-4) {
      const inset = Math.min(yarnWidth * 0.4, segLen * 0.9);
      return { x: lo.x + (dx / segLen) * inset, y: lo.y + (dy / segLen) * inset };
    }
    return lo;
  }

  function compileLayer(shapes, layerIndex, nextIdRef) {
    const strands = [];
    if (!shapes || shapes.length === 0) return strands;

    for (let i = 0; i < shapes.length; i++) {
      const shape = shapes[i];
      const occluders = shapes.slice(i + 1).filter((s) => s.type !== 'polyline' && s.stitch !== 'polyline');
      const curves = generateCurvesForShape(shape);
      const isDecorativeCord = shape.type === 'polyline' || shape.stitch === 'polyline';
      const yarnWidth = shape.width || (isDecorativeCord ? 3.8 : DEFAULT_WIDTH);

      const isInsideFn = (x, y) =>
        inFrame(x, y) &&
        pointInShape(x, y, shape) &&
        !occluders.some((oc) => pointInShape(x, y, oc));

      for (const curve of curves) {
        if (isDecorativeCord) {
          let run = [];
          for (const pt of curve) {
            const blocked = !inFrame(pt.x, pt.y) || occluders.some((oc) => pointInShape(pt.x, pt.y, oc));
            if (!blocked) {
              run.push(pt);
            } else {
              if (run.length >= 2) pushStrand(strands, run, shape, layerIndex, yarnWidth, nextIdRef);
              run = [];
            }
          }
          if (run.length >= 2) pushStrand(strands, run, shape, layerIndex, yarnWidth, nextIdRef);
          continue;
        }

        let run = [];
        let prevPt = null;
        let prevInside = false;
        for (const pt of curve) {
          const inside = isInsideFn(pt.x, pt.y);
          if (inside) {
            if (!prevInside && prevPt !== null) {
              run.push(refineBoundary(prevPt, pt, isInsideFn, yarnWidth));
            }
            run.push(pt);
          } else {
            if (prevInside && prevPt !== null) {
              run.push(refineBoundary(pt, prevPt, isInsideFn, yarnWidth));
              if (run.length >= 3) {
                splitAndPushRuns(strands, run, shape, layerIndex, yarnWidth, nextIdRef);
              }
              run = [];
            }
          }
          prevPt = pt;
          prevInside = inside;
        }
        if (run.length >= 3) {
          splitAndPushRuns(strands, run, shape, layerIndex, yarnWidth, nextIdRef);
        }
      }
    }
    return strands;
  }

  function splitAndPushRuns(strands, run, shape, layerIndex, yarnWidth, nextIdRef) {
    const MAX_PTS = 44;
    if (run.length <= MAX_PTS) {
      pushStrand(strands, run, shape, layerIndex, yarnWidth, nextIdRef);
      return;
    }
    for (let i = 0; i < run.length; i += MAX_PTS - 1) {
      const sub = run.slice(i, i + MAX_PTS);
      if (sub.length >= 3) {
        pushStrand(strands, sub, shape, layerIndex, yarnWidth, nextIdRef);
      }
    }
  }

  function pushStrand(strands, points, shape, layerIndex, yarnWidth, nextIdRef) {
    const cumLen = [0];
    let totalPx = 0;
    let maxY = -Infinity;
    let minY = Infinity;
    for (let i = 0; i < points.length; i++) {
      if (points[i].y > maxY) maxY = points[i].y;
      if (points[i].y < minY) minY = points[i].y;
      if (i > 0) {
        totalPx += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
        cumLen.push(totalPx);
      }
    }
    if (totalPx < 6) return;

    const totalUnits = Math.max(2, Math.round(totalPx * UNITS_PER_PX));
    const midPt = points[Math.floor(points.length / 2)];
    const id = nextIdRef.val++;
    // Subtle hand-dyed wool tonal variation (-1, 0, or +1)
    const toneShift = ((id * 7) % 3) - 1;

    strands.push({
      id,
      layer: layerIndex,
      color: shape.color,
      width: yarnWidth,
      points,
      cumLen,
      totalPx,
      totalUnits,
      remainingUnits: totalUnits,
      fullPath: buildPath2D(points),
      pullFromStart: false,
      phase: (id * 2.9) % 18,
      toneShift,
      midX: midPt.x,
      midY: midPt.y,
      maxY,
      minY,
      exposed: false,
      done: false,
    });
  }

  function compileLevel(levelDef) {
    const nextIdRef = { val: 1 };
    const layer0 = compileLayer(levelDef.layer0 || [], 0, nextIdRef);
    const layer1 = compileLayer(levelDef.layer1 || [], 1, nextIdRef);
    const layer2 = compileLayer(levelDef.layer2 || [], 2, nextIdRef);
    const layers = [layer0, layer1, layer2];
    const allStrands = [...layer0, ...layer1, ...layer2];

    // Round each (layer, color) group total to an exact multiple of 10
    const groups = {};
    for (const s of allStrands) {
      const key = s.layer + '|' + s.color;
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
        for (let i = 0; i < grp.length && delta < 0; i++) {
          const maxTake = Math.max(0, grp[i].totalUnits - 2);
          const take = Math.min(maxTake, -delta);
          grp[i].totalUnits -= take;
          grp[i].remainingUnits = grp[i].totalUnits;
          delta += take;
        }
      }
    }

    const colorTotals = {};
    const layerTotals = [{}, {}, {}];
    const colorAvgY = {};
    const colorCount = {};

    for (const s of allStrands) {
      colorTotals[s.color] = (colorTotals[s.color] || 0) + s.totalUnits;
      layerTotals[s.layer][s.color] = (layerTotals[s.layer][s.color] || 0) + s.totalUnits;
      colorAvgY[s.color] = (colorAvgY[s.color] || 0) + s.midY * s.totalUnits;
      colorCount[s.color] = (colorCount[s.color] || 0) + s.totalUnits;
    }

    for (const c of Object.keys(colorAvgY)) {
      colorAvgY[c] /= Math.max(1, colorCount[c]);
    }

    return {
      size: CANVAS_SIZE,
      margin: MARGIN,
      strands: allStrands,
      layers,
      layer0,
      layer1,
      layer2,
      colorTotals,
      layerTotals,
      colorAvgY,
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
