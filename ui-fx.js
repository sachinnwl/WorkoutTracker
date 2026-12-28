(() => {
  if (window.WorkoutFX) return;

  const STORAGE_KEY = 'workout_tracker_fx_v1';
  const prefersReduced = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const state = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      return {
        sound: saved.sound !== false,
        haptics: saved.haptics !== false,
        bursts: saved.bursts !== false,
      };
    } catch {
      return { sound: true, haptics: true, bursts: true };
    }
  })();

  let audioCtx = null;
  let unlocked = false;

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {}
  }

  function unlockAudio() {
    if (unlocked && audioCtx) return;
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!audioCtx) audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    unlocked = true;
  }

  function playTone(freq, duration = 0.09, type = 'sine', gainPeak = 0.08, delay = 0) {
    if (!state.sound || prefersReduced()) return;
    unlockAudio();
    if (!audioCtx) return;

    const now = audioCtx.currentTime + delay;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  function vibrate(style = 'light') {
    if (!state.haptics || prefersReduced()) return;
    try {
      const haptics = window.Capacitor?.Plugins?.Haptics;
      if (haptics?.impact) {
        const map = { light: 'LIGHT', medium: 'MEDIUM', heavy: 'HEAVY' };
        haptics.impact({ style: map[style] || 'LIGHT' }).catch(() => {});
        return;
      }
    } catch {}
    if (navigator.vibrate) {
      const ms = style === 'heavy' ? [25, 30, 45] : style === 'medium' ? 22 : 10;
      try { navigator.vibrate(ms); } catch {}
    }
  }

  function burst(originEl, count = 26) {
    if (!state.bursts || prefersReduced()) return;

    const rect = originEl?.getBoundingClientRect?.();
    const cx = rect && rect.width ? rect.left + rect.width / 2 : window.innerWidth / 2;
    const cy = rect && rect.height ? rect.top + rect.height / 2 : window.innerHeight * 0.35;

    const canvas = document.createElement('canvas');
    canvas.className = 'fx-burst-canvas';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      canvas.remove();
      return;
    }

    const palette = ['#38bdf8', '#22c55e', '#f59e0b', '#e2e8f0'];
    const particles = Array.from({ length: count }, (_, i) => {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4;
      const speed = 2.4 + Math.random() * 5.2;
      return {
        x: cx,
        y: cy,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 1.6,
        size: 2.5 + Math.random() * 3.5,
        alpha: 1,
        decay: 0.024 + Math.random() * 0.018,
        color: palette[i % palette.length],
      };
    });

    let rafId = 0;
    const tick = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = 0;

      for (const p of particles) {
        if (p.alpha <= 0) continue;
        alive++;
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.18;
        p.vx *= 0.985;
        p.alpha -= p.decay;

        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (alive > 0) {
        rafId = requestAnimationFrame(tick);
      } else {
        cancelAnimationFrame(rafId);
        canvas.remove();
      }
    };

    rafId = requestAnimationFrame(tick);
    setTimeout(() => {
      cancelAnimationFrame(rafId);
      if (canvas.isConnected) canvas.remove();
    }, 1600);
  }

  const FX = {
    setLogged(el) {
      vibrate('light');
      playTone(520, 0.06, 'triangle', 0.06);
      if (el?.animate && !prefersReduced()) {
        el.animate(
          [
            { transform: 'scale(1)' },
            { transform: 'scale(0.97)' },
            { transform: 'scale(1)' },
          ],
          { duration: 180, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
        );
      }
    },
    timerTick(final = false) {
      if (final) {
        vibrate('medium');
        playTone(660, 0.12, 'sine', 0.09, 0);
        playTone(880, 0.18, 'sine', 0.09, 0.11);
      } else {
        playTone(740, 0.04, 'sine', 0.035);
      }
    },
    prHit(el) {
      vibrate('heavy');
      playTone(587.33, 0.12, 'triangle', 0.09, 0);
      playTone(783.99, 0.14, 'triangle', 0.09, 0.09);
      playTone(1046.5, 0.28, 'sine', 0.1, 0.19);
      burst(el, 32);
    },
    questClaimed(el) {
      vibrate('medium');
      playTone(523.25, 0.1, 'sine', 0.07, 0);
      playTone(659.25, 0.16, 'sine', 0.07, 0.08);
      burst(el, 18);
    },
    configure(next = {}) {
      Object.assign(state, next);
      saveState();
    },
    getConfig() {
      return { ...state };
    },
  };

  window.WorkoutFX = FX;

  document.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });

  window.addEventListener('workout:set-logged', (e) => FX.setLogged(e.detail?.target));
  window.addEventListener('workout:timer-tick', (e) => FX.timerTick(Boolean(e.detail?.done)));
  window.addEventListener('workout:pr', (e) => FX.prHit(e.detail?.target));
  window.addEventListener('workout:quest-claimed', (e) => FX.questClaimed(e.detail?.target));

  // Light, non-destructive delegated feedback for quest claim & PR badges
  document.addEventListener('click', (e) => {
    const target = e.target && e.target.closest ? e.target.closest('[data-arq], .quest-chest.unlocked') : null;
    if (target) {
      FX.questClaimed(target);
    }
  }, { passive: true });

  const origNotifyPr = window.notifyPR || window.onNewPR;
  if (typeof origNotifyPr === 'function' && !origNotifyPr.__fxWrapped) {
    const wrapped = function (...args) {
      FX.prHit(document.activeElement);
      return origNotifyPr.apply(this, args);
    };
    wrapped.__fxWrapped = true;
    window.notifyPR = wrapped;
  }
})();
