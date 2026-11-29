/* ConvertZippy — Image to PDF (runs fully in the browser, nothing is uploaded) */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var addMoreWrap = document.getElementById('addMoreWrap');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var files = []; // {file, url}
  var pdfDoc = null;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function renderList() {
    listEl.innerHTML = '';
    files.forEach(function (item, idx) {
      var row = document.createElement('div');
      row.className = 'file-row';
      var img = document.createElement('img');
      img.src = item.url;
      img.alt = '';
      var info = document.createElement('div');
      var name = document.createElement('div');
      name.className = 'file-name';
      name.textContent = item.file.name;
      var size = document.createElement('div');
      size.className = 'file-size';
      size.textContent = fmtSize(item.file.size) + ' — page ' + (idx + 1);
      info.appendChild(name);
      info.appendChild(size);
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'file-remove';
      rm.textContent = 'Remove';
      rm.addEventListener('click', function () {
        URL.revokeObjectURL(item.url);
        files.splice(idx, 1);
        pdfDoc = null;
        downloadBtn.classList.remove('show');
        statusEl.textContent = '';
        renderList();
      });
      row.appendChild(img);
      row.appendChild(info);
      row.appendChild(rm);
      listEl.appendChild(row);
    });
    listEl.classList.toggle('show', files.length > 0);
    addMoreWrap.style.display = files.length > 0 ? 'block' : 'none';
  }

  function addFiles(fileList) {
    var added = 0;
    Array.prototype.forEach.call(fileList, function (f) {
      if (f.type && f.type.indexOf('image/') === 0) {
        files.push({ file: f, url: URL.createObjectURL(f) });
        added++;
      }
    });
    if (added > 0) {
      pdfDoc = null;
      downloadBtn.classList.remove('show');
      statusEl.textContent = added + (added === 1 ? ' image' : ' images') + ' added. Total: ' + files.length + '.';
    } else if (fileList.length > 0) {
      statusEl.textContent = 'Please choose image files (JPG, PNG, WebP...).';
    }
    renderList();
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

  function loadImage(url) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      img.onload = function () { resolve(img); };
      img.onerror = reject;
      img.src = url;
    });
  }

  function toJpegDataUrl(img) {
    var canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.92);
  }

  convertBtn.addEventListener('click', function () {
    if (files.length === 0) {
      statusEl.textContent = 'Please add at least one image first.';
      return;
    }
    if (!window.jspdf || !window.jspdf.jsPDF) {
      statusEl.textContent = 'PDF library is still loading — please try again in a few seconds.';
      return;
    }
    convertBtn.disabled = true;
    downloadBtn.classList.remove('show');
    statusEl.textContent = 'Converting...';

    var pageSize = document.getElementById('pageSize').value;
    var orientationSel = document.getElementById('orientation').value;
    var marginSel = document.getElementById('margin').value;
    var marginMM = marginSel === 'none' ? 0 : (marginSel === 'small' ? 10 : 20);

    var JsPDF = window.jspdf.jsPDF;
    var doc = null;

    var chain = Promise.resolve();
    files.forEach(function (item, idx) {
      chain = chain.then(function () {
        statusEl.textContent = 'Converting image ' + (idx + 1) + ' of ' + files.length + '...';
        return loadImage(item.url).then(function (img) {
          var iw = img.naturalWidth;
          var ih = img.naturalHeight;
          var pageW, pageH, orient;
          if (pageSize === 'fit') {
            pageW = iw * 25.4 / 96;
            pageH = ih * 25.4 / 96;
            orient = pageW > pageH ? 'landscape' : 'portrait';
          } else {
            var dims = pageSize === 'letter' ? [215.9, 279.4] : [210, 297];
            orient = orientationSel;
            if (orient === 'auto') orient = iw > ih ? 'landscape' : 'portrait';
            pageW = orient === 'landscape' ? dims[1] : dims[0];
            pageH = orient === 'landscape' ? dims[0] : dims[1];
          }
          if (!doc) {
            doc = new JsPDF({ unit: 'mm', format: [pageW, pageH], orientation: orient });
          } else {
            doc.addPage([pageW, pageH], orient);
          }
          var boxW = pageW - marginMM * 2;
          var boxH = pageH - marginMM * 2;
          var scale = Math.min(boxW / iw, boxH / ih);
          var w = iw * scale;
          var h = ih * scale;
          var x = marginMM + (boxW - w) / 2;
          var y = marginMM + (boxH - h) / 2;
          doc.addImage(toJpegDataUrl(img), 'JPEG', x, y, w, h);
        });
      });
    });

    chain.then(function () {
      pdfDoc = doc;
      convertBtn.disabled = false;
      downloadBtn.classList.add('show');
      statusEl.textContent = 'Done — your PDF is ready. Click "Download PDF".';
    }).catch(function () {
      convertBtn.disabled = false;
      statusEl.textContent = 'Something went wrong with one of the images. Please try again.';
    });
  });

  downloadBtn.addEventListener('click', function () {
    if (pdfDoc) pdfDoc.save(window.CZ_PDF_NAME || 'convertzippy-image-to-pdf.pdf');
  });
})();
