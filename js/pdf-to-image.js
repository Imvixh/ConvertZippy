/* ConvertZippy — PDF to Image / PDF to JPG (runs fully in the browser, nothing is uploaded) */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var grid = document.getElementById('pageGrid');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var formatSel = document.getElementById('imgFormat');
  var scaleSel = document.getElementById('imgScale');

  var pdfFile = null;
  var results = []; // {name, url, blob}

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  }

  /* PDF to JPG page: format is locked to JPG */
  var forcedFormat = window.CZ_FORCE_FORMAT;
  if (forcedFormat && formatSel) {
    formatSel.value = forcedFormat;
    formatSel.disabled = true;
  }

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function clearResults() {
    results.forEach(function (r) { URL.revokeObjectURL(r.url); });
    results = [];
    grid.innerHTML = '';
    downloadBtn.classList.remove('show');
  }

  function renderFileRow() {
    listEl.innerHTML = '';
    if (!pdfFile) {
      listEl.classList.remove('show');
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
    name.textContent = pdfFile.name;
    var size = document.createElement('div');
    size.className = 'file-size';
    size.textContent = fmtSize(pdfFile.size);
    info.appendChild(name);
    info.appendChild(size);
    var rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'file-remove';
    rm.textContent = 'Remove';
    rm.addEventListener('click', function () {
      pdfFile = null;
      clearResults();
      statusEl.textContent = '';
      renderFileRow();
    });
    row.appendChild(badge);
    row.appendChild(info);
    row.appendChild(rm);
    listEl.appendChild(row);
    listEl.classList.add('show');
  }

  function setFile(f) {
    if (!f) return;
    var isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
    if (!isPdf) {
      statusEl.textContent = 'Please choose a PDF file.';
      return;
    }
    pdfFile = f;
    clearResults();
    statusEl.textContent = 'PDF added. Pick your settings and click Convert.';
    renderFileRow();
  }

  input.addEventListener('change', function () {
    if (input.files && input.files[0]) setFile(input.files[0]);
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
      setFile(e.dataTransfer.files[0]);
    }
  });

  function canvasToBlob(canvas, mime, quality) {
    return new Promise(function (resolve) {
      if (canvas.toBlob) {
        canvas.toBlob(function (b) { resolve(b); }, mime, quality);
      } else {
        var url = canvas.toDataURL(mime, quality);
        var bin = atob(url.split(',')[1]);
        var arr = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
        resolve(new Blob([arr], { type: mime }));
      }
    });
  }

  convertBtn.addEventListener('click', function () {
    if (!pdfFile) {
      statusEl.textContent = 'Please add a PDF first.';
      return;
    }
    if (!window.pdfjsLib) {
      statusEl.textContent = 'The PDF library is still loading — please try again in a few seconds.';
      return;
    }
    var format = forcedFormat || formatSel.value;
    var mime = format === 'png' ? 'image/png' : 'image/jpeg';
    var ext = format === 'png' ? 'png' : 'jpg';
    var scale = parseFloat(scaleSel.value) || 2;

    convertBtn.disabled = true;
    clearResults();
    statusEl.textContent = 'Reading your PDF...';

    pdfFile.arrayBuffer().then(function (buf) {
      return window.pdfjsLib.getDocument({ data: buf }).promise;
    }).then(function (pdf) {
      var total = pdf.numPages;
      var chain = Promise.resolve();
      var pageNum;
      for (pageNum = 1; pageNum <= total; pageNum++) {
        (function (n) {
          chain = chain.then(function () {
            statusEl.textContent = 'Converting page ' + n + ' of ' + total + '...';
            return pdf.getPage(n).then(function (page) {
              var viewport = page.getViewport({ scale: scale });
              var canvas = document.createElement('canvas');
              canvas.width = Math.floor(viewport.width);
              canvas.height = Math.floor(viewport.height);
              var ctx = canvas.getContext('2d');
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, canvas.width, canvas.height);
              return page.render({ canvasContext: ctx, viewport: viewport }).promise
                .then(function () { return canvasToBlob(canvas, mime, 0.92); })
                .then(function (blob) {
                  if (!blob) return;
                  var name = 'convertzippy-page-' + n + '.' + ext;
                  var url = URL.createObjectURL(blob);
                  results.push({ name: name, url: url, blob: blob });

                  var card = document.createElement('div');
                  card.className = 'page-card';
                  var img = document.createElement('img');
                  img.src = url;
                  img.alt = 'Page ' + n;
                  var label = document.createElement('p');
                  label.textContent = 'Page ' + n;
                  var link = document.createElement('a');
                  link.href = url;
                  link.download = name;
                  link.textContent = 'Download';
                  card.appendChild(img);
                  card.appendChild(label);
                  card.appendChild(link);
                  grid.appendChild(card);
                });
            });
          });
        })(pageNum);
      }
      return chain.then(function () { return total; });
    }).then(function (total) {
      convertBtn.disabled = false;
      if (results.length > 0) {
        downloadBtn.classList.add('show');
        statusEl.textContent = 'Done — ' + total + (total === 1 ? ' page' : ' pages') +
          ' converted. Download single pages below, or all of them as a ZIP.';
      } else {
        statusEl.textContent = 'No pages could be converted from this PDF.';
      }
    }).catch(function () {
      convertBtn.disabled = false;
      statusEl.textContent = 'Something went wrong while reading this PDF. It may be damaged or password-protected.';
    });
  });

  downloadBtn.addEventListener('click', function () {
    if (results.length === 0) return;
    if (window.JSZip) {
      statusEl.textContent = 'Preparing your ZIP file...';
      var zip = new window.JSZip();
      results.forEach(function (r) { zip.file(r.name, r.blob); });
      zip.generateAsync({ type: 'blob' }).then(function (blob) {
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'convertzippy-pdf-images.zip';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
        statusEl.textContent = 'Your ZIP file is downloading.';
      }).catch(function () {
        statusEl.textContent = 'The ZIP could not be created — please download the pages one by one below.';
      });
    } else {
      /* Fallback: trigger each page download one by one */
      var links = grid.querySelectorAll('.page-card a');
      Array.prototype.forEach.call(links, function (link) { link.click(); });
      statusEl.textContent = 'Downloading all pages one by one.';
    }
  });
})();
