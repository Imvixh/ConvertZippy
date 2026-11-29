/* ConvertZippy — GIF to Image (runs fully in the browser, nothing is uploaded)
   Uses gifuct-js to take the GIF apart frame by frame, then draws each frame
   onto a full-size canvas (patches are drawn cumulatively, like a real GIF
   player) and saves every frame as its own PNG or JPG image. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var formatSelect = document.getElementById('formatSelect');
  var gridEl = document.getElementById('pageGrid');
  var chosen = null; // {file, url}
  var results = []; // {name, blob, url}

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function resetResults() {
    results.forEach(function (r) { URL.revokeObjectURL(r.url); });
    results = [];
    gridEl.innerHTML = '';
    downloadBtn.classList.remove('show');
  }

  function renderList() {
    listEl.innerHTML = '';
    if (chosen) {
      var row = document.createElement('div');
      row.className = 'file-row';
      var img = document.createElement('img');
      img.src = chosen.url;
      img.alt = '';
      var info = document.createElement('div');
      var name = document.createElement('div');
      name.className = 'file-name';
      name.textContent = chosen.file.name;
      var size = document.createElement('div');
      size.className = 'file-size';
      size.textContent = fmtSize(chosen.file.size);
      info.appendChild(name);
      info.appendChild(size);
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'file-remove';
      rm.textContent = 'Remove';
      rm.addEventListener('click', function () {
        URL.revokeObjectURL(chosen.url);
        chosen = null;
        resetResults();
        statusEl.textContent = '';
        renderList();
      });
      row.appendChild(img);
      row.appendChild(info);
      row.appendChild(rm);
      listEl.appendChild(row);
    }
    listEl.classList.toggle('show', !!chosen);
  }

  function isGif(f) {
    return f.type === 'image/gif' || /\.gif$/i.test(f.name || '');
  }

  function setFile(f) {
    if (!f) return;
    if (!isGif(f)) {
      statusEl.textContent = 'Please choose a GIF file (.gif).';
      return;
    }
    if (chosen) URL.revokeObjectURL(chosen.url);
    chosen = { file: f, url: URL.createObjectURL(f) };
    resetResults();
    statusEl.textContent = 'GIF added. Click "Extract Frames" to split it into images.';
    renderList();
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

  formatSelect.addEventListener('change', function () {
    if (results.length > 0) {
      resetResults();
      statusEl.textContent = 'Format changed — click "Extract Frames" again.';
    }
  });

  function canvasToBlob(canvas, type, quality) {
    return new Promise(function (resolve) { canvas.toBlob(resolve, type, quality); });
  }

  function nextTick() {
    return new Promise(function (resolve) { setTimeout(resolve, 0); });
  }

  convertBtn.addEventListener('click', function () {
    if (!chosen) {
      statusEl.textContent = 'Please add a GIF file first.';
      return;
    }
    var parseGIF = (window.GIFUCT && window.GIFUCT.parseGIF) || window.parseGIF;
    var decompressFrames = (window.GIFUCT && window.GIFUCT.decompressFrames) || window.decompressFrames;
    if (typeof parseGIF !== 'function' || typeof decompressFrames !== 'function') {
      statusEl.textContent = 'The GIF reader library could not be loaded. Please check your connection and try again.';
      return;
    }
    convertBtn.disabled = true;
    resetResults();
    statusEl.textContent = 'Reading your GIF...';

    var format = formatSelect.value === 'jpg' ? 'jpg' : 'png';
    var mime = format === 'jpg' ? 'image/jpeg' : 'image/png';

    chosen.file.arrayBuffer().then(function (buf) {
      var frames;
      try {
        var gif = parseGIF(buf);
        frames = decompressFrames(gif, true);
      } catch (err) {
        frames = null;
      }
      if (!frames || frames.length === 0) {
        convertBtn.disabled = false;
        statusEl.textContent = 'That file does not look like a valid GIF. Please try a different file.';
        return null;
      }

      // Canvas size = the area covered by all frame patches (the GIF's full picture area)
      var fullW = 0, fullH = 0;
      frames.forEach(function (fr) {
        fullW = Math.max(fullW, (fr.dims.left || 0) + fr.dims.width);
        fullH = Math.max(fullH, (fr.dims.top || 0) + fr.dims.height);
      });

      var main = document.createElement('canvas');
      main.width = fullW;
      main.height = fullH;
      var ctx = main.getContext('2d');
      var patchCanvas = document.createElement('canvas');
      var patchCtx = patchCanvas.getContext('2d');
      var snap = document.createElement('canvas');
      snap.width = fullW;
      snap.height = fullH;
      var snapCtx = snap.getContext('2d');

      var chain = Promise.resolve();
      frames.forEach(function (frame, idx) {
        chain = chain.then(function () {
          // Draw this frame's patch at its position, on top of previous frames
          patchCanvas.width = frame.dims.width;
          patchCanvas.height = frame.dims.height;
          var imageData = new ImageData(new Uint8ClampedArray(frame.patch), frame.dims.width, frame.dims.height);
          patchCtx.putImageData(imageData, 0, 0);
          ctx.drawImage(patchCanvas, frame.dims.left || 0, frame.dims.top || 0);

          // Snapshot the full picture as this frame's image
          if (format === 'jpg') {
            snapCtx.fillStyle = '#ffffff';
            snapCtx.fillRect(0, 0, fullW, fullH);
          } else {
            snapCtx.clearRect(0, 0, fullW, fullH);
          }
          snapCtx.drawImage(main, 0, 0);

          // Simple disposal handling: type 2 = restore the frame's area to clear afterwards
          if (frame.disposalType === 2) {
            ctx.clearRect(frame.dims.left || 0, frame.dims.top || 0, frame.dims.width, frame.dims.height);
          }

          return canvasToBlob(snap, mime, 0.92).then(function (blob) {
            if (!blob) return;
            var name = 'convertzippy-frame-' + (idx + 1) + '.' + format;
            var url = URL.createObjectURL(blob);
            results.push({ name: name, blob: blob, url: url });

            var card = document.createElement('div');
            card.className = 'page-card';
            var img = document.createElement('img');
            img.src = url;
            img.alt = 'Frame ' + (idx + 1);
            var p = document.createElement('p');
            p.textContent = 'Frame ' + (idx + 1);
            var sz = document.createElement('span');
            sz.className = 'frame-size';
            sz.textContent = fmtSize(blob.size);
            p.appendChild(sz);
            var a = document.createElement('a');
            a.href = url;
            a.download = name;
            a.textContent = 'Download';
            card.appendChild(img);
            card.appendChild(p);
            card.appendChild(a);
            gridEl.appendChild(card);

            statusEl.textContent = 'Extracting frame ' + (idx + 1) + ' of ' + frames.length + '...';
            // Let the browser breathe on long GIFs
            if (idx % 10 === 9) return nextTick();
          });
        });
      });

      return chain.then(function () {
        convertBtn.disabled = false;
        if (results.length > 0) {
          downloadBtn.classList.add('show');
          statusEl.textContent = 'Done — ' + results.length + (results.length === 1 ? ' frame' : ' frames') + ' extracted. Download them one by one, or all together as a ZIP.';
        } else {
          statusEl.textContent = 'No frames could be read from that GIF. Please try a different file.';
        }
      });
    }).catch(function () {
      convertBtn.disabled = false;
      statusEl.textContent = 'Something went wrong while reading that GIF. Please try again, or try a different file.';
    });
  });

  downloadBtn.addEventListener('click', function () {
    if (results.length === 0) return;
    if (typeof window.JSZip !== 'function') {
      // Fallback: download each frame individually
      results.forEach(function (r, i) {
        setTimeout(function () {
          var a = document.createElement('a');
          a.href = r.url;
          a.download = r.name;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        }, i * 350);
      });
      return;
    }
    downloadBtn.disabled = true;
    statusEl.textContent = 'Preparing your ZIP file...';
    var zip = new window.JSZip();
    results.forEach(function (r) { zip.file(r.name, r.blob); });
    zip.generateAsync({ type: 'blob' }).then(function (blob) {
      var url = URL.createObjectURL(blob);
      var a = document.createElement('a');
      a.href = url;
      a.download = 'convertzippy-gif-frames.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      downloadBtn.disabled = false;
      statusEl.textContent = 'Done — your ZIP file with ' + results.length + (results.length === 1 ? ' frame' : ' frames') + ' has been downloaded.';
    }).catch(function () {
      downloadBtn.disabled = false;
      statusEl.textContent = 'The ZIP could not be created. You can still download the frames one by one below.';
    });
  });
})();
