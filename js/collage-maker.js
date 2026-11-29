/* ConvertZippy — Collage Maker (runs fully in the browser, nothing is uploaded)
   2-9 photos ko ek canvas pe grid mein sajata hai. Har photo apne cell mein
   center-crop (cover) hoti hai. Output hamesha 1200px chaudi PNG/JPG file. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var statusEl = document.getElementById('toolStatus');
  var layoutSel = document.getElementById('layoutSelect');
  var gapRange = document.getElementById('gapRange');
  var gapValue = document.getElementById('gapValue');
  var bgColor = document.getElementById('bgColor');
  var radiusRange = document.getElementById('radiusRange');
  var radiusValue = document.getElementById('radiusValue');
  var previewEmpty = document.getElementById('previewEmpty');
  var canvas = document.getElementById('collageCanvas');
  var ctx = canvas.getContext('2d');
  var pngBtn = document.getElementById('downloadPngBtn');
  var jpgBtn = document.getElementById('downloadJpgBtn');

  var MAX_IMAGES = 9;
  var OUT_W = 1200;
  var images = []; // {name, url, img}

  /* Count ke hisaab se default layout: [rows, cols] */
  function autoLayout(n) {
    if (n <= 1) return [1, 1];
    if (n === 2) return [1, 2];
    if (n === 3) return [1, 3];
    if (n === 4) return [2, 2];
    if (n === 5 || n === 6) return [2, 3];
    return [3, 3];
  }

  function currentLayout() {
    var v = layoutSel.value;
    if (v === 'auto' || !v) return autoLayout(images.length);
    var parts = v.split('x');
    return [parseInt(parts[0], 10), parseInt(parts[1], 10)];
  }

  function roundRectPath(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.arcTo(x + w, y, x + w, y + r, r);
    ctx.lineTo(x + w, y + h - r);
    ctx.arcTo(x + w, y + h, x + w - r, y + h, r);
    ctx.lineTo(x + r, y + h);
    ctx.arcTo(x, y + h, x, y + h - r, r);
    ctx.lineTo(x, y + r);
    ctx.arcTo(x, y, x + r, y, r);
    ctx.closePath();
  }

  function drawCover(img, x, y, w, h, r) {
    var scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    var sw = w / scale, sh = h / scale;
    var sx = (img.naturalWidth - sw) / 2;
    var sy = (img.naturalHeight - sh) / 2;
    ctx.save();
    if (r > 0) { roundRectPath(x, y, w, h, r); ctx.clip(); }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
  }

  function render() {
    var n = images.length;
    if (n < 2) {
      canvas.hidden = true;
      previewEmpty.hidden = false;
      pngBtn.classList.remove('show');
      jpgBtn.classList.remove('show');
      return;
    }
    var lay = currentLayout();
    var rows = lay[0], cols = lay[1];
    var gap = parseInt(gapRange.value, 10);
    var radius = parseInt(radiusRange.value, 10);
    var cellW = (OUT_W - gap * (cols + 1)) / cols;
    var cellH = cellW; // square cells
    var outH = Math.round(gap * (rows + 1) + cellH * rows);
    canvas.width = OUT_W;
    canvas.height = outH;
    ctx.fillStyle = bgColor.value;
    ctx.fillRect(0, 0, OUT_W, outH);
    for (var i = 0; i < n; i++) {
      var row = Math.floor(i / cols), col = i % cols;
      var x = gap + col * (cellW + gap);
      var y = gap + row * (cellH + gap);
      drawCover(images[i].img, x, y, cellW, cellH, radius);
    }
    canvas.hidden = false;
    previewEmpty.hidden = true;
    pngBtn.classList.add('show');
    jpgBtn.classList.add('show');
  }

  function renderList() {
    listEl.innerHTML = '';
    if (!images.length) { listEl.classList.remove('show'); return; }
    listEl.classList.add('show');
    images.forEach(function (item, idx) {
      var rowEl = document.createElement('div');
      rowEl.className = 'file-row';
      var thumb = document.createElement('img');
      thumb.src = item.url;
      thumb.alt = '';
      var name = document.createElement('span');
      name.className = 'file-name';
      name.textContent = item.name;
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'file-remove';
      rm.textContent = 'Remove';
      rm.addEventListener('click', function () { removeImage(idx); });
      rowEl.appendChild(thumb);
      rowEl.appendChild(name);
      rowEl.appendChild(rm);
      listEl.appendChild(rowEl);
    });
  }

  function removeImage(idx) {
    URL.revokeObjectURL(images[idx].url);
    images.splice(idx, 1);
    statusEl.textContent = images.length ? images.length + ' photo(s) added.' : '';
    renderList();
    render();
  }

  function addFiles(fileList) {
    var files = Array.prototype.slice.call(fileList || []).filter(function (f) {
      return f.type.indexOf('image/') === 0;
    });
    if (!files.length) {
      statusEl.textContent = 'Please choose image files (JPG, PNG, WebP...).';
      return;
    }
    var room = MAX_IMAGES - images.length;
    if (room <= 0) {
      statusEl.textContent = 'Maximum ' + MAX_IMAGES + ' photos. Remove one to add another.';
      return;
    }
    if (files.length > room) {
      statusEl.textContent = 'Only the first ' + room + ' photo(s) were added — maximum is ' + MAX_IMAGES + '.';
      files = files.slice(0, room);
    } else {
      statusEl.textContent = '';
    }
    var pending = files.length;
    files.forEach(function (file) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        images.push({ name: file.name, url: url, img: img });
        pending--;
        if (pending === 0) {
          statusEl.textContent = images.length + ' photo(s) added.' +
            (images.length < 2 ? ' Add at least one more to make the collage.' : '');
          renderList();
          render();
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        pending--;
        statusEl.textContent = 'One file could not be read as an image.';
        if (pending === 0) { renderList(); render(); }
      };
      img.src = url;
    });
  }

  function download(type) {
    if (images.length < 2) return;
    canvas.toBlob(function (blob) {
      if (!blob) { statusEl.textContent = 'Something went wrong — please try again.'; return; }
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = type === 'image/png' ? 'convertzippy-collage.png' : 'convertzippy-collage.jpg';
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
    }, type, 0.92);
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

  layoutSel.addEventListener('change', render);
  gapRange.addEventListener('input', function () {
    gapValue.textContent = gapRange.value;
    render();
  });
  bgColor.addEventListener('input', render);
  radiusRange.addEventListener('input', function () {
    radiusValue.textContent = radiusRange.value;
    render();
  });
  pngBtn.addEventListener('click', function () { download('image/png'); });
  jpgBtn.addEventListener('click', function () { download('image/jpeg'); });

  render();
})();
