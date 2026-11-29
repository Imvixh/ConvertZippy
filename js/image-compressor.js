/* ConvertZippy — Image Compressor (runs fully in the browser, nothing is uploaded)
   Simple rakha hai (user ki requirement): EK hi image ek baar mein.
   Photo ka asal size uske naam ke neeche dikhta hai, aur quality slider ke
   just neeche bhi wahi line hai — slider ghumate hi naya KB size wahan badal
   jata hai. Jis size pe roko, Download dabate hi wahi file milti hai. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var qualityRange = document.getElementById('qualityRange');
  var qualityValue = document.getElementById('qualityValue');
  var qualitySize = document.getElementById('qualitySize');
  var outFormat = document.getElementById('outFormat');
  var current = null; // {file, url, img}
  var resultBlob = null;
  var resultUrl = null;
  var resultName = null;

  var EXT = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp' };

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function clearResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultBlob = null;
    resultUrl = null;
    resultName = null;
    downloadBtn.classList.remove('show');
  }

  function showSize() {
    if (!current) { qualitySize.hidden = true; return; }
    qualitySize.hidden = false;
    qualitySize.innerHTML = '';
    if (resultBlob) {
      qualitySize.appendChild(document.createTextNode(fmtSize(current.file.size) + ' → '));
      var now = document.createElement('span');
      now.className = 'qs-new';
      now.textContent = fmtSize(resultBlob.size);
      qualitySize.appendChild(now);
    } else {
      qualitySize.textContent = fmtSize(current.file.size) + ' → …';
    }
    var sizeEl = document.getElementById('fileSizeLine');
    if (sizeEl) {
      if (resultBlob) {
        sizeEl.innerHTML = '';
        sizeEl.appendChild(document.createTextNode(fmtSize(current.file.size) + ' → ' + fmtSize(resultBlob.size) + ' '));
        var tag = document.createElement('span');
        if (resultBlob.size < current.file.size) {
          tag.className = 'save-good';
          tag.textContent = '(' + Math.round((1 - resultBlob.size / current.file.size) * 100) + '% smaller)';
        } else {
          tag.className = 'save-bad';
          tag.textContent = '(no smaller — try a lower quality)';
        }
        sizeEl.appendChild(tag);
      } else {
        sizeEl.textContent = fmtSize(current.file.size);
      }
    }
  }

  function renderRow() {
    listEl.innerHTML = '';
    if (!current) { listEl.classList.remove('show'); return; }
    var row = document.createElement('div');
    row.className = 'file-row';
    var img = document.createElement('img');
    img.src = current.url;
    img.alt = '';
    var info = document.createElement('div');
    var name = document.createElement('div');
    name.className = 'file-name';
    name.textContent = current.file.name;
    var size = document.createElement('div');
    size.className = 'file-size';
    size.id = 'fileSizeLine';
    size.textContent = fmtSize(current.file.size);
    info.appendChild(name);
    info.appendChild(size);
    var rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'file-remove';
    rm.textContent = 'Remove';
    rm.addEventListener('click', function () {
      URL.revokeObjectURL(current.url);
      current = null;
      clearResult();
      statusEl.textContent = '';
      renderRow();
      showSize();
    });
    row.appendChild(img);
    row.appendChild(info);
    row.appendChild(rm);
    listEl.appendChild(row);
    listEl.classList.add('show');
  }

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = url;
    });
  }

  var timer = null;
  var seq = 0;
  function schedule(immediate) {
    if (!current) return;
    if (timer) clearTimeout(timer);
    if (immediate) { compress(); return; }
    timer = setTimeout(compress, 200);
  }

  function compress() {
    if (!current) return;
    var mySeq = ++seq;
    var mime = outFormat.value;
    var quality = parseInt(qualityRange.value, 10) / 100;
    var img = current.img;
    var canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    var ctx = canvas.getContext('2d');
    if (mime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(img, 0, 0);
    canvas.toBlob(function (blob) {
      if (mySeq !== seq || !current || !blob) return;
      clearResult();
      resultBlob = blob;
      resultUrl = URL.createObjectURL(blob);
      resultName = current.file.name.replace(/\.[^.]+$/, '') + '-compressed' + (EXT[mime] || '.jpg');
      downloadBtn.classList.add('show');
      showSize();
    }, mime, quality);
  }

  function setImage(file) {
    if (current) URL.revokeObjectURL(current.url);
    clearResult();
    var url = URL.createObjectURL(file);
    loadImage(url).then(function (img) {
      current = { file: file, url: url, img: img };
      renderRow();
      showSize();
      statusEl.textContent = '';
      schedule(true);
    }).catch(function () {
      URL.revokeObjectURL(url);
      statusEl.textContent = 'That file could not be read as an image. Please try a JPG, PNG or WebP file.';
    });
  }

  input.addEventListener('change', function () {
    if (input.files && input.files[0]) {
      var f = input.files[0];
      if (f.type && f.type.indexOf('image/') === 0) setImage(f);
      else statusEl.textContent = 'Please choose an image file (JPG, PNG, WebP...).';
    }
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
      var f = e.dataTransfer.files[0];
      if (f.type && f.type.indexOf('image/') === 0) setImage(f);
      else statusEl.textContent = 'Please drop an image file (JPG, PNG, WebP...).';
    }
  });

  qualityRange.addEventListener('input', function () {
    qualityValue.textContent = qualityRange.value;
    schedule(false);
  });
  outFormat.addEventListener('change', function () { schedule(true); });

  convertBtn.addEventListener('click', function () {
    if (!current) {
      statusEl.textContent = 'Please add an image first.';
      return;
    }
    compress();
  });

  downloadBtn.addEventListener('click', function () {
    if (!resultBlob) return;
    var a = document.createElement('a');
    a.href = resultUrl;
    a.download = resultName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
})();
