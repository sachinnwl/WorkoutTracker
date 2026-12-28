/**
 * readiness-engine.js v1.1
 * Offline-first Morning Recovery, Noise REP Band (via Android Health Connect), ACWR Workload & Form Cues
 * Isolated storage key: wt_readiness_v1 (read-only access to workout_tracker_v3)
 */
(function (global) {
  'use strict';

  var STORAGE_KEY = 'wt_readiness_v1';
  var SCHEMA_VER = 1;

  var FORM_CUES = [
    { key: 'Hack Squat', cue: 'Feet mid-plate, controlled 2-3s descent, stop above knee discomfort; 1-2 RIR.' },
    { key: 'Leg Press', cue: 'Keep lower back glued to pad; avoid locking knees aggressively at top.' },
    { key: '45° Back Extensions', cue: 'Neutral spine, hinge at hips, squeeze glutes at top without hyperextending.' },
    { key: 'Walking / Stationary Lunges', cue: 'Long stride, vertical front shin, brace core and drive through mid-foot.' },
    { key: 'Lat Pulldown', cue: 'Depress shoulder blades first, pull elbows toward lower ribs, pause 1s at bottom.' },
    { key: 'Dumbbell Lateral Raises', cue: 'Slight elbow bend, lead with elbows, stop at shoulder height, control down.' },
    { key: 'Incline DB Press', cue: '30° bench, tuck elbows ~45°, full stretch at bottom, press smoothly.' },
    { key: 'Cable Fly (Mid)', cue: 'Chest up, soft elbows, bring wrists together across sternum with 1s squeeze.' },
    { key: 'Bicep Curls', cue: 'Pin elbows to ribs, no torso swing, full extension at bottom for peak tension.' },
    { key: 'Core (Lying Leg Raises / Pallof)', cue: 'Press lower back flat into floor/brace ribs down; slow controlled reps.' }
  ];

  function todayKey(d) {
    d = d || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }

  function safeParse(raw, fallback) {
    try {
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function loadStore() {
    var data = safeParse(localStorage.getItem(STORAGE_KEY), null);
    if (!data || typeof data !== 'object') {
      return { schema: SCHEMA_VER, baselineRhr: 62, checkins: {}, collapsed: true };
    }
    if (!data.checkins || typeof data.checkins !== 'object') data.checkins = {};
    if (typeof data.baselineRhr !== 'number') data.baselineRhr = 62;
    if (typeof data.collapsed !== 'boolean') data.collapsed = true;
    return data;
  }

  function saveStore(data) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {}
  }

  function estimateE1RM(weightKg, reps) {
    var w = Number(weightKg) || 0;
    var r = Number(reps) || 0;
    if (w <= 0 || r < 1) return 0;
    if (r === 1) return Math.round(w * 10) / 10;
    return Math.round(w * (1 + r / 30) * 10) / 10;
  }

  function computeACWRFromWorkoutLogs() {
    try {
      var wt = safeParse(localStorage.getItem('workout_tracker_v3'), null);
      if (!wt || !wt.days || typeof wt.days !== 'object') {
        return { acute: 0, chronic: 0, ratio: 1.0, status: 'Baseline', daysTracked: 0 };
      }
      var now = new Date();
      var dailyLoads = [];
      var activeDays = 0;
      for (var i = 27; i >= 0; i--) {
        var dt = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
        var k = todayKey(dt);
        var rec = wt.days[k];
        var vol = 0;
        if (rec && rec.exercises && typeof rec.exercises === 'object') {
          Object.keys(rec.exercises).forEach(function (exName) {
            var ex = rec.exercises[exName];
            if (!ex) return;
            var sets = Array.isArray(ex.sets) ? ex.sets : [];
            sets.forEach(function (s) {
              var w = Number(s.weight || s.w || 0);
              var r = Number(s.reps || s.r || 0);
              if (w > 0 && r > 0) vol += w * r;
              else if (r > 0) vol += r * 15;
            });
          });
        }
        if (vol > 0) activeDays++;
        dailyLoads.push(vol);
      }
      if (activeDays < 3) {
        return { acute: 0, chronic: 0, ratio: 1.0, status: 'Building Baseline', daysTracked: activeDays };
      }
      var acuteSlice = dailyLoads.slice(-7);
      var acute = acuteSlice.reduce(function (a, b) { return a + b; }, 0) / 7;
      var chronic = dailyLoads.reduce(function (a, b) { return a + b; }, 0) / 28;
      if (chronic <= 0) return { acute: Math.round(acute), chronic: 0, ratio: 1.0, status: 'Optimal', daysTracked: activeDays };
      var ratio = Math.round((acute / chronic) * 100) / 100;
      var status = 'Optimal';
      if (ratio > 1.5) status = 'High Fatigue';
      else if (ratio > 1.3) status = 'Pushing Hard';
      else if (ratio < 0.8) status = 'Underloaded';
      return { acute: Math.round(acute), chronic: Math.round(chronic), ratio: ratio, status: status, daysTracked: activeDays };
    } catch (e) {
      return { acute: 0, chronic: 0, ratio: 1.0, status: 'Baseline', daysTracked: 0 };
    }
  }

  function computeReadiness(opts) {
    opts = opts || {};
    var sleepHours = typeof opts.sleepHours === 'number' && !isNaN(opts.sleepHours) ? opts.sleepHours : null;
    var hrvMs = typeof opts.hrvMs === 'number' && !isNaN(opts.hrvMs) && opts.hrvMs > 0 ? opts.hrvMs : null;
    var rhrBpm = typeof opts.rhrBpm === 'number' && !isNaN(opts.rhrBpm) && opts.rhrBpm > 0 ? opts.rhrBpm : null;
    var baselineRhr = Number(opts.baselineRhr) || 62;
    var acwrRatio = Number(opts.acwrRatio) || 1.0;
    var morningRpe = typeof opts.morningRpe === 'number' && !isNaN(opts.morningRpe) ? opts.morningRpe : null;

    var wSleep = 0.42, wHrv = 0.23, wRhr = 0.20, wLoad = 0.15;
    var sum = 0, wTotal = 0;

    if (sleepHours !== null) {
      var sScore = Math.max(0, Math.min(100, (sleepHours / 7.5) * 100));
      sum += sScore * wSleep;
      wTotal += wSleep;
    }
    if (hrvMs !== null) {
      var hScore = Math.max(0, Math.min(100, (hrvMs / 65) * 100));
      sum += hScore * wHrv;
      wTotal += wHrv;
    }
    if (rhrBpm !== null) {
      var diff = rhrBpm - baselineRhr;
      var rScore = Math.max(0, Math.min(100, 100 - diff * 3));
      sum += rScore * wRhr;
      wTotal += wRhr;
    }
    var loadScore = acwrRatio > 1.5 ? 45 : acwrRatio > 1.3 ? 72 : acwrRatio < 0.8 ? 85 : 92;
    sum += loadScore * wLoad;
    wTotal += wLoad;

    var score = wTotal > 0 ? Math.round(sum / wTotal) : 75;
    if (morningRpe !== null && morningRpe >= 9 && score < 75) {
      score = Math.max(0, score - 5);
    }

    var band = score >= 80 ? 'Peak' : score >= 62 ? 'Steady' : 'Recover';
    var color = score >= 80 ? '#22c55e' : score >= 62 ? '#38bdf8' : '#f59e0b';
    var rirTarget = score >= 80 ? '1-2 RIR (Push top sets)' : score >= 62 ? '2 RIR (Standard volume)' : '2-3 RIR (Cap volume / technique)';
    return { score: score, band: band, color: color, rirTarget: rirTarget };
  }

  function injectStyles() {
    if (document.getElementById('wt-readiness-styles')) return;
    var style = document.createElement('style');
    style.id = 'wt-readiness-styles';
    style.textContent = [
      '.rd-card{background:var(--card,#131b2e);border:1px solid rgba(56,189,248,0.22);border-radius:14px;padding:11px 13px;margin-bottom:12px;}',
      '.rd-top{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;}',
      '.rd-pill{display:inline-flex;align-items:center;gap:5px;padding:3px 9px;border-radius:999px;font-size:11.5px;font-weight:700;background:rgba(15,23,42,0.75);border:1px solid rgba(148,163,184,0.25);}',
      '.rd-body{margin-top:10px;padding-top:10px;border-top:1px solid rgba(148,163,184,0.14);}',
      '.rd-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;margin-bottom:10px;}',
      '.rd-field label{display:block;font-size:11px;color:var(--muted,#94a3b8);margin-bottom:3px;}',
      '.rd-field input{width:100%;box-sizing:border-box;background:rgba(15,23,42,0.75);border:1px solid rgba(148,163,184,0.25);border-radius:8px;padding:7px 9px;color:var(--text,#f8fafc);font-size:13px;}',
      '.rd-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;}',
      '.rd-status{font-size:11px;color:#7dd3fc;margin-bottom:8px;}',
      '.rd-cue-list{margin-top:8px;display:grid;gap:6px;max-height:190px;overflow-y:auto;}',
      '.rd-cue-item{background:rgba(15,23,42,0.55);border:1px solid rgba(148,163,184,0.14);border-radius:9px;padding:7px 9px;font-size:11.5px;line-height:1.4;}',
      '.rd-cue-item strong{color:#7dd3fc;display:block;margin-bottom:2px;}'
    ].join('');
    document.head.appendChild(style);
  }

  function getHealthPlugin() {
    try {
      return (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Health) || null;
    } catch (e) {
      return null;
    }
  }

  function pullFromHealthConnect(onDone) {
    var Health = getHealthPlugin();
    if (!Health || typeof Health.isAvailable !== 'function') {
      onDone({ ok: false, reason: 'Install the new Health Connect APK to auto-pull from Noise REP.' });
      return;
    }
    Health.isAvailable().then(function (avail) {
      if (!avail || !avail.available) {
        onDone({ ok: false, reason: 'Health Connect not available on this device.' });
        return;
      }
      return Health.requestAuthorization({
        read: ['sleep', 'heartRate'],
        write: []
      }).then(function () {
        var now = new Date();
        var start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        var startIso = start.toISOString();
        var endIso = now.toISOString();

        var sleepP = Health.readSamples({ dataType: 'sleep', startDate: startIso, endDate: endIso, limit: 50 }).catch(function () { return { samples: [] }; });
        var hrP = Health.readSamples({ dataType: 'heartRate', startDate: startIso, endDate: endIso, limit: 200 }).catch(function () { return { samples: [] }; });

        return Promise.all([sleepP, hrP]).then(function (results) {
          var sleepSamples = (results[0] && results[0].samples) || [];
          var hrSamples = (results[1] && results[1].samples) || [];

          // Compute total sleep hours from sleep sample durations
          var sleepMs = 0;
          sleepSamples.forEach(function (s) {
            if (s.startDate && s.endDate) {
              var diff = new Date(s.endDate).getTime() - new Date(s.startDate).getTime();
              if (diff > 0 && diff < 16 * 3600 * 1000) sleepMs += diff;
            } else if (typeof s.value === 'number' && s.value > 0) {
              sleepMs += s.value * 60 * 1000;
            }
          });
          var sleepHours = sleepMs > 0 ? Math.round((sleepMs / 3600000) * 10) / 10 : null;

          // Estimate resting HR from lowest 10% of overnight/24h HR samples
          var hrVals = hrSamples.map(function (s) { return Number(s.value); }).filter(function (v) { return v >= 35 && v <= 140; }).sort(function (a, b) { return a - b; });
          var rhrBpm = null;
          if (hrVals.length > 0) {
            var sliceLen = Math.max(1, Math.ceil(hrVals.length * 0.1));
            var lowSlice = hrVals.slice(0, sliceLen);
            rhrBpm = Math.round(lowSlice.reduce(function (a, b) { return a + b; }, 0) / lowSlice.length);
          }

          if (sleepHours === null && rhrBpm === null) {
            onDone({ ok: false, reason: 'Connected to Health Connect, but no Sleep or HR data found in the last 24h. Sync Noise REP app first.' });
          } else {
            onDone({ ok: true, sleepHours: sleepHours, rhrBpm: rhrBpm });
          }
        });
      });
    }).catch(function (err) {
      onDone({ ok: false, reason: (err && err.message) || 'Health Connect permission denied or unavailable.' });
    });
  }

  function render(containerId) {
    var host = document.getElementById(containerId || 'wt-readiness-host');
    if (!host) return;
    injectStyles();

    var store = loadStore();
    var tKey = todayKey();
    var rec = store.checkins[tKey] || null;
    var acwr = computeACWRFromWorkoutLogs();
    var readiness = rec && rec.readiness ? rec.readiness : computeReadiness({
      sleepHours: rec ? rec.sleepHours : 6.5,
      hrvMs: rec ? rec.hrvMs : null,
      rhrBpm: rec ? rec.rhrBpm : null,
      morningRpe: rec ? rec.morningRpe : null,
      baselineRhr: store.baselineRhr,
      acwrRatio: acwr.ratio
    });

    var syncedLabel = rec ? ('Synced ' + (rec.source === 'health_connect' ? 'Health Connect' : 'Noise REP')) : 'Tap to Sync Noise REP';

    host.innerHTML =
      '<div class="rd-card">' +
        '<div class="rd-top">' +
          '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">' +
            '<span class="rd-pill" style="color:' + readiness.color + ';border-color:' + readiness.color + '55;">⚡ Readiness ' + readiness.score + '/100 • ' + readiness.band + '</span>' +
            '<span class="rd-pill" title="7d Acute vs 28d Chronic Volume Ratio">📈 ACWR ' + acwr.ratio + ' (' + acwr.status + ')</span>' +
          '</div>' +
          '<button type="button" class="mini-btn blue" id="rdToggleBtn">' + (store.collapsed ? '⌚ Noise REP Sync ▾' : 'Hide ▴') + '</button>' +
        '</div>' +
        '<div style="font-size:11.5px;color:var(--muted,#94a3b8);margin-top:5px;display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;">' +
          '<span>Target: <strong style="color:#e2e8f0;">' + readiness.rirTarget + '</strong></span>' +
          '<span>' + syncedLabel + '</span>' +
        '</div>' +
        (store.collapsed ? '' : (
          '<div class="rd-body">' +
            '<div id="rdHcStatus" class="rd-status">Sync Noise REP app first, then tap Pull from Health Connect (or enter manually below).</div>' +
            '<div class="rd-actions" style="margin-bottom:10px;">' +
              '<button type="button" class="pill-btn water" id="rdPullHcBtn" style="flex:1;justify-content:center;">🔄 Pull from Health Connect</button>' +
              '<button type="button" class="mini-btn" id="rdHcSettingsBtn" title="Open Health Connect Settings">⚙️</button>' +
            '</div>' +
            '<div class="rd-grid">' +
              '<div class="rd-field"><label>Sleep (hrs)</label><input type="number" step="0.1" min="2" max="14" id="rdSleep" value="' + (rec && rec.sleepHours != null ? rec.sleepHours : 6.5) + '" placeholder="e.g. 6.5" inputmode="decimal"></div>' +
              '<div class="rd-field"><label>Resting HR (bpm)</label><input type="number" step="1" min="35" max="120" id="rdRhr" value="' + (rec && rec.rhrBpm != null ? rec.rhrBpm : '') + '" placeholder="e.g. 60" inputmode="numeric"></div>' +
              '<div class="rd-field"><label>HRV (ms, optional)</label><input type="number" step="1" min="10" max="200" id="rdHrv" value="' + (rec && rec.hrvMs != null ? rec.hrvMs : '') + '" placeholder="e.g. 58" inputmode="numeric"></div>' +
              '<div class="rd-field"><label>Morning Effort (RPE 1-10)</label><input type="number" step="0.5" min="1" max="10" id="rdRpe" value="' + (rec && rec.morningRpe != null ? rec.morningRpe : 8) + '" placeholder="e.g. 8" inputmode="decimal"></div>' +
            '</div>' +
            '<div class="rd-actions">' +
              '<button type="button" class="pill-btn" id="rdSaveNoiseBtn" style="flex:1;justify-content:center;border-color:rgba(34,197,94,0.5);color:#bbf7d0;">✓ Save Noise REP Sync</button>' +
              '<button type="button" class="mini-btn" id="rdToggleCuesBtn">📋 Form Cues</button>' +
            '</div>' +
            '<div id="rdCuesBox" style="display:none;" class="rd-cue-list">' +
              FORM_CUES.map(function (c) {
                return '<div class="rd-cue-item"><strong>' + c.key + '</strong>' + c.cue + '</div>';
              }).join('') +
            '</div>' +
          '</div>'
        )) +
      '</div>';

    var toggleBtn = host.querySelector('#rdToggleBtn');
    if (toggleBtn) {
      toggleBtn.onclick = function () {
        var st = loadStore();
        st.collapsed = !st.collapsed;
        saveStore(st);
        render(containerId);
      };
    }

    var pullBtn = host.querySelector('#rdPullHcBtn');
    if (pullBtn) {
      pullBtn.onclick = function () {
        var statusEl = host.querySelector('#rdHcStatus');
        if (statusEl) statusEl.textContent = 'Reading Sleep & Heart Rate from Health Connect...';
        pullFromHealthConnect(function (res) {
          if (res && res.ok) {
            var sEl = host.querySelector('#rdSleep');
            var rEl = host.querySelector('#rdRhr');
            if (sEl && res.sleepHours != null) sEl.value = res.sleepHours;
            if (rEl && res.rhrBpm != null) rEl.value = res.rhrBpm;
            if (statusEl) {
              statusEl.textContent = 'Pulled from Health Connect: ' +
                (res.sleepHours != null ? res.sleepHours + 'h sleep' : 'no sleep') + ', ' +
                (res.rhrBpm != null ? res.rhrBpm + ' bpm RHR' : 'no HR') + '. Tap Save to apply.';
            }
          } else {
            if (statusEl) statusEl.textContent = (res && res.reason) || 'Could not read from Health Connect.';
          }
        });
      };
    }

    var settingsBtn = host.querySelector('#rdHcSettingsBtn');
    if (settingsBtn) {
      settingsBtn.onclick = function () {
        var Health = getHealthPlugin();
        if (Health && typeof Health.openHealthConnectSettings === 'function') {
          Health.openHealthConnectSettings().catch(function () {});
        } else if (typeof global.showToast === 'function') {
          global.showToast('Open Android Settings > Health Connect to manage permissions.');
        }
      };
    }

    var saveBtn = host.querySelector('#rdSaveNoiseBtn');
    if (saveBtn) {
      saveBtn.onclick = function () {
        var sleepVal = parseFloat((host.querySelector('#rdSleep') || {}).value);
        var rhrRaw = (host.querySelector('#rdRhr') || {}).value;
        var hrvRaw = (host.querySelector('#rdHrv') || {}).value;
        var rpeVal = parseFloat((host.querySelector('#rdRpe') || {}).value);

        var rhrVal = rhrRaw !== '' && rhrRaw != null ? parseFloat(rhrRaw) : null;
        var hrvVal = hrvRaw !== '' && hrvRaw != null ? parseFloat(hrvRaw) : null;
        if (isNaN(sleepVal)) sleepVal = 6.5;
        if (isNaN(rpeVal)) rpeVal = 8;

        var st = loadStore();
        var ac = computeACWRFromWorkoutLogs();
        var rd = computeReadiness({
          sleepHours: sleepVal,
          hrvMs: hrvVal,
          rhrBpm: rhrVal,
          morningRpe: rpeVal,
          baselineRhr: st.baselineRhr,
          acwrRatio: ac.ratio
        });

        st.checkins[todayKey()] = {
          date: todayKey(),
          savedAt: new Date().toISOString(),
          source: getHealthPlugin() ? 'health_connect' : 'noise_rep',
          sleepHours: sleepVal,
          rhrBpm: rhrVal,
          hrvMs: hrvVal,
          morningRpe: rpeVal,
          readiness: rd
        };
        st.collapsed = true;
        saveStore(st);
        render(containerId);

        try {
          if (typeof global.showToast === 'function') {
            global.showToast('Recovery synced • Readiness ' + rd.score + '/100');
          }
        } catch (e) {}
      };
    }

    var cuesBtn = host.querySelector('#rdToggleCuesBtn');
    if (cuesBtn) {
      cuesBtn.onclick = function () {
        var box = host.querySelector('#rdCuesBox');
        if (box) box.style.display = box.style.display === 'none' ? 'grid' : 'none';
      };
    }
  }

  global.ReadinessEngine = {
    init: function (opts) {
      opts = opts || {};
      render(opts.containerId || 'wt-readiness-host');
    },
    computeReadiness: computeReadiness,
    computeACWR: computeACWRFromWorkoutLogs,
    estimateE1RM: estimateE1RM,
    getFormCues: function () { return FORM_CUES.slice(); }
  };
})(window);
