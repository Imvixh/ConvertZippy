/* ConvertZippy — Archive tools (RAR to ZIP + Archive Converter).
   Runs fully in the browser, nothing is uploaded.
   Archive reading uses libarchive.js (WebAssembly build of libarchive):
   the main module and the wasm binary load from the jsDelivr CDN, while
   the worker script itself is served from this site (js/libarchive/)
   because browsers do not allow a Web Worker to be created from another
   origin; the worker's locateFile is pointed at the CDN wasm-gen folder.
   Re-packing uses JSZip (ZIP output) or a small built-in ustar writer
   (TAR output). Page behaviour is set by window.CZ_ARCHIVE_TOOL:
   { mode: 'to-zip' } or { mode: 'convert' } (format read from #outFormatSel). */
(function () {
  var cfg = window.CZ_ARCHIVE_TOOL || { mode: 'to-zip' };
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var formatSel = document.getElementById('outFormatSel');

  var LIBARCHIVE_MODULE = 'https://cdn.jsdelivr.net/npm/libarchive.js@1.3.0/src/libarchive.js';
  var WORKER_URL = '../js/libarchive/worker-bundle.js';
  var ACCEPT_EXT = ['rar', '7z', 'zip', 'tar', 'tgz', 'gz', 'bz2', 'xz'];

  var currentFile = null;
  var resultBlob = null;
  var resultUrl = null;
  var resultName = null;
  var busy = false;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function setStatus(msg) { statusEl.textContent = msg || ''; }

  function clearResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultBlob = null; resultUrl = null; resultName = null;
    downloadBtn.classList.remove('show');
  }

  function extOf(name) {
    var m = /\.([a-z0-9]+)$/i.exec(name || '');
    return m ? m[1].toLowerCase() : '';
  }

  function baseName(name) {
    return name.replace(/\.(tar\.(gz|bz2|xz)|tgz|rar|7z|zip|tar|gz|bz2|xz)$/i, '');
  }

  function isArchive(name) {
    if (/\.(tar\.(gz|bz2|xz)|tgz)$/i.test(name)) return true;
    return ACCEPT_EXT.indexOf(extOf(name)) !== -1;
  }

  function showFile(file) {
    listEl.innerHTML = '';
    listEl.classList.add('show');
    var row = document.createElement('div');
    row.className = 'file-row';
    var badge = document.createElement('span');
    badge.className = 'file-badge';
    badge.textContent = (extOf(file.name) || 'ARC').toUpperCase().slice(0, 4);
    var info = document.createElement('div');
    var nm = document.createElement('div');
    nm.className = 'file-name';
    nm.textContent = file.name;
    var sz = document.createElement('div');
    sz.className = 'file-size';
    sz.textContent = fmtSize(file.size);
    info.appendChild(nm); info.appendChild(sz);
    var rm = document.createElement('button');
    rm.type = 'button';
    rm.className = 'file-remove';
    rm.textContent = 'Remove';
    rm.addEventListener('click', function () {
      currentFile = null;
      input.value = '';
      listEl.innerHTML = '';
      listEl.classList.remove('show');
      clearResult();
      setStatus('');
    });
    row.appendChild(badge); row.appendChild(info); row.appendChild(rm);
    listEl.appendChild(row);
  }

  function pickFile(file) {
    clearResult();
    if (!file) return;
    if (!isArchive(file.name)) {
      currentFile = null;
      listEl.innerHTML = '';
      listEl.classList.remove('show');
      setStatus('Please choose an archive file (RAR, 7Z, ZIP, TAR…).');
      return;
    }
    currentFile = file;
    showFile(file);
    setStatus('');
  }

  input.addEventListener('change', function () { pickFile(input.files[0]); });
  ['dragenter', 'dragover'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.add('drag'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.remove('drag'); });
  });
  dropBox.addEventListener('drop', function (e) {
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f) pickFile(f);
  });

  function sanitizePath(p) {
    return String(p).replace(/\\/g, '/').split('/').filter(function (s) {
      return s && s !== '.' && s !== '..';
    }).join('/');
  }

  function collectFiles(obj, prefix, out) {
    Object.keys(obj).forEach(function (key) {
      var val = obj[key];
      if (val instanceof File) {
        var p = sanitizePath(prefix + key);
        if (p) out.push({ path: p, file: val });
      } else if (val && typeof val === 'object') {
        collectFiles(val, prefix + key + '/', out);
      }
    });
  }

  function extractAll(file, onProgress) {
    return import(LIBARCHIVE_MODULE).then(function (mod) {
      var Archive = mod.Archive;
      Archive.init({ workerUrl: WORKER_URL });
      return Archive.open(file);
    }).then(function (archive) {
      var encCheck = Promise.resolve(false);
      try { encCheck = archive.hasEncryptedData(); } catch (e) { /* ignore */ }
      return encCheck.then(function (encrypted) {
        if (encrypted) throw new Error('encrypted-archive');
        var count = 0;
        return archive.extractFiles(function () {
          count++;
          if (onProgress) onProgress(count);
        }).then(function (content) {
          var entries = [];
          collectFiles(content, '', entries);
          return entries;
        });
      });
    });
  }

  function packZip(entries) {
    if (!window.JSZip) return Promise.reject(new Error('zip-lib-missing'));
    var zip = new JSZip();
    entries.forEach(function (e) { zip.file(e.path, e.file); });
    return zip.generateAsync(
      { type: 'blob', compression: 'DEFLATE', streamFiles: true },
      function (meta) { setStatus('Building ZIP… ' + Math.round(meta.percent) + '%'); }
    );
  }

  /* ---- minimal ustar (TAR) writer ---- */
  function octal(value, length) {
    var s = Math.floor(value).toString(8);
    while (s.length < length - 1) s = '0' + s;
    return s + '\0';
  }

  function tarHeader(name, size, mtimeSec) {
    var header = new Uint8Array(512);
    var enc = new TextEncoder();
    function put(str, offset, maxLen) {
      var bytes = enc.encode(str);
      for (var i = 0; i < Math.min(bytes.length, maxLen); i++) header[offset + i] = bytes[i];
    }
    var fileName = name, prefix = '';
    if (enc.encode(name).length > 100) {
      var parts = name.split('/');
      while (parts.length > 1 && enc.encode(parts.slice(1).join('/')).length <= 100 &&
             enc.encode(parts.slice(0, -1).join('/')).length <= 155) {
        prefix = parts.slice(0, -1).join('/');
        fileName = parts.slice(1).join('/');
        break;
      }
      if (!prefix) { // last resort: keep the last 100 bytes of the name
        fileName = name.slice(-100);
      }
    }
    put(fileName, 0, 100);
    put(octal(420, 8), 100, 8);              // mode 0644
    put(octal(0, 8), 108, 8);                // uid
    put(octal(0, 8), 116, 8);                // gid
    put(octal(size, 12), 124, 12);           // size
    put(octal(mtimeSec, 12), 136, 12);       // mtime
    for (var i = 148; i < 156; i++) header[i] = 32; // checksum field = spaces while summing
    header[156] = 48;                        // typeflag '0' (regular file)
    put('ustar\0', 257, 6);
    put('00', 263, 2);
    if (prefix) put(prefix, 345, 155);
    var sum = 0;
    for (var j = 0; j < 512; j++) sum += header[j];
    var chk = sum.toString(8);
    while (chk.length < 6) chk = '0' + chk;
    put(chk + '\0 ', 148, 8);
    return header;
  }

  function packTar(entries) {
    var parts = [];
    var chain = Promise.resolve();
    entries.forEach(function (e) {
      chain = chain.then(function () {
        return e.file.arrayBuffer().then(function (buf) {
          var data = new Uint8Array(buf);
          var mtime = e.file.lastModified ? Math.floor(e.file.lastModified / 1000) : Math.floor(Date.now() / 1000);
          parts.push(tarHeader(e.path, data.length, mtime));
          parts.push(data);
          var pad = (512 - (data.length % 512)) % 512;
          if (pad) parts.push(new Uint8Array(pad));
        });
      });
    });
    return chain.then(function () {
      parts.push(new Uint8Array(1024)); // two zero blocks mark the end
      return new Blob(parts, { type: 'application/x-tar' });
    });
  }

  convertBtn.addEventListener('click', function () {
    if (busy) return;
    if (!currentFile) {
      setStatus('Please add an archive file first.');
      return;
    }
    var outFormat = cfg.mode === 'convert' && formatSel ? formatSel.value : 'zip';
    busy = true;
    convertBtn.disabled = true;
    clearResult();
    setStatus('Opening archive… (the archive engine loads the first time)');
    extractAll(currentFile, function (n) {
      setStatus('Extracting files… ' + n + ' done');
    }).then(function (entries) {
      if (!entries.length) throw new Error('empty-archive');
      setStatus('Extracted ' + entries.length + ' file' + (entries.length === 1 ? '' : 's') + '. Building your ' + outFormat.toUpperCase() + '…');
      return outFormat === 'tar' ? packTar(entries) : packZip(entries);
    }).then(function (blob) {
      resultBlob = blob;
      resultName = baseName(currentFile.name) + '.' + outFormat;
      resultUrl = URL.createObjectURL(blob);
      downloadBtn.classList.add('show');
      setStatus('Done — ' + resultName + ' (' + fmtSize(blob.size) + ') is ready.');
    }).catch(function (err) {
      if (window.console) console.error('[ConvertZippy] archive conversion failed:', err);
      var msg = 'Sorry, this archive could not be converted.';
      if (err && err.message === 'encrypted-archive') {
        msg = 'This archive is password-protected. Encrypted archives are not supported — please remove the password and try again.';
      } else if (err && err.message === 'empty-archive') {
        msg = 'No files were found inside this archive.';
      } else if (err && err.message === 'zip-lib-missing') {
        msg = 'The ZIP library could not be loaded. Please check your internet connection and try again.';
      } else {
        msg = 'Sorry, this archive could not be read. It may be corrupt, or use a compression method this tool does not support.';
      }
      setStatus(msg);
    }).then(function () {
      busy = false;
      convertBtn.disabled = false;
    });
  });

  downloadBtn.addEventListener('click', function () {
    if (!resultBlob || !resultUrl) return;
    var a = document.createElement('a');
    a.href = resultUrl;
    a.download = resultName || 'converted.zip';
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
})();
