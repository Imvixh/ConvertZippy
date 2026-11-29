/* ConvertZippy — EPUB to MOBI (runs fully in the browser, nothing is uploaded)
   Unzips the EPUB with JSZip, reads chapters in spine order, and writes a
   basic MOBI ebook (PalmDOC + MOBI headers, EXTH title/author, uncompressed
   4096-byte text records) generated entirely in JavaScript. */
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
  var resultName = 'book.mobi';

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

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function bookToHtml(book, fallbackTitle) {
    var parts = ['<html><head></head><body>'];
    parts.push('<h1>' + escapeHtml(book.title || fallbackTitle || 'Untitled') + '</h1>');
    if (book.author) parts.push('<p><i>' + escapeHtml(book.author) + '</i></p>');
    book.chapters.forEach(function (ch, ci) {
      if (ci > 0) parts.push('<mbp:pagebreak/>');
      if (ch.heading) parts.push('<h2>' + escapeHtml(ch.heading) + '</h2>');
      ch.paragraphs.forEach(function (p, pi) {
        if (ch.heading && pi === 0 && p === ch.heading) return;
        parts.push('<p>' + escapeHtml(p) + '</p>');
      });
    });
    parts.push('</body></html>');
    return parts.join('\n');
  }

  // ==MOBI-BUILDER-START==
  /* Minimal MOBI writer: PDB header + record 0 (PalmDOC header, MOBI header,
     EXTH metadata, full name) + uncompressed text records of 4096 bytes. */
  function buildMobi(title, author, contentHtml) {
    function utf8(str) {
      var out = [];
      for (var i = 0; i < str.length; i++) {
        var c = str.charCodeAt(i);
        if (c < 0x80) {
          out.push(c);
        } else if (c < 0x800) {
          out.push(0xC0 | (c >> 6), 0x80 | (c & 0x3F));
        } else if (c >= 0xD800 && c <= 0xDBFF && i + 1 < str.length) {
          var cp = 0x10000 + ((c - 0xD800) << 10) + (str.charCodeAt(++i) - 0xDC00);
          out.push(0xF0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3F),
                   0x80 | ((cp >> 6) & 0x3F), 0x80 | (cp & 0x3F));
        } else {
          out.push(0xE0 | (c >> 12), 0x80 | ((c >> 6) & 0x3F), 0x80 | (c & 0x3F));
        }
      }
      return out;
    }
    function Writer() { this.bytes = []; }
    Writer.prototype.u8 = function (v) { this.bytes.push(v & 0xFF); };
    Writer.prototype.u16 = function (v) { this.bytes.push((v >> 8) & 0xFF, v & 0xFF); };
    Writer.prototype.u32 = function (v) {
      this.bytes.push((v >>> 24) & 0xFF, (v >>> 16) & 0xFF, (v >>> 8) & 0xFF, v & 0xFF);
    };
    Writer.prototype.raw = function (arr) { for (var i = 0; i < arr.length; i++) this.bytes.push(arr[i] & 0xFF); };
    Writer.prototype.str = function (s) { for (var i = 0; i < s.length; i++) this.bytes.push(s.charCodeAt(i) & 0xFF); };
    Writer.prototype.zeros = function (n) { for (var i = 0; i < n; i++) this.bytes.push(0); };

    var REC_SIZE = 4096;
    var textBytes = utf8(contentHtml);
    var textRecords = Math.max(1, Math.ceil(textBytes.length / REC_SIZE));
    var totalRecords = 1 + textRecords;

    /* EXTH block: 100 = author, 503 = updated title */
    var exth = new Writer();
    var records = [];
    if (author) records.push([100, utf8(author)]);
    if (title) records.push([503, utf8(title)]);
    var recBytesLen = 0;
    records.forEach(function (r) { recBytesLen += 8 + r[1].length; });
    var exthLen = 12 + recBytesLen;
    var exthPad = (4 - (exthLen % 4)) % 4;
    exthLen += exthPad;
    exth.str('EXTH');
    exth.u32(exthLen);
    exth.u32(records.length);
    records.forEach(function (r) {
      exth.u32(r[0]);
      exth.u32(8 + r[1].length);
      exth.raw(r[1]);
    });
    exth.zeros(exthPad);

    var fullName = utf8(title || 'Untitled');
    var MOBI_LEN = 232;
    var fullNameOffset = 16 + MOBI_LEN + exthLen;

    /* Record 0 */
    var rec0 = new Writer();
    rec0.u16(1);               /* PalmDOC compression: 1 = none */
    rec0.u16(0);               /* unused */
    rec0.u32(textBytes.length);
    rec0.u16(textRecords);
    rec0.u16(REC_SIZE);
    rec0.u16(0);               /* encryption type: none */
    rec0.u16(0);               /* unknown — PalmDOC header is 16 bytes total */
    rec0.str('MOBI');
    rec0.u32(MOBI_LEN);
    rec0.u32(2);               /* MOBI type: ebook */
    rec0.u32(65001);           /* text encoding: UTF-8 */
    rec0.u32((Date.now() % 0x7FFFFFFF) >>> 0); /* unique ID */
    rec0.u32(6);               /* file version */
    rec0.u32(0xFFFFFFFF);      /* orthographic index */
    rec0.u32(0xFFFFFFFF);      /* inflection index */
    rec0.u32(0xFFFFFFFF);      /* index names */
    rec0.u32(0xFFFFFFFF);      /* index keys */
    for (var xi = 0; xi < 6; xi++) rec0.u32(0xFFFFFFFF); /* extra indexes */
    rec0.u32(totalRecords);    /* first non-book index */
    rec0.u32(fullNameOffset);
    rec0.u32(fullName.length);
    rec0.u32(0x0409);          /* locale: en-US */
    rec0.u32(0);               /* input language */
    rec0.u32(0);               /* output language */
    rec0.u32(6);               /* minimum version */
    rec0.u32(0xFFFFFFFF);      /* first image index (none) */
    rec0.u32(0);               /* huffman record offset */
    rec0.u32(0);               /* huffman record count */
    rec0.u32(0);               /* huffman table offset */
    rec0.u32(0);               /* huffman table length */
    rec0.u32(0x40);            /* EXTH flags: EXTH present */
    rec0.zeros(32);            /* unknown (offsets 116-147) */
    rec0.u16(1);               /* first content record */
    rec0.u16(textRecords);     /* last content record */
    rec0.u32(0);               /* unknown */
    rec0.u32(0xFFFFFFFF);      /* FCIS record (none) */
    rec0.u32(0xFFFFFFFF);      /* FLIS record (none) */
    rec0.zeros(28);            /* unknown (offsets 164-191) */
    rec0.u32(0);               /* first compilation section count */
    rec0.u32(0);               /* number of compilation sections */
    rec0.u32(0);               /* unknown */
    rec0.u32(0);               /* extra data flags */
    rec0.u32(0xFFFFFFFF);      /* INDX record (none) */
    rec0.zeros(20);            /* padding to 232-byte MOBI header */
    rec0.raw(exth.bytes);
    rec0.raw(fullName);

    /* Split text into records */
    var recordData = [rec0.bytes];
    for (var r = 0; r < textRecords; r++) {
      recordData.push(textBytes.slice(r * REC_SIZE, (r + 1) * REC_SIZE));
    }

    /* PDB header */
    var pdb = new Writer();
    var pdbName = (title || 'Untitled').replace(/[^\x20-\x7E]/g, '').slice(0, 31);
    pdb.str(pdbName);
    pdb.zeros(32 - pdbName.length);
    pdb.u16(0);                /* attributes */
    pdb.u16(0);                /* version */
    var now1904 = Math.floor(Date.now() / 1000) + 2082844800;
    pdb.u32(now1904);          /* creation date */
    pdb.u32(now1904);          /* modification date */
    pdb.u32(0);                /* last backup */
    pdb.u32(0);                /* modification number */
    pdb.u32(0);                /* app info ID */
    pdb.u32(0);                /* sort info ID */
    pdb.str('BOOK');
    pdb.str('MOBI');
    pdb.u32(totalRecords);     /* unique ID seed */
    pdb.u32(0);                /* next record list ID */
    pdb.u16(totalRecords);
    var offset = 78 + totalRecords * 8 + 2;
    recordData.forEach(function (data, i) {
      pdb.u32(offset);
      pdb.u8(0);
      pdb.bytes.push((i >> 16) & 0xFF, (i >> 8) & 0xFF, i & 0xFF);
      offset += data.length;
    });
    pdb.u16(0);                /* gap */
    recordData.forEach(function (data) { pdb.raw(data); });
    return new Uint8Array(pdb.bytes);
  }
  // ==MOBI-BUILDER-END==

  convertBtn.addEventListener('click', function () {
    if (!epubFile) {
      statusEl.textContent = 'Please add an EPUB file first.';
      return;
    }
    if (!window.JSZip) {
      statusEl.textContent = 'The converter library could not be loaded. Please check your internet connection and try again.';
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
      statusEl.textContent = 'Building your MOBI…';
      var fallback = epubFile.name.replace(/\.epub$/i, '');
      var html = bookToHtml(book, fallback);
      var bytes = buildMobi(book.title || fallback, book.author, html);
      resultBlob = new Blob([bytes], { type: 'application/x-mobipocket-ebook' });
      resultUrl = URL.createObjectURL(resultBlob);
      resultName = fallback + '.mobi';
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
