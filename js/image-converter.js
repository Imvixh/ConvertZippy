/* ConvertZippy — Image Converter JPG / PNG / WebP (runs fully in the browser, nothing is uploaded) */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var formatSel = document.getElementById('formatSel');
  var qualitySel = document.getElementById('qualitySel');

  var chosen = null, resultUrl = null, resultName = null;
  var MIME = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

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
    if (!f || (f.type && f.type.indexOf('image/') !== 0)) { statusEl.textContent = 'Please choose an image file.'; return; }
    if (chosen) URL.revokeObjectURL(chosen.url);
    chosen = { file: f, url: URL.createObjectURL(f) };
    clearResult(); statusEl.textContent = ''; renderList();
  }
  input.addEventListener('change', function () { if (input.files && input.files[0]) setFile(input.files[0]); input.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) { dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.add('drag'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.remove('drag'); }); });
  dropBox.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); });

  convertBtn.addEventListener('click', function () {
    if (!chosen) { statusEl.textContent = 'Please add an image first.'; return; }
    var fmt = formatSel.value;
    convertBtn.disabled = true; clearResult(); statusEl.textContent = 'Working…';
    var img = new Image();
    img.onload = function () {
      var canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth; canvas.height = img.naturalHeight;
      var ctx = canvas.getContext('2d');
      if (fmt === 'jpg') { ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); }
      ctx.drawImage(img, 0, 0);
      canvas.toBlob(function (blob) {
        convertBtn.disabled = false;
        if (!blob) { statusEl.textContent = 'Conversion failed. Please try another image.'; return; }
        resultUrl = URL.createObjectURL(blob);
        resultName = chosen.file.name.replace(/\.[^.]+$/, '') + '.' + fmt;
        downloadBtn.textContent = 'Download ' + fmt.toUpperCase();
        downloadBtn.classList.add('show');
        statusEl.textContent = 'Done — ' + fmtSize(chosen.file.size) + ' → ' + fmtSize(blob.size) + '. Click "' + downloadBtn.textContent + '".';
      }, MIME[fmt], parseFloat(qualitySel.value));
    };
    img.onerror = function () { convertBtn.disabled = false; statusEl.textContent = 'That image could not be read. HEIC photos? Convert them first with HEIC to JPG.'; };
    img.src = chosen.url;
  });

  downloadBtn.addEventListener('click', function () {
    if (!resultUrl) return;
    var a = document.createElement('a'); a.href = resultUrl; a.download = resultName;
    document.body.appendChild(a); a.click(); a.remove();
  });
})();
