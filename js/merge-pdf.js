/* ConvertZippy — Merge PDF (runs fully in the browser, nothing is uploaded) */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');

  var files = []; // File objects, in merge order
  var resultBlob = null;
  var resultUrl = null;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function clearResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultBlob = null;
    resultUrl = null;
    downloadBtn.classList.remove('show');
  }

  function renderList() {
    listEl.innerHTML = '';
    if (!files.length) {
      listEl.classList.remove('show');
      return;
    }
    listEl.classList.add('show');
    files.forEach(function (file, idx) {
      var row = document.createElement('div');
      row.className = 'file-row';
      var badge = document.createElement('div');
      badge.className = 'file-badge';
      badge.textContent = 'PDF';
      var info = document.createElement('div');
      var name = document.createElement('div');
      name.className = 'file-name';
      name.textContent = (idx + 1) + '. ' + file.name;
      var size = document.createElement('div');
      size.className = 'file-size';
      size.textContent = fmtSize(file.size);
      info.appendChild(name);
      info.appendChild(size);
      row.appendChild(badge);
      row.appendChild(info);

      var up = document.createElement('button');
      up.type = 'button';
      up.className = 'row-btn';
      up.textContent = '↑ Up';
      up.disabled = idx === 0;
      up.addEventListener('click', function () {
        var t = files[idx - 1]; files[idx - 1] = files[idx]; files[idx] = t;
        clearResult();
        renderList();
      });
      var down = document.createElement('button');
      down.type = 'button';
      down.className = 'row-btn';
      down.textContent = '↓ Down';
      down.disabled = idx === files.length - 1;
      down.addEventListener('click', function () {
        var t = files[idx + 1]; files[idx + 1] = files[idx]; files[idx] = t;
        clearResult();
        renderList();
      });
      var remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'file-remove';
      remove.textContent = 'Remove';
      remove.addEventListener('click', function () {
        files.splice(idx, 1);
        clearResult();
        renderList();
      });
      var actions = document.createElement('div');
      actions.className = 'row-actions';
      actions.appendChild(up);
      actions.appendChild(down);
      actions.appendChild(remove);
      row.appendChild(actions);
      listEl.appendChild(row);
    });
  }

  function addFiles(fileList) {
    var added = 0;
    Array.prototype.forEach.call(fileList, function (f) {
      if (/\.pdf$/i.test(f.name) || f.type === 'application/pdf') {
        files.push(f);
        added++;
      }
    });
    if (!added) {
      statusEl.textContent = 'Please choose PDF files.';
      return;
    }
    statusEl.textContent = '';
    clearResult();
    renderList();
  }

  input.addEventListener('change', function () {
    if (input.files && input.files.length) addFiles(input.files);
    input.value = '';
  });

  ['dragenter', 'dragover'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.add('drag'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.remove('drag'); });
  });
  dropBox.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  });

  convertBtn.addEventListener('click', function () {
    if (files.length < 2) {
      statusEl.textContent = 'Please add at least two PDF files to merge.';
      return;
    }
    if (!window.PDFLib) {
      statusEl.textContent = 'The PDF library could not be loaded. Please check your internet connection and try again.';
      return;
    }
    convertBtn.disabled = true;
    statusEl.textContent = 'Merging your PDFs…';
    clearResult();

    var merged;
    var chain = window.PDFLib.PDFDocument.create().then(function (doc) { merged = doc; });
    files.forEach(function (file) {
      chain = chain.then(function () {
        return file.arrayBuffer().then(function (buf) {
          return window.PDFLib.PDFDocument.load(buf, { ignoreEncryption: true });
        }).then(function (src) {
          return merged.copyPages(src, src.getPageIndices());
        }).then(function (pages) {
          pages.forEach(function (p) { merged.addPage(p); });
        });
      });
    });
    chain.then(function () {
      return merged.save();
    }).then(function (bytes) {
      resultBlob = new Blob([bytes], { type: 'application/pdf' });
      resultUrl = URL.createObjectURL(resultBlob);
      downloadBtn.classList.add('show');
      statusEl.textContent = 'Done — merged ' + files.length + ' PDFs into one file (' + fmtSize(resultBlob.size) + ').';
    }).catch(function () {
      statusEl.textContent = 'Sorry, one of these PDFs could not be read. It may be damaged or password-protected.';
    }).then(function () {
      convertBtn.disabled = false;
    });
  });

  downloadBtn.addEventListener('click', function () {
    if (!resultUrl) return;
    var a = document.createElement('a');
    a.href = resultUrl;
    a.download = 'merged.pdf';
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
})();
