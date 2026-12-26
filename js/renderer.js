/**
 * Luxury Fine Silk-Merino Embroidery Renderer (3-Layer Per-Layer Cached Canvas)
 * - Fine delicate silk-merino embroidery threads (no thick cartoon ropes, zero mosaic)
 * - 3 independent offscreen layer buffers (Layer 0 hidden, Layer 1 main, Layer 2 raised relief)
 * - Unmistakable taut braided live yarn threads connecting tapestry tips directly into
 *   the brass eyelet rim of moving ceramic-walnut yarn buckets ("线桶") on the belt!
 */
window.YarnRenderer = (function () {
  function create(canvas) {
    const ctx = canvas.getContext('2d');
    const linenCanvas = document.createElement('canvas');
    const linenCtx = linenCanvas.getContext('2d');

    // Separate cached offscreen buffers for each of the 3 embroidery layers!
    const layerCanvases = [0, 1, 2].map(() => document.createElement('canvas'));
    const layerCtxs = layerCanvases.map((c) => c.getContext('2d'));
    const layerDirty = [true, true, true];
    const lastLayerPaint = [0, 0, 0];

    // Adaptive NON-WHITE studio woven linen backing (dynamically chosen per level to maximize
    // CIE Lab distance from EVERY yarn color in the level — never collides with white or any yarn!)
    const BACKING_CANDIDATES = [
      { top: '#6D5847', mid: '#614D3D', bot: '#534133', grid: 'rgba(255, 240, 220, 0.085)', rgb: [97, 77, 61] },   // Warm Walnut Linen
      { top: '#B99873', mid: '#AC8B66', bot: '#9B7B57', grid: 'rgba(64, 42, 22, 0.11)',     rgb: [172, 139, 102] }, // Toasted Kraft Linen
      { top: '#4B5564', mid: '#414A58', bot: '#363E4B', grid: 'rgba(235, 244, 255, 0.08)',  rgb: [65, 74, 88] },    // Studio Slate Linen
      { top: '#5D6E5F', mid: '#526254', bot: '#465548', grid: 'rgba(240, 255, 242, 0.08)',  rgb: [82, 98, 84] },    // Botanical Moss Linen
      { top: '#6D5462', mid: '#604956', bot: '#523D49', grid: 'rgba(255, 238, 248, 0.08)',  rgb: [96, 73, 86] },    // Atelier Plum-Taupe
      { top: '#8B7B6B', mid: '#7E6E5F', bot: '#6E5F51', grid: 'rgba(255, 246, 234, 0.085)', rgb: [126, 110, 95] },  // Warm Stone Linen
    ];
    let activeBacking = BACKING_CANDIDATES[0];

    function hexToRgb(hex) {
      const c = (hex || '#888888').replace('#', '');
      return [parseInt(c.slice(0, 2), 16) || 0, parseInt(c.slice(2, 4), 16) || 0, parseInt(c.slice(4, 6), 16) || 0];
    }

    function rgbToLab(rgb) {
      let [R, G, B] = rgb.map((v) => {
        v /= 255;
        return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92;
      });
      let X = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
      let Y = R * 0.2126 + G * 0.7152 + B * 0.0722;
      let Z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
      [X, Y, Z] = [X, Y, Z].map((v) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116));
      return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
    }

    function setLevelBacking(palHexList) {
      const palLabs = (palHexList || []).map((h) => rgbToLab(hexToRgb(h)));
      let bestCand = BACKING_CANDIDATES[0];
      let bestMinDE = -1;
      for (const cand of BACKING_CANDIDATES) {
        const cLab = rgbToLab(cand.rgb);
        let minDE = 999;
        for (const pl of palLabs) {
          const d = Math.hypot(cLab[0] - pl[0], cLab[1] - pl[1], cLab[2] - pl[2]);
          if (d < minDE) minDE = d;
        }
        if (minDE > bestMinDE) {
          bestMinDE = minDE;
          bestCand = cand;
        }
      }
      activeBacking = bestCand;
      if (linenCanvas.width > 0 && linenCanvas.height > 0) {
        renderLinenTexture();
      }
    }

    let dpr = Math.min(window.devicePixelRatio || 1, 2);
    let viewW = 440;
    let viewH = 500;

    let layout = {
      loomX: 14,
      loomY: 4,
      loomSize: 380,
      framePad: 12,
      innerX: 26,
      innerY: 16,
      innerSize: 356,
      artScale: 356 / 480,
      beltX: 6,
      beltY: 394,
      beltW: 428,
      beltH: 74,
    };

    function resize(w, h) {
      viewW = Math.max(260, Math.floor(w));
      viewH = Math.max(300, Math.floor(h));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.round(viewW * dpr);
      canvas.height = Math.round(viewH * dpr);
      canvas.style.width = viewW + 'px';
      canvas.style.height = viewH + 'px';

      const slotReserve = 26;
      const beltH = Math.max(66, Math.min(78, Math.round(viewH * 0.165)));
      const gap = 10;
      const availH = viewH - slotReserve - beltH - gap - 4;
      const availW = viewW - 10;
      const loomSize = Math.max(190, Math.floor(Math.min(availW, availH)));
      const loomX = Math.floor((viewW - loomSize) / 2);
      const loomY = Math.max(2, Math.floor((availH - loomSize) / 2) + 1);
      const framePad = Math.max(10, Math.round(loomSize * 0.032));
      const innerSize = loomSize - framePad * 2;

      layout = {
        loomX,
        loomY,
        loomSize,
        framePad,
        innerX: loomX + framePad,
        innerY: loomY + framePad,
        innerSize,
        artScale: innerSize / YarnWeaver.CANVAS_SIZE,
        beltX: 6,
        beltY: loomY + loomSize + gap,
        beltW: viewW - 12,
        beltH,
      };

      const offPx = Math.max(1, Math.round(innerSize * dpr));
      linenCanvas.width = offPx;
      linenCanvas.height = offPx;
      for (let L = 0; L < 3; L++) {
        layerCanvases[L].width = offPx;
        layerCanvases[L].height = offPx;
        layerDirty[L] = true;
      }

      renderLinenTexture();
    }

    function artToScreen(ax, ay) {
      return {
        x: layout.innerX + ax * layout.artScale,
        y: layout.innerY + ay * layout.artScale,
      };
    }

    function beltUtoScreen(u) {
      const pad = 28;
      const usableW = layout.beltW - pad * 2;
      return {
        x: layout.beltX + pad + u * usableW,
        y: layout.beltY + layout.beltH * 0.54,
      };
    }

    // ---- Distinct Non-White Woven Linen Backing Fabric (Revealed as Yarn Unravels!) ----
    function renderLinenTexture() {
      const w = linenCanvas.width;
      const h = linenCanvas.height;
      linenCtx.save();
      linenCtx.clearRect(0, 0, w, h);

      const grad = linenCtx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, activeBacking.top);
      grad.addColorStop(0.5, activeBacking.mid);
      grad.addColorStop(1, activeBacking.bot);
      linenCtx.fillStyle = grad;
      linenCtx.fillRect(0, 0, w, h);

      // Fine evenweave embroidery cloth cross-grain texture
      const step = Math.max(4, Math.round(4.8 * dpr));
      linenCtx.strokeStyle = activeBacking.grid;
      linenCtx.lineWidth = Math.max(0.8, dpr * 0.55);
      linenCtx.beginPath();
      for (let x = 0; x < w; x += step) {
        linenCtx.moveTo(x, 0);
        linenCtx.lineTo(x, h);
      }
      for (let y = 0; y < h; y += step) {
        linenCtx.moveTo(0, y);
        linenCtx.lineTo(w, y);
      }
      linenCtx.stroke();

      // Delicate woven inner shadow border
      linenCtx.strokeStyle = 'rgba(26, 16, 10, 0.24)';
      linenCtx.lineWidth = 7 * dpr;
      linenCtx.strokeRect(0, 0, w, h);
      linenCtx.restore();
    }

    function strokeCurve(tctx, pts, fullPath) {
      if (fullPath) {
        tctx.stroke(fullPath);
        return;
      }
      tctx.beginPath();
      tctx.moveTo(pts[0].x, pts[0].y);
      if (pts.length === 2) {
        tctx.lineTo(pts[1].x, pts[1].y);
      } else {
        for (let i = 1; i < pts.length - 1; i++) {
          const xc = (pts[i].x + pts[i + 1].x) * 0.5;
          const yc = (pts[i].y + pts[i + 1].y) * 0.5;
          tctx.quadraticCurveTo(pts[i].x, pts[i].y, xc, yc);
        }
        const last = pts[pts.length - 1];
        tctx.lineTo(last.x, last.y);
      }
      tctx.stroke();
    }

    // ---- Draw a Single Fine Silk-Merino Embroidery Strand ----
    function drawFineYarnStrand(tctx, strand, geom) {
      const pal = YARN_PALETTE[strand.color] || YARN_PALETTE.cream;
      const pts = geom.points;
      const fp = geom.fullPath;
      const w = strand.width;
      const layer = strand.layer;

      tctx.lineCap = 'round';
      tctx.lineJoin = 'round';

      // 1. Soft organic lift shadow (strongest on Layer 2 raised relief embroidery!)
      tctx.save();
      if (layer === 2) {
        tctx.translate(1.5, 2.7);
        tctx.strokeStyle = 'rgba(42, 24, 10, 0.28)';
        tctx.lineWidth = w * 1.06;
      } else if (layer === 1) {
        tctx.translate(0.65, 1.35);
        tctx.strokeStyle = 'rgba(46, 28, 14, 0.17)';
        tctx.lineWidth = w * 0.98;
      } else {
        tctx.translate(0.5, 1.0);
        tctx.strokeStyle = 'rgba(46, 28, 14, 0.13)';
        tctx.lineWidth = w * 0.96;
      }
      strokeCurve(tctx, pts, fp);
      tctx.restore();

      // 2. Silky full-width fine wool thread body (NO chunky black/dark rim!)
      tctx.strokeStyle = pal.base;
      tctx.lineWidth = w;
      strokeCurve(tctx, pts, fp);

      // Subtle natural hand-dyed tonal sheen on alternating threads
      if (strand.toneShift === 1) {
        tctx.save();
        tctx.globalAlpha = 0.12;
        tctx.strokeStyle = pal.light;
        tctx.lineWidth = w * 0.88;
        strokeCurve(tctx, pts, fp);
        tctx.restore();
      } else if (strand.toneShift === -1) {
        tctx.save();
        tctx.globalAlpha = 0.08;
        tctx.strokeStyle = pal.dark;
        tctx.lineWidth = w * 0.88;
        strokeCurve(tctx, pts, fp);
        tctx.restore();
      }

      // 3. Delicate diagonal silk-merino ply twist & sunlit micro-sheen filament
      tctx.save();
      tctx.setLineDash([w * 0.52, w * 0.68]);
      tctx.lineDashOffset = strand.phase;
      tctx.strokeStyle = 'rgba(38, 20, 8, 0.10)';
      tctx.lineWidth = w * 0.78;
      strokeCurve(tctx, pts, fp);

      tctx.translate(-0.55, -0.78);
      tctx.lineDashOffset = strand.phase + w * 0.28;
      tctx.strokeStyle = pal.light;
      tctx.globalAlpha = 0.5;
      tctx.lineWidth = w * 0.28;
      strokeCurve(tctx, pts, fp);
      tctx.restore();
    }

    function repaintLayer(state, L) {
      const c = layerCanvases[L];
      const tctx = layerCtxs[L];
      const w = c.width;
      const h = c.height;

      tctx.save();
      tctx.clearRect(0, 0, w, h);

      const sc = w / YarnWeaver.CANVAS_SIZE;
      tctx.scale(sc, sc);

      // Static buffer draws ONLY unstarted strands; active partial strands render dynamically per-frame
      const list = state.compiled.layers[L];
      for (let i = 0; i < list.length; i++) {
        const strand = list[i];
        if (strand.done || strand.remainingUnits < strand.totalUnits - 0.001) continue;
        const geom = YarnWeaver.getRemainingGeometry(strand);
        if (!geom || geom.points.length < 2) continue;
        drawFineYarnStrand(tctx, strand, geom);
      }

      tctx.restore();
      layerDirty[L] = false;
      lastLayerPaint[L] = performance.now();
    }

    function drawDynamicLayerStrands(state, L) {
      const list = state.compiled.layers[L];
      ctx.save();
      ctx.translate(layout.innerX, layout.innerY);
      ctx.scale(layout.artScale, layout.artScale);
      for (let i = 0; i < list.length; i++) {
        const strand = list[i];
        if (strand.done || strand.remainingUnits >= strand.totalUnits - 0.001) continue;
        const geom = YarnWeaver.getRemainingGeometry(strand);
        if (!geom || geom.points.length < 2) continue;
        drawFineYarnStrand(ctx, strand, geom);
      }
      ctx.restore();
    }

    function drawHoverHighlight(state, timeSec) {
      const hoverColor = state.hoverColor;
      if (!hoverColor) return;
      const strands = state.exposedStrands || [];
      if (strands.length === 0) return;

      const alpha = 0.35 + 0.2 * Math.sin(timeSec * 6);
      ctx.save();
      ctx.translate(layout.innerX, layout.innerY);
      ctx.scale(layout.artScale, layout.artScale);
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = `rgba(255, 250, 225, ${alpha.toFixed(3)})`;
      for (let i = 0; i < strands.length; i++) {
        const s = strands[i];
        if (s.done || !s.exposed || s.color !== hoverColor) continue;
        const geom = YarnWeaver.getRemainingGeometry(s);
        if (!geom || geom.points.length < 2) continue;
        ctx.lineWidth = s.width + 2.5;
        strokeCurve(ctx, geom.points, geom.fullPath);
      }
      ctx.restore();
    }

    function drawMatBorder() {
      const { innerX, innerY, innerSize, artScale } = layout;
      const matInset = 20 * artScale;
      const mx = innerX + matInset;
      const my = innerY + matInset;
      const ms = innerSize - matInset * 2;
      if (ms <= 20) return;

      ctx.save();
      // Even-odd clip to draw warm parchment passe-partout mat frame cleanly framing the tapestry
      ctx.beginPath();
      ctx.rect(innerX, innerY, innerSize, innerSize);
      ctx.rect(mx, my, ms, ms);
      ctx.clip('evenodd');
      const matGrad = ctx.createLinearGradient(innerX, innerY, innerX + innerSize, innerY + innerSize);
      matGrad.addColorStop(0, '#f7efe3');
      matGrad.addColorStop(1, '#e9dcc9');
      ctx.fillStyle = matGrad;
      ctx.fillRect(innerX, innerY, innerSize, innerSize);
      ctx.restore();

      // Subtle bevel edge along the mat window opening
      ctx.save();
      ctx.strokeStyle = 'rgba(90, 60, 30, 0.2)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(mx, my, ms, ms);

      ctx.strokeStyle = 'rgba(255, 250, 240, 0.55)';
      ctx.lineWidth = 1.0;
      ctx.strokeRect(mx + 1, my + 1, ms - 2, ms - 2);
      ctx.restore();
    }

    // ---- Brushed Walnut & Inlaid Brass Embroidery Frame ----
    function drawLoomFrame(state, timeSec) {
      const { loomX, loomY, loomSize, framePad, innerX, innerY, innerSize } = layout;
      const r = 18;

      ctx.save();
      ctx.shadowColor = 'rgba(66, 40, 18, 0.22)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 7;

      // Refined warm walnut wood frame
      const woodGrad = ctx.createLinearGradient(loomX, loomY, loomX + loomSize, loomY + loomSize);
      woodGrad.addColorStop(0, '#c89e74');
      woodGrad.addColorStop(0.42, '#9e724a');
      woodGrad.addColorStop(1, '#714d2f');
      roundRectPath(ctx, loomX, loomY, loomSize, loomSize, r);
      ctx.fillStyle = woodGrad;
      ctx.fill();

      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = 'rgba(84, 52, 26, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // Delicate inlaid champagne-brass trim line
      roundRectPath(ctx, loomX + 3.5, loomY + 3.5, loomSize - 7, loomSize - 7, r - 3);
      ctx.strokeStyle = 'rgba(240, 212, 152, 0.48)';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Inner linen window + static/dynamic 3 stacked embroidery layers + hover + passe-partout mat
      ctx.save();
      roundRectPath(ctx, innerX, innerY, innerSize, innerSize, Math.max(7, r - framePad + 3));
      ctx.clip();

      ctx.drawImage(linenCanvas, innerX, innerY, innerSize, innerSize);
      ctx.drawImage(layerCanvases[0], innerX, innerY, innerSize, innerSize);
      drawDynamicLayerStrands(state, 0);
      ctx.drawImage(layerCanvases[1], innerX, innerY, innerSize, innerSize);
      drawDynamicLayerStrands(state, 1);
      ctx.drawImage(layerCanvases[2], innerX, innerY, innerSize, innerSize);
      drawDynamicLayerStrands(state, 2);
      drawHoverHighlight(state, timeSec);
      drawMatBorder();
      ctx.restore();

      // Crisp inner matte gold-walnut bezel rim
      roundRectPath(ctx, innerX, innerY, innerSize, innerSize, Math.max(7, r - framePad + 3));
      ctx.strokeStyle = 'rgba(92, 58, 30, 0.42)';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Tiny brushed-brass corner rivets
      const pinOff = framePad * 0.52;
      const pins = [
        [loomX + pinOff, loomY + pinOff],
        [loomX + loomSize - pinOff, loomY + pinOff],
        [loomX + pinOff, loomY + loomSize - pinOff],
        [loomX + loomSize - pinOff, loomY + loomSize - pinOff],
      ];
      for (const [px, py] of pins) {
        ctx.beginPath();
        ctx.arc(px, py, 2.6, 0, Math.PI * 2);
        ctx.fillStyle = '#e7c377';
        ctx.fill();
        ctx.strokeStyle = 'rgba(104, 68, 28, 0.55)';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }
      ctx.restore();
    }

    // ---- Woven Conveyor Belt Track ----
    function drawConveyorBelt(timeSec, isJamWarn) {
      const { beltX, beltY, beltW, beltH } = layout;
      const r = 16;

      ctx.save();
      const trackGrad = ctx.createLinearGradient(0, beltY, 0, beltY + beltH);
      trackGrad.addColorStop(0, isJamWarn ? '#f4d3cb' : '#e2d1bc');
      trackGrad.addColorStop(0.5, isJamWarn ? '#fbe7e2' : '#f2e7d8');
      trackGrad.addColorStop(1, isJamWarn ? '#e8bdb2' : '#d5be9f');
      roundRectPath(ctx, beltX, beltY, beltW, beltH, r);
      ctx.fillStyle = trackGrad;
      ctx.fill();

      ctx.strokeStyle = isJamWarn ? 'rgba(204, 78, 56, 0.72)' : 'rgba(156, 118, 80, 0.48)';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      const lx = beltX + 15;
      const ly = beltY + 7;
      const lw = beltW - 30;
      const lh = beltH - 14;

      ctx.save();
      roundRectPath(ctx, lx, ly, lw, lh, 11);
      ctx.clip();

      ctx.fillStyle = '#ede0ce';
      ctx.fillRect(lx, ly, lw, lh);

      // Subtle directional woven chevrons (left -> right)
      const spacing = 28;
      const shift = (timeSec * 34) % spacing;
      ctx.strokeStyle = 'rgba(164, 128, 92, 0.3)';
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let x = lx - spacing + shift; x < lx + lw + spacing; x += spacing) {
        ctx.beginPath();
        ctx.moveTo(x - 4.5, ly + lh * 0.3);
        ctx.lineTo(x + 3.5, ly + lh * 0.5);
        ctx.lineTo(x - 4.5, ly + lh * 0.7);
        ctx.stroke();
      }

      // Fine top/bottom stitch track
      ctx.setLineDash([4, 5]);
      ctx.lineDashOffset = -timeSec * 34;
      ctx.strokeStyle = 'rgba(178, 132, 88, 0.42)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(lx, ly + 3.5);
      ctx.lineTo(lx + lw, ly + 3.5);
      ctx.moveTo(lx, ly + lh - 3.5);
      ctx.lineTo(lx + lw, ly + lh - 3.5);
      ctx.stroke();
      ctx.restore();

      // Walnut end rollers
      drawBeltRoller(beltX + 8, beltY + 6, 10, beltH - 12);
      drawBeltRoller(beltX + beltW - 18, beltY + 6, 10, beltH - 12);
      ctx.restore();
    }

    function drawBeltRoller(x, y, w, h) {
      const g = ctx.createLinearGradient(x, y, x + w, y);
      g.addColorStop(0, '#7c5533');
      g.addColorStop(0.45, '#cca277');
      g.addColorStop(1, '#6f4a2b');
      roundRectPath(ctx, x, y, w, h, 4.5);
      ctx.fillStyle = g;
      ctx.fill();
      ctx.strokeStyle = 'rgba(84, 52, 26, 0.48)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
    }

    // ---- Draw Boutique Yarn Bucket ("线桶") OR 3-in-1 Golden Master Basket ----
    function drawBeltBucket(x, y, spool, timeSec, alpha = 1) {
      const pal = YARN_PALETTE[spool.color] || YARN_PALETTE.cream;
      const cap = Math.max(0, Math.ceil(spool.capacity));
      const filled = 1 - Math.max(0, Math.min(1, spool.capacity / Math.max(1, spool.maxCapacity)));
      const scale = (spool.scalePop || 1) * (spool.isMega ? 1.12 : 1);
      const isPulling = spool.activeThreads > 0;
      const bob = isPulling ? Math.sin(timeSec * 24 + spool.id) * 1.4 : 0;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(x, y + bob);
      ctx.scale(scale, scale);

      // Soft contact shadow on belt
      ctx.beginPath();
      ctx.ellipse(0, 22, spool.isMega ? 24 : 20, 5.5, 0, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(62, 38, 18, 0.24)';
      ctx.fill();

      if (spool.isMega) {
        // ---- 3-in-1 GOLDEN MASTER YARN BASKET (Vivid Yarn Color Body + Gleaming Gold Trim!) ----
        const r = 21 + filled * 2.5;
        const pulse = 0.55 + 0.45 * Math.sin(timeSec * 5 + spool.id);

        // Warm champagne-gold glow aura
        const aura = ctx.createRadialGradient(0, -2, r * 0.4, 0, -2, r + 11);
        aura.addColorStop(0, 'rgba(247, 212, 118, 0.58)');
        aura.addColorStop(1, 'rgba(247, 200, 90, 0)');
        ctx.fillStyle = aura;
        ctx.beginPath();
        ctx.arc(0, -2, r + 9 + pulse * 2, 0, Math.PI * 2);
        ctx.fill();

        // Lush plush coiled yarn dome mounding above golden basket
        drawCoiledYarnDome(0, -9, r * 0.92, pal, spool.spinPhase || 0, true, isPulling, timeSec);

        // Vivid yarn-colored master bucket body so its color stays 100% unmistakable at a glance!
        ctx.beginPath();
        ctx.moveTo(-22, -5);
        ctx.lineTo(22, -5);
        ctx.lineTo(17, 19);
        ctx.quadraticCurveTo(0, 23, -17, 19);
        ctx.closePath();
        const bGrad = ctx.createLinearGradient(-22, 0, 22, 0);
        bGrad.addColorStop(0, pal.dark);
        bGrad.addColorStop(0.28, pal.light);
        bGrad.addColorStop(0.68, pal.base);
        bGrad.addColorStop(1, pal.dark);
        ctx.fillStyle = bGrad;
        ctx.fill();
        // Thick gleaming gold filigree border around bucket body
        ctx.strokeStyle = '#e4b343';
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Golden decorative base collar band
        ctx.beginPath();
        ctx.moveTo(-18.5, 13.5);
        ctx.quadraticCurveTo(0, 17, 18.5, 13.5);
        ctx.lineTo(17, 19);
        ctx.quadraticCurveTo(0, 23, -17, 19);
        ctx.closePath();
        const baseGold = ctx.createLinearGradient(-18, 0, 18, 0);
        baseGold.addColorStop(0, '#9e702a');
        baseGold.addColorStop(0.35, '#fbe29d');
        baseGold.addColorStop(0.7, '#d9a94b');
        baseGold.addColorStop(1, '#8d6122');
        ctx.fillStyle = baseGold;
        ctx.fill();

        // Gleaming golden rim lip
        const rimGold = ctx.createLinearGradient(-24, 0, 24, 0);
        rimGold.addColorStop(0, '#a67628');
        rimGold.addColorStop(0.32, '#fff0b8');
        rimGold.addColorStop(0.68, '#e4b44a');
        rimGold.addColorStop(1, '#8f6220');
        roundRectPath(ctx, -24, -8.5, 48, 7, 3.5);
        ctx.fillStyle = rimGold;
        ctx.fill();
        ctx.strokeStyle = '#8b5e18';
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Brass thread-guide eyelet right at top center where threads feed in!
        drawBrassEyelet(0, -25, isPulling, pal.glow);
      } else {
        // ---- REFINED CERAMIC & WALNUT YARN BUCKET ("线桶") ----
        const domeR = 14 + filled * 3.5;

        // Plump plush wound yarn mound peeking softly out of bucket top!
        drawCoiledYarnDome(0, -10, domeR, pal, spool.spinPhase || 0, false, isPulling, timeSec);

        // Tapered bucket body tinted softly with its color band
        ctx.beginPath();
        ctx.moveTo(-19, -6);
        ctx.lineTo(19, -6);
        ctx.lineTo(15, 19);
        ctx.quadraticCurveTo(0, 22.5, -15, 19);
        ctx.closePath();

        const cupGrad = ctx.createLinearGradient(-19, 0, 19, 0);
        cupGrad.addColorStop(0, pal.dark);
        cupGrad.addColorStop(0.3, pal.light);
        cupGrad.addColorStop(0.68, pal.base);
        cupGrad.addColorStop(1, pal.dark);
        ctx.fillStyle = cupGrad;
        ctx.fill();
        ctx.strokeStyle = 'rgba(72, 46, 24, 0.36)';
        ctx.lineWidth = 1;
        ctx.stroke();

        // Turned walnut wood rim & bottom trim
        const rimG = ctx.createLinearGradient(-21, 0, 21, 0);
        rimG.addColorStop(0, '#8d623d');
        rimG.addColorStop(0.35, '#dfbc92');
        rimG.addColorStop(0.7, '#ba8c5e');
        rimG.addColorStop(1, '#7c5331');
        roundRectPath(ctx, -21, -9, 42, 6, 3);
        ctx.fillStyle = rimG;
        ctx.fill();
        ctx.strokeStyle = 'rgba(92, 58, 30, 0.45)';
        ctx.lineWidth = 0.9;
        ctx.stroke();

        // Brass thread-guide eyelet at top of yarn dome!
        drawBrassEyelet(0, -10 - domeR * 0.72, isPulling, pal.glow);
      }

      // Crisp numeric capacity badge on bucket waist (Golden Mega shows ★ prefix)
      const label = spool.isMega ? '★' + cap : String(cap);
      ctx.font = spool.isMega ? '900 11.5px system-ui, sans-serif' : '800 11px system-ui, sans-serif';
      const tw = ctx.measureText(label).width;
      const pillW = Math.max(26, tw + 10);
      const pillH = 16;
      roundRectPath(ctx, -pillW / 2, -1, pillW, pillH, 999);
      ctx.fillStyle = spool.isMega ? 'rgba(56, 36, 14, 0.90)' : 'rgba(50, 33, 21, 0.84)';
      ctx.fill();
      ctx.strokeStyle = spool.isMega ? '#ffd976' : 'rgba(255, 249, 238, 0.5)';
      ctx.lineWidth = spool.isMega ? 1.3 : 1;
      ctx.stroke();

      ctx.fillStyle = spool.isMega ? '#fff2c2' : '#fffaf2';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 7.6);

      ctx.restore();
    }

    function drawCoiledYarnDome(cx, cy, r, pal, spinPhase, isMega, isPulling = false, timeSec = 0) {
      ctx.save();
      // Gentle plush wool breathing squish when yarn is softly winding into the mound
      const squishX = isPulling ? 1 + Math.sin(timeSec * 9) * 0.032 : 1;
      const squishY = isPulling ? 1 - Math.sin(timeSec * 9) * 0.025 : 1;
      ctx.translate(cx, cy);
      ctx.scale(squishX, squishY);

      // Soft fuzzy cashmere halo edge (no harsh wire outline!)
      ctx.beginPath();
      ctx.arc(0, 0, r + 1.5, 0, Math.PI * 2);
      ctx.fillStyle = pal.light;
      ctx.globalAlpha = 0.28;
      ctx.fill();
      ctx.globalAlpha = 1;

      const grad = ctx.createRadialGradient(-r * 0.28, -r * 0.34, 1.5, 0, 0, r);
      grad.addColorStop(0, pal.light);
      grad.addColorStop(0.62, pal.base);
      grad.addColorStop(1, pal.dark);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = grad;
      ctx.fill();

      // Soft layered curving wool coils wrapping tenderly around the fluffy yarn mound
      ctx.beginPath();
      ctx.arc(0, 0, r - 0.3, 0, Math.PI * 2);
      ctx.clip();
      const shift = Math.sin(spinPhase * 0.8) * 3.0;
      ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = isMega ? 2.4 : 2.0;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.arc(k * 5.2 + shift, -3.5, r * 0.9, 0.22, Math.PI * 0.9);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(42, 22, 10, 0.11)';
      ctx.lineWidth = 1.6;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.arc(k * 5.2 - shift, 6.5, r * 0.85, Math.PI * 1.06, Math.PI * 1.9);
        ctx.stroke();
      }
      // Extra soft silk top sheen tuft
      ctx.beginPath();
      ctx.ellipse(-r * 0.25, -r * 0.32, r * 0.38, r * 0.22, -0.35, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
      ctx.fill();
      ctx.restore();
    }

    function drawBrassEyelet(x, y, glowing, glowHex) {
      ctx.save();
      if (glowing) {
        ctx.beginPath();
        ctx.arc(x, y, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = glowHex || 'rgba(255, 232, 160, 0.7)';
        ctx.globalAlpha = 0.65;
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.beginPath();
      ctx.arc(x, y, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#f5d484';
      ctx.fill();
      ctx.strokeStyle = '#8c601c';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(x, y, 1.4, 0, Math.PI * 2);
      ctx.fillStyle = '#4e3318';
      ctx.fill();
      ctx.restore();
    }

    // ---- HERO VISUAL: Plush, Downy, Supple Cashmere Yarn Winding Smoothly into Bucket! ----
    function drawActiveThreads(threads, timeSec) {
      for (let i = 0; i < threads.length; i++) {
        const th = threads[i];
        const pal = YARN_PALETTE[th.color] || YARN_PALETTE.cream;
        const from = artToScreen(th.tipX, th.tipY);
        const eyelet = { x: th.spoolX, y: th.spoolY - (th.isMega ? 24 : 21) };
        const domeCenter = { x: th.spoolX, y: th.spoolY - (th.isMega ? 10 : 11) };

        const dx = eyelet.x - from.x;
        const dy = eyelet.y - from.y;
        const dist = Math.max(12, Math.hypot(dx, dy));
        const nx = -dy / dist;
        const ny = dx / dist;

        // Supple, gentle silk-drape catenary + languid soft wool curl (never stiff wire jitter!)
        const SEGS = 24;
        const pts = [];
        const lagX = -11;
        const sagY = Math.min(20, dist * 0.085);
        for (let s = 0; s <= SEGS; s++) {
          const t = s / SEGS;
          const arch = Math.sin(t * Math.PI);
          // Graceful trailing gravity curve
          const bx = from.x + dx * t + arch * lagX;
          const by = from.y + dy * t + arch * sagY;

          // Languid plush wool crimp near unstitching tip, flowing gently into supple curve near bucket
          const env = arch * Math.pow(1 - t, 1.05);
          const crimp = Math.sin(t * 13.5 - timeSec * 9.2 + th.strandId * 1.7) * 4.2 * env;
          const breathSway = Math.sin(timeSec * 5.2 + th.strandId) * 3.0 * arch;
          pts.push({
            x: bx + nx * (crimp + breathSway),
            y: by + ny * (crimp + breathSway),
          });
        }
        // Soft curling coil wrapping gently from the eyelet right into the plush spinning yarn mound!
        const coilAngle = Math.sin(timeSec * 7.5 + th.strandId) * 6.5;
        pts.push(
          { x: eyelet.x + coilAngle * 0.55, y: (eyelet.y + domeCenter.y) * 0.5 + 1.5 },
          { x: domeCenter.x + coilAngle, y: domeCenter.y + 1.5 }
        );

        const traceThread = () => {
          ctx.beginPath();
          ctx.moveTo(pts[0].x, pts[0].y);
          for (let k = 1; k < pts.length - 1; k++) {
            const xc = (pts[k].x + pts[k + 1].x) * 0.5;
            const yc = (pts[k].y + pts[k + 1].y) * 0.5;
            ctx.quadraticCurveTo(pts[k].x, pts[k].y, xc, yc);
          }
          ctx.lineTo(pts[pts.length - 1].x, pts[pts.length - 1].y);
        };

        ctx.save();
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        // 1. Soft diffused velvet shadow (gives depth without any harsh dark wire border!)
        ctx.save();
        ctx.shadowColor = 'rgba(42, 24, 12, 0.22)';
        ctx.shadowBlur = 7.5;
        ctx.shadowOffsetX = 1.5;
        ctx.shadowOffsetY = 4;
        traceThread();
        ctx.strokeStyle = pal.base;
        ctx.lineWidth = 4.2;
        ctx.stroke();
        ctx.restore();

        // 2. Downy cashmere fuzzy wool halo around the strand
        traceThread();
        ctx.strokeStyle = pal.light;
        ctx.globalAlpha = 0.30;
        ctx.lineWidth = 6.8;
        ctx.stroke();
        ctx.globalAlpha = 1;

        // 3. Plush supple merino yarn body
        traceThread();
        ctx.strokeStyle = pal.base;
        ctx.lineWidth = 4.0;
        ctx.stroke();

        // 4. Delicate silky braided ply sheen flowing tenderly into the yarn ball
        traceThread();
        ctx.setLineDash([4.5, 5.5]);
        ctx.lineDashOffset = -timeSec * 84;
        ctx.strokeStyle = pal.light;
        ctx.globalAlpha = 0.72;
        ctx.lineWidth = 1.75;
        ctx.stroke();
        ctx.setLineDash([]);

        // 5. Soft downy unstitching fluff tuft on tapestry (no hard dark wire ring!)
        const tipPulse = 5.8 + Math.sin(timeSec * 8 + i) * 1.2;
        ctx.beginPath();
        ctx.arc(from.x, from.y, tipPulse + 2.5, 0, Math.PI * 2);
        ctx.fillStyle = pal.glow;
        ctx.globalAlpha = 0.32;
        ctx.fill();

        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.arc(from.x, from.y, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = pal.light;
        ctx.fill();

        // 6. Soft plush curl tucking into the bucket yarn mound
        ctx.globalAlpha = 0.82;
        ctx.beginPath();
        ctx.arc(eyelet.x, eyelet.y, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = pal.light;
        ctx.fill();

        ctx.restore();
      }
    }

    // ---- Launch Arcs, 3-in-1 Merge Swoops, Particles & Popups ----
    function drawEffects(state, timeSec) {
      for (const anim of state.launchAnims) {
        const t = easeOutCubic(anim.t);
        const x = anim.fromX + (anim.toX - anim.fromX) * t;
        const arc = Math.sin(t * Math.PI) * 32;
        const y = anim.fromY + (anim.toY - anim.fromY) * t - arc;
        drawBeltBucket(x, y, anim.spool, timeSec, 0.94);
      }

      for (const m of state.mergeAnims) {
        const t = easeInOutCubic(m.t);
        const x = m.fromX + (m.toX - m.fromX) * t;
        const arc = Math.sin(t * Math.PI) * 44;
        const y = m.fromY + (m.toY - m.fromY) * t - arc;
        ctx.save();
        ctx.shadowColor = 'rgba(244, 198, 76, 0.85)';
        ctx.shadowBlur = 14;
        drawBeltBucket(x, y, m.spool, timeSec, 1 - t * 0.35);
        ctx.restore();
      }

      for (const p of state.particles) {
        ctx.save();
        ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
        ctx.fillStyle = p.color;
        if (p.kind === 'star') {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot || 0);
          ctx.beginPath();
          const s = p.size;
          ctx.moveTo(0, -s);
          ctx.quadraticCurveTo(s * 0.24, -s * 0.24, s, 0);
          ctx.quadraticCurveTo(s * 0.24, s * 0.24, 0, s);
          ctx.quadraticCurveTo(-s * 0.24, s * 0.24, -s, 0);
          ctx.quadraticCurveTo(-s * 0.24, -s * 0.24, 0, -s);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (const pop of state.popups) {
        ctx.save();
        const alpha = Math.min(1, (pop.life / pop.maxLife) * 1.6);
        ctx.globalAlpha = alpha;
        ctx.font = `900 ${pop.size || 14.5}px "PingFang SC", system-ui, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = 'rgba(58, 36, 18, 0.8)';
        ctx.strokeText(pop.text, pop.x, pop.y);
        ctx.fillStyle = pop.color || '#ffe9a8';
        ctx.fillText(pop.text, pop.x, pop.y);
        ctx.restore();
      }
    }

    function render(state, timeMs) {
      const timeSec = timeMs * 0.001;

      // Only repaint whichever specific layer actually changed, throttled smoothly!
      for (let L = 0; L < 3; L++) {
        if (layerDirty[L] && (timeMs - lastLayerPaint[L] >= 50 || state.forceRepaint)) {
          repaintLayer(state, L);
        }
      }
      state.forceRepaint = false;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, viewW, viewH);

      // 1. Walnut & Brass Embroidery Loom + 3 Stacked Fine Silk-Merino Layers
      drawLoomFrame(state, timeSec);

      // 2. Woven Conveyor Belt Track
      drawConveyorBelt(timeSec, state.jamWarn);

      // 3. Moving Yarn Buckets ("线桶") on Belt
      ctx.save();
      roundRectPath(ctx, layout.beltX + 10, layout.beltY - 30, layout.beltW - 20, layout.beltH + 38, 12);
      ctx.clip();
      for (const sp of state.beltSpools) {
        const pos = beltUtoScreen(sp.u);
        sp.screenX = pos.x;
        sp.screenY = pos.y;
        const edgeAlpha = Math.min(1, Math.min(sp.u / 0.055, (1 - sp.u) / 0.055));
        drawBeltBucket(pos.x, pos.y, sp, timeSec, Math.max(0.18, edgeAlpha));
      }
      ctx.restore();

      // 4. Taut Braided Live Yarn Threads connecting tapestry tips directly to moving buckets!
      drawActiveThreads(state.activeThreads, timeSec);

      // 5. Launch arcs, 3-in-1 merge swoops, wool motes & popups
      drawEffects(state, timeSec);

      ctx.restore();
    }

    function roundRectPath(c, x, y, w, h, r) {
      const rr = Math.min(r, w / 2, h / 2);
      c.beginPath();
      c.moveTo(x + rr, y);
      c.arcTo(x + w, y, x + w, y + h, rr);
      c.arcTo(x + w, y + h, x, y + h, rr);
      c.arcTo(x, y + h, x, y, rr);
      c.arcTo(x, y, x + w, y, rr);
      c.closePath();
    }

    function easeOutCubic(t) {
      return 1 - Math.pow(1 - t, 3);
    }

    function easeInOutCubic(t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    return {
      resize,
      render,
      setLevelBacking,
      artToScreen,
      beltUtoScreen,
      getLayout: () => layout,
      markLayerDirty(L) {
        if (L === undefined || L === null) {
          layerDirty[0] = layerDirty[1] = layerDirty[2] = true;
        } else if (L >= 0 && L <= 2) {
          layerDirty[L] = true;
        }
      },
    };
  }

  return { create };
})();
