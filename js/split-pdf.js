/* ConvertZippy — Split PDF (runs fully in the browser, nothing is uploaded) */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var rangeInput = document.getElementById('rangeInput');
  var modeSel = document.getElementById('splitMode');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');

  var pdfFile = null;
  var pageCount = 0;
  var resultBlob = null;
  var resultUrl = null;
  var resultName = 'split.pdf';

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  }

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function baseName(name) {
    return name.replace(/\.pdf$/i, '');
  }

  function clearResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultBlob = null;
    resultUrl = null;
    downloadBtn.classList.remove('show');
  }

  function renderRow() {
    listEl.innerHTML = '';
    if (!pdfFile) {
      listEl.classList.remove('show');
      return;
    }
    listEl.classList.add('show');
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
    size.textContent = fmtSize(pdfFile.size) + (pageCount ? ' — ' + pageCount + ' pages' : '');
    info.appendChild(name);
    info.appendChild(size);
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'file-remove';
    remove.textContent = 'Remove';
    remove.addEventListener('click', function () {
      pdfFile = null;
      pageCount = 0;
      clearResult();
      renderRow();
    });
    row.appendChild(badge);
    row.appendChild(info);
    row.appendChild(remove);
    listEl.appendChild(row);
  }

  function countPages(file) {
    return file.arrayBuffer().then(function (buf) {
      if (window.pdfjsLib) {
        return window.pdfjsLib.getDocument({ data: buf.slice(0) }).promise.then(function (doc) {
          return doc.numPages;
        });
      }
      return window.PDFLib.PDFDocument.load(buf).then(function (doc) {
        return doc.getPageCount();
      });
    });
  }

  function setFile(file) {
    if (!(/\.pdf$/i.test(file.name) || file.type === 'application/pdf')) {
      statusEl.textContent = 'Please choose a PDF file.';
      return;
    }
    pdfFile = file;
    pageCount = 0;
    clearResult();
    renderRow();
    statusEl.textContent = 'Reading your PDF…';
    countPages(file).then(function (n) {
      pageCount = n;
      renderRow();
      statusEl.textContent = '';
    }).catch(function () {
      pdfFile = null;
      renderRow();
      statusEl.textContent = 'Sorry, this PDF could not be read. It may be damaged or password-protected.';
    });
  }

  input.addEventListener('change', function () {
    if (input.files && input.files.length) setFile(input.files[0]);
    input.value = '';
  });

  ['dragenter', 'dragover'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.add('drag'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.remove('drag'); });
  });
  dropBox.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files.length) setFile(e.dataTransfer.files[0]);
  });

  modeSel.addEventListener('change', function () {
    rangeInput.disabled = modeSel.value === 'each';
    clearResult();
  });

  /* "1-3,5,8-10" -> [[1,2,3],[5],[8,9,10]] (1-based page numbers) */
  function parseRanges(text) {
    var groups = [];
    var parts = text.split(',');
    for (var i = 0; i < parts.length; i++) {
      var part = parts[i].trim();
      if (!part) continue;
      var m = part.match(/^(\d+)\s*-\s*(\d+)$/);
      if (m) {
        var a = parseInt(m[1], 10), b = parseInt(m[2], 10);
        if (a > b) { var t = a; a = b; b = t; }
        var g = [];
        for (var p = a; p <= b; p++) g.push(p);
        groups.push(g);
      } else if (/^\d+$/.test(part)) {
        groups.push([parseInt(part, 10)]);
      } else {
        return null;
      }
    }
    return groups.length ? groups : null;
  }

  convertBtn.addEventListener('click', function () {
    if (!pdfFile) {
      statusEl.textContent = 'Please add a PDF file first.';
      return;
    }
    if (!window.PDFLib) {
      statusEl.textContent = 'The PDF library could not be loaded. Please check your internet connection and try again.';
      return;
    }
    var groups;
    if (modeSel.value === 'each') {
      groups = [];
      for (var p = 1; p <= pageCount; p++) groups.push([p]);
    } else {
      groups = parseRanges(rangeInput.value);
      if (!groups) {
        statusEl.textContent = 'Please type page ranges like 1-3,5 — page numbers from 1 to ' + pageCount + '.';
        return;
      }
      for (var i = 0; i < groups.length; i++) {
        for (var j = 0; j < groups[i].length; j++) {
          if (groups[i][j] < 1 || groups[i][j] > pageCount) {
            statusEl.textContent = 'Page ' + groups[i][j] + ' does not exist — this PDF has ' + pageCount + ' pages.';
            return;
          }
        }
      }
    }
    convertBtn.disabled = true;
    statusEl.textContent = 'Splitting your PDF…';
    clearResult();

    pdfFile.arrayBuffer().then(function (buf) {
      return window.PDFLib.PDFDocument.load(buf, { ignoreEncryption: true });
    }).then(function (src) {
      var outputs = []; // {name, bytes}
      var chain = Promise.resolve();
      groups.forEach(function (group) {
        chain = chain.then(function () {
          return window.PDFLib.PDFDocument.create().then(function (out) {
            return out.copyPages(src, group.map(function (n) { return n - 1; })).then(function (pages) {
              pages.forEach(function (pg) { out.addPage(pg); });
              return out.save();
            }).then(function (bytes) {
              var label = group.length === 1 ? 'page-' + group[0]
                : 'pages-' + group[0] + '-' + group[group.length - 1];
              outputs.push({ name: baseName(pdfFile.name) + '-' + label + '.pdf', bytes: bytes });
            });
          });
        });
      });
      return chain.then(function () { return outputs; });
    }).then(function (outputs) {
      if (outputs.length === 1) {
        resultBlob = new Blob([outputs[0].bytes], { type: 'application/pdf' });
        resultName = outputs[0].name;
        resultUrl = URL.createObjectURL(resultBlob);
        downloadBtn.classList.add('show');
        statusEl.textContent = 'Done — one PDF with the pages you picked (' + fmtSize(resultBlob.size) + ').';
        convertBtn.disabled = false;
        return;
      }
      if (!window.JSZip) {
        statusEl.textContent = 'The ZIP library could not be loaded. Please check your internet connection and try again.';
        convertBtn.disabled = false;
        return;
      }
      var zip = new window.JSZip();
      outputs.forEach(function (o) { zip.file(o.name, o.bytes); });
      zip.generateAsync({ type: 'blob' }).then(function (blob) {
        resultBlob = blob;
        resultName = baseName(pdfFile.name) + '-split.zip';
        resultUrl = URL.createObjectURL(resultBlob);
        downloadBtn.classList.add('show');
        statusEl.textContent = 'Done — ' + outputs.length + ' PDFs packed into one ZIP (' + fmtSize(resultBlob.size) + ').';
        convertBtn.disabled = false;
      });
    }).catch(function () {
      statusEl.textContent = 'Sorry, this PDF could not be split. It may be damaged or password-protected.';
      convertBtn.disabled = false;
    });
  });

  downloadBtn.addEventListener('click', function () {
    if (!resultUrl) return;
    var a = document.createElement('a');
    a.href = resultUrl;
    a.download = resultName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
})();
