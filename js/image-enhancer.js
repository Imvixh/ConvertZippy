/* ConvertZippy — Image Enhancer (runs fully in the browser, nothing is uploaded)
   Brightness / contrast / saturation via canvas filters, plus an optional
   sharpen pass (3x3 convolution). "Auto Enhance" sets sensible values. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var bright = document.getElementById('brightRange');
  var contrast = document.getElementById('contrastRange');
  var satur = document.getElementById('saturRange');
  var sharpenBox = document.getElementById('sharpenBox');
  var autoBtn = document.getElementById('autoBtn');
  var preview = document.getElementById('enhPreview');

  var chosen = null, resultUrl = null, resultName = null;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
  function clearResult() { if (resultUrl) URL.revokeObjectURL(resultUrl); resultUrl = null; resultName = null; downloadBtn.classList.remove('show'); }

  function filterStr() {
    return 'brightness(' + bright.value + '%) contrast(' + contrast.value + '%) saturate(' + satur.value + '%)';
  }
  function updatePreview() { if (chosen) preview.style.filter = filterStr(); }
  [bright, contrast, satur].forEach(function (el) { el.addEventListener('input', updatePreview); });
  autoBtn.addEventListener('click', function () {
    bright.value = 106; contrast.value = 116; satur.value = 112; sharpenBox.checked = true; updatePreview();
    statusEl.textContent = 'Auto settings applied. Click "Enhance Image" to create the improved copy.';
  });

  function renderList() {
    listEl.innerHTML = '';
    if (!chosen) { listEl.classList.remove('show'); preview.style.display = 'none'; return; }
    var row = document.createElement('div'); row.className = 'file-row';
    var img = document.createElement('img'); img.src = chosen.url; img.alt = '';
    var info = document.createElement('div');
    var name = document.createElement('div'); name.className = 'file-name'; name.textContent = chosen.file.name;
    var size = document.createElement('div'); size.className = 'file-size'; size.textContent = fmtSize(chosen.file.size);
    info.appendChild(name); info.appendChild(size);
    var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'file-remove'; rm.textContent = 'Remove';
    rm.addEventListener('click', function () { URL.revokeObjectURL(chosen.url); chosen = null; clearResult(); statusEl.textContent = ''; renderList(); });
    row.appendChild(img); row.appendChild(info); row.appendChild(rm);
    listEl.appendChild(row); listEl.classList.add('show');
    preview.src = chosen.url; preview.style.display = 'block'; updatePreview();
  }

  function setFile(f) {
    if (!f || (f.type && f.type.indexOf('image/') !== 0)) { statusEl.textContent = 'Please choose an image file.'; return; }
    if (chosen) URL.revokeObjectURL(chosen.url);
    chosen = { file: f, url: URL.createObjectURL(f) };
    clearResult(); statusEl.textContent = ''; renderList();
  }
  input.addEventListener('change', function () { if (input.files && input.files[0]) setFile(input.files[0]); input.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) { dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.add('drag'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.remove('drag'); }); });
  dropBox.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); });

  function sharpen(ctx, w, h) {
    var src = ctx.getImageData(0, 0, w, h), out = ctx.createImageData(w, h);
    var s = src.data, o = out.data, k = [0, -1, 0, -1, 5, -1, 0, -1, 0];
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      var i = (y * w + x) * 4;
      for (var c = 0; c < 3; c++) {
        var sum = 0;
        for (var ky = -1; ky <= 1; ky++) for (var kx = -1; kx <= 1; kx++) {
          var px = Math.min(w - 1, Math.max(0, x + kx)), py = Math.min(h - 1, Math.max(0, y + ky));
          sum += s[(py * w + px) * 4 + c] * k[(ky + 1) * 3 + (kx + 1)];
        }
        o[i + c] = Math.min(255, Math.max(0, sum));
      }
      o[i + 3] = s[i + 3];
    }
    ctx.putImageData(out, 0, 0);
  }

  convertBtn.addEventListener('click', function () {
    if (!chosen) { statusEl.textContent = 'Please add an image first.'; return; }
    convertBtn.disabled = true; clearResult(); statusEl.textContent = 'Working…';
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      var ctx = canvas.getContext('2d');
      ctx.filter = filterStr();
      ctx.drawImage(img, 0, 0);
      ctx.filter = 'none';
      if (sharpenBox.checked) sharpen(ctx, canvas.width, canvas.height);
      canvas.toBlob(function (blob) {
        convertBtn.disabled = false;
        if (!blob) { statusEl.textContent = 'Something went wrong. Please try another image.'; return; }
        resultUrl = URL.createObjectURL(blob);
        resultName = chosen.file.name.replace(/\.[^.]+$/, '') + '-enhanced.jpg';
        downloadBtn.classList.add('show');
        statusEl.textContent = 'Done — your enhanced copy is ready. Click "Download Image".';
      }, 'image/jpeg', 0.92);
    };
    img.onerror = function () { convertBtn.disabled = false; statusEl.textContent = 'That image could not be read. Please try another one.'; };
    img.src = chosen.url;
  });

  downloadBtn.addEventListener('click', function () {
    if (!resultUrl) return;
    var a = document.createElement('a'); a.href = resultUrl; a.download = resultName;
    document.body.appendChild(a); a.click(); a.remove();
  });
})();
