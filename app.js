/* Workout Tracker — Core App, UI, Timers, Reports, RPG & Native Bridge (app.js) */
(function() {
  window.state = loadState();
  var state = window.state;
  normalizeAllDaysInState();
  if (!state.profile) state.profile = { onboarded: false, name: '', age: '', gender: 'male', heightCm: state.heightCm || '', startWeight: '', startDate: '' };
  if (!state.heightCm) state.heightCm = Number(state.profile.heightCm) || 171;
  if (!state.measureUnit) state.measureUnit = 'in';
  if (!state.activeProgramId || !PRESET_CATALOG[state.activeProgramId]) state.activeProgramId = 'ppl_6day';
  if (state.rpgEnabled === undefined) state.rpgEnabled = true;
  if (!state.previewPresetMode) state.previewPresetMode = false;
  if (state.schemaVersion === undefined) state.schemaVersion = 700;
  if (state.restSoundEnabled === undefined) state.restSoundEnabled = false;
  if (!Array.isArray(state.recentSwaps)) state.recentSwaps = ['45° Back Extensions', 'Cable Fly (Mid)', 'Dumbbell Lateral Raises', 'Incline DB Press'];
  if (!state.setupNotes || typeof state.setupNotes !== 'object') state.setupNotes = {};

  // Promote pending program on Monday automatically
  (function() {
    var today = new Date(), todayIso = toIso(today);
    if (today.getDay() === 1 && state.pendingProgramId && PRESET_CATALOG[state.pendingProgramId] && state.pendingEffectiveDate !== todayIso) {
      state.activeProgramId = state.pendingProgramId;
      state.pendingProgramId = '';
      state.pendingEffectiveDate = todayIso;
      saveState();
    }
  })();

  window.state = state;
  window.selectedBeforeDate = '';
  window.selectedAfterDate = '';
  window.currentDate = toIso(new Date());
  let weekOffset = 0, monthOffset = 0, editingCardioIdx = null, expandedExId = null;
  let isoTimerSec = 0, isoTimerHandle = null, isoTimerStartAt = 0;
  let restTimerHandle = null, restTimerRemaining = 0, restTimerEndAt = 0;
  let libMode = 'add', libSwapTargetId = null, libCategory = 'All', clearArmed = false;
  let lastUndoSnapshot = null;
  let _lastOpenDate = toIso(new Date());
  let _bootedMilestones = false;
  let _lastFlexDataUrl = '';
  let _confettiRaf = null;
  let _celTimer = null;

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, function(s) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[s]; });
  }
  function formatTimerSec(sec) {
    return String(Math.floor(sec / 60)).padStart(2, '0') + ':' + String(sec % 60).padStart(2, '0');
  }
  function showToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(function() { el.classList.remove('show'); }, 2000);
  }
  function saveUndoSnapshot() {
    try {
      var slim = Object.assign({}, state);
      delete slim.overrideHtml;
      lastUndoSnapshot = JSON.stringify(slim);
    } catch (e) { lastUndoSnapshot = null; }
  }
  function showUndoToast(msg) {
    const el = document.getElementById('toast');
    if (!el) return;
    el.innerHTML = escapeHtml(msg) + ' <button type="button" class="toast-undo-btn" id="toastUndoBtn">Undo</button>';
    el.classList.add('show');
    const ub = document.getElementById('toastUndoBtn');
    if (ub) {
      ub.onclick = function(ev) {
        ev.stopPropagation();
        if (lastUndoSnapshot) {
          try {
            var keepOv = state.overrideHtml;
            state = JSON.parse(lastUndoSnapshot);
            window.state = state;
            if (keepOv) state.overrideHtml = keepOv;
            lastUndoSnapshot = null;
            saveState(); renderToday(); el.classList.remove('show'); showToast('Undone!');
          } catch (err) {}
        }
      };
    }
    clearTimeout(el._t);
    el._t = setTimeout(function() { el.classList.remove('show'); }, 4500);
  }
  function copyTextSafe(txt, okMsg) {
    function onSuccess() {
      showToast(okMsg);
      if (okMsg && okMsg.toLowerCase().indexOf('backup') !== -1) updateBackupTimestamps();
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(onSuccess).catch(function() { fallbackCopy(txt, okMsg, onSuccess); });
    } else fallbackCopy(txt, okMsg, onSuccess);
  }
  function fallbackCopy(txt, okMsg, onSuccess) {
    try {
      const ta = document.createElement('textarea');
      ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      if (ok) { if (onSuccess) onSuccess(); else showToast(okMsg); }
      else showToast('Copy blocked on this device');
    } catch (e) { showToast('Copy failed on this device'); }
  }

  function getMondayOf(dateObj) {
    const d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return d;
  }
  function getWeekDates(offset) {
    const mon = getMondayOf(new Date());
    mon.setDate(mon.getDate() + (offset || 0) * 7);
    const arr = [];
    for (let i = 0; i < 7; i++) { const d = new Date(mon); d.setDate(mon.getDate() + i); arr.push(toIso(d)); }
    return arr;
  }
  function getDefaultWeightForDate(exName, iso) {
    var activeIso = normalizeIsoKey(iso || currentDate);
    if (activeIso < toIso(new Date())) return '';
    return (state.lastWeights && state.lastWeights[exName] !== undefined) ? state.lastWeights[exName] : '';
  }
  function getCombinedCardio(rec) {
    var out = [];
    (Array.isArray(rec.cardio) ? rec.cardio : []).forEach(function(c, i) {
      out.push({ session: c.session || 'Morning', type: c.type, min: Number(c.min) || 0, dist: c.dist || '', notes: c.notes || '', _bucket: 'cardio', _idx: i });
    });
    (Array.isArray(rec.eveningCardio) ? rec.eveningCardio : []).forEach(function(c, i) {
      out.push({ session: c.session || 'Evening', type: c.type, min: Number(c.min) || 0, dist: c.dist || '', notes: c.notes || '', _bucket: 'eveningCardio', _idx: i });
    });
    return out;
  }
  function resolvePplDayPlan(rec) {
    if (rec && (rec.day === 7 || rec.planDay === 7 || (rec.date && parseIso(rec.date).getDay() === 0))) return PLAN[7];
    var d = rec && rec.planDay;
    if (d === 4 && rec && rec.exercises) {
      var k4 = Object.keys(rec.exercises);
      if (k4.some(function(k) { return k.indexOf('d4_') === 0; }) && !k4.some(function(k) { return k.indexOf('d5_') === 0; })) {
        return Object.assign({}, PLAN[5], { dayName: 'Day 4 – Pull B' });
      }
    }
    if (d === 5 && rec && rec.exercises) {
      var k5 = Object.keys(rec.exercises);
      if (k5.some(function(k) { return k.indexOf('d5_') === 0; }) && !k5.some(function(k) { return k.indexOf('d4_') === 0; })) {
        return Object.assign({}, PLAN[4], { dayName: 'Day 5 – Push B' });
      }
    }
    return PLAN[d] || PLAN[1];
  }
  function getEffectivePlan(rec) {
    if (rec && (rec.day === 7 || rec.planDay === 7 || (rec.date && parseIso(rec.date).getDay() === 0))) return PLAN[7];
    if (rec && rec.isRestOverride && rec.planDay !== 7) return REST_LIGHT_PLAN;
    var prog = PRESET_CATALOG[state.activeProgramId] || PRESET_CATALOG.ppl_6day;
    if (!prog || prog.id === 'ppl_6day') return resolvePplDayPlan(rec);
    return (prog.days && prog.days[rec.planDay]) || resolvePplDayPlan(rec);
  }
  function buildSetLogs(saved, defaultSets, defaultReps, defaultWeight) {
    if (saved && Array.isArray(saved.setLogs) && saved.setLogs.length > 0) return saved.setLogs;
    var count = Math.max(1, Number(saved && saved.sets !== undefined ? saved.sets : defaultSets) || 3);
    var r = saved && saved.reps !== undefined ? saved.reps : defaultReps;
    var w = saved && saved.weight !== undefined ? saved.weight : defaultWeight;
    var arr = [];
    for (var i = 0; i < count; i++) arr.push({ reps: r, weight: w });
    return arr;
  }
  function formatSetSummary(setLogs, isIso) {
    if (!setLogs || !setLogs.length) return '';
    var first = setLogs[0];
    var uniform = setLogs.every(function(s) {
      return String(s.reps) === String(first.reps) && String(s.weight) === String(first.weight) && String(s.tag || '') === String(first.tag || '');
    });
    var uniTag = first.tag ? ('[' + first.tag + '] ') : '';
    if (isIso) {
      if (uniform) return uniTag + setLogs.length + '×' + (first.reps || 0) + 's' + ((first.weight !== '' && Number(first.weight) > 0) ? ' @ +' + first.weight + 'kg' : ' (BW)');
      return setLogs.map(function(s) {
        var tgi = s.tag ? '[' + s.tag + '] ' : '';
        return tgi + ((s.weight !== '' && Number(s.weight) > 0) ? (s.reps || 0) + 's (+' + s.weight + 'kg)' : (s.reps || 0) + 's');
      }).join(', ');
    }
    if (uniform) return uniTag + setLogs.length + '×' + first.reps + (first.weight !== '' && Number(first.weight) > 0 ? ' @ ' + first.weight + 'kg' : '');
    return setLogs.map(function(s) {
      var tg = s.tag ? '[' + s.tag + '] ' : '';
      return tg + ((s.weight !== '' && Number(s.weight) > 0) ? s.weight + 'kg×' : 'BW×') + (s.reps || 0);
    }).join(', ');
  }
  function calcEst1RM(weight, reps) {
    var w = Number(weight);
    if (!isFinite(w) || w <= 0) return 0;
    var r = (reps === '' || reps === null || reps === undefined) ? 1 : Number(reps);
    if (!isFinite(r) || r <= 0) return 0;
    return r <= 1 ? Math.round(w * 10) / 10 : Math.round(w * (1 + r / 30) * 10) / 10;
  }
  function getAllExercisesForDay(rec, isoOverride) {
    var activeIso = normalizeIsoKey(isoOverride || currentDate);
    const list = getEffectivePlan(rec).exercises.map(function(ex) {
      const saved = rec.exercises[ex.id] || {};
      const displayName = saved.customName ? saved.customName : (saved.useAlt ? ex.alt : ex.name);
      const setLogs = buildSetLogs(saved, ex.sets, ex.reps, getDefaultWeightForDate(displayName, activeIso));
      return {
        id: ex.id, isExtra: false,
        isIso: isIsometricExercise(displayName) && !/leg raise|knee raise|toes-to-bar|toes to bar|glute bridge|calf raise|lunge|squat|row/i.test(displayName),
        name: displayName, target: ex.target, done: !!saved.done, superset: !!saved.superset,
        setLogs: setLogs, sets: setLogs.length, reps: setLogs[0] ? setLogs[0].reps : ex.reps, weight: setLogs[0] ? setLogs[0].weight : ''
      };
    });
    (rec.extras || []).filter(function(ext) {
      return ext && ext.name && (!ext.ownerDate || normalizeIsoKey(ext.ownerDate) === activeIso);
    }).forEach(function(ext) {
      const setLogs = buildSetLogs(ext, 3, 12, getDefaultWeightForDate(ext.name, activeIso));
      list.push({
        id: ext.id, isExtra: true,
        isIso: isIsometricExercise(ext.name) && !/leg raise|knee raise|toes-to-bar|toes to bar|glute bridge|calf raise|lunge|squat|row/i.test(ext.name),
        name: ext.name, target: 'Extra', done: !!ext.done, superset: !!ext.superset,
        setLogs: setLogs, sets: setLogs.length, reps: setLogs[0] ? setLogs[0].reps : 12, weight: setLogs[0] ? setLogs[0].weight : ''
      });
    });
    return list;
  }
  function calcDayStats(iso) {
    const normIso = normalizeIsoKey(iso), rec = state.days[normIso];
    if (!rec) return { doneEx: 0, totalEx: 0, totalSets: 0, volume: 0, cardioMin: 0, waterMl: 0, split: null, hasWorkout: false };
    const plan = getEffectivePlan(rec), allEx = getAllExercisesForDay(rec, normIso);
    let doneEx = 0, totalSets = 0, volume = 0;
    allEx.forEach(function(ex) {
      if (!ex.done) return;
      doneEx++;
      (ex.setLogs || []).forEach(function(sl) {
        if (sl.tag === 'W') return;
        totalSets += 1;
        var r = Math.max(0, Number(sl.reps) || 0), w = Math.max(0, Number(sl.weight) || 0);
        if (!ex.isIso && w > 0) volume += r * w;
      });
    });
    const cardioMin = getCombinedCardio(rec).reduce(function(a, c) { return a + (Number(c.min) || 0); }, 0);
    return { doneEx: doneEx, totalEx: allEx.length, totalSets: totalSets, volume: volume, cardioMin: cardioMin, waterMl: rec.waterMl || 0, split: plan.split, hasWorkout: doneEx > 0 || cardioMin > 0 || !!rec.ended };
  }

  // Native Capacitor Bridge
  const WTNative = (function() {
    var cap = window.Capacitor, isNative = !!(cap && typeof cap.isNativePlatform === 'function' && cap.isNativePlatform());
    var P = (cap && cap.Plugins) ? cap.Plugins : {}, REST_NOTIF_ID = 7047, notifPermAsked = false;
    if (isNative && P.LiveUpdate && typeof P.LiveUpdate.ready === 'function') { try { P.LiveUpdate.ready().catch(function() {}); } catch (e) {} }
    function haptic(kind) {
      if (isNative && P.Haptics) {
        try {
          if (kind === 'success' && P.Haptics.notification) { P.Haptics.notification({ type: 'SUCCESS' }).catch(function() {}); return; }
          if (kind === 'heavy' && P.Haptics.impact) { P.Haptics.impact({ style: 'HEAVY' }).catch(function() {}); return; }
          if (P.Haptics.impact) { P.Haptics.impact({ style: 'LIGHT' }).catch(function() {}); return; }
        } catch (e) {}
      }
      try { if (navigator.vibrate) navigator.vibrate(kind === 'success' ? [45, 45, 90] : kind === 'heavy' ? [80, 50, 80] : 22); } catch (e) {}
    }
    async function scheduleRestNotif(sec) {
      if (!isNative || !P.LocalNotifications || sec <= 0) return;
      try {
        if (!notifPermAsked) {
          notifPermAsked = true;
          if (P.LocalNotifications.checkPermissions && P.LocalNotifications.requestPermissions) {
            var st = await P.LocalNotifications.checkPermissions();
            if (st && st.display !== 'granted') await P.LocalNotifications.requestPermissions();
          }
        }
        await P.LocalNotifications.cancel({ notifications: [{ id: REST_NOTIF_ID }] }).catch(function() {});
        await P.LocalNotifications.schedule({ notifications: [{ id: REST_NOTIF_ID, title: '⏰ Rest Done — Next Set!', body: 'Time to crush your next working set.', schedule: { at: new Date(Date.now() + sec * 1000), allowWhileIdle: true }, sound: state.restSoundEnabled ? undefined : null }] });
      } catch (e) {}
    }
    function cancelRestNotif() { if (isNative && P.LocalNotifications) try { P.LocalNotifications.cancel({ notifications: [{ id: REST_NOTIF_ID }] }).catch(function() {}); } catch (e) {} }
    async function saveAndShareFile(filename, dataStr, isBase64, shareTitle) {
      if (!isNative || !P.Filesystem) return false;
      try {
        var opts = { path: 'WorkoutTracker/' + filename, data: dataStr, directory: 'DOCUMENTS', recursive: true };
        if (!isBase64) opts.encoding = 'utf8';
        var res = await P.Filesystem.writeFile(opts);
        if (P.Share && res && res.uri) await P.Share.share({ title: shareTitle || filename, url: res.uri });
        return true;
      } catch (e) { return false; }
    }
    async function checkSelfHostedOta() {
      if (!isNative || !P.LiveUpdate) return { supported: false };
      try {
        var resp = await fetch(OTA_MANIFEST_URL + '?t=' + Date.now(), { cache: 'no-store' });
        if (!resp.ok) return { supported: true, error: 'Manifest HTTP ' + resp.status };
        var mf = await resp.json();
        if (!mf || !mf.version || !mf.url) return { supported: true, error: 'Invalid ota-manifest.json' };
        if (compareVersions(mf.version, APP_VERSION) <= 0) return { supported: true, upToDate: true, version: mf.version };
        setUpdateProgress(45, 'Downloading OTA bundle ' + mf.version + '...', false);
        await P.LiveUpdate.downloadBundle({ bundleId: mf.version, url: mf.url });
        setUpdateProgress(85, 'Staging ' + mf.version + ' (auto-rollback armed)...', false);
        await P.LiveUpdate.setNextBundle({ bundleId: mf.version });
        setUpdateProgress(100, 'OTA ' + mf.version + ' ready! Reloading...', true);
        showToast('OTA ' + mf.version + ' installed! Reloading...');
        setTimeout(function() { P.LiveUpdate.reload().catch(function() { location.reload(); }); }, 700);
        return { supported: true, updated: true, version: mf.version };
      } catch (err) { return { supported: true, error: String(err && err.message ? err.message : err) }; }
    }
    return { isNative: isNative, haptic: haptic, scheduleRestNotif: scheduleRestNotif, cancelRestNotif: cancelRestNotif, saveAndShareFile: saveAndShareFile, checkSelfHostedOta: checkSelfHostedOta };
  })();
  window.WTNative = WTNative;

  // Rest & Hold Timers
  function getRestEnabled() { return state.restTimerEnabled !== false; }
  function getRestDuration() { var v = Number(state.restTimerSec); return (v >= 30 && v <= 300) ? v : 90; }
  function playRestAlert() {
    try { if (navigator.vibrate) navigator.vibrate([120, 80, 120]); } catch (e) {}
    if (!state.restSoundEnabled) return;
    try {
      var AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      var ctx = new AudioCtx(), osc = ctx.createOscillator(), gain = ctx.createGain();
      osc.type = 'sine'; osc.frequency.value = 880; gain.gain.value = 0.08;
      osc.connect(gain); gain.connect(ctx.destination); osc.start();
      setTimeout(function() { osc.stop(); try { ctx.close(); } catch (e) {} }, 180);
    } catch (e) {}
  }
  function updateRestTimerUI() {
    var bar = document.getElementById('restTimerBar'), disp = document.getElementById('restTimerDisplay'), btn = document.getElementById('toggleRestTimerBtn');
    if (btn) { var en = getRestEnabled(); btn.classList.toggle('on', en); btn.textContent = en ? ('⏱ Rest: ' + getRestDuration() + 's ON') : '⏱ Rest: OFF'; }
    if (disp) disp.textContent = formatTimerSec(Math.max(0, restTimerRemaining));
    var timerOpen = restTimerRemaining > 0 && !!restTimerHandle;
    if (bar) bar.classList.toggle('open', timerOpen);
    document.body.classList.toggle('rest-open', timerOpen);
    var curDur = getRestDuration();
    document.querySelectorAll('[data-rest-preset]').forEach(function(b) { b.classList.toggle('active-preset', Number(b.dataset.restPreset) === curDur); });
  }
  function stopRestTimer() {
    if (restTimerHandle) { clearInterval(restTimerHandle); restTimerHandle = null; }
    restTimerEndAt = 0; restTimerRemaining = 0; updateRestTimerUI(); WTNative.cancelRestNotif();
  }
  function startRestTimer(sec) {
    if (!getRestEnabled()) return;
    if (restTimerHandle) { clearInterval(restTimerHandle); restTimerHandle = null; }
    var dur = sec || getRestDuration();
    restTimerEndAt = Date.now() + dur * 1000; restTimerRemaining = dur; updateRestTimerUI();
    WTNative.scheduleRestNotif(dur);
    restTimerHandle = setInterval(function() {
      restTimerRemaining = Math.max(0, Math.ceil((restTimerEndAt - Date.now()) / 1000));
      if (restTimerRemaining <= 0) { stopRestTimer(); playRestAlert(); showToast('⏰ Rest done — time for your next set!'); }
      else updateRestTimerUI();
    }, 500);
  }
  function resetIsoTimerIfRunning() {
    if (isoTimerHandle) { clearInterval(isoTimerHandle); isoTimerHandle = null; }
    isoTimerStartAt = 0; isoTimerSec = 0;
  }

  // Wake Lock
  let wakeLockSentinel = null, wakeLockWanted = !!state.wakeLockEnabled;
  async function requestWakeLock() {
    try {
      if (!('wakeLock' in navigator)) return false;
      wakeLockSentinel = await navigator.wakeLock.request('screen');
      wakeLockSentinel.addEventListener('release', function() { wakeLockSentinel = null; syncWakeLockBtn(); });
      syncWakeLockBtn(); return true;
    } catch (e) { wakeLockSentinel = null; syncWakeLockBtn(); return false; }
  }
  function releaseWakeLock() {
    if (wakeLockSentinel) { try { wakeLockSentinel.release(); } catch (e) {} wakeLockSentinel = null; }
    syncWakeLockBtn();
  }
  function syncWakeLockBtn() {
    var b = document.getElementById('toggleWakeLockBtn'); if (!b) return;
    if (!('wakeLock' in navigator)) { b.style.display = 'none'; return; }
    b.style.display = 'inline-flex';
    b.classList.toggle('wake-on', !!wakeLockSentinel || wakeLockWanted);
    b.textContent = wakeLockSentinel ? '📱 Awake ON' : '📱 Awake';
  }

  // PR & History helpers
  function getPreviousExerciseLog(exName, currentIso) {
    var key = normExKey(exName), dates = Object.keys(state.days || {}).sort().reverse();
    for (var i = 0; i < dates.length; i++) {
      if (dates[i] >= currentIso) continue;
      var rec = state.days[dates[i]]; if (!rec) continue;
      var list = getAllExercisesForDay(rec, dates[i]);
      for (var j = 0; j < list.length; j++) {
        if (list[j].done && normExKey(list[j].name) === key && list[j].setLogs && list[j].setLogs.length) return { date: dates[i], setLogs: list[j].setLogs, isIso: list[j].isIso };
      }
    }
    return null;
  }
  function getHistoricalBest(exName, currentIso) {
    var key = normExKey(exName), bestE1rm = 0, bestReps = 0, bestHoldScore = 0;
    Object.keys(state.days || {}).forEach(function(d) {
      if (d >= currentIso) return;
      var rec = state.days[d]; if (!rec) return;
      getAllExercisesForDay(rec, d).forEach(function(item) {
        if (!item.done || normExKey(item.name) !== key) return;
        (item.setLogs || []).forEach(function(sl) {
          if (sl.tag === 'W') return;
          var w = Number(sl.weight) || 0, r = Number(sl.reps) || 0;
          if (item.isIso) { var sc = w * 1000 + r; if (sc > bestHoldScore) bestHoldScore = sc; }
          else if (w > 0) { var e = calcEst1RM(w, r || 1); if (e > bestE1rm) bestE1rm = e; }
          else if (r > bestReps) bestReps = r;
        });
      });
    });
    return { bestE1rm: bestE1rm, bestReps: bestReps, bestHoldScore: bestHoldScore };
  }
  function checkExerciseLivePr(ex, currentIso) {
    if (!ex || !ex.done || !ex.setLogs || !ex.setLogs.length) return false;
    var prev = getHistoricalBest(ex.name, currentIso);
    if (ex.isIso) {
      var curHold = 0;
      ex.setLogs.forEach(function(sl) { if (sl.tag !== 'W') curHold = Math.max(curHold, (Number(sl.weight) || 0) * 1000 + (Number(sl.reps) || 0)); });
      return curHold > 0 && prev.bestHoldScore > 0 && curHold > prev.bestHoldScore;
    }
    var curE1rm = 0, curReps = 0;
    ex.setLogs.forEach(function(sl) {
      if (sl.tag === 'W') return;
      var w = Number(sl.weight) || 0, r = Number(sl.reps) || 0;
      if (w > 0) curE1rm = Math.max(curE1rm, calcEst1RM(w, r || 1));
      else curReps = Math.max(curReps, r);
    });
    if (curE1rm > 0) return prev.bestE1rm > 0 && curE1rm > prev.bestE1rm;
    return curReps > 0 && prev.bestE1rm === 0 && prev.bestReps > 0 && curReps > prev.bestReps;
  }

  // Confetti & Banner
  function fireConfetti() {
    try {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var cvs = document.getElementById('wtConfettiCanvas'); if (!cvs) return;
      var ctx = cvs.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), W = window.innerWidth, H = window.innerHeight;
      cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); cvs.style.display = 'block';
      var cs = getComputedStyle(document.body), colors = [cs.getPropertyValue('--green').trim() || '#22c55e', cs.getPropertyValue('--blue').trim() || '#38bdf8', '#facc15', '#f43f5e', '#ffffff'];
      var parts = [];
      for (var i = 0; i < 65; i++) {
        var ang = -Math.PI / 2 + (Math.random() - 0.5) * 1.45, spd = 6 + Math.random() * 10;
        parts.push({ x: W * (0.25 + Math.random() * 0.5), y: H * 0.22, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 2, w: 6 + Math.random() * 5, h: 4 + Math.random() * 4, rot: Math.random() * Math.PI * 2, vr: (Math.random() - 0.5) * 0.28, col: colors[i % colors.length], a: 1 });
      }
      var start = performance.now(); if (_confettiRaf) cancelAnimationFrame(_confettiRaf);
      function tick(now) {
        var elapsed = now - start; ctx.clearRect(0, 0, W, H); var alive = false;
        parts.forEach(function(p) {
          p.x += p.vx; p.y += p.vy; p.vy += 0.34; p.vx *= 0.99; p.rot += p.vr;
          if (elapsed > 950) p.a = Math.max(0, 1 - (elapsed - 950) / 550);
          if (p.a > 0.02 && p.y < H + 30) { alive = true; ctx.save(); ctx.globalAlpha = p.a; ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.col; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore(); }
        });
        if (alive && elapsed < 1550) _confettiRaf = requestAnimationFrame(tick); else { ctx.clearRect(0, 0, W, H); cvs.style.display = 'none'; _confettiRaf = null; }
      }
      _confettiRaf = requestAnimationFrame(tick);
    } catch (e) {}
  }
  function showCelebrationBanner(ico, title, sub) {
    var el = document.getElementById('wtCelebrateBanner'); if (!el) return;
    el.innerHTML = '<div class="cel-ico">' + ico + '</div><div><div class="cel-title">' + escapeHtml(title) + '</div><div class="cel-sub">' + escapeHtml(sub) + '</div></div>';
    el.classList.add('show'); clearTimeout(_celTimer); _celTimer = setTimeout(function() { el.classList.remove('show'); }, 3200);
  }

  // Streaks, Quests, Badges & RPG
  function computeStreakInfo() {
    var today = new Date(), todayIso = toIso(today), activeDates = {}, restDates = {};
    Object.keys(state.days || {}).forEach(function(iso) {
      if (iso > todayIso) return;
      var r = state.days[iso]; if (!r) return;
      var st = calcDayStats(iso);
      if (st.doneEx > 0 || st.cardioMin >= 15) activeDates[iso] = true;
      else if (r.isRestOverride || r.planDay === 7) restDates[iso] = true;
    });
    function walk(startD) {
      var cur = 0, freezesLeft = 1, since = 0, d = new Date(startD.getFullYear(), startD.getMonth(), startD.getDate());
      for (var i = 0; i < 400; i++) {
        var iso = toIso(d);
        if (activeDates[iso]) { cur++; since++; if (since >= 7 && freezesLeft < 1) { freezesLeft = 1; since = 0; } }
        else if (d.getDay() === 0 || restDates[iso]) {}
        else if (freezesLeft > 0) { freezesLeft--; since = 0; }
        else break;
        d.setDate(d.getDate() - 1);
      }
      return cur;
    }
    var sD = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (!activeDates[todayIso]) sD.setDate(sD.getDate() - 1);
    var current = walk(sD), best = current, allSorted = Object.keys(activeDates).sort();
    if (allSorted.length) {
      var run = 0, prevD = null;
      allSorted.forEach(function(iso) {
        var curD = parseIso(iso);
        run = (!prevD || Math.round((curD - prevD) / 86400000) <= 2) ? (run + 1) : 1;
        if (run > best) best = run; prevD = curD;
      });
    }
    var mult = current >= 30 ? 2.0 : (current >= 14 ? 1.5 : (current >= 7 ? 1.25 : (current >= 3 ? 1.1 : 1.0)));
    return { current: current, best: best, mult: mult, todayActive: !!activeDates[todayIso] };
  }
  function computeDailyQuests(iso) {
    var st = calcDayStats(normalizeIsoKey(iso)), goalMl = state.waterGoalMl || 3500;
    var quests = [
      { id: 'q_iron', ico: '🏋️', label: 'Iron Duty (3+ exercises)', xp: 50, done: st.doneEx >= 3 },
      { id: 'q_clear', ico: '💯', label: 'Full Split Clear (' + st.doneEx + '/' + st.totalEx + ')', xp: 75, done: st.totalEx > 0 && st.doneEx >= st.totalEx },
      { id: 'q_water', ico: '💧', label: 'Hydration Goal (' + (st.waterMl / 1000).toFixed(1) + '/' + (goalMl / 1000).toFixed(1) + 'L)', xp: 50, done: st.waterMl >= goalMl },
      { id: 'q_cardio', ico: '🏃', label: 'Cardio Burn (15+ min)', xp: 40, done: st.cardioMin >= 15 }
    ];
    var doneCnt = quests.filter(function(q) { return q.done; }).length;
    return { quests: quests, doneCnt: doneCnt, allClear: doneCnt === 4 };
  }
  function computeAchievements() {
    var dates = Object.keys(state.days || {}).sort(), totalWorkouts = 0, totalVolume = 0, waterGoalDays = 0, earlyBird = false, hasSunday = false, ny2027 = false;
    var monthCounts = {}, weekCardioMap = {}, prCount = 0, prSeen = {}, goalMl = state.waterGoalMl || 3500;
    dates.forEach(function(iso) {
      var r = state.days[iso]; if (!r) return;
      var st = calcDayStats(iso);
      if (st.doneEx > 0) { totalWorkouts++; monthCounts[iso.slice(0, 7)] = (monthCounts[iso.slice(0, 7)] || 0) + 1; if (iso >= '2026-12-24' && iso <= '2027-01-31') ny2027 = true; }
      totalVolume += st.volume; if (st.waterMl >= goalMl) waterGoalDays++;
      if (r.startedAt) { var hr = new Date(r.startedAt).getHours(); if (hr >= 4 && hr < 7) earlyBird = true; }
      var m = r.measurements || {}; if (r.selfie || m.waist || m.chest || m.arms) hasSunday = true;
      if (st.cardioMin > 0) { var wk = toIso(getMondayOf(parseIso(iso))); weekCardioMap[wk] = (weekCardioMap[wk] || 0) + st.cardioMin; }
      getAllExercisesForDay(r, iso).forEach(function(ex) {
        if (!ex.done) return;
        var k = normExKey(ex.name), sBest = 0;
        (ex.setLogs || []).forEach(function(sl) {
          if (sl.tag === 'W') return;
          var w = Math.max(0, Number(sl.weight) || 0), rp = Math.max(0, Number(sl.reps) || 0);
          sBest = Math.max(sBest, ex.isIso ? (rp > 0 ? w * 1000 + rp : 0) : (w > 0 && rp > 0 ? calcEst1RM(w, rp) : rp));
        });
        if (sBest > 0) { if (prSeen[k] !== undefined && sBest > prSeen[k]) prCount++; if (prSeen[k] === undefined || sBest > prSeen[k]) prSeen[k] = sBest; }
      });
    });
    var maxMonth = Object.keys(monthCounts).reduce(function(a, k) { return Math.max(a, monthCounts[k]); }, 0);
    var maxWeekCardio = Object.keys(weekCardioMap).reduce(function(a, k) { return Math.max(a, weekCardioMap[k]); }, 0);
    var streak = computeStreakInfo();
    return [
      { id: 'first_blood', ico: '🔥', name: 'First Blood', desc: 'Log 1+ workout', unlocked: totalWorkouts >= 1 },
      { id: 'streak_7', ico: '⚡', name: '7-Day Warrior', desc: 'Hit a 7-day streak', unlocked: streak.best >= 7 },
      { id: 'iron_month', ico: '👑', name: 'Iron Month', desc: '20+ sessions in 1 mo', unlocked: maxMonth >= 20 },
      { id: 'pr_hunter', ico: '🏆', name: 'PR Hunter', desc: 'Beat 3+ lift PRs', unlocked: prCount >= 3 },
      { id: 'pr_monarch', ico: '💎', name: 'PR Monarch', desc: 'Beat 10+ lift PRs', unlocked: prCount >= 10 },
      { id: 'hydro_homie', ico: '💧', name: 'Hydro Homie', desc: '7+ water-goal days', unlocked: waterGoalDays >= 7 },
      { id: 'cardio_eng', ico: '🏃', name: 'Cardio Engine', desc: '150+ min in 1 week', unlocked: maxWeekCardio >= 150 },
      { id: 'dawn_club', ico: '🌅', name: '5:30 AM Club', desc: 'Train before 7 AM', unlocked: earlyBird },
      { id: 'tonnage_10k', ico: '⚖️', name: 'Tonnage Club', desc: '10,000+ kg lifted', unlocked: totalVolume >= 10000 },
      { id: 'titan_100k', ico: '🦾', name: '100k Titan', desc: '100,000+ kg lifted', unlocked: totalVolume >= 100000 },
      { id: 'sunday_acc', ico: '📸', name: 'Accountable', desc: 'Sunday check-in/selfie', unlocked: hasSunday },
      { id: 'ny_2027', ico: '🎆', name: 'New Year 2027', desc: 'NYE / Jan 2027 grind', unlocked: ny2027 }
    ];
  }
  function computeRpgSummary() {
    var totalXp = 0, strXp = 0, endXp = 0, vitXp = 0, dexXp = 0, prSeen = {};
    Object.keys(state.days || {}).sort().forEach(function(iso) {
      var rec = state.days[iso]; if (!rec) return;
      var allEx = getAllExercisesForDay(rec, iso), doneCnt = 0, daySetXp = 0;
      allEx.forEach(function(ex) {
        if (!ex.done) return;
        doneCnt++;
        var cls = classifyExercise(ex.name), isCore = cls.group.indexOf('Abs') !== -1 || cls.group.indexOf('Mobility') !== -1 || ex.isIso;
        var k = normExKey(ex.name), bIso = 0, bE = 0, bBw = 0;
        (ex.setLogs || []).forEach(function(sl) {
          if (sl.tag === 'W') return;
          var bonus = (sl.tag === 'D' || sl.tag === 'F') ? 20 : 15;
          daySetXp += bonus; if (isCore) dexXp += bonus; else strXp += bonus;
          var w = Math.max(0, Number(sl.weight) || 0), r = Math.max(0, Number(sl.reps) || 0);
          if (ex.isIso && r > 0) bIso = Math.max(bIso, w * 1000 + r);
          else if (w > 0 && r > 0) bE = Math.max(bE, calcEst1RM(w, r));
          else if (r > 0) bBw = Math.max(bBw, r);
        });
        var prHit = false;
        if (ex.isIso && bIso > 0) { if (prSeen[k] !== undefined && bIso > prSeen[k]) prHit = true; prSeen[k] = Math.max(prSeen[k] || 0, bIso); }
        else if (bE > 0) { if (prSeen[k] !== undefined && bE > prSeen[k]) prHit = true; prSeen[k] = Math.max(prSeen[k] || 0, bE); }
        else if (bBw > 0) { var bk = k + ':bw'; if (prSeen[bk] !== undefined && bBw > prSeen[bk]) prHit = true; prSeen[bk] = Math.max(prSeen[bk] || 0, bBw); }
        if (prHit) { daySetXp += 100; strXp += 100; }
      });
      if (allEx.length > 0 && doneCnt === allEx.length) { daySetXp += 75; strXp += 75; }
      var cXp = Math.min(90, getCombinedCardio(rec).reduce(function(a, c) { return a + (Number(c.min) || 0); }, 0) * 3); endXp += cXp;
      var wXp = ((rec.waterMl || 0) >= (state.waterGoalMl || 3500)) ? 50 : 0; vitXp += wXp;
      var m = rec.measurements || {}, sXp = (m.waist || m.chest || m.arms || m.neck || m.thighs || rec.selfie) ? 120 : 0; dexXp += sXp;
      var rXp = (doneCnt === 0 && (rec.isRestOverride || rec.planDay === 7)) ? 40 : 0; vitXp += rXp;
      totalXp += daySetXp + cXp + wXp + sXp + rXp;
    });
    var streak = computeStreakInfo(), chestBonus = 0;
    Object.keys(state.days || {}).forEach(function(iso) { if (computeDailyQuests(iso).allClear) chestBonus += 100; });
    totalXp = Math.round((totalXp + chestBonus) * streak.mult);
    var level = Math.floor(Math.sqrt(totalXp / 100)) + 1, curB = Math.pow(level - 1, 2) * 100, nxtB = Math.pow(level, 2) * 100;
    var pct = Math.max(0, Math.min(100, Math.round(((totalXp - curB) / Math.max(1, nxtB - curB)) * 100)));
    var rank = level >= 35 ? 'S' : level >= 25 ? 'A' : level >= 17 ? 'B' : level >= 10 ? 'C' : level >= 5 ? 'D' : 'E';
    return { totalXp: totalXp, level: level, rank: rank, pct: pct, strXp: strXp, endXp: endXp, vitXp: vitXp, dexXp: dexXp, streak: streak, chestBonus: chestBonus };
  }
  function checkAndCelebrateMilestones() {
    var rpg = computeRpgSummary(), badges = computeAchievements(), unlockedIds = badges.filter(function(b) { return b.unlocked; }).map(function(b) { return b.id; });
    if (!Array.isArray(state.seenBadges)) { state.seenBadges = unlockedIds.slice(); state.lastKnownLevel = rpg.level; state.lastKnownRank = rpg.rank; saveState(); return; }
    if (!_bootedMilestones) { _bootedMilestones = true; if (!state.lastKnownLevel) state.lastKnownLevel = rpg.level; if (!state.lastKnownRank) state.lastKnownRank = rpg.rank; return; }
    var dirty = false;
    if (state.lastKnownRank && rpg.rank !== state.lastKnownRank && rpg.level > (state.lastKnownLevel || 1)) {
      showCelebrationBanner('⚔️', 'RANK UP! Rank ' + state.lastKnownRank + ' → Rank ' + rpg.rank, 'Level ' + rpg.level + ' • ' + rpg.totalXp.toLocaleString() + ' XP');
      fireConfetti(); WTNative.haptic('success'); state.lastKnownRank = rpg.rank; state.lastKnownLevel = rpg.level; dirty = true;
    } else if (state.lastKnownLevel && rpg.level > state.lastKnownLevel) {
      showCelebrationBanner('⚡', 'LEVEL UP! Level ' + rpg.level, 'Rank ' + rpg.rank + ' • Keep the streak alive!');
      fireConfetti(); WTNative.haptic('success'); state.lastKnownLevel = rpg.level; dirty = true;
    }
    var newly = badges.filter(function(b) { return b.unlocked && state.seenBadges.indexOf(b.id) === -1; });
    if (newly.length) {
      newly.forEach(function(b) { state.seenBadges.push(b.id); });
      showCelebrationBanner(newly[0].ico, 'Badge Unlocked: ' + newly[0].name + '!', newly[0].desc);
      fireConfetti(); WTNative.haptic('success'); dirty = true;
    }
    if (dirty) saveState();
  }

  function formatBackupAge() {
    var ts = Number(state.lastBackupAt) || 0;
    if (!ts) return 'Last backup: never';
    var days = Math.floor((Date.now() - ts) / 86400000);
    return days <= 0 ? 'Last backup: today' : 'Last backup: ' + days + 'd ago';
  }
  function updateBackupTimestamps() {
    try { localStorage.setItem('wt_backup_banner_dismissed', '1'); localStorage.setItem('wt_backup_dismissed_date', toIso(new Date())); } catch (e) {}
    var bEl = document.getElementById('pwaBackupBanner'); if (bEl) bEl.style.display = 'none';
    state.lastBackupAt = Date.now(); saveState();
    var txt = formatBackupAge();
    ['bannerBackupStale', 'modalBackupStale'].forEach(function(id) { var el = document.getElementById(id); if (el) el.textContent = txt; });
  }
  function getActivePresetShortName() {
    var prog = PRESET_CATALOG[state.activeProgramId] || PRESET_CATALOG.ppl_6day;
    return prog.id === 'ppl_6day' ? '6-Day PPL' : prog.name.split(' (')[0];
  }

  // Rendering: Today
  function renderToday() {
    window.currentDate = normalizeIsoKey(window.currentDate);
    var rec = getDayReadOnly(window.currentDate);
    if (parseIso(window.currentDate).getDay() === 0) { rec.planDay = 7; rec.day = 7; }
    var presetLbl = getActivePresetShortName();
    document.getElementById('hdrSubtitle').textContent = (state.profile && state.profile.name) ? (state.profile.name + ' • ' + presetLbl) : (presetLbl + ' • Cardio');
    document.getElementById('datePicker').value = window.currentDate;

    var prog = PRESET_CATALOG[state.activeProgramId] || PRESET_CATALOG.ppl_6day, pDays = prog.days || PLAN;
    var shortDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    document.getElementById('dayStrip').innerHTML = shortDays.map(function(lbl, idx) {
      var dNum = idx + 1, dObj = pDays[dNum] || PLAN[dNum], sub = dNum === 7 ? 'Rec' : (dObj ? dObj.short : '');
      return '<div class="day-chip ' + (rec.planDay === dNum ? 'active' : '') + '" aria-disabled="true" style="cursor:default;pointer-events:none;"><strong>' + lbl + '</strong>' + escapeHtml(sub) + '</div>';
    }).join('');

    var plan = getEffectivePlan(rec), isRest = plan.split === 'rest';
    document.getElementById('splitBanner').innerHTML =
      '<div class="split-banner split-' + plan.split + '"><div><h2>' + (rec.isRestOverride ? 'Rest / Light Recovery Day' : plan.dayName) + '</h2><p>' + plan.muscles + '</p></div><span class="badge">' + (rec.isRestOverride ? 'REST DAY' : (isRest ? 'SUNDAY' : plan.split.toUpperCase())) + '</span></div>';

    var restBtnEl = document.getElementById('toggleRestModeBtn');
    restBtnEl.style.display = rec.planDay === 7 ? 'none' : 'inline-flex';
    restBtnEl.textContent = rec.isRestOverride ? '🏋️ Back to Planned Split' : '🧘 Switch to Rest / Light Day';
    document.getElementById('workoutCardTitle').textContent = rec.isRestOverride ? 'Rest / Light Bodyweight & Mobility' : (rec.planDay === 7 ? 'Sunday Bodyweight & Mobility' : 'Tap Exercises to Complete');

    var smCard = document.getElementById('sundayMeasureCard');
    if (rec.planDay === 7) {
      smCard.style.display = 'block';
      var m = rec.measurements || {}, unit = m.unit || state.measureUnit || 'in';
      document.getElementById('measureUnitLabel').textContent = unit;
      document.querySelectorAll('.u-lbl').forEach(function(el) { el.textContent = unit; });
      document.getElementById('mWeight').value = rec.bodyWeight || '';
      document.getElementById('mWaist').value = m.waist || '';
      document.getElementById('mChest').value = m.chest || '';
      document.getElementById('mArms').value = m.arms || '';
      document.getElementById('mNeck').value = m.neck || '';
      document.getElementById('mThighs').value = m.thighs || '';
      updateSundayMeasurePreview(rec);
    } else smCard.style.display = 'none';

    var allEx = getAllExercisesForDay(rec), doneCount = 0, livePrCount = 0;
    document.getElementById('exerciseList').innerHTML = allEx.map(function(ex) {
      if (ex.done) doneCount++;
      var isLivePr = checkExerciseLivePr(ex, currentDate); if (isLivePr) livePrCount++;
      var isOpen = expandedExId === ex.id, badges = '';
      if (isLivePr) badges += '<span class="tag-mini tag-livepr">🏆 NEW PR</span>';
      if (ex.isIso) badges += '<span class="tag-mini tag-iso">⏱ HOLD</span>';
      if (ex.superset) badges += '<span class="tag-mini tag-ss">⚡ SS</span>';
      if (ex.isExtra) badges += '<span class="tag-mini tag-extra">EXTRA</span>';
      var best = getHistoricalBest(ex.name, currentDate), bestTxt = '';
      if (ex.isIso && best.bestHoldScore > 0) { var hw = Math.floor(best.bestHoldScore / 1000), hs = best.bestHoldScore % 1000; bestTxt = hs + 's' + (hw > 0 ? ' +' + hw + 'kg' : ''); }
      else if (best.bestE1rm > 0) bestTxt = '1RM~' + best.bestE1rm + 'kg';
      else if (best.bestReps > 0) bestTxt = 'Best: ' + best.bestReps + 'r';
      var bestPill = bestTxt ? ('<span class="ex-best-pill">' + bestTxt + '</span>') : '';

      var inputsHtml = '';
      if (isOpen) {
        var extFlag = ex.isExtra ? '1' : '0', prevObj = getPreviousExerciseLog(ex.name, currentDate);
        var kNote = normExKey(ex.name);
        var noteRow = '<div class="ex-setup-note-row"><input type="text" data-setup-note="' + escapeHtml(kNote) + '" placeholder="Setup note (seat/pin/grip)..." value="' + escapeHtml(state.setupNotes[kNote] || '') + '" /></div>';
        var prevBar = '<div class="prev-ref-row"><span>' + (prevObj ? ('Prev (' + prevObj.date.slice(5) + '): <strong>' + escapeHtml(formatSetSummary(prevObj.setLogs, prevObj.isIso)) + '</strong>') : 'No previous session logged') + '</span><div class="prev-ref-btns">' + (prevObj ? '<button class="mini-btn blue" data-copy-prev="' + ex.id + '|' + extFlag + '">Copy</button>' : '') + (!ex.isIso ? '<button class="mini-btn" data-bump-ex="' + ex.id + '|' + extFlag + '|w">+2.5kg</button>' : '') + '<button class="mini-btn" data-bump-ex="' + ex.id + '|' + extFlag + '|r">' + (ex.isIso ? '+5s' : '+1r') + '</button><button class="mini-btn amber" data-hist-ex="' + escapeHtml(ex.name) + '">📈</button></div></div>';
        var rowsHtml = ex.setLogs.map(function(sl, sIdx) {
          var tg = sl.tag || '', bCls = tg === 'W' ? ' tag-w' : (tg === 'D' ? ' tag-d' : (tg === 'F' ? ' tag-f' : '')), rpe = sl.rpe || '';
          return '<div class="set-row set-row-v615"><div class="set-badge' + bCls + '" role="button" tabindex="0" data-cycle-tag="' + ex.id + '|' + extFlag + '|' + sIdx + '">' + (tg || ('S' + (sIdx + 1))) + '</div><input type="number" inputmode="numeric" min="1" value="' + escapeHtml(sl.reps !== undefined ? sl.reps : '') + '" placeholder="' + (ex.isIso ? 'Sec' : 'Reps') + '" data-set-field="' + ex.id + '|' + extFlag + '|' + sIdx + '|reps" /><input type="number" inputmode="decimal" step="0.5" min="0" value="' + escapeHtml(sl.weight !== undefined ? sl.weight : '') + '" placeholder="' + (ex.isIso ? '+kg' : 'kg') + '" data-set-field="' + ex.id + '|' + extFlag + '|' + sIdx + '|weight" /><select data-set-field="' + ex.id + '|' + extFlag + '|' + sIdx + '|rpe"><option value=""' + (rpe === '' ? ' selected' : '') + '>—</option><option value="7"' + (rpe === '7' ? ' selected' : '') + '>7</option><option value="8"' + (rpe === '8' ? ' selected' : '') + '>8</option><option value="9"' + (rpe === '9' ? ' selected' : '') + '>9</option><option value="10"' + (rpe === '10' ? ' selected' : '') + '>10</option></select>' + (ex.setLogs.length > 1 ? '<button class="set-del-btn" data-del-set="' + ex.id + '|' + extFlag + '|' + sIdx + '">✕</button>' : '<div></div>') + '</div>';
        }).join('');
        inputsHtml = '<div class="ex-inputs">' + noteRow + prevBar + '<div class="set-header-row set-header-row-v615"><span>Set</span><span>' + (ex.isIso ? 'Hold (s)' : 'Reps') + '</span><span>' + (ex.isIso ? 'Extra kg' : 'Weight') + '</span><span>RPE</span><span></span></div>' + rowsHtml + '<button class="add-set-btn" data-add-set="' + ex.id + '|' + extFlag + '">' + (ex.isIso ? '+ Add Hold Set' : '+ Add Set') + '</button></div>';
      }
      return '<div class="ex-item ' + (ex.done ? 'done' : '') + (ex.superset ? ' is-ss' : '') + '"><div class="ex-top"><button class="check-btn" data-toggle-ex="' + ex.id + '|' + (ex.isExtra ? '1' : '0') + '">' + (ex.done ? '✓' : '') + '</button><div class="ex-info" role="button" tabindex="0" data-expand-ex="' + ex.id + '"><div class="ex-name">' + escapeHtml(ex.name) + badges + '</div><div class="ex-meta">' + escapeHtml(ex.target + ' • ' + formatSetSummary(ex.setLogs, ex.isIso)) + bestPill + '</div></div><div class="ex-actions"><button class="mini-btn ' + (ex.superset ? 'amber' : '') + '" data-ss-ex="' + ex.id + '|' + (ex.isExtra ? '1' : '0') + '">⚡SS</button>' + (!ex.isExtra ? '<button class="mini-btn blue" data-swap-lib="' + ex.id + '">Swap</button>' : '<button class="mini-btn red" data-del-extra="' + ex.id + '">✕</button>') + '</div></div>' + inputsHtml + '</div>';
    }).join('');

    var splitNames = { push: 'PUSH', pull: 'PULL', legs: 'LEGS', rest: 'RECOVERY' };
    var subLbl = 'Split: ' + (splitNames[plan.split] || plan.split.toUpperCase()) + ' • ' + (rec.isRestOverride ? 'Rest / Light' : plan.short);
    if (rec.startedAt) { var dm = Math.max(1, Math.round(((rec.completedAt || Date.now()) - rec.startedAt) / 60000)); if (dm <= 240) subLbl += ' • ⏱ ' + dm + 'm'; }
    document.getElementById('workoutSplitSubLabel').textContent = subLbl;
    document.getElementById('workoutProgressText').textContent = doneCount + ' / ' + allEx.length + ' done';

    var liveSt = calcDayStats(currentDate);
    document.getElementById('liveSetsVal').textContent = liveSt.totalSets;
    document.getElementById('liveVolVal').textContent = Math.round(liveSt.volume).toLocaleString() + ' kg';
    document.getElementById('livePrVal').textContent = livePrCount;
    updateRestTimerUI(); syncWakeLockBtn();

    var weekCardio = getWeekDates(0).reduce(function(sum, iso) { return sum + calcDayStats(iso).cardioMin; }, 0);
    document.getElementById('weeklyCardioText').textContent = 'Week: ' + weekCardio + ' / 150–300 min';
    document.getElementById('weeklyCardioBar').style.width = Math.min(100, (weekCardio / 300) * 100) + '%';

    var pastDay = isDayPassed(currentDate), morningLocked = pastDay || !!rec.ended;
    document.getElementById('cardioLockBadge').textContent = pastDay ? '🔒 Past Day Locked' : (rec.ended ? '🌇 Evening Open' : 'Open Today');
    document.querySelectorAll('#morningCardioPresets .chip-btn').forEach(function(b) { b.disabled = morningLocked; b.style.opacity = morningLocked ? '0.45' : '1'; });
    document.querySelectorAll('#eveningCardioPresets .chip-btn').forEach(function(b) { b.disabled = pastDay; b.style.opacity = pastDay ? '0.45' : '1'; });
    var comb = getCombinedCardio(rec);
    document.getElementById('cardioList').innerHTML = comb.length ? comb.map(function(c) {
      var isEv = c._bucket === 'eveningCardio', rl = pastDay || (!isEv && !!rec.ended);
      return '<div class="cardio-row"><div class="cardio-row-main" ' + (rl ? '' : 'data-edit-cardio="' + c._bucket + '|' + c._idx + '"') + '><strong>' + (isEv ? '🌇 Evening' : '🌅 Morning') + ' • ' + escapeHtml(c.type) + ' — ' + c.min + ' min</strong><div class="muted">' + (c.dist ? c.dist + ' km • ' : '') + (c.notes ? escapeHtml(c.notes) : (rl ? 'Locked' : 'Tap to edit')) + '</div></div>' + (rl ? '<span class="badge">🔒</span>' : '<button class="danger-mini" data-del-cardio="' + c._bucket + '|' + c._idx + '">✕</button>') + '</div>';
    }).join('') : '<div class="muted" style="padding:4px 2px;">No cardio logged today. Tap a preset above to add.</div>';

    var goal = state.waterGoalMl || 3500, wMl = rec.waterMl || 0, pct = Math.min(100, Math.round((wMl / goal) * 100));
    document.getElementById('waterLockBadge').textContent = pastDay ? '🔒 Past Day Locked' : (rec.ended ? '💧 Open Post-Lock' : 'Open Today');
    document.querySelectorAll('[data-water]').forEach(function(b) { b.disabled = pastDay; b.style.opacity = pastDay ? '0.45' : '1'; });
    var qW = document.getElementById('quickWaterPill'); if (qW) { qW.disabled = pastDay; qW.style.opacity = pastDay ? '0.45' : '1'; }
    document.getElementById('hdrWater').textContent = (wMl / 1000).toFixed(2) + 'L';
    document.getElementById('waterGoalLabel').textContent = (goal / 1000).toFixed(1);
    document.getElementById('waterTotalText').textContent = wMl + ' ml (' + (wMl / 1000).toFixed(2) + ' L)';
    document.getElementById('waterPctText').textContent = pct + '% of goal';
    document.getElementById('waterBar').style.width = pct + '%';
    document.getElementById('bodyWeightInput').value = rec.bodyWeight || '';
    document.getElementById('dayNotesInput').value = rec.notes || '';
    document.getElementById('dayStatusLabel').textContent = rec.ended ? '✓ Logged & Locked' : 'In Progress';

    // Banners & RPG HUD
    var banner = document.getElementById('pwaBackupBanner');
    if (banner) {
      var wd = parseIso(currentDate).getDay(), isW = (wd === 0 || wd === 6), _dF = null, _dD = null;
      try { _dF = localStorage.getItem('wt_backup_banner_dismissed'); _dD = localStorage.getItem('wt_backup_dismissed_date'); } catch (e) {}
      banner.style.display = (isW && !(_dF === '1' || _dD === toIso(new Date()) || state.backupBannerDismissedDate === currentDate)) ? 'block' : 'none';
      var bs = document.getElementById('bannerBackupStale'); if (bs) bs.textContent = formatBackupAge();
    }
    var dupSun = document.getElementById('dupPrevSundayBtn'); if (dupSun) dupSun.style.display = (rec.planDay === 7) ? 'inline-flex' : 'none';
    var nyEl = document.getElementById('ny2027Banner');
    if (nyEl) { var nIso = toIso(new Date()); nyEl.style.display = (nIso >= '2026-12-24' && nIso <= '2027-01-15' && !state.ny2027Dismissed) ? 'block' : 'none'; }

    var rpgCard = document.getElementById('rpgHudCard');
    if (rpgCard) {
      rpgCard.style.display = state.rpgEnabled ? 'block' : 'none';
      if (state.rpgEnabled) {
        var r = computeRpgSummary(), badges = computeAchievements(), uCnt = badges.filter(function(b) { return b.unlocked; }).length;
        document.getElementById('rpgRankBadge').textContent = 'Rank ' + r.rank + ' • Lv ' + r.level;
        document.getElementById('rpgXpText').textContent = r.totalXp.toLocaleString() + ' XP';
        document.getElementById('rpgXpBar').style.width = r.pct + '%';
        document.getElementById('rpgStreakBadge').textContent = '🔥 ' + r.streak.current + 'd' + (r.streak.best > r.streak.current ? (' (Best ' + r.streak.best + ')') : '');
        var mB = document.getElementById('rpgMultBadge'); mB.style.display = r.streak.mult > 1 ? 'inline-flex' : 'none'; mB.textContent = r.streak.mult + '× XP';
        document.getElementById('rpgTrophyCount').textContent = '🏅 ' + uCnt + '/' + badges.length;
        document.getElementById('rpgStatsGrid').innerHTML = '<div class="rpg-stat-box"><small>STR</small><strong>' + r.strXp + '</strong></div><div class="rpg-stat-box"><small>END</small><strong>' + r.endXp + '</strong></div><div class="rpg-stat-box"><small>VIT</small><strong>' + r.vitXp + '</strong></div><div class="rpg-stat-box"><small>DEX</small><strong>' + r.dexXp + '</strong></div>';
        document.getElementById('rpgGoal2027Host').innerHTML = state.nyGoal2027 ? '<div class="ny-goal-pill"><span>🎯 <strong>2027 Goal:</strong> ' + escapeHtml(state.nyGoal2027) + '</span><button class="mini-btn" id="editNyGoalInlineBtn" type="button">✎</button></div>' : '';
        var qD = computeDailyQuests(currentDate);
        document.getElementById('rpgDailyQuestsHost').innerHTML = '<div class="quest-list">' + qD.quests.map(function(q) { return '<div class="quest-item ' + (q.done ? 'done' : '') + '"><span class="q-left"><span>' + (q.done ? '✅' : '⬜') + '</span><span>' + q.ico + ' ' + escapeHtml(q.label) + '</span></span><span class="q-xp">+' + q.xp + ' XP</span></div>'; }).join('') + '</div><div class="quest-chest ' + (qD.allClear ? 'unlocked' : '') + '">' + (qD.allClear ? '🎁 Daily Quest Chest UNLOCKED! (+100 Bonus XP)' : ('🎁 Complete all 4 quests (' + qD.doneCnt + '/4) for +100 Bonus XP')) + '</div>';
        document.getElementById('rpgQuestsList').innerHTML = '• Sets: +15 XP (D/F +20) • Full Clear: +75 XP • New PR: +100 XP<br>• Water Goal: +50 XP • Cardio: +3/min (max 90) • Sun Check-In: +120 XP';
      }
    }
  }

  // Rendering: Weekly & Monthly
  function renderBarSvg(items, maxVal, color, unit) {
    const w = 320, h = 125, barW = 28, gap = 15, topPad = 18, botPad = 24, chartH = h - topPad - botPad, safeMax = Math.max(maxVal, 1);
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" style="width:100%;height:auto;display:block;">' + items.map(function(it, i) {
      const x = 14 + i * (barW + gap), bh = Math.round((it.val / safeMax) * chartH), y = topPad + (chartH - bh);
      return '<rect x="' + x + '" y="' + y + '" width="' + barW + '" height="' + Math.max(bh, 2) + '" rx="6" style="fill:' + color + ';" fill-opacity="' + (it.val > 0 ? 0.9 : 0.18) + '" /><text x="' + (x + barW / 2) + '" y="' + (y - 5) + '" text-anchor="middle" style="fill:var(--text);" font-size="9" font-weight="700">' + (it.val > 0 ? it.val + unit : '') + '</text><text x="' + (x + barW / 2) + '" y="' + (h - 7) + '" text-anchor="middle" style="fill:var(--muted);" font-size="10" font-weight="700">' + it.label + '</text>';
    }).join('') + '</svg>';
  }
  function renderWeekly() {
    var dates = getWeekDates(weekOffset), prevDates = getWeekDates(weekOffset - 1), labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    document.getElementById('weekRangeLabel').textContent = dates[0] + ' → ' + dates[6];
    var sessions = 0, sets = 0, cardio = 0, waterSum = 0, pSets = 0, pCardio = 0, pWater = 0, sSer = [], wSer = [];
    dates.forEach(function(iso, i) { var s = calcDayStats(iso); if (s.hasWorkout && s.split !== 'rest') sessions++; sets += s.totalSets; cardio += s.cardioMin; waterSum += s.waterMl; sSer.push({ label: labels[i], val: s.totalSets }); wSer.push({ label: labels[i], val: Number((s.waterMl / 1000).toFixed(1)) }); });
    prevDates.forEach(function(iso) { var s = calcDayStats(iso); pSets += s.totalSets; pCardio += s.cardioMin; pWater += s.waterMl; });
    function dSp(d, u) { return d ? '<span class="delta ' + (d > 0 ? 'delta-good' : 'delta-warn') + '">' + (d > 0 ? '+' : '') + d + u + '</span>' : ''; }
    var hasP = pSets > 0 || pCardio > 0 || pWater > 0, wDiff = Math.round(((waterSum - pWater) / 7 / 1000) * 100) / 100;
    document.getElementById('weeklyKpis').innerHTML =
      '<div class="kpi"><div class="label">Strength Sessions</div><div class="val" style="color:var(--green);">' + sessions + '</div></div>' +
      '<div class="kpi"><div class="label">Total Sets</div><div class="val">' + sets + (hasP ? dSp(sets - pSets, '') : '') + '</div></div>' +
      '<div class="kpi"><div class="label">Weekly Cardio</div><div class="val" style="color:var(--amber);">' + cardio + ' min' + (hasP ? dSp(cardio - pCardio, 'm') : '') + '</div></div>' +
      '<div class="kpi"><div class="label">Avg Water / Day</div><div class="val" style="color:var(--blue);">' + (waterSum / 7 / 1000).toFixed(2) + ' L' + (hasP && Math.abs(wDiff) >= 0.05 ? dSp(wDiff, 'L') : '') + '</div></div>';
    document.getElementById('weeklySvgChart').innerHTML = renderBarSvg(sSer, Math.max.apply(null, sSer.map(function(x) { return x.val; }).concat([15])), 'var(--green)', '');
    document.getElementById('weeklyWaterChart').innerHTML = renderBarSvg(wSer, Math.max.apply(null, wSer.map(function(x) { return x.val; }).concat([(state.waterGoalMl || 3500) / 1000])), 'var(--blue)', 'L');
    document.getElementById('weeklyCoachBox').innerHTML = '• Logged ' + sessions + ' strength sessions this week.<br>• Cardio: ' + cardio + ' / 150–300 min target.<br>• Avg water: ' + (waterSum / 7 / 1000).toFixed(2) + ' L/day.';
  }
  function computeMonthStats(year, month) {
    var first = new Date(year, month, 1), daysInMonth = new Date(year, month + 1, 0).getDate();
    var title = first.toLocaleString('en-US', { month: 'long', year: 'numeric' }), mPref = year + '-' + String(month + 1).padStart(2, '0');
    var sessions = 0, sets = 0, cardio = 0, waterSum = 0, waterDays = 0, cells = [];
    for (var d = 1; d <= daysInMonth; d++) {
      var iso = mPref + '-' + String(d).padStart(2, '0'), st = calcDayStats(iso), rD = state.days[iso];
      if (st.hasWorkout && st.split !== 'rest') sessions++; sets += st.totalSets; cardio += st.cardioMin;
      if (st.waterMl > 0) { waterSum += st.waterMl; waterDays++; }
      var cs = st.hasWorkout ? st.split : (rD && (rD.ended || rD.waterMl > 0) ? (rD.planDay === 7 ? 'rest' : getEffectivePlan(rD).split) : null);
      cells.push({ day: d, split: cs, iso: iso });
    }
    var exPrMap = {}, measureEntries = [], mEnd = mPref + '-' + String(daysInMonth).padStart(2, '0');
    Object.keys(state.days).sort().forEach(function(iso) {
      if (iso > mEnd) return;
      var rec = state.days[iso]; if (!rec) return;
      var m = rec.measurements || {};
      if (m.waist || m.chest || m.arms || m.neck || m.thighs || (rec.bodyWeight && (rec.planDay === 7 || parseIso(iso).getDay() === 0))) {
        var u = m.unit || state.measureUnit || 'in', c = calcBodyComp(rec.bodyWeight, m.waist, m.neck, u, state.heightCm, state.profile && state.profile.gender);
        measureEntries.push({ date: iso, unit: u, weight: rec.bodyWeight ? Number(rec.bodyWeight) : null, waist: m.waist ? Number(m.waist) : null, chest: m.chest ? Number(m.chest) : null, arms: m.arms ? Number(m.arms) : null, thighs: m.thighs ? Number(m.thighs) : null, bf: c.bf, lean: c.lean });
      }
      getAllExercisesForDay(rec, iso).forEach(function(ex) {
        if (!ex.done) return;
        var k = normExKey(ex.name);
        (ex.setLogs || []).forEach(function(sl) {
          if (sl.tag === 'W') return;
          var w = Number(sl.weight) || 0, r = Number(sl.reps) || 0;
          if (ex.isIso && r > 0) { var sc = w * 1000 + r; if (!exPrMap[k] || sc > (exPrMap[k].isoScore || 0)) exPrMap[k] = { name: ex.name, group: classifyExercise(ex.name).group, isIso: true, isBw: false, weight: w, reps: r, e1rm: 0, isoScore: sc, date: iso, hitThisMonth: iso.indexOf(mPref) === 0 }; }
          else if (w > 0) { var e = calcEst1RM(w, r || 1); if (!exPrMap[k] || exPrMap[k].isBw || e > exPrMap[k].e1rm) exPrMap[k] = { name: ex.name, group: classifyExercise(ex.name).group, isIso: false, isBw: false, weight: w, reps: r || 1, e1rm: e, date: iso, hitThisMonth: iso.indexOf(mPref) === 0 }; }
          else if (r > 0 && (!exPrMap[k] || (exPrMap[k].isBw && r > exPrMap[k].reps))) exPrMap[k] = { name: ex.name, group: classifyExercise(ex.name).group, isIso: false, isBw: true, weight: 0, reps: r, e1rm: 0, date: iso, hitThisMonth: iso.indexOf(mPref) === 0 };
        });
      });
    });
    var musclePrMap = {};
    Object.keys(exPrMap).forEach(function(k) { var it = exPrMap[k]; if (it.isIso || it.isBw) return; if (!musclePrMap[it.group] || it.e1rm > musclePrMap[it.group].e1rm) musclePrMap[it.group] = it; });
    return { title: title, firstDow: (first.getDay() + 6) % 7, sessions: sessions, sets: sets, cardio: cardio, avgWater: waterDays ? (waterSum / waterDays / 1000).toFixed(2) : '0.00', exPrMap: exPrMap, musclePrMap: musclePrMap, measureEntries: measureEntries, cells: cells };
  }
  function renderMonthly() {
    var now = new Date(), target = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1), ms = computeMonthStats(target.getFullYear(), target.getMonth());
    document.getElementById('monthLabel').textContent = ms.title;
    document.getElementById('monthlyKpis').innerHTML = '<div class="kpi"><div class="label">Workouts Logged</div><div class="val" style="color:var(--green);">' + ms.sessions + '</div></div><div class="kpi"><div class="label">Total Sets</div><div class="val">' + ms.sets + '</div></div><div class="kpi"><div class="label">Total Cardio</div><div class="val" style="color:var(--amber);">' + ms.cardio + ' min</div></div><div class="kpi"><div class="label">Avg Water (Logged)</div><div class="val" style="color:var(--blue);">' + ms.avgWater + ' L</div></div>';
    var hmEl = document.getElementById('monthlyHeatmap');
    hmEl.innerHTML = ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function(h) { return '<div class="hm-head">' + h + '</div>'; }).join('') + new Array(ms.firstDow).fill('<div></div>').join('') + ms.cells.map(function(c) { return '<button type="button" class="hm-cell ' + (c.split ? 'hm-' + c.split : '') + '" data-jump-day="' + c.iso + '" style="cursor:pointer;">' + c.day + '</button>'; }).join('');
    hmEl.onclick = function(ev) { var b = ev.target && ev.target.closest('[data-jump-day]'); if (!b) return; window.currentDate = b.getAttribute('data-jump-day'); expandedExId = null; document.querySelectorAll('.nav-btn').forEach(function(n) { n.classList.toggle('active', n.dataset.tab === 'today'); }); document.querySelectorAll('.tab-view').forEach(function(v) { v.classList.toggle('active', v.id === 'tab-today'); }); renderToday(); showToast('Opened ' + window.currentDate); };
    renderTransformationGallery();
    var badges = computeAchievements(), uCnt = badges.filter(function(b) { return b.unlocked; }).length;
    document.getElementById('trophyCountLabel').textContent = uCnt + ' / ' + badges.length + ' unlocked';
    document.getElementById('monthlyTrophyGrid').innerHTML = badges.map(function(b) { return '<div class="trophy-card ' + (b.unlocked ? 'unlocked' : 'locked') + '"><div class="trophy-ico">' + b.ico + '</div><div class="trophy-name">' + escapeHtml(b.name) + '</div><div class="trophy-desc">' + escapeHtml(b.desc) + '</div></div>'; }).join('');
    var mGroups = Object.keys(ms.musclePrMap).sort();
    document.getElementById('monthlyMusclePrList').innerHTML = mGroups.length ? mGroups.map(function(g) { var i = ms.musclePrMap[g]; return '<div class="pr-card-row"><div class="pr-top"><strong>' + escapeHtml(g) + '</strong><span class="badge">1RM ~' + i.e1rm + ' kg</span></div><div class="pr-sub"><span>' + escapeHtml(i.name) + ' • ' + i.weight + ' kg × ' + i.reps + '</span><span class="tag-mini ' + (i.hitThisMonth ? 'tag-newpr' : 'tag-carry') + '">' + (i.hitThisMonth ? '🔥 NEW PR' : 'Carried') + '</span></div></div>'; }).join('') : '<div class="muted">Log weights on completed exercises to calculate Muscle Group PRs.</div>';
    var prList = Object.keys(ms.exPrMap).map(function(k) { return ms.exPrMap[k]; }).sort(function(a, b) { return b.e1rm - a.e1rm; });
    document.getElementById('monthlyPrList').innerHTML = prList.length ? prList.map(function(i) { return '<div class="pr-card-row"><div class="pr-top"><strong>' + escapeHtml(i.name) + '</strong><span class="badge">' + (i.isIso ? (i.reps + 's') : (i.isBw ? ('BW × ' + i.reps) : (i.weight + ' kg × ' + i.reps))) + '</span></div><div class="pr-sub"><span>' + escapeHtml(i.group) + '</span><span class="tag-mini ' + (i.hitThisMonth ? 'tag-newpr' : 'tag-carry') + '">' + (i.hitThisMonth ? 'NEW' : i.date) + '</span></div></div>'; }).join('') : '<div class="muted">No PRs logged yet.</div>';
    document.getElementById('monthlyCoachBox').innerHTML = '• Completed <strong>' + ms.sessions + '</strong> sessions and <strong>' + ms.sets + '</strong> working sets in ' + ms.title + '.<br>• Total cardio: <strong>' + ms.cardio + ' min</strong> • Avg water: <strong>' + ms.avgWater + ' L/day</strong>.';
  }

  // Chat
  function renderChat() { var box = document.getElementById('chatBox'); box.innerHTML = state.chat.map(function(m) { return '<div class="msg ' + m.role + '">' + escapeHtml(m.text) + '</div>'; }).join(''); box.scrollTop = box.scrollHeight; }
  function pushChat(role, text) { state.chat.push({ role: role, text: text }); if (state.chat.length > 60) state.chat = state.chat.slice(-60); saveState(); renderChat(); }
  function handleChatCommand(raw) {
    var text = raw.trim(); if (!text) return; pushChat('user', text); var low = text.toLowerCase();
    if (low.includes('water')) {
      if (isDayPassed(currentDate)) { pushChat('bot', '🔒 Past day is locked.'); return; }
      var wm = low.match(/([+-]?\d+(?:\.\d+)?)\s*(ml|l)\b/), ml = wm ? (wm[2] === 'l' ? Math.round(parseFloat(wm[1]) * 1000) : parseInt(wm[1], 10)) : 250;
      var rec = ensureDay(currentDate); rec.waterMl = Math.max(0, (rec.waterMl || 0) + ml); saveState(); renderToday();
      pushChat('bot', '💧 Logged ' + ml + ' ml. Total: ' + (rec.waterMl / 1000).toFixed(2) + ' L.'); return;
    }
    if (low.includes('cardio') || low.includes('walk')) {
      if (isDayPassed(currentDate)) { pushChat('bot', '🔒 Past day is locked.'); return; }
      var mm = low.match(/(\d+)\s*(?:min|m\b)/), mins = mm ? parseInt(mm[1], 10) : 20, rc = ensureDay(currentDate);
      (rc.ended ? rc.eveningCardio : rc.cardio).push({ session: rc.ended ? 'Evening' : 'Morning', type: 'Brisk Walk', min: mins, dist: '', notes: 'Chat' });
      saveState(); renderToday(); pushChat('bot', '🏃 Added ' + mins + ' min walk.'); return;
    }
    if (low.includes('weekly')) { var d = getWeekDates(0), s = 0; d.forEach(function(i) { s += calcDayStats(i).totalSets; }); pushChat('bot', '📊 Weekly sets: ' + s); return; }
    pushChat('bot', 'Try: "water 500ml", "cardio 25 min walk", or "weekly report".');
  }

  // Theme & Updates
  function applyAppTheme(tName) {
    tName = THEME_META_COLORS[tName] ? tName : 'dark'; state.theme = tName;
    if (tName === 'dark') document.body.removeAttribute('data-theme'); else document.body.setAttribute('data-theme', tName);
    var meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.setAttribute('content', THEME_META_COLORS[tName]);
    document.documentElement.style.backgroundColor = THEME_META_COLORS[tName];
    document.querySelectorAll('#themeGrid .theme-chip').forEach(function(b) { b.classList.toggle('active', b.dataset.themePick === tName); });
    saveState();
  }
  function compareVersions(r, l) {
    var rp = (String(r || '').match(/\d+/g) || [0]).map(Number), lp = (String(l || '').match(/\d+/g) || [0]).map(Number);
    for (var i = 0; i < Math.max(rp.length, lp.length); i++) { if ((rp[i] || 0) > (lp[i] || 0)) return 1; if ((rp[i] || 0) < (lp[i] || 0)) return -1; }
    return 0;
  }
  function setUpdateProgress(pct, label, isDone) {
    var box = document.getElementById('updateProgressBox'); if (!box) return;
    box.style.display = 'block';
    document.getElementById('updateProgressBar').style.width = Math.max(0, Math.min(100, Math.round(pct))) + '%';
    document.getElementById('updateProgressLabel').textContent = label || '';
    document.getElementById('updateProgressPct').textContent = Math.max(0, Math.min(100, Math.round(pct))) + '%';
  }
  function openSettingsModal() {
    document.getElementById('waterGoalInput').value = ((state.waterGoalMl || 3500) / 1000).toFixed(1);
    document.getElementById('heightCmInput').value = state.heightCm || 171;
    document.getElementById('storageStatusText').textContent = 'Active: ' + storageMode;
    document.getElementById('appVersionBadge').textContent = APP_VERSION;
    document.getElementById('currentChangelogVer').textContent = APP_VERSION;
    document.getElementById('currentChangelogList').innerHTML = APP_CHANGELOG.map(function(i) { return '<li>' + escapeHtml(i) + '</li>'; }).join('');
    document.getElementById('updateUrlInput').value = state.updateUrl || DEFAULT_UPDATE_URL;
    document.getElementById('capNativeStatusLine').textContent = WTNative.isNative ? 'Runtime: Native Capacitor Android Shell' : 'Runtime: Browser PWA';
    document.getElementById('modalBackupStale').textContent = formatBackupAge();
    var sel = document.getElementById('presetSelect');
    if (sel) sel.innerHTML = Object.keys(PRESET_CATALOG).map(function(k) { return '<option value="' + k + '"' + (state.activeProgramId === k ? ' selected' : '') + '>' + escapeHtml(PRESET_CATALOG[k].name) + '</option>'; }).join('');
    document.getElementById('activeProgramBadge').textContent = getActivePresetShortName();
    document.getElementById('toggleRpgEnabledBtn').textContent = state.rpgEnabled ? 'ON' : 'OFF';
    document.getElementById('toggleRestSoundBtn').textContent = state.restSoundEnabled ? 'ON' : 'OFF';
    document.getElementById('dataModal').classList.add('open');
  }

  // Global Event Wiring
  document.addEventListener('click', function(e) {
    var t = e.target;
    var navBtn = t.closest('.nav-btn');
    if (navBtn) {
      document.querySelectorAll('.nav-btn').forEach(function(b) { b.classList.remove('active'); });
      navBtn.classList.add('active');
      document.querySelectorAll('.tab-view').forEach(function(v) { v.classList.remove('active'); });
      document.getElementById('tab-' + navBtn.dataset.tab).classList.add('active');
      if (navBtn.dataset.tab === 'weekly') renderWeekly();
      if (navBtn.dataset.tab === 'monthly') renderMonthly();
      if (navBtn.dataset.tab === 'chat') renderChat();
      return;
    }
    var tog = t.closest('[data-toggle-ex]');
    if (tog) {
      var parts = tog.dataset.toggleEx.split('|'), exId = parts[0], isExt = parts[1] === '1', rec = ensureDay(currentDate);
      if (isExt) { var ext = rec.extras.find(function(x) { return x.id === exId; }); if (ext) ext.done = !ext.done; }
      else { var ex = getEffectivePlan(rec).exercises.find(function(x) { return x.id === exId; }); if (!rec.exercises[exId]) rec.exercises[exId] = { done: false, sets: ex ? ex.sets : 3, reps: ex ? ex.reps : 10, weight: '' }; rec.exercises[exId].done = !rec.exercises[exId].done; }
      if (!rec.startedAt && !isDayPassed(currentDate)) rec.startedAt = Date.now();
      saveState(); renderToday(); WTNative.haptic('light');
      if (!isDayPassed(currentDate) && getRestEnabled()) startRestTimer(getRestDuration());
    
  checkAndCelebrateMilestones();
      return;
    }
    var exp = t.closest('[data-expand-ex]');
    if (exp) { expandedExId = expandedExId === exp.dataset.expandEx ? null : exp.dataset.expandEx; renderToday(); return; }
    var wBtn = t.closest('[data-water]');
    if (wBtn) {
      if (isDayPassed(currentDate)) { showToast('Past day water is locked'); return; }
      saveUndoSnapshot(); var d = Number(wBtn.dataset.water); ensureDay(currentDate).waterMl = Math.max(0, (ensureDay(currentDate).waterMl || 0) + d);
      saveState(); renderToday(); showUndoToast((d > 0 ? '+' : '') + d + ' ml water'); return;
    }
    var info = t.closest('[data-info-key]');
    if (info && INFO_DOCS[info.dataset.infoKey]) {
      document.getElementById('infoModalTitle').textContent = INFO_DOCS[info.dataset.infoKey].title;
      document.getElementById('infoModalBody').textContent = INFO_DOCS[info.dataset.infoKey].body;
      document.getElementById('infoModal').classList.add('open'); return;
    }
    var th = t.closest('[data-theme-pick]');
    if (th) { applyAppTheme(th.dataset.themePick); showToast('Theme: ' + th.textContent.trim()); return; }
    if (t.closest('[data-chat]')) { handleChatCommand(t.closest('[data-chat]').dataset.chat); return; }
    if (t.id === 'editNyGoalInlineBtn') { var g = prompt('Set your 2027 Goal:', state.nyGoal2027 || ''); if (g !== null) { state.nyGoal2027 = g.trim(); saveState(); renderToday(); } }
  });

  document.getElementById('prevDateBtn').addEventListener('click', function() { saveState(); resetIsoTimerIfRunning(); var d = parseIso(currentDate); d.setDate(d.getDate() - 1); window.currentDate = toIso(d); expandedExId = null; renderToday(); });
  document.getElementById('nextDateBtn').addEventListener('click', function() { saveState(); resetIsoTimerIfRunning(); var d = parseIso(currentDate); d.setDate(d.getDate() + 1); window.currentDate = toIso(d); expandedExId = null; renderToday(); });
  document.getElementById('todayJumpBtn').addEventListener('click', function() { saveState(); resetIsoTimerIfRunning(); window.currentDate = toIso(new Date()); expandedExId = null; renderToday(); });
  document.getElementById('datePicker').addEventListener('change', function(e) { if (e.target.value) { saveState(); resetIsoTimerIfRunning(); window.currentDate = e.target.value; expandedExId = null; renderToday(); } });
  document.getElementById('quickWaterPill').addEventListener('click', function() { if (isDayPassed(currentDate)) return; saveUndoSnapshot(); ensureDay(currentDate).waterMl = (ensureDay(currentDate).waterMl || 0) + 250; saveState(); renderToday(); showUndoToast('+250 ml water'); });
  document.getElementById('openModalBtn').addEventListener('click', openSettingsModal);
  document.getElementById('editWaterGoalBtn').addEventListener('click', openSettingsModal);
  document.getElementById('closeModalBtn').addEventListener('click', function() { document.getElementById('dataModal').classList.remove('open'); });
  document.getElementById('closeInfoModalBtn').addEventListener('click', function() { document.getElementById('infoModal').classList.remove('open'); });
  document.getElementById('toggleRpgCardBtn').addEventListener('click', function() { document.getElementById('rpgCollapsePanel').classList.toggle('open'); });
  document.getElementById('restSkipBtn').addEventListener('click', stopRestTimer);
  document.getElementById('toggleRestTimerBtn').addEventListener('click', function() { state.restTimerEnabled = !getRestEnabled(); if (!state.restTimerEnabled) stopRestTimer(); saveState(); updateRestTimerUI(); });
  document.getElementById('chatSendBtn').addEventListener('click', function() { var i = document.getElementById('chatInput'); handleChatCommand(i.value); i.value = ''; });
  document.getElementById('prevWeekBtn').addEventListener('click', function() { weekOffset--; renderWeekly(); });
  document.getElementById('nextWeekBtn').addEventListener('click', function() { weekOffset++; renderWeekly(); });
  document.getElementById('prevMonthBtn').addEventListener('click', function() { monthOffset--; renderMonthly(); });
  document.getElementById('nextMonthBtn').addEventListener('click', function() { monthOffset++; renderMonthly(); });
  document.querySelectorAll('.modal-backdrop').forEach(function(bd) { bd.addEventListener('click', function(ev) { if (ev.target === bd) bd.classList.remove('open'); }); });

  if (state.theme) applyAppTheme(state.theme);
  if (wakeLockWanted) requestWakeLock();
  if ('serviceWorker' in navigator) window.addEventListener('load', function() { navigator.serviceWorker.register('./sw.js').catch(function() {}); });

  // =========================================================================
  // COMPLETE EVENT HANDLERS (Set Inputs, Card Actions, Cardio, Sunday, Modals)
  // =========================================================================
  function updateSetField(target) {
    var parts = target.dataset.setField.split('|');
    var exId = parts[0], isExt = parts[1] === '1', sIdx = Number(parts[2]), key = parts[3];
    var rec = ensureDay(currentDate);
    var saved, defSets = 3, defReps = 10, exName = '';
    if (isExt) {
      saved = rec.extras.find(function(x) { return x.id === exId; });
      if (!saved) return;
      exName = saved.name; defReps = 12;
    } else {
      var ex = getEffectivePlan(rec).exercises.find(function(x) { return x.id === exId; });
      saved = rec.exercises[exId] || { done: false };
      exName = saved.customName || (saved.useAlt && ex ? ex.alt : (ex ? ex.name : ''));
      defSets = ex ? ex.sets : 3; defReps = ex ? ex.reps : 10;
      rec.exercises[exId] = saved;
    }
    saved.setLogs = buildSetLogs(saved, defSets, defReps, getDefaultWeightForDate(exName, currentDate)).slice();
    if (saved.setLogs[sIdx]) saved.setLogs[sIdx][key] = target.value;
    if (key === 'weight' && target.value !== '' && Number(target.value) > 0) {
      state.lastWeights = state.lastWeights || {};
      state.lastWeights[exName] = target.value;
    }
    saveState();
    var st = calcDayStats(currentDate);
    var ls = document.getElementById('liveSetsVal'), lv = document.getElementById('liveVolVal');
    if (ls) ls.textContent = st.totalSets;
    if (lv) lv.textContent = Math.round(st.volume).toLocaleString() + ' kg';
  }

  document.addEventListener('input', function(e) {
    var t = e.target;
    if (!t) return;
    if (t.dataset && t.dataset.setField && t.tagName !== 'SELECT') {
      updateSetField(t);
    } else if (t.dataset && t.dataset.setupNote) {
      state.setupNotes = state.setupNotes || {};
      state.setupNotes[t.dataset.setupNote] = t.value;
      saveState();
    } else if (t.id === 'bodyWeightInput') {
      ensureDay(currentDate).bodyWeight = t.value; saveState();
    } else if (t.id === 'dayNotesInput') {
      ensureDay(currentDate).notes = t.value; saveState();
    } else if (t.id === 'libSearchInput') {
      renderLibModal();
    } else if (['mWeight','mWaist','mChest','mArms','mNeck','mThighs'].indexOf(t.id) !== -1) {
      var rec = ensureDay(currentDate);
      rec.measurements = rec.measurements || { unit: state.measureUnit || 'in' };
      if (t.id === 'mWeight') rec.bodyWeight = t.value;
      if (t.id === 'mWaist') rec.measurements.waist = t.value;
      if (t.id === 'mChest') rec.measurements.chest = t.value;
      if (t.id === 'mArms') rec.measurements.arms = t.value;
      if (t.id === 'mNeck') rec.measurements.neck = t.value;
      if (t.id === 'mThighs') rec.measurements.thighs = t.value;
      saveState();
      if (typeof updateSundayMeasurePreview === 'function') updateSundayMeasurePreview(rec);
    } else if (['introHeight','introWeight','introGender'].indexOf(t.id) !== -1) {
      updateIntroBmiPreview();
    }
  });

  document.addEventListener('change', function(e) {
    var t = e.target;
    if (!t) return;
    if (t.dataset && t.dataset.setField && t.tagName === 'SELECT') {
      updateSetField(t);
    } else if (t.id === 'baBeforeSelect') {
      window.selectedBeforeDate = t.value;
      if (typeof renderTransformationGallery === 'function') renderTransformationGallery();
    } else if (t.id === 'baAfterSelect') {
      window.selectedAfterDate = t.value;
      if (typeof renderTransformationGallery === 'function') renderTransformationGallery();
    } else if (t.id === 'sundaySelfieInput' && t.files && t.files[0]) {
      var file = t.files[0], reader = new FileReader();
      reader.onload = function(ev) {
        var rec = ensureDay(currentDate);
        rec.selfie = { dataUrl: ev.target.result, date: currentDate };
        saveState(); renderToday(); showToast('Progress selfie saved!');
      };
      reader.readAsDataURL(file);
    } else if (t.id === 'importFileInput' && t.files && t.files[0]) {
      var f = t.files[0], r = new FileReader();
      r.onload = function(ev) {
        try {
          var parsed = JSON.parse(ev.target.result);
          if (!parsed || !parsed.days) throw new Error('Invalid backup JSON');
          state = Object.assign(defaultState(), parsed);
          window.state = state;
          normalizeAllDaysInState(); saveState(); renderToday(); showToast('Backup imported!');
          var dm = document.getElementById('dataModal'); if (dm) dm.classList.remove('open');
        } catch (err) { showToast('Invalid JSON file'); }
      };
      r.readAsText(f);
    }
  });

  function renderLibModal() {
    var q = (document.getElementById('libSearchInput').value || '').trim().toLowerCase();
    var items = EXERCISE_LIBRARY.filter(function(it) {
      var catOk = (libCategory === 'All') || (it.cat === libCategory);
      var qOk = !q || it.name.toLowerCase().indexOf(q) !== -1 || (it.group || '').toLowerCase().indexOf(q) !== -1;
      return catOk && qOk;
    });
    var listEl = document.getElementById('libList');
    if (listEl) {
      listEl.innerHTML = items.map(function(it) {
        return '<div class="lib-item" data-pick-lib="' + escapeHtml(it.name) + '"><div><strong>' + escapeHtml(it.name) + '</strong><div class="muted" style="font-size:11px;">' + escapeHtml(it.group || it.cat) + '</div></div><span class="mini-btn blue">' + (libMode === 'swap' ? 'Swap' : 'Add') + '</span></div>';
      }).join('');
    }
    var cw = document.getElementById('libCustomWrap'), cb = document.getElementById('libAddCustomBtn');
    if (cw && cb) {
      if (q.length >= 2) { cw.style.display = 'block'; cb.textContent = '+ Use custom: "' + document.getElementById('libSearchInput').value.trim() + '"'; }
      else cw.style.display = 'none';
    }
  }
  function openLibModal(mode, targetId) {
    libMode = mode || 'add'; libSwapTargetId = targetId || null; libCategory = 'All';
    document.getElementById('libModalTitle').textContent = libMode === 'swap' ? 'Swap Exercise' : 'Add Exercise / Superset';
    document.getElementById('libSearchInput').value = '';
    document.querySelectorAll('#libCatRow [data-libcat]').forEach(function(b) { b.classList.toggle('active', b.dataset.libcat === 'All'); });
    renderLibModal();
    document.getElementById('libModal').classList.add('open');
  }
  function applyLibChoice(name) {
    var rec = ensureDay(currentDate), isSs = !!(document.getElementById('libSupersetChk') && document.getElementById('libSupersetChk').checked);
    if (libMode === 'swap' && libSwapTargetId) {
      rec.exercises[libSwapTargetId] = Object.assign(rec.exercises[libSwapTargetId] || { done: false }, { customName: name });
      showToast('Swapped to ' + name);
    } else {
      rec.extras.push({ id: 'ext_' + Date.now(), ownerDate: currentDate, name: name, done: false, superset: isSs, setLogs: [{ reps: 12, weight: getDefaultWeightForDate(name, currentDate) }, { reps: 12, weight: '' }, { reps: 12, weight: '' }] });
      showToast('Added ' + name);
    }
    saveState(); renderToday(); document.getElementById('libModal').classList.remove('open');
  }
  function updateIntroBmiPreview() {
    var h = Number(document.getElementById('introHeight').value) || 0;
    var w = Number(document.getElementById('introWeight').value) || 0;
    var g = (document.getElementById('introGender').value || 'male');
    var bmi = typeof calcBmi === 'function' ? calcBmi(w, h) : { bmi: null, cat: '—' };
    var ideal = typeof calcIdealWeight === 'function' ? calcIdealWeight(h, g) : { minKg: null, maxKg: null, targetKg: null };
    var bv = document.getElementById('introBmiVal'); if (bv) bv.textContent = bmi.bmi !== null ? bmi.bmi : '—';
    var bc = document.getElementById('introBmiCat'); if (bc) bc.textContent = bmi.cat || '—';
    var ir = document.getElementById('introRangeVal'); if (ir) ir.textContent = (ideal.minKg && ideal.maxKg) ? (ideal.minKg + '–' + ideal.maxKg + ' kg') : '—';
    var ii = document.getElementById('introIdealVal'); if (ii) ii.textContent = ideal.targetKg ? (ideal.targetKg + ' kg') : '—';
  }
  function buildDayReportText(iso) {
    var rec = getDayReadOnly(iso), plan = getEffectivePlan(rec), st = calcDayStats(iso);
    var lines = ['WORKOUT REPORT • ' + iso, 'Split: ' + plan.dayName, 'Sets: ' + st.totalSets + ' | Vol: ' + Math.round(st.volume) + ' kg | Cardio: ' + st.cardioMin + 'm | Water: ' + (st.waterMl / 1000).toFixed(2) + 'L', ''];
    getAllExercisesForDay(rec, iso).filter(function(x) { return x.done; }).forEach(function(ex) {
      lines.push('• ' + ex.name + ': ' + formatSetSummary(ex.setLogs, ex.isIso));
    });
    return lines.join('\n');
  }
  function openReportModal(isConfirm) {
    document.getElementById('reportModalTitle').textContent = isConfirm ? "Confirm Today's Log" : 'Day Report';
    document.getElementById('reportTextBox').textContent = buildDayReportText(currentDate);
    document.getElementById('reportConfirmActions').style.display = isConfirm ? 'grid' : 'none';
    document.getElementById('reportShareActions').style.display = isConfirm ? 'none' : 'grid';
    document.getElementById('reportModal').classList.add('open');
  }
  function generateFlexCardDataUrl(iso) {
    var rec = getDayReadOnly(iso), plan = getEffectivePlan(rec), st = calcDayStats(iso), rpg = computeRpgSummary();
    var cvs = document.createElement('canvas'); cvs.width = 720; cvs.height = 900; var ctx = cvs.getContext('2d');
    ctx.fillStyle = '#0b1020'; ctx.fillRect(0, 0, 720, 900);
    ctx.fillStyle = '#22c55e'; ctx.font = '800 24px sans-serif'; ctx.fillText('WORKOUT TRACKER • ' + iso, 44, 72);
    ctx.fillStyle = '#f1f5f9'; ctx.font = '900 40px sans-serif'; ctx.fillText((plan.dayName || '').slice(0, 26), 44, 134);
    ctx.font = '700 24px sans-serif'; ctx.fillStyle = '#38bdf8';
    ctx.fillText('Rank ' + rpg.rank + ' • Lv ' + rpg.level + '  |  Streak ' + rpg.streak.current + 'd', 44, 186);
    ctx.fillStyle = '#f1f5f9'; ctx.font = '800 30px sans-serif';
    ctx.fillText('Sets: ' + st.totalSets, 44, 280);
    ctx.fillText('Volume: ' + Math.round(st.volume).toLocaleString() + ' kg', 44, 336);
    ctx.fillText('Cardio: ' + st.cardioMin + ' min', 44, 392);
    ctx.fillText('Water: ' + (st.waterMl / 1000).toFixed(2) + ' L', 44, 448);
    return cvs.toDataURL('image/png');
  }

  // Delegated clicks for exercise actions, cardio, lib & presets
  document.addEventListener('click', function(e) {
    var t = e.target; if (!t || !t.closest) return;
    var ssBtn = t.closest('[data-ss-ex]');
    if (ssBtn) {
      var sp = ssBtn.dataset.ssEx.split('|'), sid = sp[0], sExt = sp[1] === '1', rSs = ensureDay(currentDate);
      if (sExt) { var se = rSs.extras.find(function(x) { return x.id === sid; }); if (se) se.superset = !se.superset; }
      else { if (!rSs.exercises[sid]) rSs.exercises[sid] = { done: false }; rSs.exercises[sid].superset = !rSs.exercises[sid].superset; }
      saveState(); renderToday(); return;
    }
    var addSetBtn = t.closest('[data-add-set]');
    if (addSetBtn) {
      var ap = addSetBtn.dataset.addSet.split('|'), aid = ap[0], aExt = ap[1] === '1', rAdd = ensureDay(currentDate);
      var aObj = aExt ? rAdd.extras.find(function(x) { return x.id === aid; }) : (rAdd.exercises[aid] || (rAdd.exercises[aid] = { done: false }));
      if (!aObj) return;
      var aEx = !aExt ? getEffectivePlan(rAdd).exercises.find(function(x) { return x.id === aid; }) : null;
      var aName = aExt ? aObj.name : (aObj.customName || (aEx ? aEx.name : ''));
      aObj.setLogs = buildSetLogs(aObj, aEx ? aEx.sets : 3, aEx ? aEx.reps : 10, getDefaultWeightForDate(aName, currentDate)).slice();
      var last = aObj.setLogs[aObj.setLogs.length - 1] || { reps: 10, weight: '' };
      aObj.setLogs.push({ reps: last.reps, weight: last.weight });
      saveState(); renderToday(); return;
    }
    var delSetBtn = t.closest('[data-del-set]');
    if (delSetBtn) {
      var dp = delSetBtn.dataset.delSet.split('|'), did = dp[0], dExt = dp[1] === '1', dIdx = Number(dp[2]), rDel = ensureDay(currentDate);
      var dObj = dExt ? rDel.extras.find(function(x) { return x.id === did; }) : rDel.exercises[did];
      if (!dObj || !Array.isArray(dObj.setLogs) || dObj.setLogs.length <= 1) return;
      dObj.setLogs.splice(dIdx, 1); saveState(); renderToday(); return;
    }
    var tagBtn = t.closest('[data-cycle-tag]');
    if (tagBtn) {
      var tp = tagBtn.dataset.cycleTag.split('|'), tid = tp[0], tExt = tp[1] === '1', tIdx = Number(tp[2]), rTag = ensureDay(currentDate);
      var tObj = tExt ? rTag.extras.find(function(x) { return x.id === tid; }) : (rTag.exercises[tid] || (rTag.exercises[tid] = { done: false }));
      if (!tObj) return;
      var tEx = !tExt ? getEffectivePlan(rTag).exercises.find(function(x) { return x.id === tid; }) : null;
      tObj.setLogs = buildSetLogs(tObj, tEx ? tEx.sets : 3, tEx ? tEx.reps : 10, '').slice();
      var ord = ['', 'W', 'D', 'F'], cur = tObj.setLogs[tIdx] ? (tObj.setLogs[tIdx].tag || '') : '';
      if (tObj.setLogs[tIdx]) tObj.setLogs[tIdx].tag = ord[(ord.indexOf(cur) + 1) % ord.length];
      saveState(); renderToday(); return;
    }
    var cpBtn = t.closest('[data-copy-prev]');
    if (cpBtn) {
      var cp = cpBtn.dataset.copyPrev.split('|'), cid = cp[0], cExt = cp[1] === '1', rCp = ensureDay(currentDate);
      var cEx = !cExt ? getEffectivePlan(rCp).exercises.find(function(x) { return x.id === cid; }) : null;
      var cObj = cExt ? rCp.extras.find(function(x) { return x.id === cid; }) : (rCp.exercises[cid] || (rCp.exercises[cid] = { done: false }));
      var cName = cExt ? (cObj && cObj.name) : (cObj.customName || (cEx ? cEx.name : ''));
      var prev = getPreviousExerciseLog(cName, currentDate);
      if (prev && cObj) { cObj.setLogs = prev.setLogs.map(function(s) { return Object.assign({}, s); }); saveState(); renderToday(); showToast('Copied previous sets'); }
      return;
    }
    var bumpBtn = t.closest('[data-bump-ex]');
    if (bumpBtn) {
      var bp = bumpBtn.dataset.bumpEx.split('|'), bid = bp[0], bExt = bp[1] === '1', kind = bp[2], rB = ensureDay(currentDate);
      var bEx = !bExt ? getEffectivePlan(rB).exercises.find(function(x) { return x.id === bid; }) : null;
      var bObj = bExt ? rB.extras.find(function(x) { return x.id === bid; }) : (rB.exercises[bid] || (rB.exercises[bid] = { done: false }));
      if (!bObj) return;
      bObj.setLogs = buildSetLogs(bObj, bEx ? bEx.sets : 3, bEx ? bEx.reps : 10, '').slice();
      var bName = bExt ? bObj.name : (bObj.customName || (bEx ? bEx.name : '')), isoB = isIsometricExercise(bName);
      bObj.setLogs.forEach(function(s) { if (kind === 'w') s.weight = (Number(s.weight) || 0) + 2.5; else s.reps = (Number(s.reps) || 0) + (isoB ? 5 : 1); });
      saveState(); renderToday(); return;
    }
    var swapBtn = t.closest('[data-swap-lib]');
    if (swapBtn) { openLibModal('swap', swapBtn.dataset.swapLib); return; }
    var delExtBtn = t.closest('[data-del-extra]');
    if (delExtBtn) { var rDe = ensureDay(currentDate); rDe.extras = (rDe.extras || []).filter(function(x) { return x.id !== delExtBtn.dataset.delExtra; }); saveState(); renderToday(); showToast('Exercise removed'); return; }
    var histBtn = t.closest('[data-hist-ex]');
    if (histBtn) {
      var hName = histBtn.dataset.histEx, hKey = normExKey(hName), rows = [];
      Object.keys(state.days || {}).sort().reverse().forEach(function(d) {
        getAllExercisesForDay(state.days[d], d).forEach(function(ex) {
          if (ex.done && normExKey(ex.name) === hKey) rows.push('<div class="hist-row"><strong>' + d + '</strong><span>' + escapeHtml(formatSetSummary(ex.setLogs, ex.isIso)) + '</span></div>');
        });
      });
      document.getElementById('exHistTitle').textContent = hName;
      document.getElementById('exHistList').innerHTML = rows.length ? rows.join('') : '<div class="muted">No history yet.</div>';
      document.getElementById('exHistModal').classList.add('open'); return;
    }
    var cBtn = t.closest('[data-cardio]');
    if (cBtn) {
      if (isDayPassed(currentDate)) { showToast('Past day is locked'); return; }
      var cp2 = cBtn.dataset.cardio.split('|'), rc = ensureDay(currentDate);
      var isEv = cp2[2] === 'Evening', bucket = isEv ? rc.eveningCardio : rc.cardio;
      if (!isEv && rc.ended) { showToast('Use Evening Cardio after day lock'); return; }
      bucket.push({ session: cp2[2] || 'Morning', type: cp2[0], min: Number(cp2[1]) || 20, dist: '', notes: '' });
      saveState(); renderToday(); showToast('Added ' + cp2[0] + ' ' + cp2[1] + 'm'); return;
    }
    var delC = t.closest('[data-del-cardio]');
    if (delC) {
      var dc = delC.dataset.delCardio.split('|'), rd = ensureDay(currentDate);
      if (Array.isArray(rd[dc[0]])) rd[dc[0]].splice(Number(dc[1]), 1);
      saveState(); renderToday(); return;
    }
    var edC = t.closest('[data-edit-cardio]');
    if (edC) {
      var ec = edC.dataset.editCardio.split('|'), re = ensureDay(currentDate), item = re[ec[0]] && re[ec[0]][Number(ec[1])];
      if (!item) return;
      editingCardioIdx = { bucket: ec[0], idx: Number(ec[1]) };
      document.getElementById('editCardioSession').value = item.session || (ec[0] === 'eveningCardio' ? 'Evening' : 'Morning');
      document.getElementById('editCardioType').value = item.type || 'Brisk Walk';
      document.getElementById('editCardioMin').value = item.min || 20;
      document.getElementById('editCardioDist').value = item.dist || '';
      document.getElementById('editCardioNotes').value = item.notes || '';
      document.getElementById('cardioModal').classList.add('open'); return;
    }
    var libPick = t.closest('[data-pick-lib]');
    if (libPick) { applyLibChoice(libPick.dataset.pickLib); return; }
    var libCat = t.closest('[data-libcat]');
    if (libCat) {
      libCategory = libCat.dataset.libcat;
      document.querySelectorAll('#libCatRow [data-libcat]').forEach(function(b) { b.classList.toggle('active', b === libCat); });
      renderLibModal(); return;
    }
    var rpBtn = t.closest('[data-rest-preset]');
    if (rpBtn) { state.restTimerSec = Number(rpBtn.dataset.restPreset) || 90; saveState(); updateRestTimerUI(); showToast('Rest: ' + state.restTimerSec + 's'); return; }
  });

  function onId(id, fn) { var el = document.getElementById(id); if (el) el.addEventListener('click', fn); }
  onId('openAddExBtn', function() { openLibModal('add'); });
  onId('closeLibModalBtn', function() { document.getElementById('libModal').classList.remove('open'); });
  onId('libAddCustomBtn', function() { var v = (document.getElementById('libSearchInput').value || '').trim(); if (v) applyLibChoice(v); });
  onId('toggleRestModeBtn', function() { var r = ensureDay(currentDate); r.isRestOverride = !r.isRestOverride; saveState(); renderToday(); });
  onId('copyLastWorkoutBtn', function() {
    var rec = ensureDay(currentDate), dates = Object.keys(state.days || {}).sort().reverse();
    for (var i = 0; i < dates.length; i++) {
      if (dates[i] >= currentDate) continue;
      var prev = state.days[dates[i]];
      if (prev && prev.planDay === rec.planDay) {
        Object.keys(prev.exercises || {}).forEach(function(k) {
          var pEx = prev.exercises[k];
          if (pEx && Array.isArray(pEx.setLogs)) rec.exercises[k] = Object.assign({}, pEx, { done: false, setLogs: pEx.setLogs.map(function(s) { return Object.assign({}, s); }) });
        });
        saveState(); renderToday(); showToast('Copied from ' + dates[i]); return;
      }
    }
    showToast('No previous matching split found');
  });
  onId('clearChecksBtn', function() {
    var rec = ensureDay(currentDate);
    Object.keys(rec.exercises || {}).forEach(function(k) { rec.exercises[k].done = false; });
    (rec.extras || []).forEach(function(x) { x.done = false; });
    saveState(); renderToday(); showToast('Cleared checkmarks');
  });
  onId('markAllDoneBtn', function() {
    var rec = ensureDay(currentDate);
    getEffectivePlan(rec).exercises.forEach(function(ex) { rec.exercises[ex.id] = Object.assign(rec.exercises[ex.id] || {}, { done: true }); });
    (rec.extras || []).forEach(function(x) { x.done = true; });
    saveState(); renderToday(); showToast('All exercises marked done!'); checkAndCelebrateMilestones();
  });
  onId('addCustomEveningCardioBtn', function() {
    if (isDayPassed(currentDate)) return;
    var mins = parseInt(prompt('Evening cardio duration (min):', '20'), 10);
    if (!mins || mins <= 0) return;
    ensureDay(currentDate).eveningCardio.push({ session: 'Evening', type: 'Brisk Walk', min: mins, dist: '', notes: 'Custom' });
    saveState(); renderToday(); showToast('Added ' + mins + 'm evening cardio');
  });
  onId('endDayBtn', function() { var rec = ensureDay(currentDate); openReportModal(!rec.ended); });
  onId('closeReportModalBtn', function() { document.getElementById('reportModal').classList.remove('open'); });
  onId('cancelLogBtn', function() { document.getElementById('reportModal').classList.remove('open'); });
  onId('confirmLogBtn', function() { var rec = ensureDay(currentDate); rec.ended = true; rec.completedAt = Date.now(); saveState(); renderToday(); openReportModal(false); showToast('Day locked & saved!'); });
  onId('copyDayReportBtn', function() { copyTextSafe(buildDayReportText(currentDate), 'Day report copied!'); });
  onId('shareDayReportBtn', function() {
    var txt = buildDayReportText(currentDate);
    if (navigator.share) navigator.share({ title: 'Workout Report', text: txt }).catch(function() {});
    else copyTextSafe(txt, 'Day report copied!');
  });
  onId('openFlexCardBtn', function() {
    _lastFlexDataUrl = generateFlexCardDataUrl(currentDate);
    document.getElementById('flexCardImg').src = _lastFlexDataUrl;
    document.getElementById('flexCardModal').classList.add('open');
  });
  onId('closeFlexCardModalBtn', function() { document.getElementById('flexCardModal').classList.remove('open'); });
  onId('downloadFlexCardBtn', async function() {
    if (!_lastFlexDataUrl) return;
    var fname = 'workout_flex_' + currentDate + '.png';
    if (WTNative.isNative && await WTNative.saveAndShareFile(fname, _lastFlexDataUrl.split(',')[1] || '', true, 'Gym Flex Card')) return;
    var a = document.createElement('a'); a.href = _lastFlexDataUrl; a.download = fname; document.body.appendChild(a); a.click(); a.remove(); showToast('Flex Card saved!');
  });
  onId('shareFlexCardBtn', async function() {
    if (!_lastFlexDataUrl) return;
    var fname = 'workout_flex_' + currentDate + '.png';
    if (WTNative.isNative && await WTNative.saveAndShareFile(fname, _lastFlexDataUrl.split(',')[1] || '', true, 'Gym Flex Card')) return;
    copyTextSafe(buildDayReportText(currentDate), 'Report copied!');
  });
  onId('toggleMeasureUnitBtn', function() { state.measureUnit = (state.measureUnit === 'in') ? 'cm' : 'in'; ensureDay(currentDate).measurements.unit = state.measureUnit; saveState(); renderToday(); });
  onId('submitMeasurementsBtn', function() { saveState(); showToast('Measurements saved!'); });
  onId('uploadSelfieBtn', function() { document.getElementById('sundaySelfieInput').click(); });
  onId('copyWeeklyBtn', function() { copyTextSafe('Weekly Workout Summary — Sets & Cardio logged in Workout Tracker', 'Weekly summary copied!'); });
  onId('copyCrewCheckinBtn', function() { copyTextSafe('Crew Check-In: Week logged in Workout Tracker!', 'Crew check-in copied!'); });
  onId('saveSettingsBtn', function() {
    var wg = parseFloat(document.getElementById('waterGoalInput').value), hc = parseFloat(document.getElementById('heightCmInput').value);
    if (wg > 0) state.waterGoalMl = Math.round(wg * 1000);
    if (hc > 0) state.heightCm = hc;
    var url = (document.getElementById('updateUrlInput').value || '').trim();
    if (url) state.updateUrl = url;
    saveState(); renderToday(); document.getElementById('dataModal').classList.remove('open'); showToast('Settings saved!');
  });
  onId('openIntroEditBtn', function() { document.getElementById('introOverlay').classList.add('open'); document.getElementById('cancelIntroBtn').style.display = 'block'; updateIntroBmiPreview(); });
  onId('cancelIntroBtn', function() { document.getElementById('introOverlay').classList.remove('open'); });
  onId('saveIntroBtn', function() {
    state.profile = { onboarded: true, name: document.getElementById('introName').value.trim(), age: document.getElementById('introAge').value, gender: document.getElementById('introGender').value, heightCm: document.getElementById('introHeight').value, startWeight: document.getElementById('introWeight').value, startDate: (state.profile && state.profile.startDate) || currentDate };
    if (state.profile.heightCm) state.heightCm = Number(state.profile.heightCm);
    saveState(); document.getElementById('introOverlay').classList.remove('open'); renderToday(); showToast('Profile saved!');
  });
  onId('copyJsonBtn', function() { copyTextSafe(JSON.stringify(buildExportPayload()), 'JSON backup copied!'); });
  onId('bannerCopyJsonBtn', function() { copyTextSafe(JSON.stringify(buildExportPayload()), 'JSON backup copied!'); });
  onId('dismissBackupBannerBtn', function() { state.backupBannerDismissedDate = currentDate; saveState(); renderToday(); });
  onId('dismissNyBannerBtn', function() { state.ny2027Dismissed = true; saveState(); renderToday(); });
  onId('setNyGoalBtn', function() { var g = prompt('Set your 2027 Goal:', state.nyGoal2027 || ''); if (g !== null) { state.nyGoal2027 = g.trim(); saveState(); renderToday(); } });
  onId('exportJsonBtn', async function() {
    var data = JSON.stringify(buildExportPayload(), null, 2), fname = 'workout_backup_' + currentDate + '.json';
    if (WTNative.isNative && await WTNative.saveAndShareFile(fname, data, false, 'Workout Backup JSON')) { updateBackupTimestamps(); return; }
    var blob = new Blob([data], { type: 'application/json' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; a.click(); updateBackupTimestamps(); showToast('JSON downloaded!');
  });
  onId('shareJsonBtn', async function() {
    var data = JSON.stringify(buildExportPayload()), fname = 'workout_backup_' + currentDate + '.json';
    if (WTNative.isNative && await WTNative.saveAndShareFile(fname, data, false, 'Workout Backup JSON')) { updateBackupTimestamps(); return; }
    copyTextSafe(data, 'JSON backup copied!');
  });
  onId('importJsonBtn', function() { document.getElementById('importFileInput').click(); });
  onId('exportCsvBtn', async function() {
    var lines = ['Date,Exercise,Sets,Summary'];
    Object.keys(state.days || {}).sort().forEach(function(d) {
      getAllExercisesForDay(state.days[d], d).filter(function(x) { return x.done; }).forEach(function(ex) {
        lines.push([d, '"' + ex.name.replace(/"/g, '""') + '"', ex.setLogs.length, '"' + formatSetSummary(ex.setLogs, ex.isIso) + '"'].join(','));
      });
    });
    var csv = lines.join('\n'), fname = 'workout_export_' + currentDate + '.csv';
    if (WTNative.isNative && await WTNative.saveAndShareFile(fname, csv, false, 'Workout CSV')) return;
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = fname; a.click(); showToast('CSV exported!');
  });
  onId('loadDemoBtn', function() { showToast('Demo data disabled to protect your real logs'); });
  onId('shareRoutineBtn', function() { copyTextSafe(state.activeProgramId || 'ppl_6day', 'Routine code copied!'); });
  onId('clearAllBtn', function() {
    if (!clearArmed) { clearArmed = true; showToast('Tap Clear All again to confirm'); setTimeout(function() { clearArmed = false; }, 3500); return; }
    localStorage.removeItem(STORAGE_KEY); state = defaultState(); window.state = state; saveState(); renderToday(); showToast('All data cleared');
  });
  onId('applyPresetBtn', function() {
    var p = document.getElementById('presetSelect').value;
    if (PRESET_CATALOG[p]) { state.activeProgramId = p; saveState(); renderToday(); showToast('Preset applied: ' + PRESET_CATALOG[p].name); }
  });
  onId('togglePreviewPresetBtn', function() { state.previewPresetMode = !state.previewPresetMode; saveState(); showToast('Preview: ' + (state.previewPresetMode ? 'ON' : 'OFF')); });
  onId('toggleRpgEnabledBtn', function() { state.rpgEnabled = !state.rpgEnabled; saveState(); renderToday(); document.getElementById('toggleRpgEnabledBtn').textContent = state.rpgEnabled ? 'ON' : 'OFF'; });
  onId('toggleRestSoundBtn', function() { state.restSoundEnabled = !state.restSoundEnabled; saveState(); document.getElementById('toggleRestSoundBtn').textContent = state.restSoundEnabled ? 'ON' : 'OFF'; });
  onId('fetchUpdateBtn', async function() {
    if (!WTNative.isNative) { showToast('Hard-refresh browser for latest PWA'); return; }
    setUpdateProgress(15, 'Checking GitHub OTA manifest...', false);
    var out = await WTNative.checkSelfHostedOta();
    if (out && out.upToDate) { setUpdateProgress(100, 'Already on latest OTA (' + APP_VERSION + ')', true); showToast('Already up to date'); }
    else if (out && out.error) { setUpdateProgress(0, 'OTA error: ' + out.error, false); showToast('OTA check failed'); }
  });
  onId('pasteUpdateToggleBtn', function() { var w = document.getElementById('pasteUpdateWrap'); w.style.display = w.style.display === 'none' ? 'block' : 'none'; });
  onId('confirmInstallUpdateBtn', function() { showToast('Use Check for Update on native APK'); });
  onId('installPastedUpdateBtn', function() { showToast('Offline paste disabled for split-file build'); });
  onId('reportBugBtn', function() { window.open('https://github.com/sachinnwl/Workout-Tracker-Beta/issues/new', '_blank'); });
  onId('resetBuiltinBtn', function() { location.reload(); });
  onId('closeCardioModalBtn', function() { document.getElementById('cardioModal').classList.remove('open'); });
  onId('saveCardioEditBtn', function() {
    if (!editingCardioIdx) return;
    var rec = ensureDay(currentDate), item = rec[editingCardioIdx.bucket] && rec[editingCardioIdx.bucket][editingCardioIdx.idx];
    if (item) {
      item.session = document.getElementById('editCardioSession').value;
      item.type = document.getElementById('editCardioType').value;
      item.min = Number(document.getElementById('editCardioMin').value) || 20;
      item.dist = document.getElementById('editCardioDist').value;
      item.notes = document.getElementById('editCardioNotes').value;
      saveState(); renderToday(); showToast('Cardio updated!');
    }
    document.getElementById('cardioModal').classList.remove('open');
  });
  onId('closePhotoModalBtn', function() { document.getElementById('photoModal').classList.remove('open'); });
  onId('closeExHistBtn', function() { document.getElementById('exHistModal').classList.remove('open'); });
  onId('openPlateCalcBtn', function() { document.getElementById('calcModalTitle').textContent = 'Plate Calculator'; document.getElementById('plateCalcBody').style.display = 'block'; document.getElementById('warmupCalcBody').style.display = 'none'; document.getElementById('calcModal').classList.add('open'); });
  onId('openWarmupCalcBtn', function() { document.getElementById('calcModalTitle').textContent = 'Warm-up Calculator'; document.getElementById('plateCalcBody').style.display = 'none'; document.getElementById('warmupCalcBody').style.display = 'block'; document.getElementById('calcModal').classList.add('open'); });
  onId('closeCalcModalBtn', function() { document.getElementById('calcModal').classList.remove('open'); });
  onId('runPlateCalcBtn', function() {
    var total = parseFloat(document.getElementById('plateTargetKg').value) || 0, bar = parseFloat(document.getElementById('plateBarKg').value) || 20;
    var side = Math.max(0, (total - bar) / 2), plates = [25, 20, 15, 10, 5, 2.5, 1.25], out = [];
    plates.forEach(function(p) { var cnt = Math.floor((side + 0.001) / p); if (cnt > 0) { out.push(cnt + '×' + p + 'kg'); side -= cnt * p; } });
    document.getElementById('plateCalcResult').textContent = out.length ? ('Per side: ' + out.join(' + ')) : 'Bar only (' + bar + ' kg)';
  });
  onId('runWarmupCalcBtn', function() {
    var top = parseFloat(document.getElementById('warmupTopKg').value) || 60;
    var lines = ['• 50% (' + (Math.round(top * 0.5 / 2.5) * 2.5) + ' kg) × 8', '• 70% (' + (Math.round(top * 0.7 / 2.5) * 2.5) + ' kg) × 5', '• 85% (' + (Math.round(top * 0.85 / 2.5) * 2.5) + ' kg) × 3', '• Top Set: ' + top + ' kg'];
    document.getElementById('warmupCalcResult').textContent = lines.join('\n');
  });
  onId('restMinusBtn', function() { if (restTimerEndAt > 0) { restTimerEndAt = Math.max(Date.now() + 1000, restTimerEndAt - 15000); restTimerRemaining = Math.ceil((restTimerEndAt - Date.now()) / 1000); updateRestTimerUI(); WTNative.scheduleRestNotif(restTimerRemaining); } });
  onId('restPlusBtn', function() { if (restTimerEndAt > 0) { restTimerEndAt += 15000; restTimerRemaining = Math.ceil((restTimerEndAt - Date.now()) / 1000); updateRestTimerUI(); WTNative.scheduleRestNotif(restTimerRemaining); } });


  checkAndCelebrateMilestones();
  renderToday();
  renderChat();
})();
