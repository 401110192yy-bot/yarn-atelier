/**
 * Dynamic Artisan Silk-Merino Yarn Palette Engine
 * Generates cohesive base / sunlit highlight / wool twist shadow / glow / friendly Chinese names
 * from any curated hex color extracted from our 100 embroidery levels.
 */
window.YARN_PALETTE = (function () {
  const store = {
    cream: { id: 'cream', name: '燕麦奶白', base: '#EFE0C9', light: '#FBF5EA', dark: '#C6AF8D', glow: '#FFF8EC', text: '#573F28' },
  };

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  }

  function rgbToHex(r, g, b) {
    return (
      '#' +
      [r, g, b]
        .map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase()
    );
  }

  function mix(rgb, target, t) {
    return [
      rgb[0] + (target[0] - rgb[0]) * t,
      rgb[1] + (target[1] - rgb[1]) * t,
      rgb[2] + (target[2] - rgb[2]) * t,
    ];
  }

  function inferChineseName(r, g, b) {
    const rn = r / 255, gn = g / 255, bn = b / 255;
    const max = Math.max(rn, gn, bn), min = Math.min(rn, gn, bn);
    const l = (max + min) * 0.5;
    const d = max - min;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
    let h = 0;
    if (d !== 0) {
      if (max === rn) h = ((gn - bn) / d) % 6;
      else if (max === gn) h = (bn - rn) / d + 2;
      else h = (rn - gn) / d + 4;
      h *= 60;
      if (h < 0) h += 360;
    }

    if (l > 0.86 && s < 0.35) return '象牙奶白';
    if (l < 0.24) return s < 0.25 ? '墨韵炭黑' : '生巧深棕';
    if (s < 0.16) return l > 0.62 ? '云雾浅灰' : '青石烟灰';

    if (h < 14 || h >= 342) return l > 0.68 ? '绯樱粉雾' : '珊瑚绯红';
    if (h < 36) return l < 0.45 ? '焦糖胡桃' : l > 0.7 ? '暖杏蜜橘' : '暖阳橘橙';
    if (h < 62) return l > 0.72 ? '奶油鹅黄' : '鎏金蜜黄';
    if (h < 152) return l > 0.68 ? '嫩芽鼠尾' : l < 0.42 ? '黛青松绿' : '宇治抹茶';
    if (h < 198) return l > 0.68 ? '晴空浅蓝' : '孔雀松石';
    if (h < 252) return l > 0.65 ? '雾霾晴蓝' : l < 0.42 ? '星夜靛蓝' : '莫兰迪蓝';
    if (h < 305) return l > 0.66 ? '香芋丁香' : '暮夜紫罗';
    return l > 0.68 ? '蔷薇浅粉' : '树莓玫瑰';
  }

  function makeSwatch(id, hex) {
    const rgb = hexToRgb(hex);
    const lum = 0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2];
    // Preserve crisp chroma on light & shadow highlights so distinct yarn colors NEVER muddy together!
    const lightRgb = mix(rgb, [255, 253, 248], lum > 210 ? 0.42 : 0.30);
    const darkRgb = mix(rgb, [26, 16, 12], lum < 75 ? 0.36 : 0.28);
    const glowRgb = mix(rgb, [255, 253, 247], 0.55);
    return {
      id,
      name: inferChineseName(rgb[0], rgb[1], rgb[2]),
      base: rgbToHex(rgb[0], rgb[1], rgb[2]),
      light: rgbToHex(lightRgb[0], lightRgb[1], lightRgb[2]),
      dark: rgbToHex(darkRgb[0], darkRgb[1], darkRgb[2]),
      glow: rgbToHex(glowRgb[0], glowRgb[1], glowRgb[2]),
      text: lum > 168 ? '#4A3424' : '#FFFFFF',
    };
  }

  store.loadLevelPalette = function (hexArray) {
    const keys = [];
    for (let i = 0; i < hexArray.length; i++) {
      const key = 'c' + i;
      store[key] = makeSwatch(key, hexArray[i]);
      keys.push(key);
    }
    return keys;
  };

  store.makeSwatch = makeSwatch;
  return store;
})();
