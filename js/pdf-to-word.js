/* ConvertZippy — PDF to Word (runs fully in the browser, nothing is uploaded)
   Extracts the text of each PDF page with pdf.js and builds a real .docx
   (OOXML) file with JSZip — paragraphs plus a page break between pages.
   This is a text-based conversion: complex layouts and images are not kept. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');

  var pdfFile = null;
  var resultBlob = null;
  var resultUrl = null;
  var resultName = 'document.docx';

  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
  }

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }

  function clearResult() {
    if (resultUrl) URL.revokeObjectURL(resultUrl);
    resultBlob = null;
    resultUrl = null;
    downloadBtn.classList.remove('show');
  }

  function renderRow() {
    listEl.innerHTML = '';
    if (!pdfFile) {
      listEl.classList.remove('show');
      return;
    }
    listEl.classList.add('show');
    var row = document.createElement('div');
    row.className = 'file-row';
    var badge = document.createElement('div');
    badge.className = 'file-badge';
    badge.textContent = 'PDF';
    var info = document.createElement('div');
    var name = document.createElement('div');
    name.className = 'file-name';
    name.textContent = pdfFile.name;
    var size = document.createElement('div');
    size.className = 'file-size';
    size.textContent = fmtSize(pdfFile.size);
    info.appendChild(name);
    info.appendChild(size);
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'file-remove';
    remove.textContent = 'Remove';
    remove.addEventListener('click', function () {
      pdfFile = null;
      clearResult();
      renderRow();
    });
    row.appendChild(badge);
    row.appendChild(info);
    row.appendChild(remove);
    listEl.appendChild(row);
  }

  function setFile(file) {
    if (!(/\.pdf$/i.test(file.name) || file.type === 'application/pdf')) {
      statusEl.textContent = 'Please choose a PDF file.';
      return;
    }
    pdfFile = file;
    clearResult();
    renderRow();
  }

  input.addEventListener('change', function () {
    if (input.files && input.files.length) setFile(input.files[0]);
    input.value = '';
  });

  ['dragenter', 'dragover'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.add('drag'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.remove('drag'); });
  });
  dropBox.addEventListener('drop', function (e) {
    if (e.dataTransfer && e.dataTransfer.files.length) setFile(e.dataTransfer.files[0]);
  });

  /* Group a page's text items into lines, then lines into paragraphs. */
  function pageToParagraphs(items) {
    var lines = [];
    var cur = null;
    items.forEach(function (it) {
      if (!it.str) return;
      var x = it.transform[4];
      var y = it.transform[5];
      var h = Math.abs(it.transform[3]) || Math.abs(it.height) || 10;
      if (!cur || Math.abs(cur.y - y) > Math.max(2, h * 0.5)) {
        cur = { y: y, h: h, parts: [] };
        lines.push(cur);
      }
      cur.parts.push({ x: x, str: it.str });
    });
    lines.forEach(function (ln) {
      ln.parts.sort(function (a, b) { return a.x - b.x; });
      ln.text = ln.parts.map(function (p) { return p.str; }).join(' ')
        .replace(/\s+/g, ' ').trim();
    });
    lines = lines.filter(function (ln) { return ln.text; });

    var paras = [];
    var curPara = null;
    var prev = null;
    lines.forEach(function (ln) {
      if (!prev) {
        curPara = ln.text;
      } else {
        var gap = prev.y - ln.y; /* PDF y grows upwards, pages read top-down */
        if (gap > prev.h * 1.9) {
          paras.push(curPara);
          curPara = ln.text;
        } else {
          curPara += ' ' + ln.text;
        }
      }
      prev = ln;
    });
    if (curPara) paras.push(curPara);
    return paras;
  }

  function xmlEscape(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
  }

  function buildDocx(pages) {
    var body = '';
    pages.forEach(function (paras, pi) {
      if (pi > 0) {
        body += '<w:p><w:r><w:br w:type="page"/></w:r></w:p>';
      }
      paras.forEach(function (text) {
        body += '<w:p><w:r><w:t xml:space="preserve">' + xmlEscape(text) + '</w:t></w:r></w:p>';
      });
      if (!paras.length) {
        body += '<w:p><w:r><w:t></w:t></w:r></w:p>';
      }
    });
    var documentXml =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main">' +
      '<w:body>' + body +
      '<w:sectPr><w:pgSz w:w="12240" w:h="15840"/>' +
      '<w:pgMar w:top="1440" w:right="1440" w:bottom="1440" w:left="1440" w:header="720" w:footer="720" w:gutter="0"/>' +
      '</w:sectPr></w:body></w:document>';
    var contentTypes =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/>' +
      '</Types>';
    var rels =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>' +
      '</Relationships>';
    var docRels =
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '</Relationships>';

    var zip = new window.JSZip();
    zip.file('[Content_Types].xml', contentTypes);
    zip.folder('_rels').file('.rels', rels);
    var word = zip.folder('word');
    word.file('document.xml', documentXml);
    word.folder('_rels').file('document.xml.rels', docRels);
    return zip.generateAsync({
      type: 'blob',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    });
  }

  convertBtn.addEventListener('click', function () {
    if (!pdfFile) {
      statusEl.textContent = 'Please add a PDF file first.';
      return;
    }
    if (!window.pdfjsLib || !window.JSZip) {
      statusEl.textContent = 'The converter libraries could not be loaded. Please check your internet connection and try again.';
      return;
    }
    convertBtn.disabled = true;
    clearResult();
    statusEl.textContent = 'Reading your PDF…';

    pdfFile.arrayBuffer().then(function (buf) {
      return window.pdfjsLib.getDocument({ data: buf }).promise;
    }).then(function (doc) {
      var pages = [];
      var chain = Promise.resolve();
      for (var p = 1; p <= doc.numPages; p++) {
        (function (pageNum) {
          chain = chain.then(function () {
            statusEl.textContent = 'Converting page ' + pageNum + ' of ' + doc.numPages + '…';
            return doc.getPage(pageNum).then(function (page) {
              return page.getTextContent();
            }).then(function (tc) {
              pages.push(pageToParagraphs(tc.items));
            });
          });
        })(p);
      }
      return chain.then(function () { return pages; });
    }).then(function (pages) {
      var totalText = pages.reduce(function (n, paras) {
        return n + paras.join(' ').length;
      }, 0);
      if (!totalText) {
        statusEl.textContent = 'No readable text was found in this PDF. It may be a scanned image — those need OCR, which this tool does not do.';
        convertBtn.disabled = false;
        return;
      }
      return buildDocx(pages).then(function (blob) {
        resultBlob = blob;
        resultUrl = URL.createObjectURL(blob);
        resultName = pdfFile.name.replace(/\.pdf$/i, '') + '.docx';
        downloadBtn.classList.add('show');
        statusEl.textContent = 'Done — your Word file is ready (' + fmtSize(blob.size) + ').';
        convertBtn.disabled = false;
      });
    }).catch(function () {
      statusEl.textContent = 'Sorry, this PDF could not be converted. It may be damaged or password-protected.';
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
