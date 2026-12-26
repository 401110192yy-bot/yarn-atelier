/**
 * 100 Linearly-Graded Levels Manager & Progressive Difficulty Spool Rack Builder
 * Difficulty climbs strictly linearly from Lv 1 -> Lv 100 along 4 coupled axes:
 *   1. Visual complexity (minimal fruits -> intricate full-bleed scenic landscapes)
 *   2. Color count (3 colors at Lv 1 -> 10 colors at Lv 100)
 *   3. Bucket granularity (larger comfy buckets early -> tighter strategic buckets late)
 *   4. Rack interleaving & Row-0 challenge (0% mix early -> 38% mix at Lv 100)
 */
window.YARN_LEVELS = (function () {
  const LIST = (window.YARN_LEVELS_DATA || []).map((l) => ({
    ...l,
    palette: l.pal.map((_, idx) => 'c' + idx),
  }));
  const CHAPTERS = window.YARN_CHAPTERS || [];

  /**
   * Split a band's exact integer total units (multiple of 10) into multiple-of-10 buckets.
   * `diffRatio` (0..1) linearly scales bucket granularity:
   *   - Early levels: chunkier buckets (~14-20 total buckets, quick & welcoming)
   *   - Late levels: finer strategic buckets (~32-46 total buckets, more 3-in-1 merge planning!)
   */
  function splitBandIntoSpools(color, totalUnits, diffRatio) {
    const out = [];
    if (totalUnits <= 0) return out;

    // Linearly scale chunk sizes from comfortable (early) to tighter (late)
    const scale = 1.25 - diffRatio * 0.45; // 1.25 at Lv 1 -> 0.80 at Lv 100
    const round10 = (v) => Math.max(50, Math.round(v / 10) * 10);

    let chunk = totalUnits;
    if (totalUnits >= 950) chunk = round10(240 * scale);
    else if (totalUnits >= 520) chunk = round10(180 * scale);
    else if (totalUnits >= 280) chunk = round10(130 * scale);
    else if (totalUnits >= 150) chunk = round10(90 * scale);
    else return [{ color, capacity: totalUnits }];

    let rem = totalUnits;
    while (rem > chunk * 1.45) {
      out.push({ color, capacity: chunk });
      rem -= chunk;
    }
    if (rem > 0) {
      if (rem >= chunk * 1.15 && out.length >= 1) {
        const a = Math.round(rem / 20) * 10;
        const b = rem - a;
        if (a > 0 && b > 0) {
          out.push({ color, capacity: a }, { color, capacity: b });
        } else {
          out.push({ color, capacity: rem });
        }
      } else {
        out.push({ color, capacity: rem });
      }
    }
    return out;
  }

  /**
   * Build a 5-column yarn bucket rack whose strategic difficulty scales linearly with `diffRatio` (0..1).
   * Always guarantees exact sum === compiled.colorTotals[color] and valid opening moves!
   */
  function buildSpoolRack(compiled, initialExposedColors, diffRatio = 0) {
    const COLS = 5;
    const exposedSet = new Set(initialExposedColors || []);

    const wave0Open = [];   // Immediately pullable bottom-edge colors
    const wave0Bottom = []; // Lower-third colors unlocking soon
    const wave1Mid = [];    // Middle-third colors
    const wave2Top = [];    // Top-third colors

    let nextSpoolId = 1;
    const colors = Object.keys(compiled.colorTotals);

    for (const color of colors) {
      const bAmt = compiled.bandTotals[0][color] || 0;
      const mAmt = compiled.bandTotals[1][color] || 0;
      const tAmt = compiled.bandTotals[2][color] || 0;

      if (bAmt > 0) {
        const spList = splitBandIntoSpools(color, bAmt, diffRatio);
        spList.sort((a, b) => b.capacity - a.capacity);
        for (const s of spList) {
          const sp = { id: nextSpoolId++, color, capacity: s.capacity, maxCapacity: s.capacity };
          if (exposedSet.has(color)) wave0Open.push(sp);
          else wave0Bottom.push(sp);
        }
      }
      if (mAmt > 0) {
        const spList = splitBandIntoSpools(color, mAmt, diffRatio);
        for (const s of spList) {
          wave1Mid.push({ id: nextSpoolId++, color, capacity: s.capacity, maxCapacity: s.capacity });
        }
      }
      if (tAmt > 0) {
        const spList = splitBandIntoSpools(color, tAmt, diffRatio);
        for (const s of spList) {
          wave2Top.push({ id: nextSpoolId++, color, capacity: s.capacity, maxCapacity: s.capacity });
        }
      }
    }

    let rng = 3197 + compiled.totalUnits + Math.round(diffRatio * 1000) * 137;
    const nextRand = () => {
      rng = (rng * 16807) % 2147483647;
      return rng / 2147483647;
    };
    function deterministicShuffle(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(nextRand() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    }

    deterministicShuffle(wave0Open);
    deterministicShuffle(wave0Bottom);
    deterministicShuffle(wave1Mid);
    deterministicShuffle(wave2Top);

    // Build Row 0 (5 front clickable buckets):
    //   - Max 2 of any color (no free opening 3-merge!)
    //   - Early levels: 3-4 immediately pullable buckets (super friendly)
    //   - Late levels: 2 immediately pullable + 3 strategic locked buckets (higher opening tension!)
    const frontRow = [];
    const frontCounts = {};
    const canAdd = (sp, maxPer = 2) => (frontCounts[sp.color] || 0) < maxPer;
    const addToFront = (sp) => {
      frontRow.push(sp);
      frontCounts[sp.color] = (frontCounts[sp.color] || 0) + 1;
    };
    const pickFrom = (pool, maxPer = 2) => {
      const idx = pool.findIndex((sp) => canAdd(sp, maxPer));
      if (idx === -1) return null;
      return pool.splice(idx, 1)[0];
    };

    const targetOpenFront = diffRatio < 0.25 ? 3 : 2;
    while (frontRow.length < targetOpenFront) {
      const p = pickFrom(wave0Open, 2);
      if (!p) break;
      addToFront(p);
    }

    // On harder levels (diffRatio >= 0.45), allow 1 mid-band decoy in Row 0 for real strategic tension
    if (diffRatio >= 0.45 && frontRow.length < COLS) {
      const p = pickFrom(wave1Mid, 2);
      if (p) addToFront(p);
    }

    while (frontRow.length < COLS) {
      const p =
        pickFrom(wave0Bottom, 2) ||
        pickFrom(wave0Open, 2) ||
        pickFrom(wave1Mid, 2) ||
        pickFrom(wave2Top, 2);
      if (!p) break;
      addToFront(p);
    }
    while (frontRow.length < COLS) {
      const p = wave0Open.shift() || wave0Bottom.shift() || wave1Mid.shift() || wave2Top.shift();
      if (!p) break;
      addToFront(p);
    }
    deterministicShuffle(frontRow);

    // Combine remaining bands with balanced linear interleaving:
    // keeps bottom-third accessible while smoothly increasing 3-merge planning tension from Lv 1 -> Lv 100!
    const restBottom = [...wave0Open, ...wave0Bottom];
    deterministicShuffle(restBottom);
    const ordered = [...frontRow, ...restBottom, ...wave1Mid, ...wave2Top];

    // Linearly-scaled local adjacent-band swap noise AFTER Row 0 (gentler when color count >= 10 so
    // high-color levels stay strategically challenging without unfair opening bricks!)
    const colorPenalty = Math.max(0.55, 1 - Math.max(0, colors.length - 8) * 0.11);
    const mixIntensity = diffRatio * 0.24 * colorPenalty;
    const bodyLen = ordered.length - COLS;
    if (bodyLen > 4 && mixIntensity > 0.02) {
      const swaps = Math.round(bodyLen * mixIntensity * 1.25);
      const maxSpan = Math.max(2, Math.round(3 + diffRatio * 5));
      for (let s = 0; s < swaps; s++) {
        const a = COLS + Math.floor(nextRand() * bodyLen);
        const offset = 1 + Math.floor(nextRand() * maxSpan);
        const b = Math.min(ordered.length - 1, a + offset);
        if (a !== b) {
          [ordered[a], ordered[b]] = [ordered[b], ordered[a]];
        }
      }
    }

    const columns = Array.from({ length: COLS }, () => []);
    ordered.forEach((sp, idx) => {
      columns[idx % COLS].push(sp);
    });
    return columns;
  }

  return {
    LIST,
    CHAPTERS,
    getById(id) {
      return LIST.find((l) => l.id === id) || LIST[0];
    },
    buildSpoolRack,
  };
})();
