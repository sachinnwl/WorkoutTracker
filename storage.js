/* Workout Tracker — Storage, Persistence & Day Normalization (storage.js) */
const STORAGE_KEY = 'workout_tracker_v3';
const OVERRIDE_KEY = 'wt_app_override_html';

let memFallback = null;
let storageMode = 'Browser LocalStorage';

function idbOpen(cb) {
  try {
    if (!window.indexedDB) return;
    var req = indexedDB.open('WorkoutTrackerDB', 1);
    req.onupgradeneeded = function(e) {
      var db = e.target.result;
      if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
    };
    req.onsuccess = function(e) { cb(e.target.result); };
  } catch (e) {}
}
function idbSave(jsonStr) {
  idbOpen(function(db) {
    try { var tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(jsonStr, STORAGE_KEY); } catch (e) {}
  });
}
function idbLoad(cb) {
  idbOpen(function(db) {
    try {
      var tx = db.transaction('kv', 'readonly');
      var req = tx.objectStore('kv').get(STORAGE_KEY);
      req.onsuccess = function() { if (req.result) cb(req.result); };
    } catch (e) {}
  });
}

function normExKey(name) {
  return String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function defaultState() {
  return {
    waterGoalMl: 3500,
    updateUrl: DEFAULT_UPDATE_URL,
    heightCm: 171,
    measureUnit: 'in',
    profile: { onboarded: false, name: '', age: '', gender: 'male', heightCm: '', startWeight: '', startDate: '' },
    activeProgramId: 'ppl_6day',
    rpgEnabled: true,
    previewPresetMode: false,
    restTimerEnabled: true,
    restTimerSec: 90,
    restSoundEnabled: false,
    wakeLockEnabled: false,
    theme: 'dark',
    schemaVersion: 700,
    recentSwaps: ['45° Back Extensions', 'Cable Fly (Mid)', 'Dumbbell Lateral Raises', 'Incline DB Press'],
    setupNotes: {},
    lastWeights: {},
    days: {},
    chat: [{ role: 'bot', text: 'Welcome to Workout Tracker! Log your 6-day PPL lifts, Sunday body measurements, progress selfies & cardio sessions, and track your PRs and fat loss progress.' }]
  };
}

function scoreStateRichness(st) {
  if (!st || !st.days) return -1;
  var s = 0;
  Object.keys(st.days).forEach(function(k) {
    var r = st.days[k];
    if (!r) return;
    s += Object.keys(r.exercises || {}).length * 2;
    s += (r.extras || []).length * 3;
    s += (r.cardio || []).length * 2;
    s += (r.eveningCardio || []).length * 2;
    if (r.waterMl > 0) s += 2;
    if (r.bodyWeight) s += 1;
    if (r.notes) s += 1;
    if (r.ended) s += 2;
    if (r.selfie) s += 2;
    if (r.measurements && (r.measurements.waist || r.measurements.chest || r.measurements.arms || r.measurements.neck || r.measurements.thighs)) s += 2;
  });
  return s;
}

function loadState() {
  var candidates = [];
  try {
    if (window.AppInventor && typeof window.AppInventor.getWebViewString === 'function') {
      storageMode = 'Native Android TinyDB (Permanent)';
      var nativeRaw = window.AppInventor.getWebViewString();
      if (nativeRaw && nativeRaw.trim().charAt(0) === '{') {
        var parsedNative = JSON.parse(nativeRaw);
        if (parsedNative && parsedNative.days) {
          if (parsedNative.overrideHtml && parsedNative.overrideHtml.indexOf('fetchUpdateBtn') === -1) delete parsedNative.overrideHtml;
          candidates.push(parsedNative);
        }
      }
    }
  } catch (e) {}
  try {
    var raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && parsed.days) candidates.push(parsed);
    }
  } catch (e) {}
  if (memFallback && memFallback.days) candidates.push(memFallback);
  if (candidates.length === 0) return defaultState();
  candidates.sort(function(a, b) { return scoreStateRichness(b) - scoreStateRichness(a); });
  return candidates[0];
}

function saveState() {
  if (!state || !state.days) return;
  memFallback = state;
  var serialized;
  try { serialized = JSON.stringify(state); } catch (e) { return; }
  try {
    if (window.AppInventor && typeof window.AppInventor.setWebViewString === 'function') {
      window.AppInventor.setWebViewString(serialized);
    }
  } catch (e) {}
  try { localStorage.setItem(STORAGE_KEY, serialized); } catch (e) {
    try {
      var slim = Object.assign({}, state);
      delete slim.overrideHtml;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(slim));
    } catch (e2) {}
  }
  idbSave(serialized);
}

