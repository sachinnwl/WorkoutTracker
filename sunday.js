/* Workout Tracker — Sunday Measurements, BMI/BF% & Progress Selfies (sunday.js) */
function calcBmi(weightKg, heightCm) {
  var w = Number(weightKg) || 0;
  var h = Number(heightCm) || 0;
  if (w <= 0 || h <= 0) return { bmi: null, cat: '—' };
  var hm = h / 100;
  var bmi = Math.round((w / (hm * hm)) * 10) / 10;
  var cat = bmi < 18.5 ? 'Underweight' : (bmi < 25 ? 'Healthy' : (bmi < 30 ? 'Overweight' : 'Obese'));
  return { bmi: bmi, cat: cat };
}

function calcIdealWeight(heightCm, gender) {
  var h = Number(heightCm) || 0;
  if (h < 100) return { minKg: null, maxKg: null, targetKg: null };
  var hm = h / 100;
  var minKg = Math.round(18.5 * hm * hm * 10) / 10;
  var maxKg = Math.round(24.9 * hm * hm * 10) / 10;
  var base = (gender === 'female') ? 45.5 : 50.0;
  var over5ft = Math.max(0, (h - 152.4) / 2.54);
  var devine = Math.round((base + 2.3 * over5ft) * 10) / 10;
  var targetKg = Math.max(minKg, Math.min(maxKg, devine));
  return { minKg: minKg, maxKg: maxKg, targetKg: targetKg };
}

function calcBodyComp(weightKg, waistVal, neckVal, unit, heightCm, gender) {
  var h = Number(heightCm) || 171;
  var w = Number(waistVal) || 0;
  var n = Number(neckVal) || 0;
  var wt = Number(weightKg) || 0;
  if (w <= 0 || n <= 0) return { bf: null, lean: null, fat: null };
  if (!isFinite(h) || h < 100 || h > 250) return { bf: null, lean: null, fat: null };
  var waistCm = unit === 'in' ? w * 2.54 : w;
  var neckCm = unit === 'in' ? n * 2.54 : n;
  if ((waistCm - neckCm) < 1) return { bf: null, lean: null, fat: null };
  var bf = 495 / (1.0324 - 0.19077 * Math.log10(waistCm - neckCm) + 0.15456 * Math.log10(h)) - 450;
  if (!isFinite(bf)) return { bf: null, lean: null, fat: null };
  bf = Math.round(Math.max(3, Math.min(55, bf)) * 10) / 10;
  var fat = wt > 0 ? Math.round((wt * bf / 100) * 10) / 10 : null;
  var lean = wt > 0 && fat !== null ? Math.round((wt - fat) * 10) / 10 : null;
  return { bf: bf, lean: lean, fat: fat, isApprox: (gender === 'female') };
}

function convertTapeUnit(val, fromUnit, toUnit) {
  var n = Number(val);
  if (val === null || val === undefined || val === '' || !isFinite(n)) return null;
  if (!fromUnit || !toUnit || fromUnit === toUnit) return n;
  return fromUnit === 'in' ? Math.round(n * 2.54 * 10) / 10 : Math.round((n / 2.54) * 10) / 10;
}

function firstNonNullEntry(list, key) {
  for (var i = 0; i < list.length; i++) {
    if (list[i] && list[i][key] !== null && list[i][key] !== undefined) return list[i];
  }
  return null;
}

function fmtDelta(latest, first, suffix, lowerIsBetter) {
  if (latest === null || first === null) return '';
  var diff = Math.round((latest - first) * 10) / 10;
  if (diff === 0) return '<span class="muted">(no change)</span>';
  var sign = diff > 0 ? '+' : '';
  var good = lowerIsBetter ? diff < 0 : diff > 0;
  return '<span class="' + (good ? 'delta-good' : 'delta-warn') + '">(' + sign + diff + suffix + ')</span>';
}

