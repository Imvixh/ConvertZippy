/* ConvertZippy — Compress Image to 50KB (runs fully in the browser, nothing is uploaded)
   Draws the photo on a canvas and tries lower qualities (and, if needed,
   smaller dimensions) until the JPG fits the chosen target size. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var targetSel = document.getElementById('targetSel');

  var chosen = null; // {file, url}
  var resultUrl = null;
  var resultName = null;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function clearResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = null; resultName = null;
    downloadBtn.classList.remove('show');
  }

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
    rm.addEventListener('click', function () {
      URL.revokeObjectURL(chosen.url); chosen = null; clearResult(); statusEl.textContent = ''; renderList();
    });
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

  function canvasBlob(canvas, q) {
    return new Promise(function (res) { canvas.toBlob(res, 'image/jpeg', q); });
  }

  convertBtn.addEventListener('click', function () {
    if (!chosen) { statusEl.textContent = 'Please add an image first.'; return; }
    var target = parseInt(targetSel.value, 10) * 1024;
    convertBtn.disabled = true; clearResult(); statusEl.textContent = 'Working…';
    var img = new Image();
    img.onload = function () {
      var scale = 1, found = null, chain = Promise.resolve();
      var scales = [1, 0.85, 0.7, 0.55, 0.45, 0.35, 0.28, 0.22, 0.18, 0.14, 0.11, 0.09];
      scales.forEach(function (s) {
        chain = chain.then(function () {
          if (found) return null;
          var canvas = document.createElement('canvas');
          canvas.width = Math.max(10, Math.round(img.naturalWidth * s));
          canvas.height = Math.max(10, Math.round(img.naturalHeight * s));
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          var qs = [0.92, 0.82, 0.72, 0.62, 0.52, 0.42, 0.32, 0.24, 0.18];
          var qChain = Promise.resolve();
          qs.forEach(function (q) {
            qChain = qChain.then(function () {
              if (found) return null;
              return canvasBlob(canvas, q).then(function (blob) {
                if (blob && blob.size <= target) found = blob;
              });
            });
          });
          return qChain;
        });
      });
      chain.then(function () {
        convertBtn.disabled = false;
        if (!found) { statusEl.textContent = 'This image could not be squeezed that small without becoming unusable. Try a bigger target size.'; return; }
        resultUrl = URL.createObjectURL(found);
        resultName = chosen.file.name.replace(/\.[^.]+$/, '') + '-' + targetSel.value + 'kb.jpg';
        downloadBtn.classList.add('show');
        statusEl.textContent = 'Done — ' + fmtSize(chosen.file.size) + ' → ' + fmtSize(found.size) + '. Click "Download Image".';
      });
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
