/* ConvertZippy — Document Converter (runs fully in the browser, nothing is uploaded)
   Converts between TXT, Markdown and HTML. Input: a file or pasted text. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var textInput = document.getElementById('textInput');
  var inFormatSel = document.getElementById('inFormat');
  var outFormatSel = document.getElementById('outFormat');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');

  var docFile = null;
  var resultBlob = null;
  var resultUrl = null;
  var resultName = 'document.txt';

  var MIME = { txt: 'text/plain', md: 'text/markdown', html: 'text/html' };
  var EXT = { txt: '.txt', md: '.md', html: '.html' };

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
    if (!docFile) {
      listEl.classList.remove('show');
      return;
    }
    listEl.classList.add('show');
    var row = document.createElement('div');
    row.className = 'file-row';
    var badge = document.createElement('div');
    badge.className = 'file-badge';
    badge.textContent = (docFile.name.split('.').pop() || 'TXT').toUpperCase().slice(0, 4);
    var info = document.createElement('div');
    var name = document.createElement('div');
    name.className = 'file-name';
    name.textContent = docFile.name;
    var size = document.createElement('div');
    size.className = 'file-size';
    size.textContent = fmtSize(docFile.size);
    info.appendChild(name);
    info.appendChild(size);
    var remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'file-remove';
    remove.textContent = 'Remove';
    remove.addEventListener('click', function () {
      docFile = null;
      clearResult();
      renderRow();
    });
    row.appendChild(badge);
    row.appendChild(info);
    row.appendChild(remove);
    listEl.appendChild(row);
  }

  function setFile(file) {
    if (!/\.(txt|md|markdown|html?)$/i.test(file.name) &&
        file.type.indexOf('text') !== 0) {
      statusEl.textContent = 'Please choose a .txt, .md or .html file.';
      return;
    }
    docFile = file;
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

  function detectFormat(text) {
    if (docFile) {
      if (/\.md$|\.markdown$/i.test(docFile.name)) return 'md';
      if (/\.html?$/i.test(docFile.name)) return 'html';
      if (/\.txt$/i.test(docFile.name)) return 'txt';
    }
    if (/^\s*<(!doctype|html|head|body|div|p|h[1-6]|ul|table)[\s>]/i.test(text)) return 'html';
    if (/^#{1,6}\s|^\s*[-*]\s|\*\*[^*]+\*\*|^\s*```/m.test(text)) return 'md';
    return 'txt';
  }

  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ---------- Markdown -> HTML ---------- */
  function mdInline(s) {
    s = escapeHtml(s);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, '<img src="$2" alt="$1">');
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>');
    s = s.replace(/(^|[^_])_([^_\n]+)_/g, '$1<em>$2</em>');
    return s;
  }

  function mdToHtmlBody(md) {
    var lines = md.replace(/\r\n?/g, '\n').split('\n');
    var out = [];
    var inCode = false, codeBuf = [];
    var inList = false, listType = 'ul';
    function closeList() { if (inList) { out.push('</' + listType + '>'); inList = false; } }
    lines.forEach(function (line) {
      if (/^\s*```/.test(line)) {
        if (inCode) { out.push('<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>'); codeBuf = []; inCode = false; }
        else { closeList(); inCode = true; }
        return;
      }
      if (inCode) { codeBuf.push(line); return; }
      var h = line.match(/^(#{1,6})\s+(.*)$/);
      if (h) { closeList(); out.push('<h' + h[1].length + '>' + mdInline(h[2]) + '</h' + h[1].length + '>'); return; }
      if (/^\s*(-{3,}|\*{3,}|_{3,})\s*$/.test(line)) { closeList(); out.push('<hr>'); return; }
      var q = line.match(/^\s*>\s?(.*)$/);
      if (q) { closeList(); out.push('<blockquote>' + mdInline(q[1]) + '</blockquote>'); return; }
      var ul = line.match(/^\s*[-*+]\s+(.*)$/);
      var ol = line.match(/^\s*\d+[.)]\s+(.*)$/);
      if (ul || ol) {
        var type = ul ? 'ul' : 'ol';
        if (!inList || listType !== type) { closeList(); out.push('<' + type + '>'); inList = true; listType = type; }
        out.push('<li>' + mdInline((ul || ol)[1]) + '</li>');
        return;
      }
      closeList();
      if (!line.trim()) return;
      out.push('<p>' + mdInline(line) + '</p>');
    });
    if (inCode) out.push('<pre><code>' + escapeHtml(codeBuf.join('\n')) + '</code></pre>');
    closeList();
    return out.join('\n');
  }

  function wrapHtmlDoc(title, bodyHtml) {
    return '<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<title>' +
      escapeHtml(title) + '</title>\n</head>\n<body>\n' + bodyHtml + '\n</body>\n</html>';
  }

  /* ---------- TXT -> HTML ---------- */
  function txtToHtml(text, title) {
    var paras = text.replace(/\r\n?/g, '\n').split(/\n{2,}/)
      .map(function (p) { return p.trim(); })
      .filter(function (p) { return p; })
      .map(function (p) {
        return '<p>' + escapeHtml(p).replace(/\n/g, '<br>') + '</p>';
      });
    return wrapHtmlDoc(title, paras.join('\n'));
  }

  /* ---------- HTML -> TXT / MD ---------- */
  function htmlToBlocks(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var root = doc.body;
    if (!root) return '';
    root.querySelectorAll('script, style, noscript').forEach(function (el) { el.remove(); });
    root.querySelectorAll('br').forEach(function (el) {
      el.replaceWith(doc.createTextNode('\n'));
    });
    var blocks = 'p, div, h1, h2, h3, h4, h5, h6, li, blockquote, pre, tr, section, article, header, footer';
    root.querySelectorAll(blocks).forEach(function (el) {
      el.appendChild(doc.createTextNode('\n\n'));
    });
    return (root.textContent || '').replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
  }

  function htmlNodeToMd(node) {
    var out = '';
    node.childNodes.forEach(function (child) {
      if (child.nodeType === 3) { out += child.textContent; return; }
      if (child.nodeType !== 1) return;
      var tag = child.tagName.toLowerCase();
      var inner = htmlNodeToMd(child);
      if (/^h[1-6]$/.test(tag)) {
        out += '\n\n' + '#'.repeat(parseInt(tag[1], 10)) + ' ' + inner.trim() + '\n\n';
      } else if (tag === 'p' || tag === 'div' || tag === 'section' || tag === 'article') {
        out += '\n\n' + inner.trim() + '\n\n';
      } else if (tag === 'strong' || tag === 'b') {
        out += '**' + inner + '**';
      } else if (tag === 'em' || tag === 'i') {
        out += '*' + inner + '*';
      } else if (tag === 'code') {
        out += '`' + child.textContent + '`';
      } else if (tag === 'pre') {
        out += '\n\n```\n' + child.textContent.replace(/\n$/, '') + '\n```\n\n';
      } else if (tag === 'a') {
        var href = child.getAttribute('href') || '';
        out += href ? '[' + inner + '](' + href + ')' : inner;
      } else if (tag === 'img') {
        out += '![' + (child.getAttribute('alt') || '') + '](' + (child.getAttribute('src') || '') + ')';
      } else if (tag === 'li') {
        out += '\n- ' + inner.trim();
      } else if (tag === 'ul' || tag === 'ol') {
        out += inner + '\n';
      } else if (tag === 'blockquote') {
        out += '\n\n> ' + inner.trim().replace(/\n/g, '\n> ') + '\n\n';
      } else if (tag === 'br') {
        out += '\n';
      } else if (tag === 'hr') {
        out += '\n\n---\n\n';
      } else if (tag === 'script' || tag === 'style') {
        /* skip */
      } else {
        out += inner;
      }
    });
    return out;
  }

  function htmlToMd(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    if (!doc.body) return '';
    doc.querySelectorAll('script, style, noscript').forEach(function (el) { el.remove(); });
    return htmlNodeToMd(doc.body).replace(/\n{3,}/g, '\n\n').trim() + '\n';
  }

  /* ---------- MD -> TXT ---------- */
  function mdToTxt(md) {
    var text = md.replace(/\r\n?/g, '\n');
    text = text.replace(/```[a-z]*\n?/gi, '');
    text = text.replace(/!\[([^\]]*)\]\([^)]*\)/g, '$1');
    text = text.replace(/\[([^\]]+)\]\(([^)]*)\)/g, '$1 ($2)');
    text = text.replace(/^#{1,6}\s+/gm, '');
    text = text.replace(/^\s*>\s?/gm, '');
    text = text.replace(/\*\*([^*]+)\*\*/g, '$1');
    text = text.replace(/__([^_]+)__/g, '$1');
    text = text.replace(/\*([^*\n]+)\*/g, '$1');
    text = text.replace(/`([^`]+)`/g, '$1');
    return text.trim() + '\n';
  }

  function convert(text, from, to, title) {
    if (from === to) return text;
    if (from === 'txt' && to === 'html') return txtToHtml(text, title);
    if (from === 'txt' && to === 'md') return text.replace(/\r\n?/g, '\n').trim() + '\n';
    if (from === 'md' && to === 'html') return wrapHtmlDoc(title, mdToHtmlBody(text));
    if (from === 'md' && to === 'txt') return mdToTxt(text);
    if (from === 'html' && to === 'txt') return htmlToBlocks(text) + '\n';
    if (from === 'html' && to === 'md') return htmlToMd(text);
    return text;
  }

  convertBtn.addEventListener('click', function () {
    var outFmt = outFormatSel.value;
    function run(text) {
      if (!text || !text.trim()) {
        statusEl.textContent = 'Please add a file or paste some text first.';
        return;
      }
      var from = inFormatSel.value === 'auto' ? detectFormat(text) : inFormatSel.value;
      var title = docFile ? docFile.name.replace(/\.[^.]+$/, '') : 'Document';
      var output;
      try {
        output = convert(text, from, outFmt, title);
      } catch (err) {
        statusEl.textContent = 'Sorry, this document could not be converted.';
        return;
      }
      resultBlob = new Blob([output], { type: MIME[outFmt] + ';charset=utf-8' });
      resultUrl = URL.createObjectURL(resultBlob);
      resultName = title + EXT[outFmt];
      downloadBtn.classList.add('show');
      statusEl.textContent = 'Done — converted from ' + from.toUpperCase() + ' to ' +
        outFmt.toUpperCase() + ' (' + fmtSize(resultBlob.size) + ').';
    }
    clearResult();
    if (docFile) {
      docFile.text().then(run).catch(function () {
        statusEl.textContent = 'Sorry, this file could not be read.';
      });
    } else {
      run(textInput.value);
    }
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
