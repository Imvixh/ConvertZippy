/* ConvertZippy — Unit converters (Lbs to Kg / Kg to Lbs / Feet to Meters).
   Runs fully in the browser. Two-way: typing in either box updates the
   other instantly. Page behaviour is set by window.CZ_UNIT_TOOL:
   { aToB: fn, bToA: fn, chips: [numbers for field A], feetInches: bool } */
(function () {
  var cfg = window.CZ_UNIT_TOOL;
  if (!cfg) return;
  var valA = document.getElementById('valA');
  var valB = document.getElementById('valB');
  var chipRow = document.getElementById('chipRow');
  var modeSel = document.getElementById('modeSel');
  var inchesWrap = document.getElementById('inchesWrap');
  var valInches = document.getElementById('valInches');

  function fmt(n) {
    if (n === '' || n === null || typeof n === 'undefined' || isNaN(n) || !isFinite(n)) return '';
    var r = Math.round(n * 10000) / 10000;
    return String(r);
  }

  function fmtInches(n) {
    if (isNaN(n) || !isFinite(n)) return '';
    return String(Math.round(n * 100) / 100);
  }

  function useFeetInches() {
    return !!(cfg.feetInches && modeSel && modeSel.value === 'ftin');
  }

  function fromA() {
    var v = parseFloat(valA.value);
    if (isNaN(v)) { valB.value = ''; return; }
    var total = v;
    if (useFeetInches()) {
      var inch = parseFloat(valInches.value);
      total = v + (isNaN(inch) ? 0 : inch) / 12;
    }
    valB.value = fmt(cfg.aToB(total));
  }

  function fromB() {
    var v = parseFloat(valB.value);
    if (isNaN(v)) { valA.value = ''; if (valInches) valInches.value = ''; return; }
    var a = cfg.bToA(v);
    if (useFeetInches()) {
      var ft = Math.floor(a);
      var inch = (a - ft) * 12;
      if (Math.round(inch * 100) / 100 >= 12) { ft += 1; inch = 0; }
      valA.value = String(ft);
      valInches.value = fmtInches(inch);
    } else {
      valA.value = fmt(a);
    }
  }

  valA.addEventListener('input', fromA);
  valB.addEventListener('input', fromB);
  if (valInches) valInches.addEventListener('input', fromA);
  if (modeSel) {
    modeSel.addEventListener('change', function () {
      inchesWrap.hidden = !useFeetInches();
      fromA();
    });
  }

  if (chipRow && cfg.chips) {
    cfg.chips.forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'chip';
      b.textContent = String(c);
      b.addEventListener('click', function () {
        if (useFeetInches() && valInches) valInches.value = '';
        valA.value = String(c);
        fromA();
        valA.focus();
      });
      chipRow.appendChild(b);
    });
  }

  // Start with a friendly default so the conversion is visible at once.
  if (cfg.chips && cfg.chips.length && !valA.value) {
    valA.value = String(cfg.chips[0]);
    fromA();
  }
})();
