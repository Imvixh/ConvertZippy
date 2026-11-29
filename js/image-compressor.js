/* ConvertZippy — Image Compressor (runs fully in the browser, nothing is uploaded) */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var addMoreWrap = document.getElementById('addMoreWrap');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var qualityRange = document.getElementById('qualityRange');
  var qualityValue = document.getElementById('qualityValue');
  var outFormat = document.getElementById('outFormat');
  var files = []; // {file, url, resultBlob, resultUrl, resultName, row refs}

  var EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function resultName(name, mime) {
    var base = name.replace(/\.[^.]+$/, '');
    return base + '-compressed' + (EXT[mime] || '.jpg');
  }

  function renderList() {
    listEl.innerHTML = '';
    files.forEach(function (item, idx) {
      var row = document.createElement('div');
      row.className = 'file-row';
      var img = document.createElement('img');
      img.src = item.url;
      img.alt = '';
      var info = document.createElement('div');
      var name = document.createElement('div');
      name.className = 'file-name';
      name.textContent = item.file.name;
      var size = document.createElement('div');
      size.className = 'file-size';
      size.textContent = fmtSize(item.file.size);
      info.appendChild(name);
      info.appendChild(size);
      row.appendChild(img);
      row.appendChild(info);

      var dl = document.createElement('a');
      dl.className = 'file-download';
      dl.textContent = 'Download';
      dl.style.display = 'none';
      row.appendChild(dl);

      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'file-remove';
      rm.textContent = 'Remove';
      rm.addEventListener('click', function () {
        URL.revokeObjectURL(item.url);
        if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
        files.splice(idx, 1);
        renderList();
        refreshDownloadBtn();
      });
      row.appendChild(rm);

      item.sizeEl = size;
      item.dlEl = dl;
      listEl.appendChild(row);

      if (item.resultBlob) showResult(item);
      if (item.error) {
        size.innerHTML = '';
        var err = document.createElement('span');
        err.className = 'save-error';
        err.textContent = 'Could not read this image — it was skipped.';
        size.appendChild(err);
      }
    });
    listEl.classList.toggle('show', files.length > 0);
    addMoreWrap.style.display = files.length > 0 ? 'block' : 'none';
  }

  function showResult(item) {
    var orig = item.file.size;
    var now = item.resultBlob.size;
    item.sizeEl.innerHTML = '';
    item.sizeEl.appendChild(document.createTextNode(fmtSize(orig) + ' → ' + fmtSize(now) + ' '));
    var tag = document.createElement('span');
    if (now < orig) {
      var pct = Math.round((1 - now / orig) * 100);
      tag.className = 'save-good';
      tag.textContent = '(' + pct + '% smaller)';
    } else {
      tag.className = 'save-bad';
      tag.textContent = '(no smaller — try JPG or a lower quality)';
    }
    item.sizeEl.appendChild(tag);
    item.dlEl.href = item.resultUrl;
    item.dlEl.setAttribute('download', item.resultName);
    item.dlEl.style.display = '';
  }

  function refreshDownloadBtn() {
    var any = files.some(function (f) { return !!f.resultBlob; });
    downloadBtn.classList.toggle('show', any);
  }

  function clearResults() {
    files.forEach(function (item) {
      if (item.resultUrl) URL.revokeObjectURL(item.resultUrl);
      item.resultBlob = null;
      item.resultUrl = null;
      item.resultName = null;
      item.error = false;
    });
    downloadBtn.classList.remove('show');
  }

  function addFiles(fileList) {
    var added = 0;
    Array.prototype.forEach.call(fileList, function (f) {
      if (f.type && f.type.indexOf('image/') === 0) {
        files.push({ file: f, url: URL.createObjectURL(f), resultBlob: null, resultUrl: null, resultName: null, error: false });
        added++;
      }
    });
    if (added > 0) {
      statusEl.textContent = added + (added === 1 ? ' image' : ' images') + ' added. Total: ' + files.length + '.';
    } else if (fileList.length > 0) {
      statusEl.textContent = 'Please choose image files (JPG, PNG, WebP...).';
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
  [qualityRange, outFormat].forEach(function (el) {
    el.addEventListener('change', function () {
      if (files.some(function (f) { return !!f.resultBlob; })) {
        clearResults();
        renderList();
        statusEl.textContent = 'Settings changed — click "Compress Images" again to apply them.';
      }
    });
  });

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = url;
    });
  }

  function compressOne(item, mime, quality) {
    return loadImage(item.url).then(function (img) {
      var canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      var ctx = canvas.getContext('2d');
      if (mime === 'image/jpeg') {
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }
      ctx.drawImage(img, 0, 0);
      return new Promise(function (resolve, reject) {
        canvas.toBlob(function (blob) {
          if (blob) resolve(blob); else reject(new Error('encode failed'));
        }, mime, quality);
      });
    });
  }

  convertBtn.addEventListener('click', function () {
    if (files.length === 0) {
      statusEl.textContent = 'Please add at least one image first.';
      return;
    }
    var mime = outFormat.value;
    var quality = parseInt(qualityRange.value, 10) / 100;
    convertBtn.disabled = true;
    clearResults();
    renderList();
    statusEl.textContent = 'Compressing...';

    var chain = Promise.resolve();
    var done = 0, failed = 0, savedBytes = 0, totalOrig = 0;
    files.forEach(function (item, idx) {
      chain = chain.then(function () {
        statusEl.textContent = 'Compressing image ' + (idx + 1) + ' of ' + files.length + '...';
        return compressOne(item, mime, quality).then(function (blob) {
          item.resultBlob = blob;
          item.resultUrl = URL.createObjectURL(blob);
          item.resultName = resultName(item.file.name, mime);
          done++;
          totalOrig += item.file.size;
          savedBytes += Math.max(0, item.file.size - blob.size);
          showResult(item);
        }).catch(function () {
          item.error = true;
          failed++;
          renderList();
        });
      });
    });

    chain.then(function () {
      convertBtn.disabled = false;
      refreshDownloadBtn();
      if (done > 0) {
        var msg = 'Done — ' + done + (done === 1 ? ' image' : ' images') + ' compressed.';
        if (savedBytes > 0) msg += ' Total saved: ' + fmtSize(savedBytes) + ' of ' + fmtSize(totalOrig) + '.';
        else msg += ' No size saved this time — try JPG or a lower quality.';
        if (failed > 0) msg += ' ' + failed + ' could not be read and ' + (failed === 1 ? 'was' : 'were') + ' skipped.';
        statusEl.textContent = msg;
      } else {
        statusEl.textContent = 'None of the images could be read. Please try different files.';
      }
    });
  });

  downloadBtn.addEventListener('click', function () {
    var ready = files.filter(function (f) { return !!f.resultBlob; });
    if (ready.length === 0) return;
    if (ready.length === 1) {
      ready[0].dlEl.click();
      return;
    }
    if (window.JSZip) {
      statusEl.textContent = 'Preparing your ZIP file...';
      var zip = new window.JSZip();
      var used = {};
      ready.forEach(function (item) {
        var name = item.resultName;
        if (used[name]) {
          var n = 2;
          while (used[name.replace(/(\.[^.]+)$/, '-' + n + '$1')]) n++;
          name = name.replace(/(\.[^.]+)$/, '-' + n + '$1');
        }
        used[name] = true;
        zip.file(name, item.resultBlob);
      });
      zip.generateAsync({ type: 'blob' }).then(function (blob) {
        var a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = 'convertzippy-compressed-images.zip';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
        statusEl.textContent = 'Your ZIP file is downloading.';
      }).catch(function () {
        statusEl.textContent = 'ZIP failed — downloading the images one by one instead.';
        ready.forEach(function (item) { item.dlEl.click(); });
      });
    } else {
      statusEl.textContent = 'Downloading the images one by one.';
      ready.forEach(function (item) { item.dlEl.click(); });
    }
  });
})();
