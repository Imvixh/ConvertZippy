/* ConvertZippy — Image Resizer (runs fully in the browser, nothing is uploaded) */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var widthInput = document.getElementById('widthInput');
  var heightInput = document.getElementById('heightInput');
  var lockRatio = document.getElementById('lockRatio');
  var outFormat = document.getElementById('outFormat');
  var current = null; // {file, url, img, origW, origH}
  var resultBlob = null;
  var resultUrl = null;
  var resultName = null;

  var EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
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
      widthInput.value = current.origW;
      heightInput.value = current.origH;
      statusEl.textContent = 'Image loaded — original size ' + current.origW + ' × ' + current.origH + ' px. Set the new size and click "Resize Image".';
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
    if (!current || !lockRatio.checked) return;
    var w = parseInt(widthInput.value, 10);
    if (w > 0) heightInput.value = Math.max(1, Math.round(w * current.origH / current.origW));
  });

  heightInput.addEventListener('input', function () {
    invalidateResult();
    if (!current || !lockRatio.checked) return;
    var h = parseInt(heightInput.value, 10);
    if (h > 0) widthInput.value = Math.max(1, Math.round(h * current.origW / current.origH));
  });

  document.querySelectorAll('.pct-btn').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!current) {
        statusEl.textContent = 'Please add an image first.';
        return;
      }
      invalidateResult();
      var pct = parseInt(btn.getAttribute('data-pct'), 10);
      widthInput.value = Math.max(1, Math.round(current.origW * pct / 100));
      heightInput.value = Math.max(1, Math.round(current.origH * pct / 100));
      statusEl.textContent = 'Size set to ' + pct + '% — ' + widthInput.value + ' × ' + heightInput.value + ' px. Click "Resize Image".';
    });
  });

  outFormat.addEventListener('change', invalidateResult);

  convertBtn.addEventListener('click', function () {
    if (!current) {
      statusEl.textContent = 'Please add an image first.';
      return;
    }
    var w = parseInt(widthInput.value, 10);
    var h = parseInt(heightInput.value, 10);
    if (!w || w < 1 || !h || h < 1) {
      statusEl.textContent = 'Please enter a valid width and height in pixels.';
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
      statusEl.textContent = 'Done — new size ' + w + ' × ' + h + ' px, file size ' + fmtSize(blob.size) + ' (was ' + fmtSize(current.file.size) + '). Click "Download Resized Image".';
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
