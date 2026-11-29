/* ConvertZippy — Rotate PDF (runs fully in the browser, nothing is uploaded)
   Uses pdf-lib to add the chosen rotation to every page (or just the
   first / last page) and saves a new PDF. No quality loss — pages are
   not re-rendered, only their rotation flag changes. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var angleSel = document.getElementById('angleSel');
  var scopeSel = document.getElementById('scopeSel');

  var pdfItem = null, resultUrl = null, resultName = null;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
  function clearResult() { if (resultUrl) URL.revokeObjectURL(resultUrl); resultUrl = null; resultName = null; downloadBtn.classList.remove('show'); }

  function renderFile() {
    listEl.innerHTML = '';
    if (!pdfItem) { listEl.classList.remove('show'); return; }
    var row = document.createElement('div'); row.className = 'file-row';
    var badge = document.createElement('div'); badge.className = 'file-badge'; badge.textContent = 'PDF';
    var info = document.createElement('div');
    var name = document.createElement('div'); name.className = 'file-name'; name.textContent = pdfItem.file.name;
    var size = document.createElement('div'); size.className = 'file-size'; size.textContent = fmtSize(pdfItem.file.size);
    info.appendChild(name); info.appendChild(size);
    var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'file-remove'; rm.textContent = 'Remove';
    rm.addEventListener('click', function () { pdfItem = null; clearResult(); statusEl.textContent = ''; renderFile(); });
    row.appendChild(badge); row.appendChild(info); row.appendChild(rm);
    listEl.appendChild(row); listEl.classList.add('show');
  }

  function setFile(f) {
    if (!f || !(f.type === 'application/pdf' || /\.pdf$/i.test(f.name))) { statusEl.textContent = 'Please choose a PDF file.'; return; }
    pdfItem = { file: f }; clearResult(); statusEl.textContent = ''; renderFile();
  }
  input.addEventListener('change', function () { if (input.files && input.files[0]) setFile(input.files[0]); input.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) { dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.add('drag'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.remove('drag'); }); });
  dropBox.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); });

  convertBtn.addEventListener('click', function () {
    if (!pdfItem) { statusEl.textContent = 'Please add a PDF first.'; return; }
    if (!window.PDFLib) { statusEl.textContent = 'The PDF library could not be loaded. Please check your internet connection and try again.'; return; }
    convertBtn.disabled = true; clearResult(); statusEl.textContent = 'Working…';
    pdfItem.file.arrayBuffer().then(function (buf) {
      return window.PDFLib.PDFDocument.load(buf);
    }).then(function (doc) {
      var angle = parseInt(angleSel.value, 10);
      var pages = doc.getPages();
      var targets = pages;
      if (scopeSel.value === 'first') targets = [pages[0]];
      if (scopeSel.value === 'last') targets = [pages[pages.length - 1]];
      targets.forEach(function (page) {
        var current = page.getRotation().angle || 0;
        page.setRotation(window.PDFLib.degrees((current + angle) % 360));
      });
      return doc.save();
    }).then(function (bytes) {
      convertBtn.disabled = false;
      var blob = new Blob([bytes], { type: 'application/pdf' });
      resultUrl = URL.createObjectURL(blob);
      resultName = pdfItem.file.name.replace(/\.pdf$/i, '') + '-rotated.pdf';
      downloadBtn.classList.add('show');
      statusEl.textContent = 'Done — pages rotated ' + angleSel.value + '°. Click "Download PDF".';
    }).catch(function () {
      convertBtn.disabled = false;
      statusEl.textContent = 'That PDF could not be processed. It may be damaged or password-protected.';
    });
  });

  downloadBtn.addEventListener('click', function () {
    if (!resultUrl) return;
    var a = document.createElement('a'); a.href = resultUrl; a.download = resultName;
    document.body.appendChild(a); a.click(); a.remove();
  });
})();
