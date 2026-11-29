/* ConvertZippy — Image to Video (runs fully in the browser, nothing is uploaded)
   Photos ko ek canvas pe ek-ek karke dikha ke MediaRecorder se WebM video
   record karta hai — har photo chune hue seconds tak dikhti hai. Recording
   asal time mein hoti hai (5 photos × 2 sec = 10 sec ka video, 10 sec lagenge). */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var addMoreWrap = document.getElementById('addMoreWrap');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var secPerImg = document.getElementById('secPerImg');
  var vidSize = document.getElementById('vidSize');

  var items = []; // {file, url, img}
  var resultUrl = null;
  var resultName = null;
  var busy = false;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function clearResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = null;
    resultName = null;
    downloadBtn.classList.remove('show');
  }

  function renderList() {
    listEl.innerHTML = '';
    if (!items.length) {
      listEl.classList.remove('show');
      addMoreWrap.style.display = 'none';
      return;
    }
    items.forEach(function (item, idx) {
      var row = document.createElement('div');
      row.className = 'file-row';
      var img = document.createElement('img');
      img.src = item.url;
      img.alt = '';
      var info = document.createElement('div');
      var name = document.createElement('div');
      name.className = 'file-name';
      name.textContent = (idx + 1) + '. ' + item.file.name;
      var size = document.createElement('div');
      size.className = 'file-size';
      size.textContent = fmtSize(item.file.size);
      info.appendChild(name);
      info.appendChild(size);
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'file-remove';
      rm.textContent = 'Remove';
      rm.addEventListener('click', function () {
        if (busy) return;
        URL.revokeObjectURL(item.url);
        items.splice(idx, 1);
        clearResult();
        renderList();
      });
      row.appendChild(img);
      row.appendChild(info);
      row.appendChild(rm);
      listEl.appendChild(row);
    });
    listEl.classList.add('show');
    addMoreWrap.style.display = '';
  }

  function loadImg(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = url;
    });
  }

  function addFiles(files) {
    var imgs = Array.prototype.filter.call(files, function (f) {
      return f.type && f.type.indexOf('image/') === 0;
    });
    if (!imgs.length) {
      statusEl.textContent = 'Please choose image files (JPG, PNG, WebP...).';
      return;
    }
    statusEl.textContent = '';
    imgs.forEach(function (f) {
      var url = URL.createObjectURL(f);
      loadImg(url).then(function (img) {
        items.push({ file: f, url: url, img: img });
        clearResult();
        renderList();
      }).catch(function () { URL.revokeObjectURL(url); });
    });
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
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
  });

  function drawCover(ctx, img, W, H) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, W, H);
    var scale = Math.min(W / img.naturalWidth, H / img.naturalHeight);
    var w = Math.round(img.naturalWidth * scale);
    var h = Math.round(img.naturalHeight * scale);
    ctx.drawImage(img, Math.round((W - w) / 2), Math.round((H - h) / 2), w, h);
  }

  convertBtn.addEventListener('click', function () {
    if (busy) return;
    if (!items.length) { statusEl.textContent = 'Please add at least one photo first.'; return; }
    if (!window.MediaRecorder) {
      statusEl.textContent = 'Your browser does not support video recording. Please try Chrome or Edge.';
      return;
    }
    busy = true;
    convertBtn.disabled = true;
    clearResult();

    var H = parseInt(vidSize.value, 10) || 720;
    var W = Math.round(H * 16 / 9);
    var per = parseFloat(secPerImg.value) || 2;
    var canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    var ctx = canvas.getContext('2d');
    drawCover(ctx, items[0].img, W, H);

    var stream = canvas.captureStream(30);
    var mime = '';
    ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm'].forEach(function (m) {
      if (!mime && window.MediaRecorder.isTypeSupported(m)) mime = m;
    });
    var rec;
    try {
      rec = new window.MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 5000000 } : { videoBitsPerSecond: 5000000 });
    } catch (e) {
      busy = false;
      convertBtn.disabled = false;
      statusEl.textContent = 'Video recording is not supported in this browser. Please try Chrome or Edge.';
      return;
    }
    var chunks = [];
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = function () {
      var blob = new Blob(chunks, { type: 'video/webm' });
      resultUrl = URL.createObjectURL(blob);
      resultName = 'convertzippy-slideshow.webm';
      downloadBtn.classList.add('show');
      statusEl.textContent = 'Done — your video is ready (' + fmtSize(blob.size) + '). Click "' + downloadBtn.textContent.trim() + '".';
      busy = false;
      convertBtn.disabled = false;
    };
    rec.start(250);
    statusEl.textContent = 'Recording photo 1 of ' + items.length + '…';

    var idx = 0;
    var startedAt = Date.now();
    var timer = setInterval(function () {
      var elapsed = (Date.now() - startedAt) / 1000;
      var shouldBe = Math.min(items.length - 1, Math.floor(elapsed / per));
      if (shouldBe !== idx) {
        idx = shouldBe;
        drawCover(ctx, items[idx].img, W, H);
        statusEl.textContent = 'Recording photo ' + (idx + 1) + ' of ' + items.length + '…';
      } else {
        drawCover(ctx, items[idx].img, W, H); // stream ko fresh frames milte rahein
      }
      if (elapsed >= items.length * per) {
        clearInterval(timer);
        rec.stop();
      }
    }, 200);
  });

  downloadBtn.addEventListener('click', function () {
    if (!resultUrl) return;
    var a = document.createElement('a');
    a.href = resultUrl;
    a.download = resultName;
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
})();
