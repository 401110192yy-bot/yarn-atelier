/**
 * Cozy Web Audio Synthesizer
 * Wooden spool clicks, soft yarn-unravel ticks, 3-in-1 harp merge chimes, and victory fanfare.
 */
window.SoundFX = (function () {
  let ctx = null;
  let muted = false;
  let lastTickTime = 0;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  // Unlock iOS Safari / mobile WebAudio on first user gesture
  function unlockOnGesture() {
    ensureCtx();
    window.removeEventListener('touchstart', unlockOnGesture);
    window.removeEventListener('pointerdown', unlockOnGesture);
  }
  if (typeof window !== 'undefined') {
    window.addEventListener('touchstart', unlockOnGesture, { passive: true });
    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
  }

  function playTone(freq, duration, type, gainVal, delay = 0, slideTo = null) {
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    isMuted() {
      return muted;
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    // Soft wooden spool pick-up "tok"
    spoolPick() {
      playTone(340, 0.075, 'triangle', 0.14, 0, 520);
      playTone(680, 0.045, 'sine', 0.06, 0.015, 860);
    },
    // Soft error thud (belt full)
    bump() {
      playTone(170, 0.12, 'sine', 0.12, 0, 120);
    },
    // Delicate yarn-unraveling tick (throttled, gentle pentatonic rise with combo)
    yarnTick(combo = 1) {
      const ac = ensureCtx();
      if (!ac) return;
      const nowMs = performance.now();
      if (nowMs - lastTickTime < 55) return;
      lastTickTime = nowMs;

      const scale = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5];
      const idx = Math.min(scale.length - 1, Math.floor((combo % 36) / 6));
      const freq = scale[idx] * (0.98 + Math.random() * 0.04);
      playTone(freq, 0.045, 'sine', 0.032, 0, freq * 1.08);
    },
    // 3-in-1 Mega Yarn Ball Merge! Warm cozy harp arpeggio
    merge() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        playTone(n, 0.24, 'triangle', 0.11, i * 0.052);
        playTone(n * 2, 0.14, 'sine', 0.04, i * 0.052 + 0.01);
      });
    },
    // Spool finished & cleared off belt
    spoolDone() {
      playTone(659.25, 0.11, 'sine', 0.08, 0);
      playTone(987.77, 0.18, 'triangle', 0.09, 0.05);
    },
    // Layer 0 hidden embroidery revealed!
    layerReveal() {
      playTone(440, 0.18, 'sine', 0.08, 0);
      playTone(554.37, 0.18, 'sine', 0.08, 0.07);
      playTone(659.25, 0.25, 'triangle', 0.09, 0.14);
    },
    // Power-up activation
    powerup() {
      playTone(493.88, 0.1, 'triangle', 0.1, 0, 739.99);
      playTone(739.99, 0.16, 'sine', 0.09, 0.07, 987.77);
    },
    // Level victory music-box chime
    victory() {
      const melody = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
      melody.forEach((n, i) => {
        playTone(n, 0.34, 'triangle', 0.11, i * 0.095);
        playTone(n * 1.5, 0.18, 'sine', 0.035, i * 0.095 + 0.02);
      });
    },
  };
})();
