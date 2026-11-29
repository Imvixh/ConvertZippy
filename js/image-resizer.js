/* ConvertZippy — Image Resizer (runs fully in the browser, nothing is uploaded)
   Sirf itna hai: Width, Height, beech mein Lock, bagal mein Unit (Pixels /
   Percent / Centimeters / Inches) aur Format. Koi extra description nahi.
   Centimeters/Inches fixed 72 DPI se pixels mein badalte hain. */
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
  var outFormat = document.getElementById('outFormat');
  var current = null; // {file, url, img, origW, origH}
  var curPxW = 0, curPxH = 0; // asal pixels mein current chosen size — saari units isi se banti hain
  var locked = true;
  var resultBlob = null;
  var resultUrl = null;
  var resultName = null;

  var EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

  var DPI = 72; // cm/inch ko pixels mein badalne ke liye fixed standard value — UI simple rakhne ke liye koi alag box nahi hai

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function pxToUnit(px, isWidth) {
    if (!current) return px;
    var unit = unitSelect.value;
    if (unit === 'percent') return px / (isWidth ? current.origW : current.origH) * 100;
    if (unit === 'cm') return px / DPI * 2.54;
    if (unit === 'inches') return px / DPI;
    return px;
  }

  function unitToPx(val, isWidth) {
    if (!current) return val;
    var unit = unitSelect.value;
    if (unit === 'percent') return val / 100 * (isWidth ? current.origW : current.origH);
    if (unit === 'cm') return val / 2.54 * DPI;
    if (unit === 'inches') return val * DPI;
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
      displayFromPx();
      statusEl.textContent = 'Original size: ' + current.origW + ' × ' + current.origH + ' px.';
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
    if (!(v > 0)) return;
    curPxW = unitToPx(v, true);
    if (locked) {
      curPxH = curPxW * current.origH / current.origW;
      heightInput.value = fmtUnit(pxToUnit(curPxH, false));
    }
  });

  heightInput.addEventListener('input', function () {
    invalidateResult();
    if (!current) return;
    var v = parseFloat(heightInput.value);
    if (!(v > 0)) return;
    curPxH = unitToPx(v, false);
    if (locked) {
      curPxW = curPxH * current.origW / current.origH;
      widthInput.value = fmtUnit(pxToUnit(curPxW, true));
    }
  });

  lockBtn.addEventListener('click', function () {
    locked = !locked;
    lockBtn.classList.toggle('locked', locked);
    lockBtn.setAttribute('aria-pressed', locked ? 'true' : 'false');
    lockText.textContent = locked ? 'Locked' : 'Unlocked';
  });

  unitSelect.addEventListener('change', function () {
    invalidateResult();
    if (current) displayFromPx(); // wahi asal size, bas nayi unit mein dikhao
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
      statusEl.textContent = 'Done — ' + w + ' × ' + h + ' px · ' + fmtSize(blob.size);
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

})();
