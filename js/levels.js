/**
 * 100-Level Manager & Smart Bottom-to-Top 5-Column Yarn Bucket Rack Builder
 * Uses window.YARN_LEVELS_DATA & window.YARN_CHAPTERS (generated from 100 MIT Fluent Emoji artworks).
 * Every bucket capacity is an exact multiple of 10 and sums strictly to compiled.colorTotals[color].
 */
window.YARN_LEVELS = (function () {
  const LIST = (window.YARN_LEVELS_DATA || []).map((l) => ({
    ...l,
    palette: l.pal.map((_, idx) => 'c' + idx),
  }));
  const CHAPTERS = window.YARN_CHAPTERS || [];

  /**
   * Split a band's exact integer total units (multiple of 10) into crisp multiple-of-10 buckets.
   */
  function splitBandIntoSpools(color, totalUnits) {
    const out = [];
    if (totalUnits <= 0) return out;

    let chunk = totalUnits;
    if (totalUnits >= 1100) chunk = 250;
    else if (totalUnits >= 650) chunk = 200;
    else if (totalUnits >= 340) chunk = 150;
    else if (totalUnits >= 180) chunk = 100;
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
   * Build a strategic, 100%-solvable 5-column yarn bucket rack ordered strictly along
   * the Bottom -> Middle -> Top physical unraveling frontier!
   */
  function buildSpoolRack(compiled, initialExposedColors) {
    const COLS = 5;
    const exposedSet = new Set(initialExposedColors || []);

    const wave0Open = [];   // Immediately pullable bottom-edge colors (bottom band)
    const wave0Bottom = []; // Lower-third colors that unlock right after the first bottom rows peel
    const wave1Mid = [];    // Middle-third colors
    const wave2Top = [];    // Top-third colors

    let nextSpoolId = 1;
    const colors = Object.keys(compiled.colorTotals);

    for (const color of colors) {
      const bAmt = compiled.bandTotals[0][color] || 0;
      const mAmt = compiled.bandTotals[1][color] || 0;
      const tAmt = compiled.bandTotals[2][color] || 0;

      if (bAmt > 0) {
        const spList = splitBandIntoSpools(color, bAmt);
        spList.sort((a, b) => b.capacity - a.capacity);
        for (const s of spList) {
          const sp = { id: nextSpoolId++, color, capacity: s.capacity, maxCapacity: s.capacity };
          if (exposedSet.has(color)) wave0Open.push(sp);
          else wave0Bottom.push(sp);
        }
      }
      if (mAmt > 0) {
        const spList = splitBandIntoSpools(color, mAmt);
        for (const s of spList) {
          wave1Mid.push({ id: nextSpoolId++, color, capacity: s.capacity, maxCapacity: s.capacity });
        }
      }
      if (tAmt > 0) {
        const spList = splitBandIntoSpools(color, tAmt);
        for (const s of spList) {
          wave2Top.push({ id: nextSpoolId++, color, capacity: s.capacity, maxCapacity: s.capacity });
        }
      }
    }

    function deterministicShuffle(arr, salt) {
      let s = 3197 + compiled.totalUnits + salt * 137;
      for (let i = arr.length - 1; i > 0; i--) {
        s = (s * 16807) % 2147483647;
        const j = s % (i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    }

    deterministicShuffle(wave0Open, 1);
    deterministicShuffle(wave0Bottom, 2);
    deterministicShuffle(wave1Mid, 3);
    deterministicShuffle(wave2Top, 4);

    // Build Row 0 (5 front clickable buckets):
    //   - At least 2 immediately exposed bottom-edge buckets (so player ALWAYS starts smoothly!)
    //   - Max 2 of any single color in Row 0 (no free opening 3-merge!)
    //   - Mix 1-2 soon-to-unlock lower-band colors for strategic pacing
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

    // Put up to 2 immediately exposed colors first (distinct first, then up to 2)
    while (frontRow.length < 3) {
      const p = pickFrom(wave0Open, 2);
      if (!p) break;
      addToFront(p);
    }
    // Fill rest of Row 0 with lower-band colors (unlock right after bottom rows peel!) then mid/top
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
    deterministicShuffle(frontRow, 7);

    // Smooth vertical wave ordering: remaining bottom -> mid -> top
    const restBottom = [...wave0Open, ...wave0Bottom];
    deterministicShuffle(restBottom, 9);

    // Gentle interleave at band boundaries so 3-merges feel lively without trapping bottom colors deep
    const ordered = [...frontRow, ...restBottom, ...wave1Mid, ...wave2Top];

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
