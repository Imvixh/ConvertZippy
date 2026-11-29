/* ConvertZippy — Image Resizer (runs fully in the browser, nothing is uploaded)
   Size ko 4 units mein de sakte ho: Pixels, Percent, Centimeters, Inches.
   Centimeters/Inches ke liye Resolution (DPI) pixels mein badalta hai.
   UI jaan-boojh ke simple rakha hai — Width, Height, beech mein Lock, bagal mein Unit. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var widthInput = document.getElementById('widthInput');
  var heightInput = document.getElementById('heightInput');
  var lockBtn = document.getElementById('lockBtn');
  var lockText = document.getElementById('lockText');
  var unitSelect = document.getElementById('unitSelect');
  var dpiInput = document.getElementById('dpiInput');
  var unitNote = document.getElementById('unitNote');
  var finalSizeNote = document.getElementById('finalSizeNote');
  var outFormat = document.getElementById('outFormat');
  var current = null; // {file, url, img, origW, origH}
  var curPxW = 0, curPxH = 0; // asal pixels mein current chosen size — saari units isi se banti hain
  var locked = true;
  var resultBlob = null;
  var resultUrl = null;
  var resultName = null;

  var EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

  var UNIT_NOTES = {
    pixels: 'Pixels is the normal unit for photos on a phone or computer. The lock is ON, so type only the Width — the Height will change itself and your photo will never look stretched.',
    percent: 'Percent means "how much of the original photo". 50% = half size, 25% = quarter size. Type the Width — with the lock ON, the Height follows on its own.',
    cm: 'Centimeters are used for printing and for forms that ask a photo size in cm. Type the Width in cm — with the lock ON, the Height follows on its own. Resolution (DPI) below decides how many pixels each cm becomes.',
    inches: 'Inches are used for printing and for forms that ask a photo size in inches (like a 2 × 2 inch photo). Type the Width in inches — with the lock ON, the Height follows on its own. Resolution (DPI) below decides how many pixels each inch becomes.'
  };

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function dpi() {
    var d = parseFloat(dpiInput.value);
    return (d && d > 0) ? d : 72;
  }

  function pxToUnit(px, isWidth) {
    if (!current) return px;
    var unit = unitSelect.value;
    if (unit === 'percent') return px / (isWidth ? current.origW : current.origH) * 100;
    if (unit === 'cm') return px / dpi() * 2.54;
    if (unit === 'inches') return px / dpi();
    return px;
  }

  function unitToPx(val, isWidth) {
    if (!current) return val;
    var unit = unitSelect.value;
    if (unit === 'percent') return val / 100 * (isWidth ? current.origW : current.origH);
    if (unit === 'cm') return val / 2.54 * dpi();
    if (unit === 'inches') return val * dpi();
    return val;
  }

  function fmtUnit(val) {
    var unit = unitSelect.value;
    if (unit === 'cm' || unit === 'inches') return Math.round(val * 100) / 100;
    return Math.round(val);
  }

  function displayFromPx() {
    widthInput.value = fmtUnit(pxToUnit(curPxW, true));
    heightInput.value = fmtUnit(pxToUnit(curPxH, false));
    updateFinalNote();
  }

  function updateFinalNote() {
    if (!current || curPxW < 1 || curPxH < 1) { finalSizeNote.hidden = true; return; }
    finalSizeNote.hidden = false;
    finalSizeNote.textContent = 'Your new photo will be: ' + Math.round(curPxW) + ' × ' + Math.round(curPxH) + ' pixels' +
      (unitSelect.value === 'pixels' ? '' : '  (converted from ' + widthInput.value + ' × ' + heightInput.value + ' ' + unitSelect.options[unitSelect.selectedIndex].text + ')');
  }

  function updateUnitUI() {
    var unit = unitSelect.value;
    dpiInput.disabled = !(unit === 'cm' || unit === 'inches');
    unitNote.textContent = UNIT_NOTES[unit];
    updateFinalNote();
  }

  function invalidateResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultBlob = null;
    resultUrl = null;
    resultName = null;
    downloadBtn.classList.remove('show');
  }

  function renderRow() {
    listEl.innerHTML = '';
    if (!current) {
      listEl.classList.remove('show');
      return;
    }
    var row = document.createElement('div');
    row.className = 'file-row';
    var img = document.createElement('img');
    img.src = current.url;
    img.alt = '';
    var info = document.createElement('div');
    var name = document.createElement('div');
    name.className = 'file-name';
    name.textContent = current.file.name;
    var size = document.createElement('div');
    size.className = 'file-size';
    size.textContent = 'Original: ' + current.origW + ' × ' + current.origH + ' px · ' + fmtSize(current.file.size);
    info.appendChild(name);
    info.appendChild(size);
    var rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'file-remove';
    rm.textContent = 'Remove';
    rm.addEventListener('click', function () {
      URL.revokeObjectURL(current.url);
      current = null;
      curPxW = 0; curPxH = 0;
      invalidateResult();
      widthInput.value = '';
      heightInput.value = '';
      statusEl.textContent = '';
      finalSizeNote.hidden = true;
      renderRow();
    });
    row.appendChild(img);
    row.appendChild(info);
    row.appendChild(rm);
    listEl.appendChild(row);
    listEl.classList.add('show');
  }

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = url;
    });
  }

  function setImage(file) {
    if (current) URL.revokeObjectURL(current.url);
    invalidateResult();
    var url = URL.createObjectURL(file);
    loadImage(url).then(function (img) {
      current = { file: file, url: url, img: img, origW: img.naturalWidth, origH: img.naturalHeight };
      curPxW = current.origW;
      curPxH = current.origH;
      unitSelect.value = 'pixels';
      updateUnitUI();
      displayFromPx();
      statusEl.textContent = 'Photo added — its size is ' + current.origW + ' × ' + current.origH + ' pixels. Now just type the new Width (Height will follow), then click "Resize Image".';
      renderRow();
    }).catch(function () {
      URL.revokeObjectURL(url);
      statusEl.textContent = 'That file could not be read as an image. Please try a JPG, PNG or WebP file.';
    });
  }

  input.addEventListener('change', function () {
    if (input.files && input.files[0]) {
      var f = input.files[0];
      if (f.type && f.type.indexOf('image/') === 0) setImage(f);
      else statusEl.textContent = 'Please choose an image file (JPG, PNG, WebP...).';
    }
    input.value = '';
  });

  ['dragenter', 'dragover'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) {
      e.preventDefault();
      dropBox.classList.add('drag');
    });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) {
      e.preventDefault();
      dropBox.classList.remove('drag');
    });
  });
  dropBox.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
      var f = e.dataTransfer.files[0];
      if (f.type && f.type.indexOf('image/') === 0) setImage(f);
      else statusEl.textContent = 'Please drop an image file (JPG, PNG, WebP...).';
    }
  });

  widthInput.addEventListener('input', function () {
    invalidateResult();
    if (!current) return;
    var v = parseFloat(widthInput.value);
    if (!(v > 0)) { updateFinalNote(); return; }
    curPxW = unitToPx(v, true);
    if (locked) {
      curPxH = curPxW * current.origH / current.origW;
      heightInput.value = fmtUnit(pxToUnit(curPxH, false));
    }
    updateFinalNote();
  });

  heightInput.addEventListener('input', function () {
    invalidateResult();
    if (!current) return;
    var v = parseFloat(heightInput.value);
    if (!(v > 0)) { updateFinalNote(); return; }
    curPxH = unitToPx(v, false);
    if (locked) {
      curPxW = curPxH * current.origW / current.origH;
      widthInput.value = fmtUnit(pxToUnit(curPxW, true));
    }
    updateFinalNote();
  });

  lockBtn.addEventListener('click', function () {
    locked = !locked;
    lockBtn.classList.toggle('locked', locked);
    lockBtn.setAttribute('aria-pressed', locked ? 'true' : 'false');
    lockText.textContent = locked ? 'Locked' : 'Unlocked';
    statusEl.textContent = locked
      ? 'Lock ON — change one side, the other side changes itself. Your photo will not look stretched.'
      : 'Lock OFF — you can type Width and Height separately. Careful: a wrong pair can make the photo look stretched.';
  });

  unitSelect.addEventListener('change', function () {
    invalidateResult();
    updateUnitUI();
    if (current) displayFromPx(); // wahi asal size, bas nayi unit mein dikhao — koi conversion loss nahi
  });

  dpiInput.addEventListener('input', function () {
    invalidateResult();
    if (!current) return;
    if (unitSelect.value === 'cm' || unitSelect.value === 'inches') {
      // Displayed cm/inch wahi rehte hain, DPI badalne se unke pixels badal jate hain
      var w = parseFloat(widthInput.value), h = parseFloat(heightInput.value);
      if (w > 0) curPxW = unitToPx(w, true);
      if (h > 0) curPxH = unitToPx(h, false);
      updateFinalNote();
    }
  });

  document.querySelectorAll('.pct-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!current) {
        statusEl.textContent = 'Please add a photo first.';
        return;
      }
      invalidateResult();
      var pct = parseInt(btn.getAttribute('data-pct'), 10);
      unitSelect.value = 'percent';
      updateUnitUI();
      curPxW = Math.max(1, Math.round(current.origW * pct / 100));
      curPxH = Math.max(1, Math.round(current.origH * pct / 100));
      displayFromPx();
      statusEl.textContent = 'Size set to ' + pct + '% — ' + Math.round(curPxW) + ' × ' + Math.round(curPxH) + ' pixels. Now click "Resize Image".';
    });
  });

  outFormat.addEventListener('change', invalidateResult);

  convertBtn.addEventListener('click', function () {
    if (!current) {
      statusEl.textContent = 'Please add a photo first.';
      return;
    }
    var wVal = parseFloat(widthInput.value);
    var hVal = parseFloat(heightInput.value);
    var w = Math.round(unitToPx(wVal || 0, true));
    var h = Math.round(unitToPx(hVal || 0, false));
    if (!w || w < 1 || !h || h < 1) {
      statusEl.textContent = 'Please type a Width and Height bigger than zero.';
      return;
    }
    convertBtn.disabled = true;
    statusEl.textContent = 'Resizing...';
    var mime = outFormat.value;
    var canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext('2d');
    if (mime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
    }
    ctx.drawImage(current.img, 0, 0, w, h);
    canvas.toBlob(function (blob) {
      convertBtn.disabled = false;
      if (!blob) {
        statusEl.textContent = 'Something went wrong while resizing. Please try again.';
        return;
      }
      invalidateResult();
      resultBlob = blob;
      resultUrl = URL.createObjectURL(blob);
      resultName = current.file.name.replace(/\.[^.]+$/, '') + '-resized-' + w + 'x' + h + (EXT[mime] || '.jpg');
      downloadBtn.classList.add('show');
      statusEl.textContent = 'Done — new size ' + w + ' × ' + h + ' pixels, file size ' + fmtSize(blob.size) + ' (was ' + fmtSize(current.file.size) + '). Click "Download Resized Image".';
    }, mime, 0.92);
  });

  downloadBtn.addEventListener('click', function () {
    if (!resultBlob) return;
    var a = document.createElement('a');
    a.href = resultUrl;
    a.download = resultName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  });

  updateUnitUI();
})();
