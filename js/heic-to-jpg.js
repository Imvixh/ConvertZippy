/* ConvertZippy — HEIC to JPG (runs fully in the browser, nothing is uploaded) */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var resultEl = document.getElementById('resultList');
  var addMoreWrap = document.getElementById('addMoreWrap');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var formatSel = document.getElementById('outFormat');
  var qualityRange = document.getElementById('qualityRange');
  var qualityValue = document.getElementById('qualityValue');
  var files = [];   // {file}
  var results = []; // {name, blob, url}

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function isHeic(f) {
    var name = (f.name || '').toLowerCase();
    var type = (f.type || '').toLowerCase();
    return /\.heic$/.test(name) || /\.heif$/.test(name) ||
      type === 'image/heic' || type === 'image/heif' ||
      type === 'image/heic-sequence' || type === 'image/heif-sequence';
  }

  function baseName(name) {
    return name.replace(/\.[^.]+$/, '');
  }

  function clearResults() {
    results.forEach(function (r) { URL.revokeObjectURL(r.url); });
    results = [];
    resultEl.innerHTML = '';
    resultEl.classList.remove('show');
    downloadBtn.classList.remove('show');
  }

  function renderList() {
    listEl.innerHTML = '';
    files.forEach(function (item, idx) {
      var row = document.createElement('div');
      row.className = 'file-row';
      var badge = document.createElement('div');
      badge.className = 'file-badge';
      badge.textContent = 'HEIC';
      var info = document.createElement('div');
      var name = document.createElement('div');
      name.className = 'file-name';
      name.textContent = item.file.name;
      var size = document.createElement('div');
      size.className = 'file-size';
      size.textContent = fmtSize(item.file.size) + ' — photo ' + (idx + 1);
      info.appendChild(name);
      info.appendChild(size);
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'file-remove';
      rm.textContent = 'Remove';
      rm.addEventListener('click', function () {
        files.splice(idx, 1);
        clearResults();
        statusEl.textContent = '';
        renderList();
      });
      row.appendChild(badge);
      row.appendChild(info);
      row.appendChild(rm);
      listEl.appendChild(row);
    });
    listEl.classList.toggle('show', files.length > 0);
    addMoreWrap.style.display = files.length > 0 ? 'block' : 'none';
  }

  function addFiles(fileList) {
    var added = 0;
    var skipped = 0;
    Array.prototype.forEach.call(fileList, function (f) {
      if (isHeic(f)) {
        files.push({ file: f });
        added++;
      } else {
        skipped++;
      }
    });
    if (added > 0) {
      clearResults();
      statusEl.textContent = added + (added === 1 ? ' photo' : ' photos') + ' added. Total: ' + files.length + '.' +
        (skipped > 0 ? ' ' + skipped + (skipped === 1 ? ' file was' : ' files were') + ' skipped — only HEIC/HEIF photos work here.' : '');
    } else if (fileList.length > 0) {
      statusEl.textContent = 'Please choose HEIC or HEIF photos (the kind iPhone saves).';
    }
    renderList();
  }

  input.addEventListener('change', function () {
    addFiles(input.files);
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
    if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
  });

  qualityRange.addEventListener('input', function () {
    qualityValue.textContent = qualityRange.value;
  });

  function syncQualityState() {
    var isJpg = formatSel.value === 'image/jpeg';
    qualityRange.disabled = !isJpg;
  }
  formatSel.addEventListener('change', function () {
    syncQualityState();
    clearResults();
    if (files.length > 0) statusEl.textContent = 'Format changed — click "Convert Photos" again.';
  });
  syncQualityState();

  function renderResults(failedNames) {
    resultEl.innerHTML = '';
    results.forEach(function (r) {
      var row = document.createElement('div');
      row.className = 'file-row';
      var img = document.createElement('img');
      img.src = r.url;
      img.alt = '';
      var info = document.createElement('div');
      var name = document.createElement('div');
      name.className = 'file-name';
      name.textContent = r.name;
      var size = document.createElement('div');
      size.className = 'file-size';
      size.textContent = fmtSize(r.blob.size) + ' — ready';
      info.appendChild(name);
      info.appendChild(size);
      var dl = document.createElement('a');
      dl.className = 'file-download';
      dl.href = r.url;
      dl.download = r.name;
      dl.textContent = 'Download';
      row.appendChild(img);
      row.appendChild(info);
      row.appendChild(dl);
      resultEl.appendChild(row);
    });
    failedNames.forEach(function (n) {
      var row = document.createElement('div');
      row.className = 'file-row';
      var info = document.createElement('div');
      var name = document.createElement('div');
      name.className = 'file-name';
      name.textContent = n;
      var note = document.createElement('div');
      note.className = 'file-size';
      note.textContent = 'This photo could not be converted.';
      info.appendChild(name);
      info.appendChild(note);
      var tag = document.createElement('span');
      tag.className = 'file-failed';
      tag.textContent = 'Failed';
      row.appendChild(info);
      row.appendChild(tag);
      resultEl.appendChild(row);
    });
    resultEl.classList.toggle('show', results.length > 0 || failedNames.length > 0);
  }

  function saveBlob(blob, name) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  }

  convertBtn.addEventListener('click', function () {
    if (files.length === 0) {
      statusEl.textContent = 'Please add at least one HEIC photo first.';
      return;
    }
    if (typeof window.heic2any !== 'function') {
      statusEl.textContent = 'Converter library is still loading — please try again in a few seconds.';
      return;
    }
    convertBtn.disabled = true;
    clearResults();
    statusEl.textContent = 'Converting...';

    var toType = formatSel.value;
    var ext = toType === 'image/png' ? '.png' : '.jpg';
    var quality = parseInt(qualityRange.value, 10) / 100;
    var failed = [];

    var chain = Promise.resolve();
    files.forEach(function (item, idx) {
      chain = chain.then(function () {
        statusEl.textContent = 'Converting photo ' + (idx + 1) + ' of ' + files.length + '...';
        var opts = { blob: item.file, toType: toType };
        if (toType === 'image/jpeg') opts.quality = quality;
        return window.heic2any(opts).then(function (out) {
          var blob = Array.isArray(out) ? out[0] : out;
          results.push({
            name: baseName(item.file.name) + ext,
            blob: blob,
            url: URL.createObjectURL(blob)
          });
        }).catch(function () {
          failed.push(item.file.name);
        });
      });
    });

    chain.then(function () {
      convertBtn.disabled = false;
      renderResults(failed);
      if (results.length > 0) {
        downloadBtn.classList.add('show');
        statusEl.textContent = 'Done — ' + results.length + (results.length === 1 ? ' photo' : ' photos') + ' converted.' +
          (failed.length > 0 ? ' ' + failed.length + ' could not be converted.' : '') +
          ' Download them one by one, or all together as a ZIP.';
      } else {
        statusEl.textContent = 'None of the photos could be converted. Please check the files and try again.';
      }
    });
  });

  downloadBtn.addEventListener('click', function () {
    if (results.length === 0) return;
    if (results.length === 1) {
      saveBlob(results[0].blob, results[0].name);
      return;
    }
    if (typeof window.JSZip !== 'function') {
      // Fallback: download each file on its own.
      results.forEach(function (r, i) {
        setTimeout(function () { saveBlob(r.blob, r.name); }, i * 600);
      });
      statusEl.textContent = 'Downloading your photos one by one...';
      return;
    }
    downloadBtn.disabled = true;
    statusEl.textContent = 'Preparing your ZIP file...';
    var zip = new window.JSZip();
    var used = {};
    results.forEach(function (r) {
      var name = r.name;
      if (used[name]) {
        var n = 2;
        while (used[baseName(name) + '-' + n + '.' + name.split('.').pop()]) n++;
        name = baseName(name) + '-' + n + '.' + name.split('.').pop();
      }
      used[name] = true;
      zip.file(name, r.blob);
    });
    zip.generateAsync({ type: 'blob' }).then(function (blob) {
      downloadBtn.disabled = false;
      saveBlob(blob, 'convertzippy-heic-to-jpg.zip');
      statusEl.textContent = 'Your ZIP file is downloading.';
    }).catch(function () {
      downloadBtn.disabled = false;
      statusEl.textContent = 'The ZIP could not be made — please download the photos one by one.';
    });
  });
})();
