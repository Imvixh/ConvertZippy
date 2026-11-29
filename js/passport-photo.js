/* ConvertZippy — Passport Photo Maker (runs fully in the browser, nothing is uploaded)
   Builds a 4x6 inch sheet at 300 DPI with copies of the cropped photo placed
   at the exact preset size, ready to print at 100% scale and cut. */
(function () {
  var PRESETS = {
    india3545: { wmm: 35, hmm: 45, ratio: 35 / 45, label: '35 × 45 mm' },
    india2x2: { wmm: 50.8, hmm: 50.8, ratio: 1, label: '2 × 2 inch' },
    usa2x2: { wmm: 50.8, hmm: 50.8, ratio: 1, label: '2 × 2 inch' },
    uk3545: { wmm: 35, hmm: 45, ratio: 35 / 45, label: '35 × 45 mm' }
  };
  var DPI = 300;
  var SHEET_W = 1200; // 4 inch at 300 DPI
  var SHEET_H = 1800; // 6 inch at 300 DPI
  var GAP = 24;       // small gap between copies, in pixels

  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var cropArea = document.getElementById('cropArea');
  var cropImg = document.getElementById('cropImage');
  var presetSelect = document.getElementById('presetSelect');
  var copiesSelect = document.getElementById('copiesSelect');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');

  var photoItem = null; // {file, url}
  var cropper = null;
  var sheetBlob = null;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function currentPreset() {
    return PRESETS[presetSelect.value] || PRESETS.india3545;
  }

  function initCropper() {
    if (cropper) { cropper.destroy(); cropper = null; }
    if (!window.Cropper) {
      statusEl.textContent = 'Crop tool is still loading — please try again in a few seconds.';
      return;
    }
    cropper = new window.Cropper(cropImg, {
      aspectRatio: currentPreset().ratio,
      viewMode: 1,
      autoCropArea: 1,
      background: false
    });
  }

  function renderFile() {
    listEl.innerHTML = '';
    if (!photoItem) {
      listEl.classList.remove('show');
      return;
    }
    var row = document.createElement('div');
    row.className = 'file-row';
    var img = document.createElement('img');
    img.src = photoItem.url;
    img.alt = '';
    var info = document.createElement('div');
    var name = document.createElement('div');
    name.className = 'file-name';
    name.textContent = photoItem.file.name;
    var size = document.createElement('div');
    size.className = 'file-size';
    size.textContent = fmtSize(photoItem.file.size);
    info.appendChild(name);
    info.appendChild(size);
    var rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'file-remove';
    rm.textContent = 'Remove';
    rm.addEventListener('click', function () {
      if (cropper) { cropper.destroy(); cropper = null; }
      URL.revokeObjectURL(photoItem.url);
      photoItem = null;
      sheetBlob = null;
      downloadBtn.classList.remove('show');
      statusEl.textContent = '';
      cropArea.classList.remove('show');
      renderFile();
    });
    row.appendChild(img);
    row.appendChild(info);
    row.appendChild(rm);
    listEl.appendChild(row);
    listEl.classList.add('show');
  }

  function setPhoto(f) {
    if (!f || !(f.type && f.type.indexOf('image/') === 0)) {
      statusEl.textContent = 'Please choose an image file (JPG, PNG...).';
      return;
    }
    if (cropper) { cropper.destroy(); cropper = null; }
    if (photoItem) URL.revokeObjectURL(photoItem.url);
    photoItem = { file: f, url: URL.createObjectURL(f) };
    sheetBlob = null;
    downloadBtn.classList.remove('show');
    renderFile();
    cropImg.onload = function () { initCropper(); };
    cropImg.src = photoItem.url;
    cropArea.classList.add('show');
    statusEl.textContent = 'Photo added. Adjust the crop, then click "Make Photo".';
  }

  input.addEventListener('change', function () {
    if (input.files && input.files[0]) setPhoto(input.files[0]);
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
      setPhoto(e.dataTransfer.files[0]);
    }
  });

  presetSelect.addEventListener('change', function () {
    if (cropper) cropper.setAspectRatio(currentPreset().ratio);
    sheetBlob = null;
    downloadBtn.classList.remove('show');
  });
  copiesSelect.addEventListener('change', function () {
    sheetBlob = null;
    downloadBtn.classList.remove('show');
  });

  convertBtn.addEventListener('click', function () {
    if (!photoItem) {
      statusEl.textContent = 'Please add a photo first.';
      return;
    }
    if (!cropper) {
      statusEl.textContent = 'Crop tool is still loading — please try again in a few seconds.';
      return;
    }
    var preset = currentPreset();
    var pw = Math.round(preset.wmm / 25.4 * DPI);
    var ph = Math.round(preset.hmm / 25.4 * DPI);

    var cropped = cropper.getCroppedCanvas({
      width: pw,
      height: ph,
      fillColor: '#FFFFFF',
      imageSmoothingEnabled: true,
      imageSmoothingQuality: 'high'
    });
    if (!cropped) {
      statusEl.textContent = 'Something went wrong while preparing the photo. Please try again.';
      return;
    }

    var cols = Math.max(1, Math.floor((SHEET_W + GAP) / (pw + GAP)));
    var maxRows = Math.max(1, Math.floor((SHEET_H + GAP) / (ph + GAP)));
    var capacity = cols * maxRows;
    var want = parseInt(copiesSelect.value, 10) || 4;
    var place = Math.min(want, capacity);
    var rowsUsed = Math.ceil(place / cols);

    var sheet = document.createElement('canvas');
    sheet.width = SHEET_W;
    sheet.height = SHEET_H;
    var ctx = sheet.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, SHEET_W, SHEET_H);

    var totalW = cols * pw + (cols - 1) * GAP;
    var totalH = rowsUsed * ph + (rowsUsed - 1) * GAP;
    var startX = Math.round((SHEET_W - totalW) / 2);
    var startY = Math.round((SHEET_H - totalH) / 2);

    for (var i = 0; i < place; i++) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      var x = startX + col * (pw + GAP);
      var y = startY + row * (ph + GAP);
      ctx.drawImage(cropped, x, y, pw, ph);
      ctx.strokeStyle = '#CCCCCC';
      ctx.lineWidth = 1;
      ctx.strokeRect(x + 0.5, y + 0.5, pw - 1, ph - 1);
    }

    sheet.toBlob(function (blob) {
      if (!blob) {
        statusEl.textContent = 'Something went wrong while making the sheet. Please try again.';
        return;
      }
      sheetBlob = blob;
      downloadBtn.classList.add('show');
      var msg = 'Done — ' + place + (place === 1 ? ' copy' : ' copies') + ' of ' + preset.label + ' placed on a 4×6 inch sheet. ';
      if (place < want) {
        msg += 'A 4×6 sheet fits only ' + capacity + (capacity === 1 ? ' copy' : ' copies') + ' at this size, so the sheet was filled with ' + place + '. ';
      }
      msg += 'Click "Download Photo Sheet", print it at 100% scale and cut along the photos.';
      statusEl.textContent = msg;
    }, 'image/jpeg', 0.95);
  });

  downloadBtn.addEventListener('click', function () {
    if (!sheetBlob) return;
    var url = URL.createObjectURL(sheetBlob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'convertzippy-passport-photo.jpg';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
  });
})();
