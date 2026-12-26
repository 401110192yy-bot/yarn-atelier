/**
 * Ultra-Soft Hypnotic Atelier Audio Engine (Zero External Files · Pure Web Audio API)
 * 1. Dreamy Hypnotic Ambient BGM:
 *    - Slow breathing ~40 BPM warm low-passed velvet sine pads + sparse cushioned felt droplets
 *    - Zero harsh high harmonics or busy arpeggios — deeply calming, soft, and sleep-inducing
 * 2. Plush Cashmere Winding & Unraveling ASMR SFX:
 *    - Warm low-mid velvety wool-glide whisper ("柔软羊绒顺滑缠绕声") + gentle cozy bobbin warmth
 *    - Cushioned downy wool-brush puffs instead of sharp/stiff clicks
 * 3. Independent SFX & BGM toggles + auto-pause when backgrounded.
 */
window.SoundFX = (function () {
  let ctx = null;
  let masterGain = null;
  let sfxGain = null;
  let bgmGain = null;
  let echoIn = null;

  // Continuous plush wool-glide & cozy winding warmth nodes
  let rustleGain = null;
  let rustleFilter = null;
  let rustleSource = null;
  let bobbinOsc = null;
  let bobbinGain = null;

  let sfxEnabled = true;
  let bgmEnabled = true;
  let bgmTimer = null;
  let bgmStep = 0;
  let bgmStarted = false;

  let lastStitchPopMs = 0;
  let lastFinishMs = 0;
  let noiseBuffer = null;

  // ---- Audio Context & Velvet Studio Bus Setup ----
  function initGraph() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();

    masterGain = ctx.createGain();
    masterGain.gain.value = 0.88;
    masterGain.connect(ctx.destination);

    sfxGain = ctx.createGain();
    sfxGain.gain.value = sfxEnabled ? 0.92 : 0.0;
    sfxGain.connect(masterGain);

    bgmGain = ctx.createGain();
    bgmGain.gain.value = bgmEnabled ? 0.28 : 0.0;
    bgmGain.connect(masterGain);

    // Warm distant lullaby reverb/echo bus (heavily low-passed so nothing ever feels bright or busy)
    echoIn = ctx.createGain();
    echoIn.gain.value = 0.24;
    const delay = ctx.createDelay(1.2);
    delay.delayTime.value = 0.48;
    const echoFilter = ctx.createBiquadFilter();
    echoFilter.type = 'lowpass';
    echoFilter.frequency.value = 780;
    const echoFeedback = ctx.createGain();
    echoFeedback.gain.value = 0.26;

    echoIn.connect(delay);
    delay.connect(echoFilter);
    echoFilter.connect(echoFeedback);
    echoFeedback.connect(delay);
    echoFilter.connect(bgmGain);

    // Pre-generate 3 seconds of ultra-soft brown/pink velvet wool noise (no gritty white hiss!)
    const len = ctx.sampleRate * 3;
    noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const out = noiseBuffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.9982 * b0 + white * 0.022;
      b1 = 0.9910 * b1 + white * 0.026;
      b2 = 0.9680 * b2 + white * 0.032;
      b3 = 0.9100 * b3 + white * 0.024;
      out[i] = (b0 + b1 + b2 + b3) * 1.35;
    }

    // Continuous plush cashmere-glide rustle (warm, pillowy, low-mid velvet whisper)
    rustleSource = ctx.createBufferSource();
    rustleSource.buffer = noiseBuffer;
    rustleSource.loop = true;

    rustleFilter = ctx.createBiquadFilter();
    rustleFilter.type = 'bandpass';
    rustleFilter.frequency.value = 680;
    rustleFilter.Q.value = 0.78;

    const rustleWarmth = ctx.createBiquadFilter();
    rustleWarmth.type = 'lowpass';
    rustleWarmth.frequency.value = 1400;

    rustleGain = ctx.createGain();
    rustleGain.gain.value = 0.0001;

    rustleSource.connect(rustleFilter);
    rustleFilter.connect(rustleWarmth);
    rustleWarmth.connect(rustleGain);
    rustleGain.connect(sfxGain);
    rustleSource.start();

    // Subtle warm spinning wool-bobbin hum (adds tactile pillowy softness when winding into bucket)
    bobbinOsc = ctx.createOscillator();
    bobbinOsc.type = 'sine';
    bobbinOsc.frequency.value = 174.61; // cozy F3 warmth matching BGM key
    const bobbinLp = ctx.createBiquadFilter();
    bobbinLp.type = 'lowpass';
    bobbinLp.frequency.value = 340;
    bobbinGain = ctx.createGain();
    bobbinGain.gain.value = 0.0001;
    bobbinOsc.connect(bobbinLp);
    bobbinLp.connect(bobbinGain);
    bobbinGain.connect(sfxGain);
    bobbinOsc.start();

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

  // ---- Unlock & Auto-Start BGM on First User Gesture (iOS/Android Friendly) ----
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
        if (rustleGain) rustleGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
        if (bobbinGain) bobbinGain.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.06);
        ctx.suspend().catch(() => {});
      } else {
        ctx.resume().catch(() => {});
      }
    });
  }

  // ---- Dreamy Hypnotic Lullaby BGM (Ultra-Slow Warm Low-Register Fmaj9 Spa Progression) ----
  // 8 serene bars, 4 slow beats per bar (~760ms per beat = ~3.04s per bar!)
  const CHORDS = [
    // Bar 1: Fmaj9 (warm chest register)
    { bass: 87.31,  pad: [174.61, 220.0, 261.63], mel: [329.63, null, null, 293.66] },
    // Bar 2: Dm9
    { bass: 73.42,  pad: [146.83, 220.0, 261.63], mel: [null, null, 261.63, null] },
    // Bar 3: Bbmaj7
    { bass: 116.54, pad: [174.61, 220.0, 293.66], mel: [349.23, null, null, 329.63] },
    // Bar 4: C6sus4 (gentle dreamy breath)
    { bass: 130.81, pad: [174.61, 196.0, 293.66], mel: [null, null, 293.66, null] },
    // Bar 5: Am7
    { bass: 110.0,  pad: [164.81, 196.0, 261.63], mel: [329.63, null, null, 261.63] },
    // Bar 6: Dm7
    { bass: 73.42,  pad: [174.61, 220.0, 261.63], mel: [null, null, 220.0, null] },
    // Bar 7: Gm9
    { bass: 98.0,   pad: [174.61, 220.0, 293.66], mel: [293.66, null, null, 329.63] },
    // Bar 8: C9sus4 -> dissolves seamlessly into Fmaj9
    { bass: 130.81, pad: [174.61, 196.0, 261.63], mel: [null, null, 261.63, null] },
  ];

  function playSoftPad(freq, dur, vol, attack, lpFreq, sendEcho) {
    if (!ctx || !bgmEnabled || document.hidden) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filt = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(lpFreq, now);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(filt);
    filt.connect(g);
    g.connect(bgmGain);
    if (sendEcho && echoIn) g.connect(echoIn);

    osc.start(now);
    osc.stop(now + dur + 0.08);
  }

  function tickBGM() {
    if (!ctx || !bgmEnabled || ctx.state !== 'running' || document.hidden) return;
    const barIdx = Math.floor(bgmStep / 4) % CHORDS.length;
    const beat = bgmStep % 4;
    const bar = CHORDS[barIdx];

    // Beat 0: slow breathing velvet drone pad (0.65s silky fade-in, 4.4s dreamy decay)
    if (beat === 0) {
      playSoftPad(bar.bass, 4.5, 0.12, 0.65, 280, false);
      bar.pad.forEach((f, idx) => {
        setTimeout(() => {
          playSoftPad(f, 4.2, 0.052, 0.55, 520, true);
        }, idx * 140);
      });
    }

    // Sparse cushioned felt-piano lullaby droplet (pure warm sine, zero high sparkle!)
    const melFreq = bar.mel[beat];
    if (melFreq) {
      playSoftPad(melFreq, 2.3, 0.056, 0.085, 880, true);
    }

    bgmStep = (bgmStep + 1) % (CHORDS.length * 4);
  }

  function startBGM() {
    if (bgmStarted) return;
    bgmStarted = true;
    tickBGM();
    bgmTimer = setInterval(tickBGM, 760); // ultra-calm hypnotic lullaby breathing pulse!
  }

  // ---- Cushioned Velvet SFX Helpers ----
  function playSoftTone(freq, duration, type, gainVal, delay = 0, slideTo = null, lpFreq = 1600, attack = 0.018) {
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
    gain.gain.linearRampToValueAtTime(gainVal, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + duration + 0.04);
  }

  function playVelvetBrush(centerFreq, dur, vol) {
    if (!sfxEnabled || !noiseBuffer) return;
    const ac = ensureCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer;
    const offset = Math.random() * 2.2;

    const bp = ac.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(centerFreq, now);
    bp.Q.value = 0.9;

    const lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1450, now);

    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now);
    // Cushioned 16ms soft brush swell -> zero stiff click!
    g.gain.linearRampToValueAtTime(vol, now + 0.016);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(lp);
    lp.connect(g);
    g.connect(sfxGain);
    src.start(now, offset, dur + 0.03);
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
        sfxGain.gain.setTargetAtTime(sfxEnabled ? 0.92 : 0.0, ac.currentTime, 0.06);
      }
      return sfxEnabled;
    },
    toggleBgm() {
      bgmEnabled = !bgmEnabled;
      const ac = ensureCtx();
      if (ac && bgmGain) {
        bgmGain.gain.setTargetAtTime(bgmEnabled ? 0.28 : 0.0, ac.currentTime, 0.14);
      }
      if (bgmEnabled && !bgmStarted) {
        startBGM();
      }
      return bgmEnabled;
    },
    isMuted() {
      return !sfxEnabled;
    },
    toggleMute() {
      return !this.toggleSfx();
    },

    /**
     * Smoothly drive the plush velvety wool-winding whisper ("柔软羊绒缠绕沙沙声")
     */
    setUnravelActivity(activeThreadCount) {
      if (!ctx || !rustleGain || !rustleFilter) return;
      const now = ctx.currentTime;
      if (!sfxEnabled || activeThreadCount <= 0) {
        rustleGain.gain.setTargetAtTime(0.0001, now, 0.12);
        if (bobbinGain) bobbinGain.gain.setTargetAtTime(0.0001, now, 0.12);
        return;
      }
      const intensity = Math.min(1, 0.36 + activeThreadCount * 0.20);
      rustleGain.gain.setTargetAtTime(0.065 * intensity, now, 0.10);
      // Gentle slow organic cashmere sway (low-mid warm velvet band)
      const sway = 650 + Math.sin(now * 4.2) * 115 + activeThreadCount * 42;
      rustleFilter.frequency.setTargetAtTime(sway, now, 0.11);

      if (bobbinGain && bobbinOsc) {
        bobbinGain.gain.setTargetAtTime(0.015 * intensity, now, 0.14);
        bobbinOsc.frequency.setTargetAtTime(174.61 + Math.sin(now * 2.8) * 6, now, 0.12);
      }
    },

    // Downy, cushioned wool-winding micro-brush (soft & plush, zero stiff clicking!)
    yarnStitchPop(combo = 1) {
      if (!sfxEnabled) return;
      const ac = ensureCtx();
      if (!ac) return;
      const nowMs = performance.now();
      if (nowMs - lastStitchPopMs < 128) return;
      lastStitchPopMs = nowMs;

      // 1. Pillowy cashmere fiber brush glide
      playVelvetBrush(780 + Math.random() * 240, 0.068, 0.052);

      // 2. Whisper-soft muted felt-marimba warm droplet (F-major pentatonic)
      const scale = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 523.25];
      const idx = Math.min(scale.length - 1, Math.floor((combo % 42) / 6));
      const freq = scale[idx] * (0.99 + Math.random() * 0.02);
      playSoftTone(freq, 0.11, 'sine', 0.024, 0, freq * 1.04, 920, 0.022);
    },

    // Soft velvety wool tuck when a continuous strand finishes winding into the bucket
    strandFinish() {
      if (!sfxEnabled) return;
      const nowMs = performance.now();
      if (nowMs - lastFinishMs < 150) return;
      lastFinishMs = nowMs;
      playVelvetBrush(920, 0.085, 0.048);
      playSoftTone(392.0, 0.14, 'sine', 0.028, 0, 523.25, 1100, 0.024);
    },

    yarnTick(combo = 1) {
      this.yarnStitchPop(combo);
    },

    // Soft rounded wooden bucket tap
    spoolPick() {
      playSoftTone(280, 0.10, 'sine', 0.10, 0, 410, 1100, 0.012);
      playSoftTone(523.25, 0.08, 'sine', 0.036, 0.018, 620, 1400, 0.016);
    },

    // Gentle cushioned low thud (belt full)
    bump() {
      playSoftTone(150, 0.15, 'sine', 0.10, 0, 108, 480, 0.016);
    },

    // 3-in-1 Golden Master Basket Merge! Warm dreamy harp bloom
    merge() {
      const notes = [349.23, 440.0, 523.25, 659.25];
      notes.forEach((n, i) => {
        playSoftTone(n, 0.42, 'sine', 0.085, i * 0.07, null, 1500, 0.026);
      });
    },

    // Yarn bucket completely full & softly tucked away
    spoolDone() {
      playSoftTone(440.0, 0.18, 'sine', 0.062, 0, null, 1400, 0.022);
      playSoftTone(659.25, 0.28, 'sine', 0.068, 0.075, null, 1600, 0.025);
    },

    layerReveal() {
      playSoftTone(349.23, 0.28, 'sine', 0.065, 0, null, 1300, 0.025);
      playSoftTone(440.0, 0.30, 'sine', 0.065, 0.09, null, 1400, 0.025);
      playSoftTone(523.25, 0.38, 'sine', 0.072, 0.18, null, 1500, 0.028);
    },

    powerup() {
      playSoftTone(392.0, 0.16, 'sine', 0.075, 0, 523.25, 1400, 0.018);
      playSoftTone(587.33, 0.24, 'sine', 0.072, 0.08, 698.46, 1500, 0.022);
    },

    // Gentle warm music-box victory chime
    victory() {
      const melody = [349.23, 440.0, 523.25, 587.33, 659.25, 783.99];
      melody.forEach((n, i) => {
        playSoftTone(n, 0.52, 'sine', 0.082, i * 0.11, null, 1700, 0.028);
      });
    },
  };
})();
