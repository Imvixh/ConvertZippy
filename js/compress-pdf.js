/* ConvertZippy — Compress PDF (runs fully in the browser, nothing is uploaded)
   Method: each page of the PDF is rendered with PDF.js and placed into a new
   PDF with jsPDF at the chosen quality. Best for scanned / image-heavy PDFs. */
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
  var levelSelect = document.getElementById('levelSelect');
  var origSizeEl = document.getElementById('origSize');
  var newSizeEl = document.getElementById('newSize');

  var LEVELS = {
    high: { scale: 2, quality: 0.85 },
    balanced: { scale: 1.5, quality: 0.7 },
    smallest: { scale: 1, quality: 0.5 }
  };

  var pdfItem = null; // {file}
  var outBlob = null;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function resetResult() {
    outBlob = null;
    downloadBtn.classList.remove('show');
    newSizeEl.textContent = '—';
    newSizeEl.classList.remove('saved');
  }

  function renderFile() {
    listEl.innerHTML = '';
    if (!pdfItem) {
      listEl.classList.remove('show');
      origSizeEl.textContent = '—';
      return;
    }
    var row = document.createElement('div');
    row.className = 'file-row';
    var badge = document.createElement('div');
    badge.className = 'file-badge';
    badge.textContent = 'PDF';
    var info = document.createElement('div');
    var name = document.createElement('div');
    name.className = 'file-name';
    name.textContent = pdfItem.file.name;
    var size = document.createElement('div');
    size.className = 'file-size';
    size.textContent = 'Original size: ' + fmtSize(pdfItem.file.size);
    info.appendChild(name);
    info.appendChild(size);
    var rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'file-remove';
    rm.textContent = 'Remove';
    rm.addEventListener('click', function () {
      pdfItem = null;
      resetResult();
      statusEl.textContent = '';
      renderFile();
    });
    row.appendChild(badge);
    row.appendChild(info);
    row.appendChild(rm);
    listEl.appendChild(row);
    listEl.classList.add('show');
    origSizeEl.textContent = fmtSize(pdfItem.file.size);
  }

  function addFile(fileList) {
    var f = fileList && fileList[0];
    if (!f) return;
    if (f.type === 'application/pdf' || /\.pdf$/i.test(f.name)) {
      pdfItem = { file: f };
      resetResult();
      statusEl.textContent = 'PDF added. Pick a compression level and click "Compress PDF".';
    } else {
      statusEl.textContent = 'Please choose a PDF file.';
    }
    renderFile();
  }

  input.addEventListener('change', function () {
    addFile(input.files);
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
    if (e.dataTransfer && e.dataTransfer.files) addFile(e.dataTransfer.files);
  });

  convertBtn.addEventListener('click', async function () {
    if (!pdfItem) {
      statusEl.textContent = 'Please add a PDF first.';
      return;
    }
    if (!window.pdfjsLib || !window.jspdf || !window.jspdf.jsPDF) {
      statusEl.textContent = 'PDF libraries are still loading — please try again in a few seconds.';
      return;
    }
    var level = LEVELS[levelSelect.value] || LEVELS.balanced;
    convertBtn.disabled = true;
    resetResult();
    statusEl.textContent = 'Reading your PDF...';

    try {
      var buf = await pdfItem.file.arrayBuffer();
      var pdf = await window.pdfjsLib.getDocument({ data: buf }).promise;
      var total = pdf.numPages;
      var JsPDF = window.jspdf.jsPDF;
      var doc = null;

      for (var p = 1; p <= total; p++) {
        statusEl.textContent = 'Compressing page ' + p + ' of ' + total + '...';
        var page = await pdf.getPage(p);
        var base = page.getViewport({ scale: 1 });
        var viewport = page.getViewport({ scale: level.scale });
        var canvas = document.createElement('canvas');
        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);
        var ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: viewport }).promise;

        var pageW = base.width * 25.4 / 72;
        var pageH = base.height * 25.4 / 72;
        var orient = pageW > pageH ? 'landscape' : 'portrait';
        if (!doc) {
          doc = new JsPDF({ unit: 'mm', format: [pageW, pageH], orientation: orient });
        } else {
          doc.addPage([pageW, pageH], orient);
        }
        doc.addImage(canvas.toDataURL('image/jpeg', level.quality), 'JPEG', 0, 0, pageW, pageH);
        page.cleanup();
      }

      outBlob = doc.output('blob');
      var orig = pdfItem.file.size;
      var newSize = outBlob.size;
      newSizeEl.textContent = fmtSize(newSize);
      downloadBtn.classList.add('show');
      if (newSize < orig) {
        var pct = Math.round((1 - newSize / orig) * 100);
        newSizeEl.classList.add('saved');
        statusEl.textContent = 'Done — ' + fmtSize(orig) + ' → ' + fmtSize(newSize) + ', you saved ' + pct + '%. Click "Download Compressed PDF".';
      } else {
        statusEl.textContent = 'Done — but the rebuilt file is ' + fmtSize(newSize) + ', a little bigger than the original ' + fmtSize(orig) + '. This can happen with text-heavy PDFs, which are already stored efficiently. You can still download it, or simply keep your original.';
      }
    } catch (err) {
      statusEl.textContent = 'This PDF could not be read. It may be damaged or password-protected — please try another file.';
    }
    convertBtn.disabled = false;
  });

  downloadBtn.addEventListener('click', function () {
    if (!outBlob) return;
    var url = URL.createObjectURL(outBlob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'convertzippy-compressed.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  });
})();