function updateSundayMeasurePreview(rec) {
  var m = rec.measurements || {};
  var unit = m.unit || state.measureUnit || 'in';
  var h = Number(state.heightCm) || Number(state.profile && state.profile.heightCm) || 171;
  var comp = calcBodyComp(rec.bodyWeight, m.waist, m.neck, unit, h, state.profile && state.profile.gender);
  var bmiInfo = calcBmi(rec.bodyWeight, h);
  document.getElementById('calcBmiVal').textContent = bmiInfo.bmi !== null ? (bmiInfo.bmi + ' (' + bmiInfo.cat + ')') : '—';
  var sw = Number(state.profile && state.profile.startWeight) || 0;
  var cw = Number(rec.bodyWeight) || 0;
  if (sw > 0 && cw > 0) {
    var diff = Math.round((cw - sw) * 10) / 10;
    document.getElementById('calcStartDiffVal').innerHTML = '<span class="' + (diff <= 0 ? 'delta-good' : 'delta-warn') + '">' + (diff > 0 ? '+' : '') + diff + ' kg</span>';
  } else {
    document.getElementById('calcStartDiffVal').textContent = '—';
  }
  document.getElementById('calcBfVal').textContent = comp.bf !== null ? ((comp.isApprox ? '~' : '') + comp.bf + '%' + (comp.isApprox ? '*' : '')) : '—';
  document.getElementById('calcLeanVal').textContent = (comp.lean !== null && comp.fat !== null) ? (comp.lean + ' / ' + comp.fat + ' kg') : '—';
  var heightHintEl = document.getElementById('heightHintVal'); if (heightHintEl) heightHintEl.textContent = h;
  var hintEl = document.getElementById('sundayMeasureHint');
  if (hintEl) {
    var noteSuffix = (comp.isApprox && comp.bf !== null) ? ' *Uses male Navy formula (hip measurement not tracked).' : '';
    hintEl.textContent = 'Enter Weight, Waist & Neck to auto-calculate BMI & Body Fat % (Height: ' + h + ' cm).' + noteSuffix;
  }
  var host = document.getElementById('sundaySelfiePreviewHost');
  if (rec.selfie && rec.selfie.native) {
    host.innerHTML =
      '<div class="selfie-preview-row">' +
        '<div style="width:52px;height:52px;border-radius:10px;background:var(--green-dim);border:1px solid var(--green);display:flex;align-items:center;justify-content:center;font-size:22px;">📸</div>' +
        '<div style="flex:1;min-width:0;"><strong style="font-size:13px;">✓ Selfie Saved on Phone</strong><div class="muted">Date: ' + (rec.selfie.date || currentDate) + '</div></div>' +
        '<button class="pill-btn purple" data-open-native-photos="1">View</button>' +
      '</div>';
  } else if (rec.selfie && rec.selfie.dataUrl) {
    host.innerHTML =
      '<div class="selfie-preview-row">' +
        '<img src="' + rec.selfie.dataUrl + '" class="selfie-thumb" data-view-photo="' + currentDate + '" alt="Sunday Selfie" />' +
        '<div style="flex:1;min-width:0;"><strong style="font-size:13px;">Saved Selfie</strong><div class="muted">Date: ' + (rec.selfie.date || currentDate) + '</div><div class="muted" style="font-size:11px;">Tap photo to view full size</div></div>' +
        '<button class="danger-mini" id="delSundaySelfieBtn">✕</button>' +
      '</div>';
  } else {
    host.innerHTML = '<div class="muted" style="margin-top:6px;font-size:11.5px;">No selfie uploaded for this Sunday yet. Tap Upload / Take Photo to save one with today\'s date.</div>';
  }
}

function getAllPhotos() {
  var arr = [];
  Object.keys(state.days).sort().forEach(function(iso) {
    var rec = state.days[iso];
    if (rec && rec.selfie && rec.selfie.dataUrl) {
      arr.push({
        date: iso, dataUrl: rec.selfie.dataUrl, weight: rec.bodyWeight || '',
        waist: (rec.measurements && rec.measurements.waist) ? rec.measurements.waist : '',
        unit: (rec.measurements && rec.measurements.unit) || state.measureUnit || 'in'
      });
    }
  });
  return arr;
}

