/* ConvertZippy — Compress PDF to 200KB (runs fully in the browser, nothing is uploaded)
   Renders each page with PDF.js into a new PDF with jsPDF, trying stronger
   settings until the file fits the chosen target size (default 200 KB). */
(function () {
  if (window.pdfjsLib && window.pdfjsLib.GlobalWorkerOptions) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  }
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var targetSel = document.getElementById('targetSel');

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
    var size = document.createElement('div'); size.className = 'file-size'; size.textContent = 'Original size: ' + fmtSize(pdfItem.file.size);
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

  var ATTEMPTS = [
    { scale: 2, q: 0.8 }, { scale: 1.6, q: 0.7 }, { scale: 1.3, q: 0.6 },
    { scale: 1.1, q: 0.5 }, { scale: 0.9, q: 0.42 }, { scale: 0.75, q: 0.35 }, { scale: 0.6, q: 0.3 }
  ];

  function buildOnce(pdf, attempt) {
    var JsPDF = window.jspdf.jsPDF;
    var out = null;
    var chain = Promise.resolve();
    var n = pdf.numPages;
    for (var i = 1; i <= n; i++) {
      (function (pageNum) {
        chain = chain.then(function () {
          return pdf.getPage(pageNum).then(function (page) {
            var vp = page.getViewport({ scale: attempt.scale });
            var canvas = document.createElement('canvas');
            canvas.width = vp.width; canvas.height = vp.height;
            return page.render({ canvasContext: canvas.getContext('2d'), viewport: vp }).promise.then(function () {
              var img = canvas.toDataURL('image/jpeg', attempt.q);
              var pageW = page.getViewport({ scale: 1 }).width;
              var pageH = page.getViewport({ scale: 1 }).height;
              if (!out) out = new JsPDF({ unit: 'pt', format: [pageW, pageH], orientation: pageW > pageH ? 'landscape' : 'portrait' });
              else out.addPage([pageW, pageH], pageW > pageH ? 'landscape' : 'portrait');
              out.addImage(img, 'JPEG', 0, 0, pageW, pageH);
            });
          });
        });
      })(i);
    }
    return chain.then(function () { return out.output('blob'); });
  }

  convertBtn.addEventListener('click', function () {
    if (!pdfItem) { statusEl.textContent = 'Please add a PDF first.'; return; }
    var target = parseInt(targetSel.value, 10) * 1024;
    convertBtn.disabled = true; clearResult(); statusEl.textContent = 'Working… this can take a little while for long PDFs.';
    pdfItem.file.arrayBuffer().then(function (buf) {
      return window.pdfjsLib.getDocument({ data: buf }).promise;
    }).then(function (pdf) {
      var idx = 0, best = null;
      (function next() {
        buildOnce(pdf, ATTEMPTS[idx]).then(function (blob) {
          best = blob;
          if (blob.size <= target || idx === ATTEMPTS.length - 1) {
            convertBtn.disabled = false;
            resultUrl = URL.createObjectURL(blob);
            resultName = pdfItem.file.name.replace(/\.pdf$/i, '') + '-' + targetSel.value + 'kb.pdf';
            downloadBtn.classList.add('show');
            statusEl.textContent = blob.size <= target
              ? 'Done — ' + fmtSize(pdfItem.file.size) + ' → ' + fmtSize(blob.size) + ', under your ' + targetSel.value + ' KB target. Click "Download PDF".'
              : 'Smallest we could make it is ' + fmtSize(blob.size) + ' — this PDF has very detailed pages, so it could not go under ' + targetSel.value + ' KB without becoming unreadable. You can still download it.';
          } else { idx++; next(); }
        }).catch(function () {
          convertBtn.disabled = false;
          statusEl.textContent = 'Something went wrong while compressing this PDF. It may be damaged or password-protected.';
        });
      })();
    }).catch(function () {
      convertBtn.disabled = false;
      statusEl.textContent = 'That PDF could not be read. It may be damaged or password-protected.';
    });
  });

  downloadBtn.addEventListener('click', function () {
    if (!resultUrl) return;
    var a = document.createElement('a'); a.href = resultUrl; a.download = resultName;
    document.body.appendChild(a); a.click(); a.remove();
  });
})();
