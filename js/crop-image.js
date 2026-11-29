/* ConvertZippy — Crop Image (runs fully in the browser, nothing is uploaded) */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var cropArea = document.getElementById('cropArea');
  var cropImg = document.getElementById('cropImage');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var ratioSel = document.getElementById('ratioSelect');
  var formatSel = document.getElementById('outFormat');
  var current = null; // {file, url}
  var cropper = null;
  var result = null;  // {blob, url, name}

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function baseName(name) {
    return name.replace(/\.[^.]+$/, '');
  }

  function currentRatio() {
    var v = ratioSel.value;
    if (v === 'free' || v === '') return NaN;
    var n = parseFloat(v);
    return isNaN(n) ? NaN : n;
  }

  function clearResult() {
    if (result) URL.revokeObjectURL(result.url);
    result = null;
    downloadBtn.classList.remove('show');
  }

  function destroyCropper() {
    if (cropper) {
      cropper.destroy();
      cropper = null;
    }
  }

  function initCropper() {
    destroyCropper();
    if (typeof window.Cropper !== 'function') {
      statusEl.textContent = 'Crop library is still loading — please try again in a few seconds.';
      return;
    }
    cropper = new window.Cropper(cropImg, {
      viewMode: 1,
      autoCropArea: 0.9,
      aspectRatio: currentRatio(),
      background: false,
      crop: function (e) {
        var w = Math.round(e.detail.width);
        var h = Math.round(e.detail.height);
        if (w > 0 && h > 0) {
          clearResult();
          statusEl.textContent = 'Crop size: ' + w + ' × ' + h + ' px';
        }
      }
    });
  }

  function renderRow() {
    listEl.innerHTML = '';
    if (!current) {
      listEl.classList.remove('show');
      return;
    }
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
    size.textContent = fmtSize(current.file.size);
    info.appendChild(name);
    info.appendChild(size);
    var rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'file-remove';
    rm.textContent = 'Remove';
    rm.addEventListener('click', resetAll);
    row.appendChild(img);
    row.appendChild(info);
    row.appendChild(rm);
    listEl.appendChild(row);
    listEl.classList.add('show');
  }

  function resetAll() {
    destroyCropper();
    clearResult();
    if (current) URL.revokeObjectURL(current.url);
    current = null;
    cropArea.style.display = 'none';
    cropImg.removeAttribute('src');
    statusEl.textContent = '';
    renderRow();
  }

  function setFile(f) {
    if (!f || !f.type || f.type.indexOf('image/') !== 0) {
      statusEl.textContent = 'Please choose an image file (JPG, PNG, WebP...).';
      return;
    }
    destroyCropper();
    clearResult();
    if (current) URL.revokeObjectURL(current.url);
    current = { file: f, url: URL.createObjectURL(f) };
    renderRow();
    cropArea.style.display = 'block';
    statusEl.textContent = 'Drag the crop box over the part you want to keep.';
    cropImg.onload = function () {
      cropImg.onload = null;
      initCropper();
    };
    cropImg.src = current.url;
    // If the image was already cached/loaded before the handler attached:
    if (cropImg.complete && cropImg.naturalWidth > 0) {
      cropImg.onload = null;
      initCropper();
    }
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

  ratioSel.addEventListener('change', function () {
    if (cropper) cropper.setAspectRatio(currentRatio());
  });

  convertBtn.addEventListener('click', function () {
    if (!current || !cropper) {
      statusEl.textContent = 'Please add an image first.';
      return;
    }
    var canvas = cropper.getCroppedCanvas({
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'high'
    });
    if (!canvas) {
      statusEl.textContent = 'Something went wrong while cropping. Please try again.';
      return;
    }
    var toType = formatSel.value;
    var ext = toType === 'image/png' ? '.png' : '.jpg';
    canvas.toBlob(function (blob) {
      if (!blob) {
        statusEl.textContent = 'Something went wrong while cropping. Please try again.';
        return;
      }
      clearResult();
      result = {
        blob: blob,
        url: URL.createObjectURL(blob),
        name: baseName(current.file.name) + '-cropped' + ext
      };
      downloadBtn.classList.add('show');
      statusEl.textContent = 'Done — your cropped image is ready (' + canvas.width + ' × ' + canvas.height + ' px). Click "Download Cropped Image".';
    }, toType, 0.92);
  });

  downloadBtn.addEventListener('click', function () {
    if (!result) return;
    var a = document.createElement('a');
    a.href = result.url;
    a.download = result.name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  });
})();