function buildExportPayload() {
  var copy = Object.assign({}, state);
  delete copy.overrideHtml;
  return copy;
}

function calcBackupChecksum(obj) {
  var s = JSON.stringify(obj || {});
  var h = 0;
  for (var i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  return (h >>> 0).toString(16).slice(0, 6);
}

function toIso(d) {
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function parseIso(s) {
  const p = s.split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2]);
}
function defaultPlanDayForDate(iso) {
  const wd = parseIso(iso).getDay();
  return wd === 0 ? 7 : wd;
}
function isDayPassed(iso) {
  return String(iso || '') < toIso(new Date());
}
function normalizeIsoKey(iso) {
  var m = String(iso || '').trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!m) return String(iso || '').trim();
  return m[1] + '-' + String(Number(m[2])).padStart(2, '0') + '-' + String(Number(m[3])).padStart(2, '0');
}
function cloneJsonSafe(obj, fallback) {
  try { return JSON.parse(JSON.stringify(obj)); } catch (e) { return fallback; }
}

function sanitizeDayRecord(rec, iso) {
  var key = normalizeIsoKey(iso);
  var r = (rec && typeof rec === 'object') ? rec : {};
  var defDay = defaultPlanDayForDate(key);
  var planDay = Number(r.planDay);
  if (!planDay || planDay < 1 || planDay > 7) planDay = defDay;
  var cleanEx = {};
  if (r.exercises && typeof r.exercises === 'object') {
    Object.keys(r.exercises).forEach(function(k) {
      var v = r.exercises[k];
      if (!v || typeof v !== 'object') return;
      var logs = Array.isArray(v.setLogs) ? v.setLogs.filter(function(s) { return s && typeof s === 'object'; }) : [];
      cleanEx[k] = Object.assign({}, v, { setLogs: logs });
    });
  }
  var cleanExtras = Array.isArray(r.extras) ? r.extras.filter(function(ext) {
    if (ext && !ext.ownerDate) ext.ownerDate = key;
    return ext && (!ext.ownerDate || normalizeIsoKey(ext.ownerDate) === key);
  }).filter(function(ext) { return ext && String(ext.name || '').trim().length > 0; }) : [];
  var cleanCardio = Array.isArray(r.cardio) ? r.cardio.filter(function(c) { return c && (Number(c.min) > 0 || String(c.type || '').trim()); }) : [];
  var cleanEvening = Array.isArray(r.eveningCardio) ? r.eveningCardio.filter(function(c) { return c && (Number(c.min) > 0 || String(c.type || '').trim()); }) : [];
  return {
    planDay: planDay,
    isRestOverride: !!r.isRestOverride,
    exercises: cleanEx,
    extras: cleanExtras,
    cardio: cleanCardio,
    eveningCardio: cleanEvening,
    waterMl: Math.max(0, Math.round(Number(r.waterMl) || 0)),
    bodyWeight: r.bodyWeight !== undefined ? String(r.bodyWeight) : '',
    measurements: Object.assign(
      { waist: '', chest: '', arms: '', neck: '', thighs: '', unit: state && state.measureUnit ? state.measureUnit : 'in' },
      (r.measurements && typeof r.measurements === 'object') ? r.measurements : {}
    ),
    notes: r.notes !== undefined ? String(r.notes) : '',
    ended: !!r.ended,
    startedAt: (typeof r.startedAt === 'number' && r.startedAt > 0) ? r.startedAt : undefined,
    completedAt: (typeof r.completedAt === 'number' && r.completedAt > 0) ? r.completedAt : undefined,
    selfie: r.selfie || undefined
  };
}

