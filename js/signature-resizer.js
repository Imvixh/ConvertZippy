/* ConvertZippy — Signature Resizer (runs fully in the browser, nothing is uploaded)
   Puts the signature on a clean white background at the exact pixel size the
   form asks for, and can squeeze it under a maximum file size in KB. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var widthInput = document.getElementById('widthInput');
  var heightInput = document.getElementById('heightInput');
  var maxKbSel = document.getElementById('maxKbSel');

  var chosen = null, resultUrl = null, resultName = null;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
  function clearResult() { if (resultUrl) URL.revokeObjectURL(resultUrl); resultUrl = null; resultName = null; downloadBtn.classList.remove('show'); }

  function renderList() {
    listEl.innerHTML = '';
    if (!chosen) { listEl.classList.remove('show'); return; }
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
  }

  function setFile(f) {
    if (!f || (f.type && f.type.indexOf('image/') !== 0)) { statusEl.textContent = 'Please choose an image of your signature.'; return; }
    if (chosen) URL.revokeObjectURL(chosen.url);
    chosen = { file: f, url: URL.createObjectURL(f) };
    clearResult(); statusEl.textContent = ''; renderList();
  }
  input.addEventListener('change', function () { if (input.files && input.files[0]) setFile(input.files[0]); input.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) { dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.add('drag'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.remove('drag'); }); });
  dropBox.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); });

  convertBtn.addEventListener('click', function () {
    if (!chosen) { statusEl.textContent = 'Please add your signature image first.'; return; }
    var w = parseInt(widthInput.value, 10), h = parseInt(heightInput.value, 10);
    if (!w || !h || w < 10 || h < 10 || w > 4000 || h > 4000) { statusEl.textContent = 'Please enter a width and height between 10 and 4000 pixels.'; return; }
    var maxKb = parseInt(maxKbSel.value, 10);
    convertBtn.disabled = true; clearResult(); statusEl.textContent = 'Working…';
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
      var ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
      var scale = Math.min(w / img.naturalWidth, h / img.naturalHeight);
      var dw = img.naturalWidth * scale, dh = img.naturalHeight * scale;
      ctx.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh);
      var qualities = [0.92, 0.8, 0.65, 0.5, 0.35, 0.25];
      var idx = 0;
      (function tryNext() {
        canvas.toBlob(function (blob) {
          if (!blob) { convertBtn.disabled = false; statusEl.textContent = 'Something went wrong. Please try again.'; return; }
          if (maxKb > 0 && blob.size > maxKb * 1024 && idx < qualities.length - 1) { idx++; tryNext(); return; }
          convertBtn.disabled = false;
          resultUrl = URL.createObjectURL(blob);
          resultName = 'signature-' + w + 'x' + h + '.jpg';
          downloadBtn.classList.add('show');
          statusEl.textContent = 'Done — ' + w + ' × ' + h + ' px, ' + fmtSize(blob.size) + '. Click "Download Signature".';
        }, 'image/jpeg', qualities[idx]);
      })();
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
