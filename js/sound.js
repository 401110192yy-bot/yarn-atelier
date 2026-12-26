/**
 * Cozy Atelier Audio Engine (Zero External Files · Pure Web Audio API)
 * 1. Continuous ASMR Yarn-Unraveling Layer:
 *    - Warm bandpass-filtered wool-friction rustle ("沙沙抽丝声") modulated smoothly by active threads
 *    - Tactile knitted stitch micro-pops ("一针一针解开声") with organic wood/wool warmth
 *    - Soft upward wool-release "fwip" when a strand finishes
 * 2. Procedural Cozy Studio BGM:
 *    - 8-bar warm Fmaj7/Dm9 acoustic felt-piano + kalimba music-box melody + soft echo reverb
 *    - Auto-starts on first tap/click, pauses automatically when tab/phone is backgrounded
 * 3. Independent SFX & BGM toggles!
 */
window.SoundFX = (function () {
  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let bgmGain = null;
  let echoIn = null;

  // Continuous ASMR wool friction nodes
  let rustleGain = null;
  let rustleFilter = null;
  let rustleSource = null;

  let sfxEnabled = true;
  let bgmEnabled = true;
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmStarted = false;

  let lastStitchPopMs = 0;
  let lastFinishMs = 0;
  let noiseBuffer = null;

  // ---- Audio Context & Cozy Studio Bus Setup ----
  function initGraph() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.92;
    masterGain.connect(ctx.destination);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = sfxEnabled ? 1.0 : 0.0;
    sfxGain.connect(masterGain);

    bgmGain = ctx.createGain();
    bgmGain.gain.value = bgmEnabled ? 0.42 : 0.0;
    bgmGain.connect(masterGain);

    // Subtle warm studio echo bus for BGM & chimes
    echoIn = ctx.createGain();
    echoIn.gain.value = 0.28;
    const delay = ctx.createDelay(1.0);
    delay.delayTime.value = 0.34;
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.value = 1450;
    const echoFeedback = ctx.createGain();
    echoFeedback.gain.value = 0.32;

    echoIn.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(echoFeedback);
    echoFeedback.connect(delay);
    echoFilter.connect(bgmGain);

    // Pre-generate 2 seconds of soft pink-ish wool noise for realistic yarn rustle & stitch snaps
    const len = ctx.sampleRate * 2;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const out = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      out[i] = (b0 + b1 + b2 + white * 0.12) * 1.45;
    }

    // Continuous wool-unraveling rustle channel (silent until activeThreads > 0)
    rustleSource = ctx.createBufferSource();
    rustleSource.buffer = noiseBuffer;
    rustleSource.loop = true;

    rustleFilter = ctx.createBiquadFilter();
    rustleFilter.type = 'bandpass';
    rustleFilter.frequency.value = 1350;
    rustleFilter.Q.value = 1.65;

    const rustleWarmth = ctx.createBiquadFilter();
    rustleWarmth.type = 'lowpass';
    rustleWarmth.frequency.value = 3200;

    rustleGain = ctx.createGain();
    rustleGain.gain.value = 0.0001;

    rustleSource.connect(rustleFilter);
    rustleFilter.connect(rustleWarmth);
    rustleWarmth.connect(rustleGain);
    rustleGain.connect(sfxGain);
    rustleSource.start();

    return ctx;
  }

  function ensureCtx() {
    const ac = initGraph();
    if (!ac) return null;
    if (ac.state === 'suspended') {
      ac.resume().catch(() => {});
    }
    return ac;
  }

  // ---- Unlock & Auto-Start BGM on First User Gesture (iOS/Android Safari Friendly!) ----
  function onFirstGesture() {
    const ac = ensureCtx();
    if (ac && bgmEnabled && !bgmStarted) {
      startBGM();
    }
    window.removeEventListener('touchstart', onFirstGesture);
    window.removeEventListener('pointerdown', onFirstGesture);
    window.removeEventListener('keydown', onFirstGesture);
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('touchstart', onFirstGesture, { passive: true });
    window.addEventListener('pointerdown', onFirstGesture, { passive: true });
    window.addEventListener('keydown', onFirstGesture, { passive: true });

    document.addEventListener('visibilitychange', () => {
      if (!ctx) return;
      if (document.hidden) {
        if (rustleGain) rustleGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.05);
        ctx.suspend().catch(() => {});
      } else {
        ctx.resume().catch(() => {});
      }
    });
  }

  // ---- Cozy Atelier Procedural BGM (8-Bar Warm F-Major Felt-Piano & Kalimba) ----
  // Frequencies (Hz): gentle cozy craft-shop progression
  const CHORDS = [
    // Bar 1: Fmaj7 (F3, A3, C4, E4)
    { bass: 174.61, pad: [220.0, 261.63, 329.63], mel: [523.25, null, 659.25, 587.33, 523.25, null, 440.0, null] },
    // Bar 2: Dm9 (D3, A3, C4, E4)
    { bass: 146.83, pad: [220.0, 261.63, 329.63], mel: [440.0, null, 523.25, null, 587.33, 523.25, 440.0, null] },
    // Bar 3: Bbmaj7 (Bb2, F3, A3, D4)
    { bass: 116.54, pad: [174.61, 220.0, 293.66], mel: [349.23, null, 440.0, 523.25, 587.33, null, 523.25, null] },
    // Bar 4: C6/9 (C3, G3, A3, D4)
    { bass: 130.81, pad: [196.0, 220.0, 293.66], mel: [587.33, null, 523.25, 440.0, 392.0, null, null, null] },
    // Bar 5: Am7 (A2, E3, G3, C4)
    { bass: 110.0,  pad: [164.81, 196.0, 261.63], mel: [659.25, null, 587.33, 523.25, 440.0, null, 523.25, null] },
    // Bar 6: Dm7 (D3, F3, A3, C4)
    { bass: 146.83, pad: [174.61, 220.0, 261.63], mel: [587.33, null, 523.25, null, 440.0, 392.0, 349.23, null] },
    // Bar 7: Gm9 (G2, F3, A3, D4)
    { bass: 98.0,   pad: [174.61, 220.0, 293.66], mel: [392.0, null, 440.0, 523.25, 587.33, null, 659.25, null] },
    // Bar 8: C9sus4 (C3, F3, G3, D4) -> resolves sweetly back to Fmaj7
    { bass: 130.81, pad: [174.61, 196.0, 293.66], mel: [523.25, null, 440.0, null, 392.0, null, 440.0, null] },
  ];

  function playBgmNote(freq, dur, vol, wave, lpFreq, sendEcho) {
    if (!ctx || !bgmEnabled || document.hidden) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(lpFreq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.035);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filt);
    filt.connect(g);
    g.connect(bgmGain);
    if (sendEcho && echoIn) g.connect(echoIn);

    osc.start(now);
    osc.stop(now + dur + 0.05);
  }

  function tickBGM() {
    if (!ctx || !bgmEnabled || ctx.state !== 'running' || document.hidden) return;
    const barIdx = Math.floor(bgmStep / 8) % CHORDS.length;
    const beat = bgmStep % 8;
    const bar = CHORDS[barIdx];

    // Beat 0: warm mellow bass + soft felt-piano chord bloom
    if (beat === 0) {
      playBgmNote(bar.bass, 2.7, 0.14, 'sine', 420, false);
      bar.pad.forEach((f, idx) => {
        setTimeout(() => {
          playBgmNote(f, 2.3, 0.065, 'triangle', 920, true);
        }, idx * 55);
      });
    }
    // Beat 4: subtle mid-bar warm accompaniment chord touch
    if (beat === 4) {
      playBgmNote(bar.pad[1], 1.5, 0.045, 'sine', 850, false);
      playBgmNote(bar.pad[2], 1.5, 0.04, 'triangle', 900, true);
    }

    // Delicate kalimba / music-box melody note
    const melFreq = bar.mel[beat];
    if (melFreq) {
      const vel = 0.068 + (beat === 0 || beat === 4 ? 0.015 : 0);
      playBgmNote(melFreq, 0.95, vel, 'sine', 2200, true);
      // Whisper-soft octave harmonic sparkle for music-box feel
      playBgmNote(melFreq * 2, 0.32, vel * 0.16, 'sine', 2600, false);
    }

    bgmStep = (bgmStep + 1) % (CHORDS.length * 8);
  }

  function startBGM() {
    if (bgmStarted) return;
    bgmStarted = true;
    tickBGM();
    bgmTimer = setInterval(tickBGM, 360); // ~83 BPM gentle cozy eighth-notes
  }

  // ---- SFX Helpers ----
  function playSfxTone(freq, duration, type, gainVal, delay = 0, slideTo = null, lpFreq = 3600) {
    if (!sfxEnabled) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const filt = ac.createBiquadFilter();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) {
      osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    }
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(lpFreq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainVal, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function playFiberSnap(centerFreq, dur, vol) {
    if (!sfxEnabled || !noiseBuffer) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const offset = Math.random() * 1.6;

    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(centerFreq, now);
    bp.Q.value = 2.4;

    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(g);
    g.connect(sfxGain);
    src.start(now, offset, dur + 0.02);
  }

  return {
    isSfxEnabled() {
      return sfxEnabled;
    },
    isBgmEnabled() {
      return bgmEnabled;
    },
    toggleSfx() {
      sfxEnabled = !sfxEnabled;
      const ac = ensureCtx();
      if (ac && sfxGain) {
        sfxGain.gain.setTargetAtTime(sfxEnabled ? 1.0 : 0.0, ac.currentTime, 0.04);
      }
      return sfxEnabled;
    },
    toggleBgm() {
      bgmEnabled = !bgmEnabled;
      const ac = ensureCtx();
      if (ac && bgmGain) {
        bgmGain.gain.setTargetAtTime(bgmEnabled ? 0.42 : 0.0, ac.currentTime, 0.08);
      }
      if (bgmEnabled && !bgmStarted) {
        startBGM();
      }
      return bgmEnabled;
    },
    // Backwards-compatible alias
    isMuted() {
      return !sfxEnabled;
    },
    toggleMute() {
      return !this.toggleSfx();
    },

    /**
     * Smoothly drive the continuous ASMR wool-friction rustle ("拆毛线沙沙声")
     * Call once per frame with number of actively pulling yarn threads!
     */
    setUnravelActivity(activeThreadCount) {
      if (!ctx || !rustleGain || !rustleFilter) return;
      const now = ctx.currentTime;
      if (!sfxEnabled || activeThreadCount <= 0) {
        rustleGain.gain.setTargetAtTime(0.0001, now, 0.06);
        return;
      }
      const intensity = Math.min(1, 0.35 + activeThreadCount * 0.22);
      rustleGain.gain.setTargetAtTime(0.11 * intensity, now, 0.05);
      // Gently sway filter frequency for organic woven wool texture
      const sway = 1280 + Math.sin(now * 9.5) * 260 + activeThreadCount * 110;
      rustleFilter.frequency.setTargetAtTime(sway, now, 0.07);
    },

    // Tactile knitted stitch-by-stitch unpicking micro-pop ("哒哒解线针脚感")
    yarnStitchPop(combo = 1) {
      if (!sfxEnabled) return;
      const ac = ensureCtx();
      if (!ac) return;
      const nowMs = performance.now();
      if (nowMs - lastStitchPopMs < 72) return;
      lastStitchPopMs = nowMs;

      // 1. Subtle dry wool-fiber tug snap (the real "unpicking yarn" ASMR bite!)
      playFiberSnap(2100 + Math.random() * 700, 0.028, 0.14);

      // 2. Soft muted wooden-kalimba micro-pop climbing a cozy F-major pentatonic scale
      const scale = [349.23, 392.0, 440.0, 523.25, 587.33, 698.46, 783.99, 880.0];
      const idx = Math.min(scale.length - 1, Math.floor((combo % 48) / 6));
      const freq = scale[idx] * (0.985 + Math.random() * 0.03);
      playSfxTone(freq, 0.055, 'triangle', 0.042, 0, freq * 1.09, 1900);
    },

    // Soft wool-release "fwip" when a single yarn strand finishes unraveling
    strandFinish() {
      if (!sfxEnabled) return;
      const nowMs = performance.now();
      if (nowMs - lastFinishMs < 110) return;
      lastFinishMs = nowMs;
      playFiberSnap(2600, 0.048, 0.12);
      playSfxTone(520, 0.065, 'sine', 0.032, 0, 740, 2200);
    },

    // Backwards-compatible alias
    yarnTick(combo = 1) {
      this.yarnStitchPop(combo);
    },

    // Warm walnut wooden bucket pick-up "tok"
    spoolPick() {
      playSfxTone(310, 0.08, 'triangle', 0.16, 0, 480, 1800);
      playSfxTone(620, 0.048, 'sine', 0.065, 0.015, 790, 2400);
    },

    // Soft damped wooden thud (belt full)
    bump() {
      playSfxTone(165, 0.13, 'sine', 0.14, 0, 115, 700);
    },

    // 3-in-1 Golden Master Basket Merge! Warm cozy harp arpeggio
    merge() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => {
        playSfxTone(n, 0.28, 'triangle', 0.12, i * 0.055, null, 2800);
        playSfxTone(n * 2, 0.16, 'sine', 0.045, i * 0.055 + 0.01, null, 3400);
      });
    },

    // Yarn bucket completely full & cleared off belt
    spoolDone() {
      playSfxTone(659.25, 0.12, 'sine', 0.09, 0, null, 2800);
      playSfxTone(987.77, 0.22, 'triangle', 0.1, 0.055, null, 3000);
    },

    // Hidden Layer 0 embroidery revealed!
    layerReveal() {
      playSfxTone(440, 0.22, 'sine', 0.09, 0, null, 2400);
      playSfxTone(554.37, 0.22, 'sine', 0.09, 0.075, null, 2600);
      playSfxTone(659.25, 0.3, 'triangle', 0.1, 0.15, null, 2800);
    },

    // Power-up activation
    powerup() {
      playSfxTone(493.88, 0.11, 'triangle', 0.11, 0, 739.99, 2400);
      playSfxTone(739.99, 0.18, 'sine', 0.1, 0.07, 987.77, 2800);
    },

    // Victory music-box fanfare (F major!)
    victory() {
      const melody = [523.25, 587.33, 659.25, 698.46, 880.0, 1046.5];
      melody.forEach((n, i) => {
        playSfxTone(n, 0.38, 'triangle', 0.12, i * 0.095, null, 3000);
        playSfxTone(n * 2, 0.2, 'sine', 0.038, i * 0.095 + 0.02, null, 3400);
      });
    },
  };
})();
