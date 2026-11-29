/* ConvertZippy — shared engine for the ffmpeg.wasm tools (Video Compressor,
   Video to GIF, MP4 Converter, MOV to MP4, MP3 Converter, MP4 to MP3,
   Video to MP3). Runs fully in the browser with ffmpeg.wasm — the user's
   file is never uploaded. Each page sets window.CZ_FFMPEG_TOOL with its
   accept rule, output details and the ffmpeg arguments to try.
   Tool area jaan-boojh ke simple hai: file, settings, button, download —
   koi extra explanation nahi (wo guide mein hai). */
(function () {
  var CFG = window.CZ_FFMPEG_TOOL || {};
  var CORE_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/umd';

  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var progressWrap = document.getElementById('progressWrap');
  var progressFill = document.getElementById('progressFill');
  var progressText = document.getElementById('progressText');

  var current = null; // {file}
  var ffmpeg = null;
  var ffmpegLoaded = false;
  var busy = false;
  var resultUrl = null;
  var resultName = null;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function setProgress(pct, text) {
    if (!progressWrap) return;
    progressWrap.hidden = false;
    progressFill.style.width = Math.max(0, Math.min(100, pct)) + '%';
    progressText.textContent = text || '';
  }
  function hideProgress() {
    if (!progressWrap) return;
    progressWrap.hidden = true;
    progressFill.style.width = '0%';
    progressText.textContent = '';
  }

  function renderRow() {
    listEl.innerHTML = '';
    if (!current) { listEl.classList.remove('show'); return; }
    var row = document.createElement('div');
    row.className = 'file-row';
    var icon = document.createElement('div');
    icon.className = 'file-icon';
    icon.textContent = CFG.iconText || 'FILE';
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
      current = null;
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

  function clearResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultUrl = null;
    resultName = null;
    downloadBtn.classList.remove('show');
  }

  function fileOk(f) {
    if (!f) return false;
    if (CFG.acceptKind === 'any') return true;
    if (CFG.acceptKind === 'video') return !f.type || f.type.indexOf('video/') === 0;
    if (CFG.acceptKind === 'audio') return !f.type || f.type.indexOf('audio/') === 0;
    if (CFG.acceptKind === 'media') return !f.type || f.type.indexOf('video/') === 0 || f.type.indexOf('audio/') === 0;
    return true;
  }

  function setFile(f) {
    if (!fileOk(f)) {
      statusEl.textContent = CFG.kindError || 'Please choose a supported file.';
      return;
    }
    current = { file: f };
    clearResult();
    hideProgress();
    statusEl.textContent = f.size > 200 * 1024 * 1024
      ? 'Big file — processing happens on your device, so this can take a while and use a lot of memory.'
      : '';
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

  /* Apne khud ke chhote helpers — pehle @ffmpeg/util ki UMD file CDN se
     load hoti thi, lekin us package mein koi UMD build hai hi nahi (404),
     isliye FFmpegUtil hamesha undefined rehta tha aur har conversion
     "video engine could not be loaded" pe ruk jata tha. Ab koi external
     util dependency nahi hai. */
  function toBlobURL(url, mimeType) {
    return fetch(url).then(function (res) {
      if (!res.ok) throw new Error('core-download-' + res.status);
      return res.arrayBuffer();
    }).then(function (buf) {
      return URL.createObjectURL(new Blob([buf], { type: mimeType }));
    });
  }
  function fetchFile(file) {
    if (typeof file === 'string') {
      return fetch(file).then(function (res) { return res.arrayBuffer(); })
        .then(function (buf) { return new Uint8Array(buf); });
    }
    return file.arrayBuffer().then(function (buf) { return new Uint8Array(buf); });
  }

  function makeFFmpeg() {
    var inst = new window.FFmpegWASM.FFmpeg();
    inst.on('progress', function (e) {
      var pct = Math.round((e.progress || 0) * 100);
      if (pct > 0) setProgress(pct, 'Processing… ' + pct + '%');
    });
    if (window.console) inst.on('log', function (e) { console.log('[ffmpeg]', e.message); });
    return inst;
  }

  var CORE_ESM_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';
  var CLASS_WORKER_URL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/umd/814.ffmpeg.js';

  function loadFFmpeg() {
    if (ffmpegLoaded) return Promise.resolve();
    if (!window.FFmpegWASM) {
      return Promise.reject(new Error('engine-missing'));
    }
    setProgress(5, 'Loading the video engine — this happens only the first time…');
    /* Sahi recipe (v3) — browser kisi dusre origin (CDN) se seedha Web Worker
       NAHI bana sakta, isliye pehle do koshishen atki/kat gayin:
       1) util file 404 thi, 2) blob core ko cross-origin worker utha nahi paya,
       3) bina classWorkerURL ke CDN worker ban hi nahi pata aur load atak jata hai.
       Ab: worker khud blob URL se (same-origin, bundled 814 file), aur core
       ESM version ke seedhe CDN URLs se — module worker usko import() se
       load karta hai, jo cross-origin allowed hai (CORS * milta hai). */
    ffmpeg = makeFFmpeg();
    return toBlobURL(CLASS_WORKER_URL, 'text/javascript').then(function (workerBlobUrl) {
      return ffmpeg.load({
        classWorkerURL: workerBlobUrl,
        coreURL: CORE_ESM_BASE + '/ffmpeg-core.js',
        wasmURL: CORE_ESM_BASE + '/ffmpeg-core.wasm'
      });
    }).catch(function (firstErr) {
      if (window.console) console.warn('[ConvertZippy] blob-worker load failed, trying direct UMD core:', firstErr);
      try { ffmpeg.terminate(); } catch (e) {}
      ffmpeg = makeFFmpeg();
      return ffmpeg.load({
        coreURL: CORE_BASE + '/ffmpeg-core.js',
        wasmURL: CORE_BASE + '/ffmpeg-core.wasm'
      });
    }).then(function () {
      ffmpegLoaded = true;
      setProgress(10, 'Engine ready…');
    }).catch(function (err) {
      if (window.console) console.error('[ConvertZippy] engine load failed:', err);
      throw new Error('engine-missing');
    });
  }

  function readSetting(id) {
    var el = document.getElementById(id);
    return el ? el.value : '';
  }

  convertBtn.addEventListener('click', function () {
    if (busy) return;
    if (!current) {
      statusEl.textContent = CFG.noFileMsg || 'Please add a file first.';
      return;
    }
    busy = true;
    convertBtn.disabled = true;
    clearResult();
    statusEl.textContent = '';

    loadFFmpeg().then(function () {
      var inExt = (current.file.name.match(/\.[^.]+$/) || ['.dat'])[0].toLowerCase();
      var inName = 'input' + inExt;
      var outName = 'output.' + CFG.outputExt;
      return fetchFile(current.file).then(function (data) {
        return ffmpeg.writeFile(inName, data);
      }).then(function () {
        var attempts = CFG.buildAttempts(readSetting).map(function (args) {
          return args.map(function (a) {
            return a === '{IN}' ? inName : (a === '{OUT}' ? outName : a);
          });
        });
        var chain = Promise.reject(new Error('start'));
        attempts.forEach(function (args) {
          chain = chain.catch(function () {
            setProgress(12, 'Processing…');
            return ffmpeg.exec(args).then(function (code) {
              if (code !== 0) throw new Error('exec-' + code);
              return ffmpeg.readFile(outName);
            }).then(function (data) {
              if (!data || !data.length) throw new Error('empty-output');
              return data;
            });
          });
        });
        return chain.then(function (data) {
          return { data: data, inName: inName, outName: outName };
        }, function (err) {
          return ffmpeg.deleteFile(inName).catch(function () {}).then(function () { throw err; });
        });
      });
    }).then(function (res) {
      var blob = new Blob([res.data], { type: CFG.outputMime || 'application/octet-stream' });
      resultUrl = URL.createObjectURL(blob);
      resultName = current.file.name.replace(/\.[^.]+$/, '') + (CFG.outputSuffix || '-converted') + '.' + CFG.outputExt;
      downloadBtn.classList.add('show');
      setProgress(100, 'Done.');
      var msg = 'Done — ' + fmtSize(current.file.size) + ' → ' + fmtSize(blob.size);
      if (blob.size < current.file.size) {
        msg += ' (' + Math.round((1 - blob.size / current.file.size) * 100) + '% smaller)';
      }
      msg += '. Click "' + downloadBtn.textContent.trim() + '".';
      statusEl.textContent = msg;
      return ffmpeg.deleteFile(res.inName).catch(function () {})
        .then(function () { return ffmpeg.deleteFile(res.outName).catch(function () {}); });
    }).catch(function (err) {
      hideProgress();
      statusEl.textContent = (err && err.message === 'engine-missing')
        ? 'The video engine could not be loaded. Please check your internet connection and try again.'
        : 'Something went wrong while processing this file. It may be an unsupported or damaged file — please try another one.';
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
