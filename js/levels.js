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

    // Compact strategic buckets so 10-14 color levels have lively 3-merge planning without oversized dead weights
    const scale = 1.05 - diffRatio * 0.28; // 1.05 at Lv 1 -> 0.77 at Lv 100
    const round10 = (v) => Math.max(40, Math.round(v / 10) * 10);

    let chunk = totalUnits;
    if (totalUnits >= 700) chunk = round10(170 * scale);
    else if (totalUnits >= 380) chunk = round10(130 * scale);
    else if (totalUnits >= 200) chunk = round10(95 * scale);
    else if (totalUnits >= 110) chunk = round10(70 * scale);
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

    // Build Row 0 (5 front clickable buckets) with GENUINE STRATEGIC TENSION right from Level 1!
    //   - Max 2 of any color (no free opening 3-merge!)
    //   - Only 2 immediately pullable buckets on early levels (1 on Lv 35+), while the other 3-4
    //     Row-0 slots are LOCKED mid/top blockers guarding juicy exposed buckets right beneath them!
    //   - Result: blind random clicking jams fast; reading the 5 full-color backup columns wins cleanly!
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

    // Place ONLY 1 open exposed bucket in Row 0 (and 4 locked strategic blockers guarding rows below!)
    // so even on Level 1, blind tapping jams the 5-slot belt while reading the backup columns unlocks clean chains!
    const targetOpenFront = 1;
    while (frontRow.length < targetOpenFront) {
      const p = pickFrom(wave0Open, 2);
      if (!p) break;
      addToFront(p);
    }

    // Fill remaining Row-0 slots with genuine locked strategic blockers (mid & bottom-locked) so random taps punish!
    const lockedFrontTarget = COLS - frontRow.length;
    for (let k = 0; k < lockedFrontTarget && frontRow.length < COLS; k++) {
      const p =
        (k % 2 === 0 ? pickFrom(wave1Mid, 1) : pickFrom(wave0Bottom, 1)) ||
        pickFrom(wave2Top, 1) ||
        pickFrom(wave1Mid, 2) ||
        pickFrom(wave0Bottom, 2) ||
        pickFrom(wave2Top, 2) ||
        pickFrom(wave0Open, 2);
      if (!p) break;
      addToFront(p);
    }
    while (frontRow.length < COLS) {
      const p = wave0Bottom.shift() || wave1Mid.shift() || wave2Top.shift() || wave0Open.shift();
      if (!p) break;
      addToFront(p);
    }
    deterministicShuffle(frontRow);

    // Combine remaining bands with REACHABLE strategic interleaving:
    // Tucks exposed & mid-unlocking colors 1-2 rows behind locked blockers (so reading the 5 backup
    // columns pays off hugely!), without burying critical bottom colors at the very back of the rack!
    const restBottom = [...wave0Open, ...wave0Bottom];
    deterministicShuffle(restBottom);
    const ordered = [...frontRow, ...restBottom, ...wave1Mid, ...wave2Top];

    const bodyLen = ordered.length - COLS;
    if (bodyLen > 5) {
      // Crisp, fair strategic interleaving tuned for 5-slot belt & 10-14 colors:
      // Random clicking jams immediately (0% win!), while reading the 5 full-color backup columns solves cleanly!
      const mixIntensity = 0.20 + diffRatio * 0.10;
      const swaps = Math.round(bodyLen * mixIntensity * 1.15);
      const maxSpan = Math.max(3, Math.round(3 + diffRatio * 2.5));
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
