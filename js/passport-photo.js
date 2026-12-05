/* ConvertZippy — Passport Photo Maker (runs fully in the browser, nothing is uploaded)
   Builds a print sheet at 300 DPI (4x6 inch, or A4 when more copies need the
   room) with exactly as many copies as the user selected, each at the exact
   country preset size, ready to print at 100% scale and cut. */
(function () {
  /* Country sizes — research ke hisaab se duniya ke zyadatar passport/visa
     photo sirf kuch standard sizes mein hote hain: 35×45 mm (UK, Schengen,
     Japan, Korea, Australia...), 2×2 inch (India passport, USA), Canada
     50×70, China 33×48, aur kuch khaas wale (Spain 26×32, Malaysia 35×50,
     Hong Kong 40×50, UAE visa 43×55, Turkey 50×60, Brazil 50×70...). */
  function S(wmm, hmm, label) { return { wmm: wmm, hmm: hmm, ratio: wmm / hmm, label: label }; }
  var P3545 = S(35, 45, '35 × 45 mm');
  var P2X2 = S(50.8, 50.8, '2 × 2 inch');
  var PRESETS = {
    india3545: P3545,
    india2x2: P2X2,
    usa2x2: P2X2,
    uk3545: P3545,
    schengen3545: P3545,
    germany3545: P3545,
    france3545: P3545,
    italy3545: P3545,
    netherlands3545: P3545,
    ireland3545: P3545,
    spain2632: S(26, 32, '26 × 32 mm'),
    australia3545: P3545,
    newzealand3545: P3545,
    japan3545: P3545,
    japanvisa4545: S(45, 45, '45 × 45 mm'),
    southkorea3545: P3545,
    china3348: S(33, 48, '33 × 48 mm'),
    canada5070: S(50, 70, '50 × 70 mm'),
    canada3545: P3545,
    singapore3545: P3545,
    malaysia3550: S(35, 50, '35 × 50 mm'),
    hongkong4050: S(40, 50, '40 × 50 mm'),
    pakistan3545: P3545,
    srilanka3545: P3545,
    uae4355: S(43, 55, '43 × 55 mm'),
    turkey5060: S(50, 60, '50 × 60 mm'),
    brazil5070: S(50, 70, '50 × 70 mm'),
    vietnam4060: S(40, 60, '40 × 60 mm'),
    southafrica3545: P3545,
    taiwan3545: P3545
  };
  var DPI = 300;
  var GAP = 24;       // small gap between copies, in pixels
  /* Sheet pehle 4×6 inch pe try hoti hai; copies fit na hon to A4, phir bhi
     na hon to exact-size ki custom sheet — taaki jitni copies select ki,
     utni HI banein, kabhi kam nahi. (Purana bug: 2×2 inch pe 4×6 portrait
     mein sirf 2 copies fit hoti thi, 8 select karne pe bhi 2 hi aati thi.) */
  var SHEETS = [
    { name: '4×6 inch', w: 1200, h: 1800 },
    { name: '4×6 inch', w: 1800, h: 1200 },
    { name: 'A4', w: 2480, h: 3508 },
    { name: 'A4', w: 3508, h: 2480 }
  ];

  function pickSheet(pw, ph, want) {
    for (var i = 0; i < SHEETS.length; i++) {
      var s = SHEETS[i];
      var cols = Math.floor((s.w + GAP) / (pw + GAP));
      var rows = Math.floor((s.h + GAP) / (ph + GAP));
      if (cols >= 1 && rows >= 1 && cols * rows >= want) {
        return { name: s.name, w: s.w, h: s.h, cols: cols };
      }
    }
    var cols2 = Math.ceil(Math.sqrt(want * pw / ph));
    var rows2 = Math.ceil(want / cols2);
    return {
      name: 'custom-size',
      w: cols2 * pw + (cols2 + 1) * GAP,
      h: rows2 * ph + (rows2 + 1) * GAP,
      cols: cols2
    };
  }

  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var cropArea = document.getElementById('cropArea');
  var cropImg = document.getElementById('cropImage');
  var presetSelect = document.getElementById('presetSelect');
  var copiesSelect = document.getElementById('copiesSelect');
  var zoomRange = document.getElementById('zoomRange');
  var bgMode = document.getElementById('bgMode');
  var bgColor = document.getElementById('bgColor');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');

  var photoItem = null; // {file, url}
  var cropper = null;
  var sheetBlob = null;
  var zoomBase = 0; // woh scale jis par photo frame ko bas-bas cover karti hai (zoom slider ka 0 point)

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function currentPreset() {
    return PRESETS[presetSelect.value] || PRESETS.india3545;
  }

  function coverScale() {
    if (!cropper) return 0;
    var img = cropper.getImageData();
    var box = cropper.getCropBoxData();
    return Math.max(box.width / img.naturalWidth, box.height / img.naturalHeight);
  }

  function syncZoomSlider() {
    if (!cropper || !zoomBase) return;
    var ratio = cropper.getImageData().scaleX;
    var v = (ratio / zoomBase - 1) / 3 * 100;
    if (v < 0) v = 0;
    if (v > 100) v = 100;
    zoomRange.value = Math.round(v);
  }

  /* Frame fixed rehta hai aur photo hamesha frame ko cover karti hai —
     zoom itna kam nahi hone dete ki kone khaali pad jayein. */
  function ensureCover() {
    if (!cropper) return;
    var need = coverScale();
    if (cropper.getImageData().scaleX < need) {
      cropper.zoomTo(need);
      var box = cropper.getCropBoxData();
      var data = cropper.getCanvasData();
      cropper.setCanvasData({
        left: box.left + (box.width - data.width) / 2,
        top: box.top + (box.height - data.height) / 2
      });
    }
    zoomBase = coverScale();
    syncZoomSlider();
  }

  function initCropper() {
    if (cropper) { cropper.destroy(); cropper = null; }
    if (!window.Cropper) {
      statusEl.textContent = 'Crop tool is still loading — please try again in a few seconds.';
      return;
    }
    /* Frame (crop box) bilkul fixed: na move hota hai, na resize. Andar ki
       photo drag karke move hoti hai aur wheel / pinch / Zoom slider se
       zoom hoti hai — user khud tay karta hai frame mein kitna hissa aaye. */
    cropper = new window.Cropper(cropImg, {
      aspectRatio: currentPreset().ratio,
      viewMode: 1,
      autoCropArea: 1,
      background: false,
      dragMode: 'move',
      cropBoxMovable: false,
      cropBoxResizable: false,
      toggleDragModeOnDblclick: false,
      ready: function () {
        zoomBase = coverScale();
        zoomRange.disabled = false;
        syncZoomSlider();
      },
      zoom: function () {
        syncZoomSlider();
      }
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
      zoomBase = 0;
      zoomRange.value = 0;
      zoomRange.disabled = true;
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
    if (cropper) {
      cropper.setAspectRatio(currentPreset().ratio);
      ensureCover();
    }
    sheetBlob = null;
    downloadBtn.classList.remove('show');
  });
  copiesSelect.addEventListener('change', function () {
    sheetBlob = null;
    downloadBtn.classList.remove('show');
  });
  zoomRange.addEventListener('input', function () {
    if (!cropper || !zoomBase) return;
    var factor = 1 + (parseInt(zoomRange.value, 10) || 0) / 100 * 3;
    cropper.zoomTo(zoomBase * factor);
  });
  bgMode.addEventListener('change', function () {
    bgColor.disabled = bgMode.value !== 'custom';
    sheetBlob = null;
    downloadBtn.classList.remove('show');
  });
  bgColor.addEventListener('input', function () {
    sheetBlob = null;
    downloadBtn.classList.remove('show');
  });

  /* Background badalna (@imgly/background-removal): library aur uska model
     CDN se aata hai, lekin photo hamesha device par hi rehti hai — kuch bhi
     upload nahi hota. Library pehli baar "Make Photo" par hi load hoti hai,
     taaki aam (Original) istemal par page halka rahe. Kuch bhi fail ho jaye
     to sheet original photo ke saath ban jati hai — tool kabhi rukta nahi. */
  var BG_LIB_URL = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.7.0/dist/index.mjs';
  var bgLibPromise = null;
  function loadBgLib() {
    if (!bgLibPromise) bgLibPromise = import(BG_LIB_URL);
    return bgLibPromise;
  }

  function applyBackground(canvas, pw, ph, done) {
    canvas.toBlob(function (blob) {
      if (!blob) { done(canvas, true); return; }
      loadBgLib().then(function (mod) {
        return mod.removeBackground(blob, { output: { format: 'image/png', quality: 1 } });
      }).then(function (cutoutBlob) {
        var url = URL.createObjectURL(cutoutBlob);
        var img = new Image();
        img.onload = function () {
          var out = document.createElement('canvas');
          out.width = pw;
          out.height = ph;
          var octx = out.getContext('2d');
          octx.fillStyle = bgColor.value;
          octx.fillRect(0, 0, pw, ph);
          octx.drawImage(img, 0, 0, pw, ph);
          URL.revokeObjectURL(url);
          done(out, false);
        };
        img.onerror = function () {
          URL.revokeObjectURL(url);
          done(canvas, true);
        };
        img.src = url;
      }).catch(function () {
        done(canvas, true);
      });
    }, 'image/png');
  }

  function buildSheet(photoCanvas, pw, ph, preset, bgFailed) {
    var want = parseInt(copiesSelect.value, 10) || 4;
    var picked = pickSheet(pw, ph, want);
    var cols = picked.cols;
    var place = want; // hamesha exactly utni hi copies jitni select ki gayi hain
    var rowsUsed = Math.ceil(place / cols);

    var sheet = document.createElement('canvas');
    sheet.width = picked.w;
    sheet.height = picked.h;
    var ctx = sheet.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, picked.w, picked.h);

    var totalW = cols * pw + (cols - 1) * GAP;
    var totalH = rowsUsed * ph + (rowsUsed - 1) * GAP;
    var startX = Math.round((picked.w - totalW) / 2);
    var startY = Math.round((picked.h - totalH) / 2);

    for (var i = 0; i < place; i++) {
      var col = i % cols;
      var row = Math.floor(i / cols);
      var x = startX + col * (pw + GAP);
      var y = startY + row * (ph + GAP);
      ctx.drawImage(photoCanvas, x, y, pw, ph);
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
      var msg = 'Done — all ' + place + (place === 1 ? ' copy' : ' copies') + ' of ' + preset.label + ' placed on a ' + picked.name + ' sheet. Click "Download Photo Sheet", print it on ' + picked.name + ' paper at 100% scale and cut along the photos.';
      if (bgFailed) {
        msg = 'The background could not be changed this time, so the sheet was made with your original photo. ' + msg;
      }
      statusEl.textContent = msg;
    }, 'image/jpeg', 0.95);
  }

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

    if (bgMode.value === 'custom') {
      convertBtn.disabled = true;
      statusEl.textContent = 'Removing background… this can take a few seconds.';
      applyBackground(cropped, pw, ph, function (finalCanvas, failed) {
        convertBtn.disabled = false;
        buildSheet(finalCanvas, pw, ph, preset, failed);
      });
    } else {
      buildSheet(cropped, pw, ph, preset, false);
    }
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