function normalizeAllDaysInState() {
  if (!state || !state.days || typeof state.days !== 'object') {
    state = defaultState();
    return;
  }
  var merged = {};
  Object.keys(state.days).forEach(function(rawKey) {
    var normKey = normalizeIsoKey(rawKey);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(normKey)) return;
    var clean = cloneJsonSafe(sanitizeDayRecord(state.days[rawKey], normKey), null);
    if (!clean) return;
    var hasMeaningfulData =
      Object.keys(clean.exercises).length > 0 || clean.extras.length > 0 ||
      clean.cardio.length > 0 || clean.eveningCardio.length > 0 || clean.waterMl > 0 ||
      (clean.bodyWeight && clean.bodyWeight.trim() !== '') || (clean.notes && clean.notes.trim() !== '') ||
      !!clean.ended || !!clean.selfie ||
      !!(clean.measurements && (clean.measurements.waist || clean.measurements.chest || clean.measurements.arms || clean.measurements.neck || clean.measurements.thighs));
    if (!hasMeaningfulData) return;
    var prev = merged[normKey];
    if (!prev) {
      merged[normKey] = clean;
    } else {
      var prevScore = Object.keys(prev.exercises).length + prev.extras.length + prev.cardio.length + prev.eveningCardio.length + (prev.waterMl > 0 ? 1 : 0) + (prev.ended ? 2 : 0);
      var curScore = Object.keys(clean.exercises).length + clean.extras.length + clean.cardio.length + clean.eveningCardio.length + (clean.waterMl > 0 ? 1 : 0) + (clean.ended ? 2 : 0);
      merged[normKey] = curScore >= prevScore ? clean : prev;
    }
  });
  Object.keys(merged).forEach(function(k) {
    merged[k].extras = cloneJsonSafe(merged[k].extras, []);
    merged[k].exercises = cloneJsonSafe(merged[k].exercises, {});
    merged[k].cardio = cloneJsonSafe(merged[k].cardio, []);
    merged[k].eveningCardio = cloneJsonSafe(merged[k].eveningCardio, []);
  });
  var seenExtraIds = {};
  Object.keys(merged).sort().forEach(function(k) {
    var dayObj = merged[k];
    if (!dayObj || !Array.isArray(dayObj.extras)) return;
    var kept = [];
    dayObj.extras.forEach(function(ext) {
      if (!ext || !ext.name) return;
      var idKey = ext.id ? String(ext.id) : (k + '_' + normExKey(ext.name));
      if (seenExtraIds[idKey] && seenExtraIds[idKey] !== k) return;
      seenExtraIds[idKey] = k;
      kept.push(ext);
    });
    dayObj.extras = kept;
  });
  state.days = merged;
}

function ensureDay(iso) {
  var key = normalizeIsoKey(iso);
  if (!state.days[key]) {
    state.days[key] = {
      planDay: defaultPlanDayForDate(key),
      isRestOverride: false,
      exercises: {}, extras: [], cardio: [], eveningCardio: [],
      waterMl: 0, bodyWeight: '',
      measurements: { waist: '', chest: '', arms: '', neck: '', thighs: '', unit: state.measureUnit || 'in' },
      notes: '', ended: false
    };
  }
  if (!Array.isArray(state.days[key].extras)) state.days[key].extras = [];
  if (!Array.isArray(state.days[key].eveningCardio)) state.days[key].eveningCardio = [];
  if (!state.days[key].measurements) {
    state.days[key].measurements = { waist: '', chest: '', arms: '', neck: '', thighs: '', unit: state.measureUnit || 'in' };
  }
  return state.days[key];
}

function getDayReadOnly(iso) {
  var key = normalizeIsoKey(iso);
  if (state.days && state.days[key]) {
    var copy = cloneJsonSafe(state.days[key], null);
    if (copy) {
      copy.exercises = copy.exercises || {};
      copy.measurements = copy.measurements || { waist: '', chest: '', arms: '', neck: '', thighs: '', unit: state.measureUnit || 'in' };
      copy.extras = Array.isArray(copy.extras) ? cloneJsonSafe(copy.extras.filter(function(ext) {
        return ext && ext.id && String(ext.id).indexOf('ext_') === 0 && ext.name;
      }), []) : [];
      copy.cardio = Array.isArray(copy.cardio) ? copy.cardio : [];
      copy.eveningCardio = Array.isArray(copy.eveningCardio) ? copy.eveningCardio : [];
      return copy;
    }
  }
  return {
    planDay: defaultPlanDayForDate(key), isRestOverride: false,
    exercises: {}, extras: [], cardio: [], eveningCardio: [],
    waterMl: 0, bodyWeight: '',
    measurements: { waist: '', chest: '', arms: '', neck: '', thighs: '', unit: state.measureUnit || 'in' },
    notes: '', ended: false
  };
}
