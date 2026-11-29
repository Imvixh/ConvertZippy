/* ConvertZippy — Image to GIF (runs fully in the browser, nothing is uploaded)
   Uses gif.js 0.2.0. Its worker file cannot be loaded cross-origin directly,
   so we fetch gif.worker.js from the same CDN, turn it into a Blob URL and
   pass that as workerScript.
   Loop setting (gif.js "repeat" option): repeat: 0 = loop forever,
   repeat: -1 = play once (no repeat). Positive numbers repeat that many
   times. So "Forever" -> 0 and "Play once" -> -1. */
(function () {
  var WORKER_URL = 'https://cdn.jsdelivr.net/npm/gif.js@0.2.0/dist/gif.worker.js';
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var addMoreWrap = document.getElementById('addMoreWrap');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var delaySelect = document.getElementById('delaySelect');
  var widthSelect = document.getElementById('widthSelect');
  var loopSelect = document.getElementById('loopSelect');
  var previewWrap = document.getElementById('gifPreview');
  var previewImg = document.getElementById('gifPreviewImg');
  var files = []; // {file, url}
  var gifBlob = null;
  var gifUrl = null;
  var workerScriptUrl = null; // cached Blob URL for gif.worker.js

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function resetResult() {
    gifBlob = null;
    if (gifUrl) { URL.revokeObjectURL(gifUrl); gifUrl = null; }
    downloadBtn.classList.remove('show');
    previewWrap.classList.remove('show');
    previewImg.removeAttribute('src');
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
      size.textContent = fmtSize(item.file.size) + ' — frame ' + (idx + 1);
      info.appendChild(name);
      info.appendChild(size);
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'file-remove';
      rm.textContent = 'Remove';
      rm.addEventListener('click', function () {
        URL.revokeObjectURL(item.url);
        files.splice(idx, 1);
        resetResult();
        statusEl.textContent = '';
        renderList();
      });
      row.appendChild(img);
      row.appendChild(info);
      row.appendChild(rm);
      listEl.appendChild(row);
    });
    listEl.classList.toggle('show', files.length > 0);
    addMoreWrap.style.display = files.length > 0 ? 'block' : 'none';
  }

  function addFiles(fileList) {
    var added = 0;
    Array.prototype.forEach.call(fileList, function (f) {
      if (f.type && f.type.indexOf('image/') === 0) {
        files.push({ file: f, url: URL.createObjectURL(f) });
        added++;
      }
    });
    if (added > 0) {
      resetResult();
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

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = url;
    });
  }

  function getWorkerScript() {
    if (workerScriptUrl) return Promise.resolve(workerScriptUrl);
    return fetch(WORKER_URL).then(function (res) {
      if (!res.ok) throw new Error('worker fetch failed');
      return res.text();
    }).then(function (code) {
      workerScriptUrl = URL.createObjectURL(new Blob([code], { type: 'application/javascript' }));
      return workerScriptUrl;
    });
  }

  convertBtn.addEventListener('click', function () {
    if (files.length === 0) {
      statusEl.textContent = 'Please add at least one image first — two or more make a real animation.';
      return;
    }
    if (typeof window.GIF !== 'function') {
      statusEl.textContent = 'The GIF library could not be loaded. Please check your connection and try again.';
      return;
    }
    convertBtn.disabled = true;
    resetResult();
    statusEl.textContent = 'Preparing your images...';

    var delay = parseInt(delaySelect.value, 10) || 200;
    // repeat: 0 = forever, -1 = play once (gif.js semantics, see note at top)
    var repeat = loopSelect.value === 'once' ? -1 : 0;

    var loaded = [];
    var chain = Promise.resolve();
    files.forEach(function (item) {
      chain = chain.then(function () {
        return loadImage(item.url).then(function (img) { loaded.push(img); });
      });
    });

    chain.then(function () {
      var first = loaded[0];
      var targetW = widthSelect.value === 'original' ? first.naturalWidth : parseInt(widthSelect.value, 10);
      if (!targetW || targetW < 1) targetW = first.naturalWidth;
      var targetH = Math.max(1, Math.round(first.naturalHeight * targetW / first.naturalWidth));
      statusEl.textContent = 'Loading the GIF maker...';
      return getWorkerScript().then(function (workerScript) {
        var gif = new window.GIF({
          workers: 2,
          quality: 10,
          width: targetW,
          height: targetH,
          workerScript: workerScript,
          repeat: repeat,
          background: '#ffffff'
        });
        var canvas = document.createElement('canvas');
        canvas.width = targetW;
        canvas.height = targetH;
        var ctx = canvas.getContext('2d');
        loaded.forEach(function (img) {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, targetW, targetH);
          // Fit the whole image inside the frame (no stretching, no cropping)
          var scale = Math.min(targetW / img.naturalWidth, targetH / img.naturalHeight);
          var w = img.naturalWidth * scale;
          var h = img.naturalHeight * scale;
          ctx.drawImage(img, (targetW - w) / 2, (targetH - h) / 2, w, h);
          gif.addFrame(ctx, { copy: true, delay: delay });
        });
        gif.on('progress', function (p) {
          statusEl.textContent = 'Creating your GIF... ' + Math.round(p * 100) + '%';
        });
        gif.on('finished', function (blob) {
          gifBlob = blob;
          gifUrl = URL.createObjectURL(blob);
          previewImg.src = gifUrl;
          previewWrap.classList.add('show');
          downloadBtn.classList.add('show');
          convertBtn.disabled = false;
          statusEl.textContent = 'Done — your GIF (' + fmtSize(blob.size) + ') is ready. Preview it above, then click "Download GIF".';
        });
        statusEl.textContent = 'Creating your GIF... 0%';
        gif.render();
      });
    }).catch(function () {
      convertBtn.disabled = false;
      statusEl.textContent = 'Something went wrong while building the GIF. If it keeps happening, try fewer or smaller images.';
    });
  });

  downloadBtn.addEventListener('click', function () {
    if (!gifBlob || !gifUrl) return;
    var a = document.createElement('a');
    a.href = gifUrl;
    a.download = 'convertzippy-animation.gif';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  });
})();
