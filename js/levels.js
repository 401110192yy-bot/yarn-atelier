/**
 * 5 Intricate, High-Difficulty 3-Layer Fine Embroidery Levels (480x480)
 *   - layer0: Hidden Under-Tapestry (strictly locked until Layer 1 above peels away)
 *   - layer1: Intricate Main Illustration (peels strictly from bottom-most exposed frontier upward)
 *   - layer2: Raised Top Surface Relief Embroidery (unravelable right from the top surface!)
 */
window.YARN_LEVELS = (function () {
  const LEVELS = [
    // =========================================================================
    // LEVEL 1: 甜品工坊 · 法式草莓抹茶芭菲杯 (7色 · 精细双层甜品刺绣)
    // =========================================================================
    {
      id: 1,
      themeTag: '甜品工坊',
      title: '法式草莓抹茶芭菲',
      subtitle: '7色精绣 · 剥开表层芭菲揭晓法式菱格茶巾',
      difficulty: '★★☆ 进阶',
      icon: '🍨',
      beltSlots: 6,
      palette: ['cream', 'rose', 'glassBlue', 'caramel', 'blueberry', 'matcha', 'strawberry', 'cocoa'],
      // Hidden Layer 0: French lavender-rose diamond picnic cloth
      layer0: [
        { type: 'rect', x: 18, y: 18, w: 444, h: 444, color: 'cream', stitch: 'horizontalWave', spacing: 5.8, waveAmp: 1.5 },
        { type: 'polygon', points: [[18, 120], [120, 18], [210, 18], [18, 210]], color: 'rose', stitch: 'diagonal', angle: -45, spacing: 5.8 },
        { type: 'polygon', points: [[18, 290], [290, 18], [380, 18], [18, 380]], color: 'rose', stitch: 'diagonal', angle: -45, spacing: 5.8 },
        { type: 'polygon', points: [[110, 462], [462, 110], [462, 200], [200, 462]], color: 'rose', stitch: 'diagonal', angle: -45, spacing: 5.8 },
        { type: 'polygon', points: [[290, 462], [462, 290], [462, 380], [380, 462]], color: 'rose', stitch: 'diagonal', angle: -45, spacing: 5.8 },
        { type: 'diamond', cx: 240, cy: 240, rx: 118, ry: 118, color: 'blueberry', stitch: 'diagonal', angle: 45, spacing: 5.8 },
        { type: 'diamond', cx: 240, cy: 240, rx: 64, ry: 64, color: 'matcha', stitch: 'spiral', spacing: 5.6 },
        { type: 'circle', cx: 112, cy: 360, r: 44, color: 'caramel', stitch: 'spiral', spacing: 5.8 },
        { type: 'circle', cx: 368, cy: 120, r: 44, color: 'strawberry', stitch: 'spiral', spacing: 5.8 },
      ],
      // Main Layer 1: Parfait Glass, Layered Pudding/Jam/Cream/Matcha, Rose Tablecloth
      layer1: [
        // Warm woven cream wall backdrop
        { type: 'rect', x: 18, y: 18, w: 444, h: 444, color: 'cream', stitch: 'horizontalWave', spacing: 5.5, waveAmp: 1.6 },
        // Decorative subtle rose café wallpaper arches in upper corners
        { type: 'arcBand', cx: 240, cy: 230, rInner: 168, rOuter: 184, aStart: Math.PI * 1.05, aEnd: Math.PI * 1.95, color: 'rose', stitch: 'radialArc', spacing: 5.4 },
        // Scalloped rose café tablecloth at bottom
        { type: 'waveBand', yTop: 388, yBot: 472, amp: 8, ampBot: 0, freq: 0.048, color: 'rose', stitch: 'horizontalWave', spacing: 5.3 },
        // Parfait glass pedestal foot & stem (Glass Blue)
        { type: 'ellipse', cx: 240, cy: 422, rx: 78, ry: 20, color: 'glassBlue', stitch: 'horizontalWave', spacing: 5.2 },
        { type: 'rect', x: 222, y: 356, w: 36, h: 66, r: 8, color: 'glassBlue', stitch: 'verticalWave', spacing: 5.2 },
        // Elegant Fluted Parfait Cup outer glass rim
        { type: 'polygon', points: [[126, 206], [354, 206], [322, 358], [278, 376], [202, 376], [158, 358]], color: 'glassBlue', stitch: 'verticalWave', spacing: 5.3 },
        // Parfait Layer A (Bottom): Caramel Pudding
        { type: 'polygon', points: [[164, 314], [316, 314], [304, 354], [270, 366], [210, 366], [176, 354]], color: 'caramel', stitch: 'horizontalWave', spacing: 5.2 },
        // Parfait Layer B: Blueberry Compote Wave
        { type: 'waveBand', xMin: 150, xMax: 330, yTop: 274, yBot: 318, amp: 6, freq: 0.06, color: 'blueberry', stitch: 'horizontalWave', spacing: 5.2 },
        // Parfait Layer C: Strawberry Swirl Mousse
        { type: 'waveBand', xMin: 142, xMax: 338, yTop: 236, yBot: 278, amp: 6, freq: 0.055, phase: 1.2, color: 'rose', stitch: 'horizontalWave', spacing: 5.2 },
        // Parfait Layer D: Whipped Cream Collar
        { type: 'ellipse', cx: 164, cy: 214, rx: 32, ry: 22, color: 'cream', stitch: 'spiral', spacing: 5.1 },
        { type: 'ellipse', cx: 240, cy: 220, rx: 40, ry: 24, color: 'cream', stitch: 'spiral', spacing: 5.1 },
        { type: 'ellipse', cx: 316, cy: 214, rx: 32, ry: 22, color: 'cream', stitch: 'spiral', spacing: 5.1 },
        // Twin Matcha Ice Cream Scoops
        { type: 'circle', cx: 196, cy: 166, r: 58, color: 'matcha', stitch: 'spiral', spacing: 5.1 },
        { type: 'circle', cx: 286, cy: 168, r: 54, color: 'matcha', stitch: 'spiral', spacing: 5.1 },
        { type: 'circle', cx: 240, cy: 132, r: 54, color: 'matcha', stitch: 'spiral', spacing: 5.1 },
        // Chocolate sauce glaze over top matcha scoop
        { type: 'arcBand', cx: 240, cy: 130, rInner: 26, rOuter: 55, aStart: -2.6, aEnd: -0.55, color: 'cocoa', stitch: 'radialArc', spacing: 5.0 },
      ],
      // Raised Top Surface Embroidery (Layer 2 — physically on top!)
      layer2: [
        // Crisp diagonal chocolate wafer roll sticking out upper-right
        { type: 'polygon', points: [[288, 126], [358, 56], [374, 72], [304, 142]], color: 'caramel', stitch: 'diagonal', angle: -45, spacing: 4.8, width: 5.2 },
        { type: 'polyline', color: 'cocoa', width: 3.4, path: [[308, 108], [322, 122]] },
        { type: 'polyline', color: 'cocoa', width: 3.4, path: [[326, 90], [340, 104]] },
        { type: 'polyline', color: 'cocoa', width: 3.4, path: [[344, 72], [358, 86]] },
        // Fresh plump strawberry crowned at the apex + mint leaves
        { type: 'petal', cx: 196, cy: 84, len: 30, wid: 14, rot: -0.55, color: 'matcha', stitch: 'diagonal', angle: -30, spacing: 4.8, width: 5.0 },
        { type: 'petal', cx: 278, cy: 80, len: 28, wid: 13, rot: 0.45, color: 'matcha', stitch: 'diagonal', angle: 25, spacing: 4.8, width: 5.0 },
        { type: 'polygon', points: [[212, 86], [240, 44], [268, 86], [254, 104], [226, 104]], color: 'strawberry', stitch: 'verticalWave', spacing: 4.8, width: 5.2 },
        { type: 'circle', cx: 240, cy: 86, r: 22, color: 'strawberry', stitch: 'spiral', spacing: 4.8, width: 5.2 },
        // Two decorative blueberries & cocoa chocolate curls
        { type: 'circle', cx: 162, cy: 196, r: 14, color: 'blueberry', stitch: 'spiral', spacing: 4.8, width: 5.0 },
        { type: 'circle', cx: 318, cy: 196, r: 14, color: 'blueberry', stitch: 'spiral', spacing: 4.8, width: 5.0 },
        // Delicate embroidered chocolate glass highlights & spoon rim
        { type: 'polyline', color: 'cocoa', width: 3.8, path: [[194, 152], [202, 174]] },
        { type: 'polyline', color: 'cocoa', width: 3.8, path: [[280, 148], [274, 172]] },
      ],
    },

    // =========================================================================
    // LEVEL 2: 植物博物 · 玫瑰庄园与蓝羽蜂鸟 (7色 · 繁复植物图鉴精绣)
    // =========================================================================
    {
      id: 2,
      themeTag: '植物博物',
      title: '玫瑰庄园与蓝羽蜂鸟',
      subtitle: '7色精绣 · 剥开繁花与蜂鸟显现鎏金花窗',
      difficulty: '★★★ 策略',
      icon: '🌹',
      beltSlots: 6,
      palette: ['ivory', 'emerald', 'sage', 'coral', 'blush', 'turquoise', 'gold', 'slateBlue'],
      // Hidden Layer 0: Stained-glass golden sunburst & botanical arch
      layer0: [
        { type: 'rect', x: 18, y: 18, w: 444, h: 444, color: 'slateBlue', stitch: 'horizontalWave', spacing: 5.8 },
        { type: 'arcBand', cx: 240, cy: 310, rInner: 150, rOuter: 235, aStart: Math.PI, aEnd: Math.PI * 2, color: 'gold', stitch: 'radialArc', spacing: 5.6 },
        { type: 'arcBand', cx: 240, cy: 310, rInner: 60, rOuter: 135, aStart: Math.PI, aEnd: Math.PI * 2, color: 'blush', stitch: 'radialArc', spacing: 5.6 },
        { type: 'waveBand', yTop: 310, yBot: 472, amp: 14, ampBot: 0, freq: 0.03, color: 'emerald', stitch: 'horizontalWave', spacing: 5.6 },
        { type: 'circle', cx: 240, cy: 310, r: 52, color: 'coral', stitch: 'spiral', spacing: 5.5 },
      ],
      // Main Layer 1: Antique Porcelain Vase, Layered Roses & Botanical Leaves
      layer1: [
        // Ivory botanical parchment background
        { type: 'rect', x: 18, y: 18, w: 444, h: 444, color: 'ivory', stitch: 'horizontalWave', spacing: 5.2, waveAmp: 1.0 },
        // Subtle sage decorative garden sill at bottom
        { type: 'rect', x: 18, y: 404, w: 444, h: 66, color: 'sage', stitch: 'horizontalWave', spacing: 5.2, waveAmp: 1.0 },
        // Sweeping Emerald Foliage & Curved Stems
        { type: 'petal', cx: 112, cy: 284, len: 74, wid: 26, rot: -2.4, color: 'emerald', stitch: 'diagonal', angle: 32, spacing: 5.2 },
        { type: 'petal', cx: 332, cy: 306, len: 70, wid: 24, rot: -0.6, color: 'emerald', stitch: 'diagonal', angle: -32, spacing: 5.2 },
        { type: 'petal', cx: 134, cy: 174, len: 62, wid: 22, rot: -2.0, color: 'sage', stitch: 'diagonal', angle: 45, spacing: 5.2 },
        { type: 'petal', cx: 294, cy: 226, len: 64, wid: 22, rot: -0.9, color: 'sage', stitch: 'diagonal', angle: -42, spacing: 5.2 },
        { type: 'capsule', x1: 158, y1: 176, x2: 204, y2: 328, r: 8, color: 'emerald', stitch: 'verticalWave', spacing: 5.0 },
        { type: 'capsule', x1: 256, y1: 182, x2: 222, y2: 328, r: 8, color: 'emerald', stitch: 'verticalWave', spacing: 5.0 },
        // Antique Slate-Blue Amphora Vase with Champagne Rim
        { type: 'ellipse', cx: 210, cy: 374, rx: 68, ry: 58, color: 'slateBlue', stitch: 'horizontalWave', spacing: 5.2 },
        { type: 'rect', x: 174, y: 294, w: 72, h: 42, r: 10, color: 'slateBlue', stitch: 'verticalWave', spacing: 5.1 },
        { type: 'ellipse', cx: 210, cy: 296, rx: 46, ry: 12, color: 'gold', stitch: 'horizontalWave', spacing: 5.0 },
        { type: 'diamond', cx: 210, cy: 374, rx: 28, ry: 28, color: 'blush', stitch: 'spiral', spacing: 5.0 },
        // Layered Hero Coral Rose (Left-Center)
        { type: 'circle', cx: 162, cy: 196, r: 58, color: 'coral', stitch: 'spiral', spacing: 5.0 },
        { type: 'circle', cx: 162, cy: 196, r: 28, color: 'gold', stitch: 'spiral', spacing: 4.8 },
        // Blush Garden Rose (Lower Right of Bouquet)
        { type: 'circle', cx: 258, cy: 236, r: 50, color: 'blush', stitch: 'spiral', spacing: 5.0 },
        { type: 'circle', cx: 258, cy: 236, r: 22, color: 'coral', stitch: 'spiral', spacing: 4.8 },
        // Coral Rose Bud (Top Center-Left)
        { type: 'ellipse', cx: 212, cy: 118, rx: 32, ry: 40, rot: -0.25, color: 'coral', stitch: 'verticalWave', spacing: 5.0 },
        // Golden Botanical Frame Dots
        { type: 'circle', cx: 66, cy: 76, r: 16, color: 'gold', stitch: 'spiral', spacing: 4.8 },
        { type: 'circle', cx: 74, cy: 116, r: 10, color: 'blush', stitch: 'spiral', spacing: 4.6 },
      ],
      // Raised Layer 2: Hovering Turquoise Hummingbird & Gold Satin Vase Ribbon
      layer2: [
        // Hummingbird swept-back emerald & turquoise wings + slender body
        { type: 'petal', cx: 368, cy: 96, len: 62, wid: 20, rot: -0.75, color: 'turquoise', stitch: 'diagonal', angle: -42, spacing: 4.8, width: 5.1 },
        { type: 'petal', cx: 392, cy: 128, len: 52, wid: 16, rot: -0.45, color: 'emerald', stitch: 'diagonal', angle: -25, spacing: 4.8, width: 5.0 },
        { type: 'ellipse', cx: 344, cy: 150, rx: 36, ry: 20, rot: -0.55, color: 'turquoise', stitch: 'spiral', spacing: 4.8, width: 5.2 },
        { type: 'circle', cx: 318, cy: 126, r: 18, color: 'turquoise', stitch: 'spiral', spacing: 4.6, width: 5.0 },
        { type: 'polygon', points: [[364, 166], [428, 198], [412, 212], [356, 178]], color: 'gold', stitch: 'diagonal', angle: 28, spacing: 4.8, width: 5.0 },
        { type: 'polyline', color: 'gold', width: 3.6, path: [[302, 126], [254, 134]] },
        // Gold satin ribbon tied neatly around the vase neck
        { type: 'ellipse', cx: 176, cy: 326, rx: 22, ry: 12, rot: -0.35, color: 'gold', stitch: 'spiral', spacing: 4.7, width: 5.0 },
        { type: 'ellipse', cx: 244, cy: 326, rx: 22, ry: 12, rot: 0.35, color: 'gold', stitch: 'spiral', spacing: 4.7, width: 5.0 },
        { type: 'polyline', color: 'gold', width: 4.0, path: [[204, 330], [186, 372]] },
        { type: 'polyline', color: 'gold', width: 4.0, path: [[216, 330], [234, 372]] },
      ],
    },

    // =========================================================================
    // LEVEL 3: 东方雅韵 · 锦鲤荷塘与月影亭 (8色 · 双鲤绕莲高难精绣)
    // =========================================================================
    {
      id: 3,
      themeTag: '东方雅韵',
      title: '锦鲤荷塘与莲灯',
      subtitle: '8色精绣 · 抽开碧波双鲤显现青花鹅卵池底',
      difficulty: '★★★☆ 烧脑',
      icon: '🎏',
      beltSlots: 6,
      palette: ['turquoise', 'indigo', 'matcha', 'pine', 'lotus', 'ivory', 'vermilion', 'gold'],
      // Hidden Layer 0: Traditional blue-and-white ripple stone pond bed
      layer0: [
        { type: 'rect', x: 18, y: 18, w: 444, h: 444, color: 'indigo', stitch: 'horizontalWave', spacing: 5.8, waveAmp: 3.2 },
        { type: 'arcBand', cx: 120, cy: 240, rInner: 36, rOuter: 100, aStart: 0, aEnd: Math.PI * 2, color: 'ivory', stitch: 'radialArc', spacing: 5.8 },
        { type: 'arcBand', cx: 360, cy: 240, rInner: 36, rOuter: 100, aStart: 0, aEnd: Math.PI * 2, color: 'ivory', stitch: 'radialArc', spacing: 5.8 },
        { type: 'circle', cx: 240, cy: 120, r: 62, color: 'gold', stitch: 'spiral', spacing: 5.6 },
        { type: 'circle', cx: 240, cy: 360, r: 62, color: 'lotus', stitch: 'spiral', spacing: 5.6 },
        { type: 'circle', cx: 240, cy: 240, r: 48, color: 'matcha', stitch: 'spiral', spacing: 5.6 },
      ],
      // Main Layer 1: Concentric Turquoise Pond Ripples, Layered Lily Pads & Pond Stones
      layer1: [
        // Rippling pond water (Turquoise + Indigo deep edge)
        { type: 'rect', x: 18, y: 18, w: 444, h: 444, color: 'turquoise', stitch: 'horizontalWave', spacing: 5.4, waveAmp: 3.5, waveFreq: 0.032 },
        { type: 'waveBand', yTop: 396, yBot: 472, amp: 10, ampBot: 0, freq: 0.035, color: 'indigo', stitch: 'horizontalWave', spacing: 5.3 },
        { type: 'waveBand', yTop: 18, yBot: 86, amp: 9, freq: 0.032, color: 'indigo', stitch: 'horizontalWave', spacing: 5.3 },
        // Subtle Ivory water-ripple rings
        { type: 'arcBand', cx: 240, cy: 240, rInner: 146, rOuter: 162, aStart: 0.2, aEnd: 2.8, color: 'ivory', stitch: 'radialArc', spacing: 5.2 },
        { type: 'arcBand', cx: 240, cy: 240, rInner: 146, rOuter: 162, aStart: 3.4, aEnd: 6.0, color: 'ivory', stitch: 'radialArc', spacing: 5.2 },
        // Large Layered Lily Pads (Matcha & Deep Pine)
        { type: 'arcBand', cx: 102, cy: 112, rInner: 0, rOuter: 74, aStart: 0.5, aEnd: 5.9, color: 'matcha', stitch: 'radialArc', spacing: 5.2 },
        { type: 'arcBand', cx: 382, cy: 368, rInner: 0, rOuter: 78, aStart: 3.6, aEnd: 9.0, color: 'matcha', stitch: 'radialArc', spacing: 5.2 },
        { type: 'arcBand', cx: 104, cy: 366, rInner: 0, rOuter: 58, aStart: -0.6, aEnd: 4.8, color: 'pine', stitch: 'radialArc', spacing: 5.2 },
        { type: 'arcBand', cx: 378, cy: 116, rInner: 0, rOuter: 56, aStart: 1.9, aEnd: 7.3, color: 'pine', stitch: 'radialArc', spacing: 5.2 },
        // Multi-petal Lotus Flower blooming on bottom-left lily pad
        { type: 'petal', cx: 88, cy: 354, len: 36, wid: 16, rot: -2.4, color: 'lotus', stitch: 'diagonal', angle: 35, spacing: 5.0 },
        { type: 'petal', cx: 128, cy: 354, len: 36, wid: 16, rot: -0.7, color: 'lotus', stitch: 'diagonal', angle: -35, spacing: 5.0 },
        { type: 'petal', cx: 108, cy: 342, len: 38, wid: 18, rot: -1.57, color: 'ivory', stitch: 'verticalWave', spacing: 4.9 },
        { type: 'circle', cx: 108, cy: 360, r: 13, color: 'gold', stitch: 'spiral', spacing: 4.8 },
        // Glowing Floating Lotus Lantern top-right
        { type: 'petal', cx: 360, cy: 114, len: 34, wid: 15, rot: -2.3, color: 'lotus', stitch: 'diagonal', angle: 35, spacing: 5.0 },
        { type: 'petal', cx: 396, cy: 114, len: 34, wid: 15, rot: -0.8, color: 'lotus', stitch: 'diagonal', angle: -35, spacing: 5.0 },
        { type: 'circle', cx: 378, cy: 112, r: 16, color: 'gold', stitch: 'spiral', spacing: 4.8 },
      ],
      // Raised Layer 2: Yin-Yang Twin Leaping Koi Fish (Vermilion & Ivory-Gold)
      layer2: [
        // Koi 1 (Upper-Left sweeping right-down): Vermilion body + ivory spots + flowing gold tail
        { type: 'ellipse', cx: 214, cy: 174, rx: 64, ry: 28, rot: -0.22, color: 'vermilion', stitch: 'diagonal', angle: -15, spacing: 4.8, width: 5.2 },
        { type: 'polygon', points: [[154, 186], [108, 166], [126, 200], [108, 224], [156, 202]], color: 'gold', stitch: 'diagonal', angle: 22, spacing: 4.7, width: 5.0 },
        { type: 'petal', cx: 222, cy: 204, len: 28, wid: 12, rot: 0.75, color: 'gold', stitch: 'diagonal', angle: 40, spacing: 4.6, width: 4.8 },
        { type: 'circle', cx: 236, cy: 168, r: 13, color: 'ivory', stitch: 'spiral', spacing: 4.6, width: 4.8 },
        // Koi 2 (Lower-Right sweeping left-up): Ivory body + vermilion crown spot + flowing lotus fins
        { type: 'ellipse', cx: 266, cy: 306, rx: 64, ry: 28, rot: -0.22, color: 'ivory', stitch: 'diagonal', angle: -15, spacing: 4.8, width: 5.2 },
        { type: 'polygon', points: [[326, 294], [372, 314], [354, 280], [372, 256], [324, 278]], color: 'lotus', stitch: 'diagonal', angle: 22, spacing: 4.7, width: 5.0 },
        { type: 'petal', cx: 256, cy: 276, len: 28, wid: 12, rot: -2.4, color: 'lotus', stitch: 'diagonal', angle: 40, spacing: 4.6, width: 4.8 },
        { type: 'circle', cx: 242, cy: 310, r: 15, color: 'vermilion', stitch: 'spiral', spacing: 4.6, width: 4.8 },
      ],
    },

    // =========================================================================
    // LEVEL 4: 奇幻秘境 · 星月城堡与织梦热气球 (8色 · 复杂童话架构精绣)
    // =========================================================================
    {
      id: 4,
      themeTag: '奇幻秘境',
      title: '星月城堡与热气球',
      subtitle: '8色精绣 · 拨开云海城堡揭开黄道星盘底纹',
      difficulty: '★★★★ 高难',
      icon: '🏰',
      beltSlots: 7,
      palette: ['indigo', 'twilight', 'lavender', 'ivory', 'caramel', 'rose', 'gold', 'turquoise'],
      // Hidden Layer 0: Celestial Astrolabe Rings & Aurora Ribbons
      layer0: [
        { type: 'rect', x: 18, y: 18, w: 444, h: 444, color: 'twilight', stitch: 'horizontalWave', spacing: 5.8, waveAmp: 3.5 },
        { type: 'arcBand', cx: 240, cy: 240, rInner: 145, rOuter: 196, aStart: 0, aEnd: Math.PI * 2, color: 'turquoise', stitch: 'radialArc', spacing: 5.7 },
        { type: 'arcBand', cx: 240, cy: 240, rInner: 75, rOuter: 124, aStart: 0, aEnd: Math.PI * 2, color: 'gold', stitch: 'radialArc', spacing: 5.7 },
        { type: 'circle', cx: 240, cy: 240, r: 58, color: 'rose', stitch: 'spiral', spacing: 5.6 },
        { type: 'waveBand', yTop: 356, yBot: 472, amp: 14, ampBot: 0, freq: 0.03, color: 'ivory', stitch: 'horizontalWave', spacing: 5.6 },
      ],
      // Main Layer 1: Twilight Starry Sky, Fairy-Tale Multi-Spire Castle & Fluffy Cloud Sea
      layer1: [
        // Deep Indigo Night Sky transitioning to Twilight Horizon
        { type: 'rect', x: 18, y: 18, w: 444, h: 250, color: 'indigo', stitch: 'horizontalWave', spacing: 5.4, waveAmp: 2.0 },
        { type: 'rect', x: 18, y: 262, w: 444, h: 198, color: 'twilight', stitch: 'horizontalWave', spacing: 5.4, waveAmp: 2.2 },
        // Castle Stone Keep & Three Layered Towers (Caramel & Ivory masonry)
        { type: 'rect', x: 122, y: 242, w: 236, h: 148, r: 6, color: 'caramel', stitch: 'horizontalWave', spacing: 5.2, waveAmp: 1.0 },
        // Left Spire Tower
        { type: 'rect', x: 126, y: 182, w: 54, h: 120, r: 4, color: 'ivory', stitch: 'verticalWave', spacing: 5.2 },
        { type: 'polygon', points: [[116, 184], [153, 114], [190, 184]], color: 'rose', stitch: 'diagonal', angle: 35, spacing: 5.0 },
        // Right Spire Tower
        { type: 'rect', x: 300, y: 192, w: 54, h: 110, r: 4, color: 'ivory', stitch: 'verticalWave', spacing: 5.2 },
        { type: 'polygon', points: [[290, 194], [327, 126], [364, 194]], color: 'turquoise', stitch: 'diagonal', angle: -35, spacing: 5.0 },
        // Tall Center Grand Tower
        { type: 'rect', x: 204, y: 144, w: 72, h: 170, r: 4, color: 'ivory', stitch: 'verticalWave', spacing: 5.2 },
        { type: 'polygon', points: [[192, 146], [240, 62], [288, 146]], color: 'rose', stitch: 'verticalWave', spacing: 5.0 },
        // Glowing Golden Arched Windows & Castle Gate
        { type: 'rect', x: 224, y: 172, w: 32, h: 42, r: 16, color: 'gold', stitch: 'verticalWave', spacing: 4.9 },
        { type: 'rect', x: 142, y: 210, w: 22, h: 32, r: 11, color: 'gold', stitch: 'verticalWave', spacing: 4.9 },
        { type: 'rect', x: 316, y: 218, w: 22, h: 32, r: 11, color: 'gold', stitch: 'verticalWave', spacing: 4.9 },
        { type: 'rect', x: 214, y: 298, w: 52, h: 72, r: 26, color: 'indigo', stitch: 'verticalWave', spacing: 5.1 },
        // Swirling Lavender & Ivory Sea of Clouds at Base (blocks castle from bottom!)
        { type: 'circle', cx: 84, cy: 382, r: 62, color: 'lavender', stitch: 'spiral', spacing: 5.2 },
        { type: 'circle', cx: 184, cy: 396, r: 66, color: 'lavender', stitch: 'spiral', spacing: 5.2 },
        { type: 'circle', cx: 296, cy: 396, r: 66, color: 'lavender', stitch: 'spiral', spacing: 5.2 },
        { type: 'circle', cx: 396, cy: 382, r: 62, color: 'lavender', stitch: 'spiral', spacing: 5.2 },
        { type: 'waveBand', yTop: 406, yBot: 472, amp: 12, ampBot: 0, freq: 0.04, color: 'ivory', stitch: 'horizontalWave', spacing: 5.2 },
      ],
      // Raised Layer 2: Crescent Moon, Twinkling Stars & Striped Hot-Air Balloon
      layer2: [
        // Golden Crescent Moon & Four-Point Stars
        { type: 'crescent', cx: 88, cy: 88, r: 36, ox: 16, oy: -8, ir: 30, color: 'gold', stitch: 'spiral', spacing: 4.8, width: 5.1 },
        { type: 'star', cx: 164, cy: 62, rOuter: 18, rInner: 7.5, spikes: 4, color: 'gold', stitch: 'spiral', spacing: 4.6, width: 4.8 },
        { type: 'star', cx: 316, cy: 64, rOuter: 15, rInner: 6.5, spikes: 4, color: 'gold', stitch: 'spiral', spacing: 4.6, width: 4.8 },
        // Striped Vintage Hot-Air Balloon floating top-right
        { type: 'circle', cx: 392, cy: 108, r: 44, color: 'turquoise', stitch: 'verticalWave', spacing: 4.8, width: 5.0 },
        { type: 'ellipse', cx: 392, cy: 108, rx: 18, ry: 44, color: 'rose', stitch: 'verticalWave', spacing: 4.7, width: 5.0 },
        { type: 'rect', x: 378, y: 166, w: 28, h: 20, r: 5, color: 'caramel', stitch: 'horizontalWave', spacing: 4.7, width: 4.9 },
        { type: 'polyline', color: 'gold', width: 3.4, path: [[378, 148], [382, 166]] },
        { type: 'polyline', color: 'gold', width: 3.4, path: [[406, 148], [402, 166]] },
      ],
    },

    // =========================================================================
    // LEVEL 5: 浮世绘卷 · 绯樱五重塔与红叶岚山 (8色 · 大师级复杂精绣)
    // =========================================================================
    {
      id: 5,
      themeTag: '浮世绘卷',
      title: '绯樱五重塔与岚山',
      subtitle: '8色大师绣 · 抽尽五重塔与绯樱现青海波金云',
      difficulty: '★★★★★ 大师',
      icon: '🏯',
      beltSlots: 6,
      palette: ['apricot', 'blush', 'ivory', 'indigo', 'vermilion', 'twilight', 'pine', 'gold'],
      // Hidden Layer 0: Traditional Seigaiha (Concentric Wave Fans) & Gold Cloud Bands
      layer0: [
        { type: 'rect', x: 18, y: 18, w: 444, h: 444, color: 'indigo', stitch: 'horizontalWave', spacing: 5.8 },
        { type: 'arcBand', cx: 120, cy: 462, rInner: 60, rOuter: 150, aStart: Math.PI, aEnd: Math.PI * 2, color: 'gold', stitch: 'radialArc', spacing: 5.7 },
        { type: 'arcBand', cx: 360, cy: 462, rInner: 60, rOuter: 150, aStart: Math.PI, aEnd: Math.PI * 2, color: 'gold', stitch: 'radialArc', spacing: 5.7 },
        { type: 'arcBand', cx: 240, cy: 330, rInner: 70, rOuter: 165, aStart: Math.PI, aEnd: Math.PI * 2, color: 'blush', stitch: 'radialArc', spacing: 5.7 },
        { type: 'waveBand', yTop: 18, yBot: 130, amp: 14, freq: 0.03, color: 'apricot', stitch: 'horizontalWave', spacing: 5.7 },
        { type: 'circle', cx: 240, cy: 200, r: 52, color: 'ivory', stitch: 'spiral', spacing: 5.6 },
      ],
      // Main Layer 1: Sunset Fuji, Autumn Arashiyama Hills, Vermilion Bridge & 5-Tier Pagoda
      layer1: [
        // Gradient Sunset Apricot & Gold Sky
        { type: 'rect', x: 18, y: 18, w: 444, h: 170, color: 'apricot', stitch: 'horizontalWave', spacing: 5.4, waveAmp: 1.8 },
        { type: 'rect', x: 18, y: 182, w: 444, h: 160, color: 'gold', stitch: 'horizontalWave', spacing: 5.4, waveAmp: 1.8 },
        // Ivory Setting Sun Disc
        { type: 'circle', cx: 182, cy: 132, r: 44, color: 'ivory', stitch: 'spiral', spacing: 5.1 },
        // Distant Snow-Capped Indigo Mount Fuji
        { type: 'polygon', points: [[28, 326], [148, 152], [218, 152], [338, 326]], color: 'indigo', stitch: 'horizontalWave', spacing: 5.2 },
        { type: 'polygon', points: [[148, 152], [218, 152], [248, 206], [212, 194], [183, 212], [154, 194], [118, 206]], color: 'ivory', stitch: 'horizontalWave', spacing: 5.0 },
        // Midground Twilight & Pine Hills
        { type: 'waveBand', yTop: 288, yBot: 394, amp: 18, freq: 0.022, phase: 0.5, color: 'twilight', stitch: 'diagonal', angle: -24, spacing: 5.2 },
        { type: 'waveBand', yTop: 344, yBot: 472, amp: 12, ampBot: 0, freq: 0.028, phase: 2.2, color: 'pine', stitch: 'horizontalWave', spacing: 5.2 },
        // Tranquil Indigo River Inlet + Arched Vermilion Footbridge at Bottom Left
        { type: 'waveBand', xMin: 18, xMax: 274, yTop: 392, yBot: 472, amp: 8, ampBot: 0, freq: 0.04, color: 'indigo', stitch: 'horizontalWave', spacing: 5.2 },
        { type: 'arcBand', cx: 146, cy: 472, rInner: 64, rOuter: 86, aStart: Math.PI * 1.15, aEnd: Math.PI * 1.85, color: 'vermilion', stitch: 'radialArc', spacing: 5.0 },
        // Majestic 5-Tier Vermilion Pagoda on the Right (5 curved upturned eaves!)
        { type: 'rect', x: 326, y: 170, w: 68, h: 256, r: 4, color: 'ivory', stitch: 'verticalWave', spacing: 5.1 },
        { type: 'polygon', points: [[292, 368], [360, 344], [428, 368], [418, 384], [302, 384]], color: 'vermilion', stitch: 'horizontalWave', spacing: 4.9 },
        { type: 'polygon', points: [[298, 318], [360, 296], [422, 318], [412, 334], [308, 334]], color: 'vermilion', stitch: 'horizontalWave', spacing: 4.9 },
        { type: 'polygon', points: [[304, 268], [360, 248], [416, 268], [406, 284], [314, 284]], color: 'vermilion', stitch: 'horizontalWave', spacing: 4.9 },
        { type: 'polygon', points: [[310, 220], [360, 200], [410, 220], [400, 236], [320, 236]], color: 'vermilion', stitch: 'horizontalWave', spacing: 4.9 },
        { type: 'polygon', points: [[316, 174], [360, 148], [404, 174], [394, 188], [326, 188]], color: 'vermilion', stitch: 'horizontalWave', spacing: 4.9 },
        // Pagoda Base Stone Terrace
        { type: 'rect', x: 294, y: 416, w: 132, h: 46, r: 6, color: 'pine', stitch: 'horizontalWave', spacing: 5.1 },
      ],
      // Raised Layer 2: Golden Pagoda Spire + Sweeping Sakura Branches & Falling Petals
      layer2: [
        // Golden Sorin Finial atop the Pagoda
        { type: 'capsule', x1: 360, y1: 88, x2: 360, y2: 150, r: 6.5, color: 'gold', stitch: 'verticalWave', spacing: 4.6, width: 4.9 },
        { type: 'circle', cx: 360, cy: 84, r: 10, color: 'gold', stitch: 'spiral', spacing: 4.5, width: 4.8 },
        // Overhanging Sakura Bough top-left + fluffy blush blossom clusters
        { type: 'polyline', color: 'pine', width: 5.0, path: [[18, 92], [86, 84], [156, 56], [224, 62]] },
        { type: 'circle', cx: 56, cy: 62, r: 38, color: 'blush', stitch: 'spiral', spacing: 4.8, width: 5.0 },
        { type: 'circle', cx: 112, cy: 48, r: 32, color: 'blush', stitch: 'spiral', spacing: 4.8, width: 5.0 },
        { type: 'circle', cx: 162, cy: 64, r: 28, color: 'blush', stitch: 'spiral', spacing: 4.8, width: 5.0 },
        { type: 'circle', cx: 212, cy: 52, r: 22, color: 'ivory', stitch: 'spiral', spacing: 4.7, width: 4.9 },
        // Drifting Sakura Petals across the sky
        { type: 'petal', cx: 266, cy: 116, len: 14, wid: 8, rot: 0.6, color: 'blush', stitch: 'spiral', spacing: 4.5, width: 4.6 },
        { type: 'petal', cx: 92, cy: 174, len: 14, wid: 8, rot: -0.5, color: 'blush', stitch: 'spiral', spacing: 4.5, width: 4.6 },
        { type: 'petal', cx: 256, cy: 236, len: 13, wid: 7.5, rot: 0.4, color: 'blush', stitch: 'spiral', spacing: 4.5, width: 4.6 },
      ],
    },
  ];

  /**
   * Split a color's exact integer total units (multiple of 10) into clean
   * multiple-of-10 bucket capacities. Guarantees exact sum === totalUnits.
   */
  function splitColorIntoSpools(color, totalUnits) {
    const out = [];
    if (totalUnits <= 0) return out;

    let chunk = totalUnits;
    if (totalUnits >= 1500) chunk = 300;
    else if (totalUnits >= 800) chunk = 200;
    else if (totalUnits >= 400) chunk = 150;
    else if (totalUnits >= 200) chunk = 100;
    else return [{ color, capacity: totalUnits }];

    let rem = totalUnits;
    while (rem > chunk * 1.5) {
      out.push({ color, capacity: chunk });
      rem -= chunk;
    }
    if (rem > 0) {
      if (rem >= chunk * 1.2 && out.length >= 1) {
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
   * Build a strategic, challenging, 100%-solvable 5-column yarn bucket rack!
   * Splits Layer 2 (top relief), Layer 1 (main tapestry), and Layer 0 (hidden under-layer)
   * capacities cleanly so:
   *   - Top Layer 2 relief buckets drain cleanly to 0 (never stranded by buried Layer 0 leftovers!)
   *   - Bottom-edge Layer 1 colors sit ready in Row 0 alongside strategic mid-wave challenges!
   *   - Exact invariant: sum(all buckets of color C) === compiled.colorTotals[C].
   */
  function buildSpoolRack(compiled, bottomLayer1Colors, topLayer2Colors) {
    const COLS = 5;
    const bottomSet = new Set(bottomLayer1Colors || []);
    const wave0Bottom = []; // Bottom-edge Layer 1 colors (immediately drainable!)
    const wave0Top = [];    // Exact Layer 2 top-relief buckets (drain cleanly to 0!)
    const wave1 = [];       // Mid/Upper Layer 1 colors (locked until lower yarn peels!)
    const wave2 = [];       // Hidden Layer 0 colors (locked until Layer 1 peels away!)

    let nextSpoolId = 1;
    const colors = Object.keys(compiled.colorTotals);

    for (const color of colors) {
      const l0Amt = compiled.layerTotals[0][color] || 0;
      const l1Amt = compiled.layerTotals[1][color] || 0;
      const l2Amt = compiled.layerTotals[2][color] || 0;

      // 1. Dedicated exact Layer 2 buckets (drain cleanly when peeling top surface relief!)
      if (l2Amt > 0) {
        const l2Spools = splitColorIntoSpools(color, l2Amt);
        for (const s of l2Spools) {
          wave0Top.push({ id: nextSpoolId++, color, capacity: s.capacity, maxCapacity: s.capacity });
        }
      }

      // 2. Layer 1 buckets (bottom-exposed colors enter wave0Bottom, upper colors enter wave1!)
      if (l1Amt > 0) {
        const l1Spools = splitColorIntoSpools(color, l1Amt);
        l1Spools.sort((a, b) => b.capacity - a.capacity);
        const isBottom = bottomSet.has(color);
        l1Spools.forEach((s, idx) => {
          const sp = { id: nextSpoolId++, color, capacity: s.capacity, maxCapacity: s.capacity };
          if (isBottom && idx < Math.max(2, Math.ceil(l1Spools.length * 0.65))) {
            wave0Bottom.push(sp);
          } else {
            wave1.push(sp);
          }
        });
      }

      // 3. Layer 0 hidden under-tapestry buckets (enter wave2 deeper in the 5-column rack)
      if (l0Amt > 0) {
        const l0Spools = splitColorIntoSpools(color, l0Amt);
        for (const s of l0Spools) {
          wave2.push({ id: nextSpoolId++, color, capacity: s.capacity, maxCapacity: s.capacity });
        }
      }
    }

    function deterministicShuffle(arr, salt) {
      let s = 4219 + compiled.totalUnits + salt * 131;
      for (let i = arr.length - 1; i > 0; i--) {
        s = (s * 16807) % 2147483647;
        const j = s % (i + 1);
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
    }

    deterministicShuffle(wave0Bottom, 1);
    deterministicShuffle(wave0Top, 2);
    deterministicShuffle(wave1, 3);
    deterministicShuffle(wave2, 4);

    // Build Row 0 (5 clickable front buckets) with max 2 of any color (no free 3-merge!):
    //   - 2~3 bottom-edge Layer 1 buckets (distinct colors first, then up to 2 per color)
    //   - 1~2 exact Layer 2 top-relief buckets
    //   - 1 locked Wave 1 strategic decoy so player must read the tapestry!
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

    const w0B = [...wave0Bottom];
    const seen = new Set();

    for (let pass = 0; pass < 2 && frontRow.length < 3; pass++) {
      for (let i = 0; i < w0B.length && frontRow.length < 3; i++) {
        const sp = w0B[i];
        if (!sp || !canAdd(sp, 2)) continue;
        if (pass === 0 && seen.has(sp.color)) continue;
        addToFront(sp);
        seen.add(sp.color);
        w0B[i] = null;
      }
    }
    const w0BRest = w0B.filter(Boolean);

    // Add 1 exact Layer 2 relief bucket (respecting max 2 per color)
    if (frontRow.length < 4) {
      const p = pickFrom(wave0Top, 2);
      if (p) addToFront(p);
    }
    // Add 1 strategic locked Wave 1 decoy (respecting max 2 per color)
    if (frontRow.length < COLS) {
      const p = pickFrom(wave1, 2);
      if (p) addToFront(p);
    }
    // Fill any remaining front slots cleanly (max 2 per color first)
    while (frontRow.length < COLS) {
      const p = pickFrom(w0BRest, 2) || pickFrom(wave0Top, 2) || pickFrom(wave1, 2) || pickFrom(wave2, 2);
      if (!p) break;
      addToFront(p);
    }
    // Relax maxPer only if Row 0 still cannot be filled
    while (frontRow.length < COLS) {
      const p = w0BRest.shift() || wave0Top.shift() || wave1.shift() || wave2.shift();
      if (!p) break;
      addToFront(p);
    }

    deterministicShuffle(frontRow, 7);

    // Combine remaining waves smoothly: early (remaining bottom + top relief) -> mid (wave1) -> deep (wave2)
    const earlyRest = [...w0BRest, ...wave0Top];
    deterministicShuffle(earlyRest, 9);

    const midInterleaved = [];
    const maxMid = Math.max(earlyRest.length, wave1.length);
    for (let i = 0; i < maxMid; i++) {
      if (i < earlyRest.length) midInterleaved.push(earlyRest[i]);
      if (i < wave1.length) midInterleaved.push(wave1[i]);
    }

    const ordered = [...frontRow, ...midInterleaved, ...wave2];
    const columns = Array.from({ length: COLS }, () => []);
    ordered.forEach((sp, idx) => {
      columns[idx % COLS].push(sp);
    });
    return columns;
  }

  return {
    LIST: LEVELS,
    getById(id) {
      return LEVELS.find((l) => l.id === id) || LEVELS[0];
    },
    buildSpoolRack,
  };
})();
