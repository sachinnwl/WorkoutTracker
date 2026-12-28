/**
 * rpg-engine.js v1.1 (for v8.1-FIX)
 * Offline-first Solo Leveling-inspired RPG layer for Workout Tracker + Fuel Tracker.
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'wt_rpg_v2';
  var RANK_TIERS = [
    { id: 'E',   label: 'E-Rank',   color: '#94a3b8', minRatio: 0.0,  minLvl: 1  },
    { id: 'D',   label: 'D-Rank',   color: '#38bdf8', minRatio: 0.65, minLvl: 3  },
    { id: 'C',   label: 'C-Rank',   color: '#2dd4bf', minRatio: 0.85, minLvl: 6  },
    { id: 'B',   label: 'B-Rank',   color: '#10b981', minRatio: 1.05, minLvl: 10 },
    { id: 'A',   label: 'A-Rank',   color: '#a78bfa', minRatio: 1.30, minLvl: 15 },
    { id: 'S',   label: 'S-Rank',   color: '#f59e0b', minRatio: 1.60, minLvl: 22 },
    { id: 'SS',  label: 'SS-Rank',  color: '#fb7185', minRatio: 1.95, minLvl: 30 },
    { id: 'SSS', label: 'SSS-Rank', color: '#f43f5e', minRatio: 2.30, minLvl: 40 }
  ];

  var ACHIEVEMENTS = [
    { id: 'first_quest', name: 'Awakened',        desc: 'Complete all 4 Daily Quests',      icon: 'zap'    },
    { id: 'first_s',     name: 'S-Rank Breaker',  desc: 'Reach S-Rank on any lift',         icon: 'trophy' },
    { id: 'streak_7',    name: 'Iron Discipline', desc: 'Hit a 7-day challenge streak',     icon: 'flame'  },
    { id: 'streak_30',   name: 'Monarch Will',    desc: 'Finish the 30-Day Challenge',      icon: 'crown'  },
    { id: 'lvl_10',      name: 'Level 10 Hunter', desc: 'Reach overall RPG Level 10',       icon: 'star'   },
    { id: 'fuel_master', name: 'Fuel Architect',  desc: 'Log 10 Fuel Tracker XP events',    icon: 'bolt'   }
  ];

  var DEFAULT_QUESTS = [
    { id: 'workout',   title: 'Morning Training',   sub: 'Complete today’s gym / home session', xp: 80, auto: true },
    { id: 'protein',   title: 'Fuel Target',        sub: 'Log protein-rich meals in Fuel',     xp: 40, auto: true },
    { id: 'hydration', title: 'Hydration Protocol', sub: 'Log water / fluids in Fuel Tracker', xp: 20, auto: true },
    { id: 'cardio',    title: 'Evening Walk',       sub: '3–4 km walk (7k–10k steps)',           xp: 40, auto: false }
  ];

  function todayKey() {
    var d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function mountRoot() {
    return document.getElementById('wtAppRoot') || document.body;
  }

  function defaultState() {
    return {
      rpgMode: true,
      sfxEnabled: true,
      travelMode: false,
      bodyweightKg: 78,
      xp: 0,
      level: 1,
      totalXpEarned: 0,
      fuelEvents: 0,
      liftRanks: {},
      daily: {},
      challengeDays: [],
      unlocked: []
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      var p = JSON.parse(raw);
      return Object.assign(defaultState(), p, {
        liftRanks: p.liftRanks || {},
        daily: p.daily || {},
        challengeDays: Array.isArray(p.challengeDays) ? p.challengeDays : [],
        unlocked: Array.isArray(p.unlocked) ? p.unlocked : []
      });
    } catch (e) {
      return defaultState();
    }
  }

  function saveState() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  var state = loadState();
  var hooks = {};
  var questContainer = null;
  var questsExpanded = false;
  var challengeContainer = null;
  var audioCtx = null;

  function xpNeededForLevel(lvl) {
    return 200 + (lvl * 100);
  }

  function getOverallRank(lvl) {
    var r = RANK_TIERS[0];
    for (var i = 0; i < RANK_TIERS.length; i++) {
      if (lvl >= RANK_TIERS[i].minLvl) r = RANK_TIERS[i];
    }
    return r;
  }

  function ensureDaily(k) {
    var dk = k || todayKey();
    if (!state.daily[dk]) {
      state.daily[dk] = { workout: false, protein: false, hydration: false, cardio: false, bonusClaimed: false, claimed: {} };
    }
    if (!state.daily[dk].claimed) state.daily[dk].claimed = {};
    return state.daily[dk];
  }

  function unlockAudio() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      try { audioCtx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) {}
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      try { audioCtx.resume(); } catch (e) {}
    }
  }

  function tone(freq, start, dur, type, vol, endFreq) {
    if (!audioCtx) return;
    var osc = audioCtx.createOscillator();
    var gain = audioCtx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, start + dur);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(vol || 0.08, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(start);
    osc.stop(start + dur + 0.02);
  }

  var SFX = {
    play: function (kind) {
      if (!state.rpgMode || !state.sfxEnabled) return;
      unlockAudio();
      if (!audioCtx) return;
      var t = audioCtx.currentTime;
      if (kind === 'click') {
        tone(620, t, 0.055, 'triangle', 0.07, 940);
      } else if (kind === 'xp') {
        tone(523.25, t, 0.11, 'sine', 0.06);
        tone(659.25, t + 0.08, 0.16, 'sine', 0.06);
      } else if (kind === 'quest') {
        tone(523.25, t, 0.14, 'triangle', 0.07);
        tone(659.25, t + 0.10, 0.14, 'triangle', 0.07);
        tone(783.99, t + 0.20, 0.28, 'triangle', 0.08);
      } else if (kind === 'rankUp') {
        tone(140, t, 0.35, 'sawtooth', 0.05, 55);
        tone(440, t + 0.05, 0.22, 'triangle', 0.07, 880);
        tone(880, t + 0.22, 0.32, 'sine', 0.07, 1174);
      } else if (kind === 'levelUp') {
        tone(523.25, t, 0.16, 'triangle', 0.08);
        tone(659.25, t + 0.12, 0.16, 'triangle', 0.08);
        tone(783.99, t + 0.24, 0.18, 'triangle', 0.08);
        tone(1046.5, t + 0.38, 0.55, 'sine', 0.09);
        tone(261.63, t + 0.38, 0.45, 'triangle', 0.05);
      } else if (kind === 'timer') {
        tone(880, t, 0.14, 'square', 0.04);
        tone(880, t + 0.20, 0.18, 'square', 0.04);
      }
    }
  };

  function svgIcon(name) {
    var icons = {
      zap:    '<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
      trophy: '<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"/><path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"/><path d="M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22"/><path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
      flame:  '<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
      crown:  '<path d="m2 4 3 12h14l3-12-6 7-4-7-4 7-6-7zm3 16h14"/>',
      star:   '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>',
      bolt:   '<circle cx="12" cy="12" r="9"/><path d="M13 7 8 13h4l-1 4 5-6h-4l1-4z"/>'
    };
    return '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (icons[name] || icons.star) + '</svg>';
  }

  function injectStyles() {
    if (document.getElementById('ar-styles')) return;
    var s = document.createElement('style');
    s.id = 'ar-styles';
    s.textContent = [
      '.ar-card{background:var(--card,#111827);border:1px solid var(--border,#1f2937);border-radius:14px;padding:14px;margin-bottom:12px;font-variant-numeric:tabular-nums}',
      '.ar-card.ar-cleared{border-color:rgba(16,185,129,.55);box-shadow:0 0 18px rgba(16,185,129,.12)}',
      '.ar-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px}',
      '.ar-title{font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#38bdf8;display:flex;align-items:center;gap:6px}',
      '.ar-pill{display:inline-flex;align-items:center;justify-content:center;height:24px;padding:0 9px;border-radius:999px;font-size:11px;font-weight:800;letter-spacing:.03em;border:1px solid var(--border,#334155);background:var(--bg2,#0f172a);color:var(--text,#f8fafc);white-space:nowrap}',
      '.ar-qlist{display:grid;gap:8px}',
      '.ar-qitem{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:10px;background:var(--bg2,#0f172a);border:1px solid var(--border,#1f2937);cursor:pointer;transition:transform .12s ease,border-color .2s ease}',
      '.ar-qitem:active{transform:scale(.98)}',
      '.ar-qitem.done{border-color:rgba(16,185,129,.45);opacity:.82}',
      '.ar-chk{width:22px;height:22px;border-radius:7px;border:2px solid var(--muted,#64748b);display:grid;place-items:center;flex-shrink:0;font-size:13px;font-weight:900;color:#052e16;transition:background .18s ease,border-color .18s ease}',
      '.ar-qitem.done .ar-chk{background:#10b981;border-color:#10b981}',
      '.ar-qbody{flex:1;min-width:0}',
      '.ar-qname{font-size:13px;font-weight:700;color:var(--text,#f1f5f9);line-height:1.2}',
      '.ar-qitem.done .ar-qname{text-decoration:line-through;color:var(--muted,#94a3b8)}',
      '.ar-qsub{font-size:11px;color:var(--muted,#94a3b8);margin-top:2px}',
      '.ar-qxp{font-size:11px;font-weight:800;color:#34d399;white-space:nowrap}',
      '.ar-grid30{display:grid;grid-template-columns:repeat(6,1fr);gap:6px;margin-top:10px}',
      '.ar-tile{height:34px;border-radius:8px;border:1px solid var(--border,#1f2937);background:var(--bg2,#0f172a);display:grid;place-items:center;font-size:11px;font-weight:700;color:var(--muted,#64748b)}',
      '.ar-tile.hit{background:rgba(16,185,129,.22);border-color:#10b981;color:#34d399;box-shadow:0 0 8px rgba(16,185,129,.18)}',
      '.ar-tile.mile{border-style:dashed;border-color:rgba(245,158,11,.55)}',
      '.ar-ach-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-top:10px}',
      '.ar-ach{display:flex;align-items:center;gap:9px;padding:9px;border-radius:10px;border:1px solid var(--border,#1f2937);background:var(--bg2,#0f172a);opacity:.48}',
      '.ar-ach.unlocked{opacity:1;border-color:rgba(245,158,11,.55);background:rgba(245,158,11,.08)}',
      '.ar-ach-ico{width:34px;height:34px;border-radius:9px;display:grid;place-items:center;background:var(--card,#111827);color:var(--muted,#94a3b8);flex-shrink:0}',
      '.ar-ach.unlocked .ar-ach-ico{color:#fbbf24}',
      '.ar-rank-badge{display:inline-flex;align-items:center;justify-content:center;height:20px;min-width:26px;padding:0 6px;border-radius:6px;font-size:10px;font-weight:900;letter-spacing:.04em;color:#020617;vertical-align:middle;margin-left:6px}',
      '.ar-xp-bar{height:6px;background:var(--bg2,#1f2937);border-radius:999px;overflow:hidden;margin-top:8px}',
      '.ar-xp-fill{height:100%;background:linear-gradient(90deg,#0ea5e9,#10b981);border-radius:999px;transition:width .35s cubic-bezier(.22,1,.36,1)}',
      '.ar-float-xp{position:fixed;bottom:108px;left:50%;transform:translate(-50%,10px);z-index:9999;pointer-events:none;background:rgba(2,6,23,.9);border:1px solid #10b981;color:#34d399;padding:6px 14px;border-radius:999px;font-size:12px;font-weight:800;letter-spacing:.02em;opacity:0;animation:arFloat 1.25s ease-out forwards}',
      '@keyframes arFloat{0%{opacity:0;transform:translate(-50%,12px) scale(.92)}18%{opacity:1;transform:translate(-50%,0) scale(1.04)}80%{opacity:1;transform:translate(-50%,-28px) scale(1)}100%{opacity:0;transform:translate(-50%,-44px) scale(.96)}}',
      '.ar-ribbon{position:fixed;top:18px;left:50%;transform:translate(-50%,-24px);z-index:10000;background:linear-gradient(90deg,rgba(15,23,42,.96),rgba(30,41,59,.96));border:1px solid #38bdf8;box-shadow:0 8px 28px rgba(56,189,248,.28);border-radius:12px;padding:10px 18px;display:flex;align-items:center;gap:10px;opacity:0;pointer-events:none;animation:arRibbon 2.6s cubic-bezier(.22,1,.36,1) forwards}',
      '@keyframes arRibbon{0%{opacity:0;transform:translate(-50%,-24px) scale(.95)}12%{opacity:1;transform:translate(-50%,0) scale(1)}85%{opacity:1;transform:translate(-50%,0) scale(1)}100%{opacity:0;transform:translate(-50%,-18px) scale(.97)}}',
      '.ar-modal-bg{position:fixed;inset:0;background:rgba(2,6,23,.82);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);z-index:10001;display:grid;place-items:center;padding:16px;animation:arFadeIn .22s ease-out}',
      '@keyframes arFadeIn{from{opacity:0}to{opacity:1}}',
      '.ar-modal{width:100%;max-width:340px;background:var(--card,#0f172a);border:1px solid #38bdf8;box-shadow:0 0 42px rgba(56,189,248,.25);border-radius:18px;padding:24px 20px;text-align:center;position:relative;overflow:hidden;transform:scale(.9);animation:arPop .28s cubic-bezier(.22,1,.36,1) forwards}',
      '@keyframes arPop{to{transform:scale(1)}}',
      '.ar-ring-glow{width:84px;height:84px;border-radius:50%;margin:0 auto 14px;display:grid;place-items:center;border:3px solid #38bdf8;box-shadow:0 0 24px rgba(56,189,248,.4),inset 0 0 18px rgba(16,185,129,.22);font-size:28px;font-weight:900;color:#f8fafc}',
      '.ar-btn{width:100%;height:42px;border-radius:11px;border:none;background:linear-gradient(90deg,#0ea5e9,#10b981);color:#022c22;font-size:13px;font-weight:900;letter-spacing:.06em;text-transform:uppercase;cursor:pointer;margin-top:16px}',
      '.ar-toggle-row{display:flex;justify-content:space-between;align-items:center;padding:9px 0;border-bottom:1px solid rgba(148,163,184,.12);font-size:12.5px}.ar-toggle-row:last-child{border-bottom:none}'
    ].join('');
    document.head.appendChild(s);
  }

  function showFloatingXP(amount, label) {
    if (!state.rpgMode) return;
    var el = document.createElement('div');
    el.className = 'ar-float-xp';
    el.textContent = '+' + amount + ' XP' + (label ? ' • ' + label : '');
    mountRoot().appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1300);
  }

  function showRankRibbon(liftName, rankObj) {
    if (!state.rpgMode) return;
    var el = document.createElement('div');
    el.className = 'ar-ribbon';
    el.innerHTML = '<span class="ar-rank-badge" style="margin:0;background:' + rankObj.color + ';">' + rankObj.id + '</span>' +
      '<div style="text-align:left;"><div style="font-size:10px;font-weight:800;letter-spacing:.08em;color:#38bdf8;text-transform:uppercase;">System Alert • Rank Up</div>' +
      '<div style="font-size:13px;font-weight:800;color:#f8fafc;">' + liftName + ' reached ' + rankObj.label + '</div></div>';
    mountRoot().appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 2700);
  }

  function showLevelUpModal(oldLvl, newLvl) {
    if (!state.rpgMode) return;
    var rank = getOverallRank(newLvl);
    var bg = document.createElement('div');
    bg.className = 'ar-modal-bg';
    bg.innerHTML = '<div class="ar-modal">' +
      '<div style="font-size:11px;font-weight:800;letter-spacing:.14em;color:#38bdf8;text-transform:uppercase;margin-bottom:12px;">Level Up!</div>' +
      '<div class="ar-ring-glow">' + newLvl + '</div>' +
      '<div style="font-size:20px;font-weight:900;color:var(--text,#f8fafc);">LVL ' + oldLvl + ' &rarr; LVL ' + newLvl + '</div>' +
      '<div style="margin-top:8px;"><span class="ar-rank-badge" style="margin:0;background:' + rank.color + ';">' + rank.label + '</span></div>' +
      '<div style="font-size:12px;color:var(--muted,#94a3b8);margin-top:10px;">Your stats and hunter rank have been updated.</div>' +
      '<button class="ar-btn" id="ar-modal-ok">Continue</button></div>';
    bg.querySelector('#ar-modal-ok').onclick = function () { SFX.play('click'); bg.remove(); };
    mountRoot().appendChild(bg);
  }

  function unlockAchievement(id) {
    if (state.unlocked.indexOf(id) !== -1) return;
    state.unlocked.push(id);
    saveState();
    var a = ACHIEVEMENTS.find(function (x) { return x.id === id; });
    if (a && state.rpgMode) {
      SFX.play('quest');
      showFloatingXP(50, 'Badge: ' + a.name);
      state.xp += 50;
      state.totalXpEarned += 50;
    }
  }

  function recordChallengeDay() {
    var k = todayKey();
    if (state.challengeDays.indexOf(k) === -1) {
      state.challengeDays.push(k);
      if (state.challengeDays.length >= 7) unlockAchievement('streak_7');
      if (state.challengeDays.length >= 30) unlockAchievement('streak_30');
      saveState();
    }
  }

  function addXP(amount, reason, source) {
    amount = Math.max(0, Math.round(Number(amount) || 0));
    if (!amount) return;
    var oldLvl = state.level;
    state.xp += amount;
    state.totalXpEarned += amount;

    var need = xpNeededForLevel(state.level);
    var leveled = false;
    while (state.xp >= need) {
      state.xp -= need;
      state.level += 1;
      leveled = true;
      need = xpNeededForLevel(state.level);
    }

    if (source === 'fuel') {
      state.fuelEvents += 1;
      if (state.fuelEvents >= 10) unlockAchievement('fuel_master');
    }
    if (state.level >= 10) unlockAchievement('lvl_10');
    saveState();

    if (leveled) {
      SFX.play('levelUp');
      showLevelUpModal(oldLvl, state.level);
    } else {
      SFX.play('xp');
      showFloatingXP(amount, reason);
    }

    renderQuests();
    renderChallenge();
    if (typeof hooks.onUpdate === 'function') {
      try { hooks.onUpdate(getSummary()); } catch (e) {}
    }
  }

  function evalLiftRank(weightKg, reps) {
    var w = Number(weightKg) || 0, r = Number(reps) || 1;
    var est1RM = r === 1 ? w : w * (1 + (r / 30));
    var bw = Math.max(40, Number(state.bodyweightKg) || 78);
    var ratio = est1RM / bw;
    var tier = RANK_TIERS[0], next = null;
    for (var i = 0; i < RANK_TIERS.length; i++) {
      if (ratio >= RANK_TIERS[i].minRatio) {
        tier = RANK_TIERS[i];
        next = RANK_TIERS[i + 1] || null;
      }
    }
    var toNextKg = next ? Math.max(1, Math.ceil((next.minRatio * bw) - est1RM)) : 0;
    return { est1RM: Math.round(est1RM), ratio: +ratio.toFixed(2), tier: tier, next: next, toNextKg: toNextKg };
  }

  function recordLift(liftName, weightKg, reps) {
    if (!liftName || !weightKg || !reps) return null;
    var res = evalLiftRank(weightKg, reps);
    var prev = state.liftRanks[liftName];
    var rankIdx = RANK_TIERS.findIndex(function (t) { return t.id === res.tier.id; });
    var prevIdx = prev ? RANK_TIERS.findIndex(function (t) { return t.id === prev.rank; }) : -1;

    if (!prev || res.est1RM > prev.best1RM) {
      state.liftRanks[liftName] = { best1RM: res.est1RM, rank: res.tier.id, weightKg: weightKg, reps: reps };
      saveState();
      if (rankIdx > prevIdx && prevIdx >= 0) {
        SFX.play('rankUp');
        showRankRibbon(liftName, res.tier);
      }
      if (rankIdx >= 5) unlockAchievement('first_s');
    }
    return res;
  }

  function getLiftBadgeHTML(liftName) {
    if (!state.rpgMode) return '';
    var saved = state.liftRanks[liftName];
    if (!saved) return '';
    var tier = RANK_TIERS.find(function (t) { return t.id === saved.rank; }) || RANK_TIERS[0];
    return '<span class="ar-rank-badge" style="background:' + tier.color + ';" title="Est. 1RM: ' + saved.best1RM + ' kg">' + tier.id + '</span>';
  }

  function toggleQuest(id, forceVal) {
    var d = ensureDaily();
    var q = DEFAULT_QUESTS.find(function (x) { return x.id === id; });
    if (!q) return;
    if (q.auto && forceVal !== true) return;
    if (d.claimed[id]) return;
    if (forceVal === false) return;
    d[id] = true;
    d.claimed[id] = true;

    addXP(q.xp, q.title, 'quest');
    if (id === 'workout') recordChallengeDay();

    var allDone = DEFAULT_QUESTS.every(function (x) { return d[x.id]; });
    if (allDone && !d.bonusClaimed) {
      d.bonusClaimed = true;
      recordChallengeDay();
      unlockAchievement('first_quest');
      SFX.play('quest');
      addXP(150, 'All Daily Quests Cleared!', 'quest');
    }
  }

  function renderQuests() {
    if (!questContainer) return;
    if (!state.rpgMode) { questContainer.innerHTML = ''; return; }
    var d = ensureDaily();
    var doneCount = DEFAULT_QUESTS.filter(function (q) { return d[q.id]; }).length;
    var need = xpNeededForLevel(state.level);
    var pct = Math.min(100, Math.round((state.xp / Math.max(need, 1)) * 100));
    var rank = getOverallRank(state.level);

    questContainer.innerHTML = '<div class="ar-card' + (doneCount === 4 ? ' ar-cleared' : '') + '">' +
      '<div class="ar-head" id="ar-q-toggle" style="cursor:pointer;">' +
        '<div class="ar-title">' + svgIcon('bolt') + ' Daily Quests (' + doneCount + '/4) ' + (questsExpanded ? '▴' : '▾') + '</div>' +
        '<span class="ar-pill" style="border-color:' + rank.color + ';color:' + rank.color + ';">LVL ' + state.level + ' • ' + rank.id + '</span>' +
      '</div>' +
      '<div class="ar-qlist" style="' + (questsExpanded ? '' : 'display:none;') + '">' + DEFAULT_QUESTS.map(function (q) {
        var isDone = !!d[q.id];
        var isClaimed = !!(d.claimed && d.claimed[q.id]);
        return '<div class="ar-qitem' + (isDone ? ' done' : '') + '" data-arq="' + q.id + '">' +
          '<div class="ar-chk">' + (isDone ? '✓' : '') + '</div>' +
          '<div class="ar-qbody"><div class="ar-qname">' + q.title + (state.travelMode && q.id === 'workout' ? ' (Home/Travel)' : '') + '</div><div class="ar-qsub">' + q.sub + '</div></div>' +
          '<span class="ar-qxp">+' + q.xp + ' XP · ' + (isClaimed ? 'CLAIMED' : 'CLAIM') + '</span></div>';
      }).join('') + '</div>' +
      '<div class="ar-xp-bar"><div class="ar-xp-fill" style="width:' + pct + '%;"></div></div>' +
      '<div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--muted,#94a3b8);margin-top:5px;"><span>' + state.xp + ' / ' + need + ' XP</span><span>' + (doneCount === 4 ? 'Bonus +150 XP Claimed' : 'Clear all 4 for +150 XP') + '</span></div>' +
    '</div>';

    var qToggle = questContainer.querySelector('#ar-q-toggle');
    if (qToggle) qToggle.onclick = function () { questsExpanded = !questsExpanded; renderQuests(); };
    questContainer.querySelectorAll('[data-arq]').forEach(function (el) {
      el.onclick = function () { toggleQuest(el.dataset.arq); };
    });
  }

  function renderChallenge() {
    if (!challengeContainer) return;
    if (!state.rpgMode) { challengeContainer.innerHTML = ''; return; }
    var count = state.challengeDays.length;
    var tiles = '';
    for (var i = 1; i <= 30; i++) {
      var hit = i <= count;
      var mile = (i === 7 || i === 14 || i === 21 || i === 30);
      tiles += '<div class="ar-tile' + (hit ? ' hit' : '') + (mile ? ' mile' : '') + '">' + i + '</div>';
    }
    var badges = ACHIEVEMENTS.map(function (a) {
      var ok = state.unlocked.indexOf(a.id) !== -1;
      return '<div class="ar-ach' + (ok ? ' unlocked' : '') + '">' +
        '<div class="ar-ach-ico">' + svgIcon(a.icon) + '</div>' +
        '<div style="min-width:0;"><div style="font-size:12px;font-weight:800;color:var(--text,#f8fafc);">' + a.name + '</div>' +
        '<div style="font-size:10px;color:var(--muted,#94a3b8);">' + a.desc + '</div></div></div>';
    }).join('');

    challengeContainer.innerHTML = '<div class="ar-card">' +
      '<div class="ar-head"><div class="ar-title">' + svgIcon('flame') + ' 30-Day Level Up Challenge</div><span class="ar-pill">' + Math.min(count, 30) + ' / 30</span></div>' +
      '<div class="ar-grid30">' + tiles + '</div></div>' +
      '<div class="ar-card"><div class="ar-head"><div class="ar-title">' + svgIcon('trophy') + ' Achievements</div><span class="ar-pill">' + state.unlocked.length + ' / ' + ACHIEVEMENTS.length + '</span></div>' +
      '<div class="ar-ach-grid">' + badges + '</div></div>';
  }

  function renderSettings(containerId) {
    var el = document.getElementById(containerId);
    if (!el) return;
    el.innerHTML = '<div class="ar-card">' +
      '<div class="ar-title" style="margin-bottom:8px;">' + svgIcon('zap') + ' App Mode &amp; System Controls</div>' +
      '<label class="ar-toggle-row"><span><strong>RPG Mode</strong> (Ranks, Quests, Animations)</span><input type="checkbox" id="ar-t-rpg"' + (state.rpgMode ? ' checked' : '') + '></label>' +
      '<label class="ar-toggle-row"><span><strong>System Sound Effects</strong> (Web Audio SFX)</span><input type="checkbox" id="ar-t-sfx"' + (state.sfxEnabled ? ' checked' : '') + '></label>' +
      '<label class="ar-toggle-row"><span><strong>Travel / Home Mode</strong> (Bodyweight fallback)</span><input type="checkbox" id="ar-t-trv"' + (state.travelMode ? ' checked' : '') + '></label>' +
    '</div>';
    el.querySelector('#ar-t-rpg').onchange = function (e) { state.rpgMode = e.target.checked; saveState(); renderQuests(); renderChallenge(); };
    el.querySelector('#ar-t-sfx').onchange = function (e) { state.sfxEnabled = e.target.checked; saveState(); if (e.target.checked) SFX.play('click'); };
    el.querySelector('#ar-t-trv').onchange = function (e) { state.travelMode = e.target.checked; saveState(); renderQuests(); SFX.play('click'); };
  }

  function getSummary() {
    var need = xpNeededForLevel(state.level);
    return { level: state.level, xp: state.xp, needed: need, rank: getOverallRank(state.level), rpgMode: state.rpgMode, sfxEnabled: state.sfxEnabled, travelMode: state.travelMode };
  }


  function syncQuestsFromLogs() {
    try {
      var tk = todayKey();
      // 1. Check main workout_tracker_v3 logs
      var wtRaw = localStorage.getItem('workout_tracker_v3');
      if (wtRaw) {
        var wt = JSON.parse(wtRaw);
        var rec = wt && wt.days && wt.days[tk];
        if (rec) {
          var doneCount = 0;
          var totalCount = 0;
          if (rec.exercises && typeof rec.exercises === 'object') {
            Object.keys(rec.exercises).forEach(function (k) {
              var ex = rec.exercises[k];
              totalCount++;
              if (ex === true || (ex && (ex.done === true || ex.completed === true))) {
                doneCount++;
              }
            });
          }
          if (rec.ended === true || doneCount >= 3 || (totalCount > 0 && doneCount >= totalCount)) {
            toggleQuest('workout', true);
          }
          if (Number(rec.waterMl) >= 1000) {
            toggleQuest('hydration', true);
          }
          if ((Array.isArray(rec.eveningCardio) && rec.eveningCardio.length > 0) ||
              (Array.isArray(rec.cardio) && rec.cardio.length > 0)) {
            toggleQuest('cardio', true);
          }
        }
      }
      // 2. Check Fuel Tracker logs for protein & hydration
      var ftRaw = localStorage.getItem('wt_fuel_tracker_v1');
      if (ftRaw) {
        var ft = JSON.parse(ftRaw);
        var fDay = ft && ((ft.days && ft.days[tk]) || (ft.logs && ft.logs[tk]));
        if (fDay) {
          var items = Array.isArray(fDay) ? fDay : (Array.isArray(fDay.items) ? fDay.items : (Array.isArray(fDay.meals) ? fDay.meals : []));
          var totalProt = 0;
          var hasFluid = false;
          items.forEach(function (it) {
            totalProt += Number(it.protein || it.p || 0);
            var nm = String(it.name || it.label || '').toLowerCase();
            if (nm.indexOf('water') !== -1 || nm.indexOf('nimbu') !== -1 || nm.indexOf('ors') !== -1 || nm.indexOf('milk') !== -1 || nm.indexOf('taak') !== -1 || nm.indexOf('buttermilk') !== -1) {
              hasFluid = true;
            }
          });
          if (totalProt >= 20 || (fDay.protein && Number(fDay.protein) >= 20)) {
            toggleQuest('protein', true);
          }
          if (hasFluid || Number(fDay.waterMl || 0) >= 500) {
            toggleQuest('hydration', true);
          }
        }
      }
    } catch (e) {}
  }

  function bindAutoQuestSync() {
    if (global.__wtRpgAutoSyncBound) return;
    global.__wtRpgAutoSyncBound = true;
    var timer = null;
    function scheduleSync() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(syncQuestsFromLogs, 700);
    }
    document.addEventListener('click', scheduleSync, true);
    document.addEventListener('visibilitychange', function () {
      if (!document.hidden) syncQuestsFromLogs();
    });
    global.addEventListener('storage', scheduleSync);
  }

  function bindFuelBridge() {
    if (global.__wtRpgFuelBound) return;
    global.__wtRpgFuelBound = true;
    global.addEventListener('wt:xp', function (ev) {
      var d = (ev && ev.detail) || {};
      var amt = Number(d.amount) || 25;
      var reason = String(d.reason || '');
      addXP(amt, reason || 'Fuel Logged', 'fuel');
      var low = reason.toLowerCase();
      if (low.indexOf('water') !== -1 || low.indexOf('nimbu') !== -1 || low.indexOf('ors') !== -1 || low.indexOf('milk') !== -1 || low.indexOf('taak') !== -1) {
        toggleQuest('hydration', true);
      }
      if (low.indexOf('protein') !== -1 || low.indexOf('soya') !== -1 || low.indexOf('egg') !== -1 || low.indexOf('oats') !== -1 || low.indexOf('chicken') !== -1) {
        toggleQuest('protein', true);
      }
    });
  }

  global.AriseRPG = {
    init: function (opts) {
      opts = opts || {};
      injectStyles();
      hooks = opts;
      if (opts.bodyweightKg) state.bodyweightKg = Number(opts.bodyweightKg) || 78;
      questContainer = opts.questContainerId ? document.getElementById(opts.questContainerId) : null;
      challengeContainer = opts.challengeContainerId ? document.getElementById(opts.challengeContainerId) : null;
      if (opts.settingsContainerId) renderSettings(opts.settingsContainerId);
      bindFuelBridge();
      bindAutoQuestSync();
      syncQuestsFromLogs();
      renderQuests();
      renderChallenge();
    },
    addXP: addXP,
    recordLift: recordLift,
    getLiftBadgeHTML: getLiftBadgeHTML,
    toggleQuest: toggleQuest,
    playSFX: function (k) { SFX.play(k); },
    renderSettings: renderSettings,
    getSummary: getSummary
  };
})(window);
