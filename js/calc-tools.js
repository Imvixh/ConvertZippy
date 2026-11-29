/* ConvertZippy — Batch 5 calculators & unit converters.
   Runs fully in the browser. Page behaviour is set by window.CZ_CALC.
   Unit converters: dropdown From/To only — only the chosen pair is shown. */
(function () {
  var cfg = window.CZ_CALC;
  if (!cfg) return;
  function $(id) { return document.getElementById(id); }
  function fmt(n) {
    if (n === null || typeof n === 'undefined' || isNaN(n) || !isFinite(n)) return '';
    var r = Math.abs(n) >= 1e15 || (Math.abs(n) > 0 && Math.abs(n) < 0.000001) ? n.toExponential(5) : String(Math.round(n * 1000000) / 1000000);
    return r;
  }
  function money(n) {
    if (isNaN(n) || !isFinite(n)) return '';
    return n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fillSel(sel, units, def) {
    if (!sel) return;
    sel.innerHTML = '';
    units.forEach(function (u) {
      var o = document.createElement('option');
      o.value = u.id; o.textContent = u.label;
      sel.appendChild(o);
    });
    if (def) sel.value = def;
  }

  /* Unit definitions: factor = value in the category base unit.
     Data uses 1000-based units (1 KB = 1000 bytes). Time year = 365 days. */
  var CATS = {
    length: { label: 'Length', defFrom: 'm', defTo: 'foot', defVal: '1', units: [
      { id: 'mm', label: 'Millimetres (mm)', f: 0.001 }, { id: 'cm', label: 'Centimetres (cm)', f: 0.01 },
      { id: 'm', label: 'Metres (m)', f: 1 }, { id: 'km', label: 'Kilometres (km)', f: 1000 },
      { id: 'inch', label: 'Inches (in)', f: 0.0254 }, { id: 'foot', label: 'Feet (ft)', f: 0.3048 },
      { id: 'yard', label: 'Yards (yd)', f: 0.9144 }, { id: 'mile', label: 'Miles (mi)', f: 1609.344 } ] },
    mass: { label: 'Mass / Weight', defFrom: 'kg', defTo: 'lb', defVal: '1', units: [
      { id: 'mg', label: 'Milligrams (mg)', f: 0.001 }, { id: 'g', label: 'Grams (g)', f: 1 },
      { id: 'kg', label: 'Kilograms (kg)', f: 1000 }, { id: 'tonne', label: 'Tonnes (t)', f: 1000000 },
      { id: 'lb', label: 'Pounds (lb)', f: 453.59237 }, { id: 'oz', label: 'Ounces (oz)', f: 28.349523125 },
      { id: 'stone', label: 'Stones (st)', f: 6350.29318 } ] },
    area: { label: 'Area', defFrom: 'sqft', defTo: 'sqm', defVal: '100', units: [
      { id: 'sqm', label: 'Square metres (sq m)', f: 1 }, { id: 'sqkm', label: 'Square kilometres (sq km)', f: 1000000 },
      { id: 'sqft', label: 'Square feet (sq ft)', f: 0.09290304 }, { id: 'sqyd', label: 'Square yards (sq yd)', f: 0.83612736 },
      { id: 'acre', label: 'Acres', f: 4046.8564224 }, { id: 'hectare', label: 'Hectares (ha)', f: 10000 },
      { id: 'sqmile', label: 'Square miles (sq mi)', f: 2589988.110336 }, { id: 'sqinch', label: 'Square inches (sq in)', f: 0.00064516 } ] },
    volume: { label: 'Volume', defFrom: 'litre', defTo: 'ml', defVal: '1', units: [
      { id: 'ml', label: 'Millilitres (ml)', f: 0.001 }, { id: 'litre', label: 'Litres (L)', f: 1 },
      { id: 'cubicm', label: 'Cubic metres (m\u00B3)', f: 1000 }, { id: 'gallon', label: 'Gallons US (gal)', f: 3.785411784 },
      { id: 'cup', label: 'Cups US', f: 0.2365882365 }, { id: 'tbsp', label: 'Tablespoons (tbsp)', f: 0.0147867648 },
      { id: 'tsp', label: 'Teaspoons (tsp)', f: 0.00492892159 }, { id: 'floz', label: 'Fluid ounces US (fl oz)', f: 0.0295735296 } ] },
    temperature: { label: 'Temperature', defFrom: 'celsius', defTo: 'fahrenheit', defVal: '25', units: [
      { id: 'celsius', label: 'Celsius (\u00B0C)' }, { id: 'fahrenheit', label: 'Fahrenheit (\u00B0F)' }, { id: 'kelvin', label: 'Kelvin (K)' } ] },
    speed: { label: 'Speed', defFrom: 'kmh', defTo: 'mph', defVal: '100', units: [
      { id: 'ms', label: 'Metres per second (m/s)', f: 1 }, { id: 'kmh', label: 'Kilometres per hour (km/h)', f: 0.2777777778 },
      { id: 'mph', label: 'Miles per hour (mph)', f: 0.44704 }, { id: 'knot', label: 'Knots (kn)', f: 0.5144444444 },
      { id: 'fts', label: 'Feet per second (ft/s)', f: 0.3048 } ] },
    time: { label: 'Time', defFrom: 'hours', defTo: 'days', defVal: '24', units: [
      { id: 'seconds', label: 'Seconds', f: 1 }, { id: 'minutes', label: 'Minutes', f: 60 },
      { id: 'hours', label: 'Hours', f: 3600 }, { id: 'days', label: 'Days', f: 86400 },
      { id: 'weeks', label: 'Weeks', f: 604800 }, { id: 'years', label: 'Years (365 days)', f: 31536000 } ] },
    data: { label: 'Data', defFrom: 'mb', defTo: 'gb', defVal: '500', units: [
      { id: 'bit', label: 'Bits', f: 0.125 }, { id: 'byte', label: 'Bytes (B)', f: 1 },
      { id: 'kb', label: 'Kilobytes (KB)', f: 1000 }, { id: 'mb', label: 'Megabytes (MB)', f: 1000000 },
      { id: 'gb', label: 'Gigabytes (GB)', f: 1000000000 }, { id: 'tb', label: 'Terabytes (TB)', f: 1000000000000 } ] },
    number: { label: 'Number System', defFrom: '10', defTo: '2', defVal: '255', units: [
      { id: '2', label: 'Binary (base 2)' }, { id: '8', label: 'Octal (base 8)' },
      { id: '10', label: 'Decimal (base 10)' }, { id: '16', label: 'Hexadecimal (base 16)' } ] }
  };
  function unitLabel(cat, id) {
    var u = CATS[cat].units.filter(function (x) { return x.id === id; })[0];
    return u ? u.label : id;
  }
  function convert(cat, raw, from, to) {
    if (cat === 'temperature') {
      var v = parseFloat(raw); if (isNaN(v)) return null;
      var c = from === 'celsius' ? v : from === 'fahrenheit' ? (v - 32) * 5 / 9 : v - 273.15;
      return to === 'celsius' ? c : to === 'fahrenheit' ? c * 9 / 5 + 32 : c + 273.15;
    }
    if (cat === 'number') {
      var s = String(raw).trim(); if (!s) return null;
      var n = parseInt(s, parseInt(from, 10));
      if (isNaN(n)) return 'invalid';
      return n.toString(parseInt(to, 10)).toUpperCase();
    }
    var val = parseFloat(raw); if (isNaN(val)) return null;
    var fu = CATS[cat].units.filter(function (x) { return x.id === from; })[0];
    var tu = CATS[cat].units.filter(function (x) { return x.id === to; })[0];
    if (!fu || !tu) return null;
    return val * fu.f / tu.f;
  }
  function showUnitResult(cat, raw, from, to) {
    var main = $('resultMain'), sub = $('resultSub');
    var r = convert(cat, raw, from, to);
    if (r === null || raw === '' || raw === null) { if (main) main.textContent = ''; if (sub) sub.textContent = ''; return; }
    if (r === 'invalid') { if (main) main.textContent = 'Please enter a valid number for the selected unit.'; if (sub) sub.textContent = ''; return; }
    var out = cat === 'number' ? String(r) : fmt(r);
    if (main) main.textContent = raw + ' ' + unitLabel(cat, from) + ' = ' + out + ' ' + unitLabel(cat, to);
    if (sub) {
      var back = convert(cat, cat === 'number' ? String(r) : r, to, from);
      sub.textContent = back !== null && back !== 'invalid' ? 'Reverse: ' + out + ' ' + unitLabel(cat, to) + ' = ' + (cat === 'number' ? String(back) : fmt(back)) + ' ' + unitLabel(cat, from) : '';
    }
  }

  if (cfg.type === 'unit' || cfg.type === 'hub') {
    var cat = cfg.category || 'length';
    var valEl = $('valueInput'), fromEl = $('fromSel'), toEl = $('toSel'), catEl = $('catSel');
    function setupCat() {
      fillSel(fromEl, CATS[cat].units, CATS[cat].defFrom);
      fillSel(toEl, CATS[cat].units, CATS[cat].defTo);
      if (!valEl.value) valEl.value = CATS[cat].defVal;
      update();
    }
    function update() { showUnitResult(cat, valEl.value, fromEl.value, toEl.value); }
    if (cfg.type === 'hub' && catEl) {
      catEl.innerHTML = '';
      Object.keys(CATS).forEach(function (k) {
        var o = document.createElement('option'); o.value = k; o.textContent = CATS[k].label; catEl.appendChild(o);
      });
      catEl.value = 'length'; cat = 'length';
      if (!valEl.value) valEl.value = CATS[cat].defVal;
      catEl.addEventListener('change', function () { cat = catEl.value; valEl.value = CATS[cat].defVal; setupCat(); });
    } else {
      // individual page defaults override category defaults
      fillSel(fromEl, CATS[cat].units, cfg.defaultFrom || CATS[cat].defFrom);
      fillSel(toEl, CATS[cat].units, cfg.defaultTo || CATS[cat].defTo);
      valEl.value = typeof cfg.defaultValue !== 'undefined' ? String(cfg.defaultValue) : CATS[cat].defVal;
    }
    if (cfg.type === 'hub') setupCatHubFix();
    function setupCatHubFix() { if (cfg.type === 'hub') { fillSel(fromEl, CATS[cat].units, CATS[cat].defFrom); fillSel(toEl, CATS[cat].units, CATS[cat].defTo); update(); } }
    valEl.addEventListener('input', update);
    fromEl.addEventListener('change', update);
    toEl.addEventListener('change', update);
    var swap = $('swapBtn');
    if (swap) swap.addEventListener('click', function () { var t = fromEl.value; fromEl.value = toEl.value; toEl.value = t; update(); });
    update();
    return;
  }

  if (cfg.type === 'numbersystem') {
    var nIn = $('numInput'), nBase = $('numBase');
    function updNum() {
      var base = parseInt(nBase.value, 10), s = nIn.value.trim();
      var ids = { resBin: 2, resOct: 8, resDec: 10, resHex: 16 };
      var err = $('numError');
      if (!s) { Object.keys(ids).forEach(function (id) { $(id).innerHTML = ''; }); if (err) err.textContent = ''; return; }
      var n = parseInt(s, base);
      // validate digits strictly for the chosen base
      var valid = /^[0-9a-fA-F]+$/.test(s) && String(parseInt(s, base)).length >= 0 && !isNaN(n) && s.split('').every(function (ch) { return parseInt(ch, base) < base || /[a-fA-F]/.test(ch) && parseInt(ch, 16) < base; });
      // simpler strict check: re-encoding must round-trip (ignoring leading zeros)
      var rt = !isNaN(n) && n.toString(base).toUpperCase() === s.replace(/^0+(?=\S)/, '').toUpperCase();
      if (!rt) { Object.keys(ids).forEach(function (id) { $(id).innerHTML = ''; }); if (err) err.textContent = 'That is not a valid base ' + base + ' number — check the digits allowed in this base.'; return; }
      if (err) err.textContent = '';
      Object.keys(ids).forEach(function (id) { $(id).innerHTML = '<strong>' + ({ resBin: 'Binary', resOct: 'Octal', resDec: 'Decimal', resHex: 'Hexadecimal' })[id] + ':</strong> ' + n.toString(ids[id]).toUpperCase(); });
    }
    nIn.addEventListener('input', updNum); nBase.addEventListener('change', updNum); updNum();
    return;
  }

  if (cfg.type === 'bmi') {
    var sys = $('bmiSystem');
    function updBmi() {
      var hM, kg;
      if (sys.value === 'metric') {
        var cm = parseFloat($('heightCm').value), w = parseFloat($('weightKg').value);
        if (isNaN(cm) || isNaN(w) || cm <= 0) { $('resultMain').textContent = ''; $('resultSub').textContent = ''; return; }
        hM = cm / 100; kg = w;
      } else {
        var ft = parseFloat($('heightFt').value) || 0, inch = parseFloat($('heightIn').value) || 0, lb = parseFloat($('weightLb').value);
        if (isNaN(lb) || (ft + inch) <= 0) { $('resultMain').textContent = ''; $('resultSub').textContent = ''; return; }
        hM = (ft * 12 + inch) * 0.0254; kg = lb * 0.45359237;
      }
      var bmi = kg / (hM * hM);
      var cat = bmi < 18.5 ? 'Underweight' : bmi < 25 ? 'Healthy weight' : bmi < 30 ? 'Overweight' : 'Obese';
      var lo = 18.5 * hM * hM, hi = 24.9 * hM * hM;
      var loTxt = sys.value === 'metric' ? fmt(lo) + ' kg' : fmt(lo / 0.45359237) + ' lb';
      var hiTxt = sys.value === 'metric' ? fmt(hi) + ' kg' : fmt(hi / 0.45359237) + ' lb';
      $('resultMain').textContent = 'Your BMI is ' + (Math.round(bmi * 10) / 10) + ' — ' + cat;
      $('resultSub').textContent = 'Healthy weight range for your height: ' + loTxt + ' to ' + hiTxt + ' (BMI 18.5 to 24.9).';
    }
    sys.addEventListener('change', function () {
      $('metricRow').hidden = sys.value !== 'metric';
      $('imperialRow').hidden = sys.value !== 'imperial';
      updBmi();
    });
    ['heightCm', 'weightKg', 'heightFt', 'heightIn', 'weightLb'].forEach(function (id) { var e = $(id); if (e) e.addEventListener('input', updBmi); });
    updBmi();
    return;
  }

  if (cfg.type === 'age') {
    function todayStr() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
    if (!$('ageAtInput').value) $('ageAtInput').value = todayStr();
    function updAge() {
      var a = $('dobInput').value, b = $('ageAtInput').value;
      if (!a || !b) { $('resultMain').textContent = ''; $('resultSub').textContent = ''; return; }
      var dob = new Date(a + 'T00:00:00'), at = new Date(b + 'T00:00:00');
      if (at < dob) { $('resultMain').textContent = 'The second date is before the date of birth.'; $('resultSub').textContent = ''; return; }
      var y = at.getFullYear() - dob.getFullYear(), m = at.getMonth() - dob.getMonth(), d = at.getDate() - dob.getDate();
      if (d < 0) { m -= 1; var prev = new Date(at.getFullYear(), at.getMonth(), 0); d += prev.getDate(); }
      if (m < 0) { y -= 1; m += 12; }
      var totalDays = Math.round((at - dob) / 86400000);
      $('resultMain').textContent = y + ' years, ' + m + ' months, ' + d + ' days';
      $('resultSub').textContent = 'Total days: ' + totalDays.toLocaleString('en-IN') + ' (about ' + String(Math.round(totalDays / 7 * 10) / 10) + ' weeks).';
    }
    $('dobInput').addEventListener('input', updAge); $('ageAtInput').addEventListener('input', updAge); updAge();
    return;
  }

  if (cfg.type === 'date') {
    function ds(id) { var v = $(id).value; return v ? new Date(v + 'T00:00:00') : null; }
    function fmtDate(d) { return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }); }
    function updDate() {
      var a = ds('dateFrom'), b = ds('dateTo');
      if (a && b) {
        var diff = Math.round((b - a) / 86400000);
        $('diffResult').textContent = 'Days between: ' + Math.abs(diff).toLocaleString('en-IN') + ' days';
      } else $('diffResult').textContent = '';
      var base = ds('baseDate'), days = parseFloat($('daysInput').value);
      if (base && !isNaN(days)) {
        var out = new Date(base.getTime());
        out.setDate(out.getDate() + ($('opSel').value === 'add' ? days : -days));
        $('addResult').textContent = 'New date: ' + fmtDate(out);
      } else $('addResult').textContent = '';
    }
    ['dateFrom', 'dateTo', 'baseDate', 'daysInput'].forEach(function (id) { $(id).addEventListener('input', updDate); });
    $('opSel').addEventListener('change', updDate); updDate();
    return;
  }

  if (cfg.type === 'discount') {
    function updDisc() {
      var p = parseFloat($('priceInput').value), d = parseFloat($('discountInput').value);
      if (isNaN(p) || isNaN(d)) { $('resultMain').textContent = ''; $('resultSub').textContent = ''; return; }
      if (d < 0) d = 0; if (d > 100) d = 100;
      var save = p * d / 100, fin = p - save;
      $('resultMain').textContent = 'Final price: ' + money(fin);
      $('resultSub').textContent = 'You save: ' + money(save) + ' (' + fmt(d) + '% off ' + money(p) + '). You pay ' + fmt(100 - d) + '% of the original price.';
    }
    $('priceInput').addEventListener('input', updDisc); $('discountInput').addEventListener('input', updDisc); updDisc();
    return;
  }

  if (cfg.type === 'gst') {
    function rate() { return $('gstRate').value === 'custom' ? parseFloat($('gstCustom').value) : parseFloat($('gstRate').value); }
    function updGst() {
      $('gstCustomWrap').hidden = $('gstRate').value !== 'custom';
      var amt = parseFloat($('gstAmount').value), r = rate();
      if (isNaN(amt) || isNaN(r)) { $('resNet').innerHTML = ''; $('resGst').innerHTML = ''; $('resTotal').innerHTML = ''; return; }
      var net, gstAmt, total;
      if ($('gstMode').value === 'add') { net = amt; gstAmt = amt * r / 100; total = net + gstAmt; }
      else { total = amt; net = amt * 100 / (100 + r); gstAmt = total - net; }
      $('resNet').innerHTML = '<strong>Net amount (without GST):</strong> ' + money(net);
      $('resGst').innerHTML = '<strong>GST amount (' + fmt(r) + '%):</strong> ' + money(gstAmt);
      $('resTotal').innerHTML = '<strong>Total (with GST):</strong> ' + money(total);
    }
    ['gstAmount', 'gstCustom'].forEach(function (id) { $(id).addEventListener('input', updGst); });
    ['gstRate', 'gstMode'].forEach(function (id) { $(id).addEventListener('change', updGst); });
    updGst();
    return;
  }

  if (cfg.type === 'investment') {
    function updInv() {
      var P = parseFloat($('invPrincipal').value) || 0, M = parseFloat($('invMonthly').value) || 0;
      var annual = parseFloat($('invReturn').value), yrs = parseFloat($('invYears').value);
      var wrap = $('invTableWrap');
      if (isNaN(annual) || isNaN(yrs) || yrs < 0) { $('resMaturity').innerHTML = ''; $('resInvested').innerHTML = ''; $('resGains').innerHTML = ''; if (wrap) wrap.innerHTML = ''; return; }
      var rm = annual / 100 / 12, months = Math.round(yrs * 12);
      var bal = P, invested = P, rows = '';
      for (var mo = 1; mo <= months; mo++) {
        bal = (bal + M) * (1 + rm); invested += M;
        if (mo % 12 === 0 || mo === months) {
          var yr = Math.ceil(mo / 12);
          rows += '<tr><td>' + yr + '</td><td>' + money(invested) + '</td><td>' + money(bal - invested) + '</td><td>' + money(bal) + '</td></tr>';
        }
      }
      if (months === 0) { bal = P; }
      $('resMaturity').innerHTML = '<strong>Maturity value:</strong> ' + money(bal);
      $('resInvested').innerHTML = '<strong>Total invested:</strong> ' + money(invested);
      $('resGains').innerHTML = '<strong>Estimated gains:</strong> ' + money(bal - invested);
      if (wrap) wrap.innerHTML = rows ? '<div class="breakdown-wrap"><h3>Year by year</h3><table class="breakdown-table"><thead><tr><th>Year</th><th>Invested</th><th>Gains</th><th>Value</th></tr></thead><tbody>' + rows + '</tbody></table></div>' : '';
    }
    ['invPrincipal', 'invMonthly', 'invReturn', 'invYears'].forEach(function (id) { $(id).addEventListener('input', updInv); });
    updInv();
    return;
  }

  if (cfg.type === 'loan') {
    function updLoan() {
      var P = parseFloat($('loanAmount').value), annual = parseFloat($('loanRate').value), ten = parseFloat($('loanTenure').value);
      if (isNaN(P) || isNaN(annual) || isNaN(ten) || P <= 0 || ten <= 0) { $('resEmi').innerHTML = ''; $('resInterest').innerHTML = ''; $('resPayment').innerHTML = ''; $('resNote').textContent = ''; return; }
      var n = Math.round($('loanTenureUnit').value === 'years' ? ten * 12 : ten);
      var r = annual / 100 / 12, emi, total;
      if (r === 0) { emi = P / n; } else { var pow = Math.pow(1 + r, n); emi = P * r * pow / (pow - 1); }
      total = emi * n;
      $('resEmi').innerHTML = '<strong>Monthly EMI:</strong> ' + money(emi);
      $('resInterest').innerHTML = '<strong>Total interest:</strong> ' + money(total - P);
      $('resPayment').innerHTML = '<strong>Total payment:</strong> ' + money(total);
      var share = total > 0 ? (total - P) / total * 100 : 0;
      $('resNote').textContent = 'Breakdown: principal ' + money(P) + ' + interest ' + money(total - P) + ' over ' + n + ' monthly payments. Interest is about ' + fmt(share) + '% of the total payment.';
    }
    ['loanAmount', 'loanRate', 'loanTenure'].forEach(function (id) { $(id).addEventListener('input', updLoan); });
    $('loanTenureUnit').addEventListener('change', updLoan); updLoan();
    return;
  }
})();