function renderTransformationGallery() {
  var isNative = !!(window.AppInventor && typeof window.AppInventor.setWebViewString === 'function');
  var lbl = document.getElementById('transformCountLabel');
  var box = document.getElementById('monthlyTransformBox');
  if (isNative) {
    var nativeDates = Object.keys(state.days).sort().filter(function(iso) { return state.days[iso] && state.days[iso].selfie; });
    lbl.textContent = nativeDates.length + (nativeDates.length === 1 ? ' photo' : ' photos');
    box.innerHTML =
      '<div class="muted" style="margin-bottom:10px;">' +
        (nativeDates.length ? 'Saved Sunday selfies: <strong>' + nativeDates.join(', ') + '</strong>' : 'Upload progress selfies on <strong>D7 (Sun)</strong>, then compare any two dates side-by-side.') +
      '</div><button class="primary-btn" data-open-native-photos="1" style="padding:11px;">📸 Open Before / After Photo Comparison</button>';
    return;
  }
  var photos = getAllPhotos();
  lbl.textContent = photos.length + (photos.length === 1 ? ' photo' : ' photos');
  if (photos.length === 0) {
    box.innerHTML = '<div class="muted">Upload a progress selfie on <strong>D7 (Sun)</strong> to track your Before &amp; After visual transformation with dates.</div>';
    return;
  }
  if (photos.length === 1) {
    var p0 = photos[0];
    box.innerHTML =
      '<div style="text-align:center;">' +
        '<img src="' + p0.dataUrl + '" class="ba-img" style="max-width:200px;margin:0 auto;" data-view-photo="' + p0.date + '" alt="First Selfie" />' +
        '<div class="ba-meta"><strong>Baseline Photo • ' + p0.date + '</strong>' + (p0.weight ? ' • ' + p0.weight + ' kg' : '') + (p0.waist ? ' • Waist ' + p0.waist + p0.unit : '') + '</div>' +
        '<div class="muted" style="margin-top:6px;">Upload another Sunday selfie later to unlock side-by-side Before &amp; After comparison!</div>' +
      '</div>';
    return;
  }
  if (!selectedBeforeDate || !photos.some(function(p) { return p.date === selectedBeforeDate; })) selectedBeforeDate = photos[0].date;
  if (!selectedAfterDate || !photos.some(function(p) { return p.date === selectedAfterDate; })) selectedAfterDate = photos[photos.length - 1].date;
  var bPhoto = photos.find(function(p) { return p.date === selectedBeforeDate; }) || photos[0];
  var aPhoto = photos.find(function(p) { return p.date === selectedAfterDate; }) || photos[photos.length - 1];
  var optsBefore = photos.map(function(p) { return '<option value="' + p.date + '"' + (p.date === bPhoto.date ? ' selected' : '') + '>Before: ' + p.date + '</option>'; }).join('');
  var optsAfter = photos.map(function(p) { return '<option value="' + p.date + '"' + (p.date === aPhoto.date ? ' selected' : '') + '>After: ' + p.date + '</option>'; }).join('');
  var deltaParts = [];
  if (bPhoto.weight && aPhoto.weight) {
    var wd = Math.round((Number(aPhoto.weight) - Number(bPhoto.weight)) * 10) / 10;
    deltaParts.push('Weight: <strong>' + (wd > 0 ? '+' : '') + wd + ' kg</strong>');
  }
  if (bPhoto.waist && aPhoto.waist) {
    var bWaistConv = convertTapeUnit(bPhoto.waist, bPhoto.unit, aPhoto.unit);
    var wsd = bWaistConv !== null ? Math.round((Number(aPhoto.waist) - bWaistConv) * 10) / 10 : 0;
    deltaParts.push('Waist: <strong>' + (wsd > 0 ? '+' : '') + wsd + ' ' + aPhoto.unit + '</strong>');
  }
  var stripHtml = photos.map(function(p) {
    return '<div class="gal-item" data-view-photo="' + p.date + '"><img src="' + p.dataUrl + '" alt="' + p.date + '" /><small>' + p.date.slice(5) + '</small></div>';
  }).join('');
  box.innerHTML =
    '<div class="ba-grid">' +
      '<div class="ba-slot"><select id="baBeforeSelect">' + optsBefore + '</select><img src="' + bPhoto.dataUrl + '" class="ba-img" data-view-photo="' + bPhoto.date + '" alt="Before" /><div class="ba-meta"><strong>' + bPhoto.date + '</strong><br>' + (bPhoto.weight ? bPhoto.weight + ' kg' : '—') + (bPhoto.waist ? ' • W ' + bPhoto.waist + bPhoto.unit : '') + '</div></div>' +
      '<div class="ba-slot"><select id="baAfterSelect">' + optsAfter + '</select><img src="' + aPhoto.dataUrl + '" class="ba-img" data-view-photo="' + aPhoto.date + '" alt="After" /><div class="ba-meta"><strong>' + aPhoto.date + '</strong><br>' + (aPhoto.weight ? aPhoto.weight + ' kg' : '—') + (aPhoto.waist ? ' • W ' + aPhoto.waist + aPhoto.unit : '') + '</div></div>' +
    '</div>' +
    (deltaParts.length ? '<div class="ba-delta-bar">Change (' + bPhoto.date + ' → ' + aPhoto.date + '): ' + deltaParts.join(' &nbsp;|&nbsp; ') + '</div>' : '') +
    '<div class="gallery-strip">' + stripHtml + '</div>';
}
