/* ConvertZippy — Video to Image (runs fully in the browser, nothing is uploaded)
   Video ko <video> element mein chala ke canvas pe frames capture karta hai:
   ya to ek chosen second pe ek frame, ya poore video mein barabar faasle pe
   6 frames (ZIP mein). Koi server nahi, koi ffmpeg nahi. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var timeInput = document.getElementById('timeInput');
  var frameMode = document.getElementById('frameMode');
  var outFormat = document.getElementById('outFormat');
  var video = document.getElementById('videoEl');

  var current = null; // {file, url}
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

  function renderRow() {
    listEl.innerHTML = '';
    if (!current) { listEl.classList.remove('show'); return; }
    var row = document.createElement('div');
    row.className = 'file-row';
    var icon = document.createElement('div');
    icon.className = 'file-icon';
    icon.textContent = 'VIDEO';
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
    rm.addEventListener('click', function () {
      if (busy) return;
      URL.revokeObjectURL(current.url);
      current = null;
      video.removeAttribute('src');
      video.load();
      clearResult();
      statusEl.textContent = '';
      renderRow();
    });
    row.appendChild(icon);
    row.appendChild(info);
    row.appendChild(rm);
    listEl.appendChild(row);
    listEl.classList.add('show');
  }

  function setFile(f) {
    if (!f || !(f.type && f.type.indexOf('video/') === 0)) {
      statusEl.textContent = 'Please choose a video file (MP4, MOV, WebM...).';
      return;
    }
    if (current) URL.revokeObjectURL(current.url);
    current = { file: f, url: URL.createObjectURL(f) };
    video.src = current.url;
    clearResult();
    statusEl.textContent = '';
    renderRow();
  }

  input.addEventListener('change', function () {
    if (input.files && input.files[0]) setFile(input.files[0]);
    input.value = '';
  });
  ['dragenter', 'dragover'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.add('drag'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.remove('drag'); });
  });
  dropBox.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]);
  });

  function seekTo(t) {
    return new Promise(function (resolve, reject) {
      function onSeeked() { cleanup(); resolve(); }
      function onError() { cleanup(); reject(new Error('seek')); }
      function cleanup() {
        video.removeEventListener('seeked', onSeeked);
        video.removeEventListener('error', onError);
      }
      video.addEventListener('seeked', onSeeked);
      video.addEventListener('error', onError);
      video.currentTime = t;
    });
  }

  function grabFrame(mime) {
    var canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    canvas.getContext('2d').drawImage(video, 0, 0);
    return new Promise(function (resolve) {
      canvas.toBlob(resolve, mime, 0.92);
    });
  }

  function waitMeta() {
    if (video.readyState >= 1 && isFinite(video.duration)) return Promise.resolve();
    return new Promise(function (resolve, reject) {
      video.addEventListener('loadedmetadata', function h() {
        video.removeEventListener('loadedmetadata', h);
        resolve();
      });
      video.addEventListener('error', function e() {
        video.removeEventListener('error', e);
        reject(new Error('meta'));
      });
    });
  }

  convertBtn.addEventListener('click', function () {
    if (busy) return;
    if (!current) { statusEl.textContent = 'Please add a video first.'; return; }
    busy = true;
    convertBtn.disabled = true;
    clearResult();
    statusEl.textContent = 'Working…';

    waitMeta().then(function () {
      var dur = video.duration || 0;
      var mime = outFormat.value;
      var ext = mime === 'image/png' ? '.png' : '.jpg';
      var base = current.file.name.replace(/\.[^.]+$/, '');
      if (frameMode.value === 'six') {
        if (!window.JSZip) throw new Error('zip-missing');
        var zip = new window.JSZip();
        var times = [];
        for (var i = 0; i < 6; i++) times.push(Math.max(0, dur * (i + 0.5) / 6));
        var chain = Promise.resolve();
        times.forEach(function (t, idx) {
          chain = chain.then(function () {
            statusEl.textContent = 'Capturing frame ' + (idx + 1) + ' of 6…';
            return seekTo(t).then(function () { return grabFrame(mime); }).then(function (blob) {
              if (blob) zip.file(base + '-frame-' + (idx + 1) + ext, blob);
            });
          });
        });
        return chain.then(function () { return zip.generateAsync({ type: 'blob' }); }).then(function (blob) {
          resultUrl = URL.createObjectURL(blob);
          resultName = base + '-frames.zip';
          downloadBtn.classList.add('show');
          statusEl.textContent = 'Done — 6 frames captured. Click "' + downloadBtn.textContent.trim() + '".';
        });
      }
      var t = parseFloat(timeInput.value);
      if (!(t >= 0)) t = 0;
      if (dur && t > dur) t = Math.max(0, dur - 0.1);
      return seekTo(t).then(function () { return grabFrame(mime); }).then(function (blob) {
        if (!blob) throw new Error('frame');
        resultUrl = URL.createObjectURL(blob);
        resultName = base + '-frame' + ext;
        downloadBtn.classList.add('show');
        statusEl.textContent = 'Done — frame at ' + t.toFixed(1) + 's saved as ' + fmtSize(blob.size) + '. Click "' + downloadBtn.textContent.trim() + '".';
      });
    }).catch(function () {
      statusEl.textContent = 'Something went wrong with this video. Please try another file.';
    }).then(function () {
      busy = false;
      convertBtn.disabled = false;
    });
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
