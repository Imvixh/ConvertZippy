/* ConvertZippy — EPUB to PDF (runs fully in the browser, nothing is uploaded)
   Unzips the EPUB with JSZip, reads chapters in spine order, and lays the
   text out as a clean, readable PDF with jsPDF. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');

  var epubFile = null;
  var resultBlob = null;
  var resultUrl = null;
  var resultName = 'book.pdf';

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
    if (!epubFile) {
      listEl.classList.remove('show');
      return;
    }
    listEl.classList.add('show');
    var row = document.createElement('div');
    row.className = 'file-row';
    var badge = document.createElement('div');
    badge.className = 'file-badge';
    badge.textContent = 'EPUB';
    var info = document.createElement('div');
    var name = document.createElement('div');
    name.className = 'file-name';
    name.textContent = epubFile.name;
    var size = document.createElement('div');
    size.className = 'file-size';
    size.textContent = fmtSize(epubFile.size);
    info.appendChild(name);
    info.appendChild(size);
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'file-remove';
    remove.textContent = 'Remove';
    remove.addEventListener('click', function () {
      epubFile = null;
      clearResult();
      renderRow();
    });
    row.appendChild(badge);
    row.appendChild(info);
    row.appendChild(remove);
    listEl.appendChild(row);
  }

  function setFile(file) {
    if (!/\.epub$/i.test(file.name)) {
      statusEl.textContent = 'Please choose an EPUB file (.epub).';
      return;
    }
    epubFile = file;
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

  function resolvePath(baseDir, href) {
    var parts = (baseDir + href).split('/');
    var out = [];
    parts.forEach(function (p) {
      if (p === '..') out.pop();
      else if (p !== '.' && p !== '') out.push(p);
    });
    return decodeURIComponent(out.join('/'));
  }

  /* Returns { title, author, chapters: [{heading, paragraphs[]}] } */
  function parseEpub(file) {
    return file.arrayBuffer().then(function (buf) {
      return window.JSZip.loadAsync(buf);
    }).then(function (zip) {
      var containerFile = zip.file('META-INF/container.xml');
      if (!containerFile) throw new Error('bad-epub');
      return containerFile.async('string').then(function (containerXml) {
        var cdoc = new DOMParser().parseFromString(containerXml, 'text/xml');
        var rootfile = cdoc.querySelector('rootfile');
        if (!rootfile) throw new Error('bad-epub');
        var opfPath = rootfile.getAttribute('full-path');
        var opfFile = zip.file(opfPath);
        if (!opfFile) throw new Error('bad-epub');
        var baseDir = opfPath.indexOf('/') >= 0
          ? opfPath.slice(0, opfPath.lastIndexOf('/') + 1) : '';
        return opfFile.async('string').then(function (opfXml) {
          var opf = new DOMParser().parseFromString(opfXml, 'text/xml');
          var titleEl = opf.querySelector('metadata > title, metadata title');
          var authorEl = opf.querySelector('metadata > creator, metadata creator');
          var book = {
            title: titleEl ? titleEl.textContent.trim() : '',
            author: authorEl ? authorEl.textContent.trim() : '',
            chapters: []
          };
          var manifest = {};
          opf.querySelectorAll('manifest > item, manifest item').forEach(function (item) {
            manifest[item.getAttribute('id')] = {
              href: item.getAttribute('href'),
              type: item.getAttribute('media-type')
            };
          });
          var spineIds = [];
          opf.querySelectorAll('spine > itemref, spine itemref').forEach(function (ref) {
            spineIds.push(ref.getAttribute('idref'));
          });
          var chain = Promise.resolve();
          spineIds.forEach(function (id) {
            var item = manifest[id];
            if (!item || !/xhtml|html|xml/.test(item.type || '')) return;
            var path = resolvePath(baseDir, item.href.split('#')[0]);
            var entry = zip.file(path);
            if (!entry) return;
            chain = chain.then(function () {
              return entry.async('string').then(function (html) {
                var doc = new DOMParser().parseFromString(html, 'text/html');
                if (!doc.body) return;
                doc.querySelectorAll('script, style').forEach(function (el) { el.remove(); });
                var heading = '';
                var hEl = doc.body.querySelector('h1, h2, h3');
                if (hEl) heading = hEl.textContent.replace(/\s+/g, ' ').trim();
                var paras = [];
                var nodes = doc.body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, blockquote');
                if (nodes.length) {
                  nodes.forEach(function (el) {
                    var t = el.textContent.replace(/\s+/g, ' ').trim();
                    if (t) paras.push(t);
                  });
                } else {
                  doc.body.textContent.split(/\n+/).forEach(function (t) {
                    t = t.replace(/\s+/g, ' ').trim();
                    if (t) paras.push(t);
                  });
                }
                if (paras.length) book.chapters.push({ heading: heading, paragraphs: paras });
              });
            });
          });
          return chain.then(function () { return book; });
        });
      });
    });
  }

  /* jsPDF standard fonts only cover Latin-1; tidy up common punctuation. */
  function clean(s) {
    return s
      .replace(/[‘’]/g, "'").replace(/[“”]/g, '"')
      .replace(/[–—]/g, '-').replace(/…/g, '...')
      .replace(/ /g, ' ')
      .replace(/[^\x09\x0A\x0D\x20-\xFF]/g, '');
  }

  function buildPdf(book, fallbackTitle) {
    var JsPDF = window.jspdf.jsPDF;
    var doc = new JsPDF({ unit: 'pt', format: 'a4' });
    var pageW = doc.internal.pageSize.getWidth();
    var pageH = doc.internal.pageSize.getHeight();
    var margin = 56;
    var width = pageW - margin * 2;
    var y = margin;

    function ensure(space) {
      if (y + space > pageH - margin) { doc.addPage(); y = margin; }
    }
    function writeLines(lines, size, leading) {
      doc.setFontSize(size);
      lines.forEach(function (ln) {
        ensure(leading);
        doc.text(ln, margin, y);
        y += leading;
      });
    }

    doc.setFont('helvetica', 'bold');
    var title = clean(book.title || fallbackTitle || 'Untitled');
    writeLines(doc.splitTextToSize(title, width), 19, 25);
    if (book.author) {
      y += 2;
      doc.setFont('helvetica', 'normal');
      writeLines(doc.splitTextToSize(clean(book.author), width), 12, 17);
    }
    y += 10;

    book.chapters.forEach(function (ch) {
      if (ch.heading) {
        y += 8;
        doc.setFont('helvetica', 'bold');
        writeLines(doc.splitTextToSize(clean(ch.heading), width), 14.5, 20);
        y += 2;
      }
      doc.setFont('helvetica', 'normal');
      ch.paragraphs.forEach(function (p, pi) {
        if (ch.heading && pi === 0 && p === ch.heading) return;
        var lines = doc.splitTextToSize(clean(p), width);
        writeLines(lines, 11.5, 16.5);
        y += 7;
      });
      y += 6;
    });
    return doc.output('blob');
  }

  convertBtn.addEventListener('click', function () {
    if (!epubFile) {
      statusEl.textContent = 'Please add an EPUB file first.';
      return;
    }
    if (!window.JSZip || !window.jspdf) {
      statusEl.textContent = 'The converter libraries could not be loaded. Please check your internet connection and try again.';
      return;
    }
    convertBtn.disabled = true;
    clearResult();
    statusEl.textContent = 'Reading your EPUB…';
    parseEpub(epubFile).then(function (book) {
      if (!book.chapters.length) {
        statusEl.textContent = 'No readable text chapters were found in this EPUB.';
        convertBtn.disabled = false;
        return;
      }
      statusEl.textContent = 'Building your PDF…';
      var fallback = epubFile.name.replace(/\.epub$/i, '');
      resultBlob = buildPdf(book, fallback);
      resultUrl = URL.createObjectURL(resultBlob);
      resultName = fallback + '.pdf';
      downloadBtn.classList.add('show');
      statusEl.textContent = 'Done — ' + book.chapters.length + ' chapters converted (' + fmtSize(resultBlob.size) + ').';
      convertBtn.disabled = false;
    }).catch(function () {
      statusEl.textContent = 'Sorry, this EPUB could not be read. It may be damaged or DRM-protected.';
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
