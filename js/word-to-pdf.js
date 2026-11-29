/* ConvertZippy — Word to PDF (runs fully in the browser, nothing is uploaded)
   Reads the text out of a .docx file with Mammoth and lays it out into a
   clean A4 PDF with jsPDF. Best for letters, resumes and text documents. */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var convertBtn = document.getElementById('convertBtn');
  var downloadBtn = document.getElementById('downloadBtn');
  var statusEl = document.getElementById('toolStatus');
  var sizeSel = document.getElementById('sizeSel');

  var docItem = null, resultUrl = null, resultName = null;

  function fmtSize(bytes) {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
  }
  function clearResult() { if (resultUrl) URL.revokeObjectURL(resultUrl); resultUrl = null; resultName = null; downloadBtn.classList.remove('show'); }

  function renderFile() {
    listEl.innerHTML = '';
    if (!docItem) { listEl.classList.remove('show'); return; }
    var row = document.createElement('div'); row.className = 'file-row';
    var badge = document.createElement('div'); badge.className = 'file-badge'; badge.textContent = 'DOC';
    var info = document.createElement('div');
    var name = document.createElement('div'); name.className = 'file-name'; name.textContent = docItem.file.name;
    var size = document.createElement('div'); size.className = 'file-size'; size.textContent = fmtSize(docItem.file.size);
    info.appendChild(name); info.appendChild(size);
    var rm = document.createElement('button'); rm.type = 'button'; rm.className = 'file-remove'; rm.textContent = 'Remove';
    rm.addEventListener('click', function () { docItem = null; clearResult(); statusEl.textContent = ''; renderFile(); });
    row.appendChild(badge); row.appendChild(info); row.appendChild(rm);
    listEl.appendChild(row); listEl.classList.add('show');
  }

  function setFile(f) {
    if (!f || !/\.docx$/i.test(f.name)) { statusEl.textContent = 'Please choose a .docx Word file. (Old .doc files: open in Word or Google Docs and save as .docx first.)'; return; }
    docItem = { file: f }; clearResult(); statusEl.textContent = ''; renderFile();
  }
  input.addEventListener('change', function () { if (input.files && input.files[0]) setFile(input.files[0]); input.value = ''; });
  ['dragenter', 'dragover'].forEach(function (ev) { dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.add('drag'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { dropBox.addEventListener(ev, function (e) { e.preventDefault(); dropBox.classList.remove('drag'); }); });
  dropBox.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); });

  convertBtn.addEventListener('click', function () {
    if (!docItem) { statusEl.textContent = 'Please add a Word (.docx) file first.'; return; }
    if (!window.mammoth || !window.jspdf) { statusEl.textContent = 'The converter libraries could not be loaded. Please check your internet connection and try again.'; return; }
    convertBtn.disabled = true; clearResult(); statusEl.textContent = 'Working…';
    docItem.file.arrayBuffer().then(function (buf) {
      return window.mammoth.extractRawText({ arrayBuffer: buf });
    }).then(function (res) {
      var text = (res.value || '').replace(/\r\n/g, '\n');
      if (!text.trim()) throw new Error('empty');
      var fontSize = parseInt(sizeSel.value, 10);
      var JsPDF = window.jspdf.jsPDF;
      var doc = new JsPDF({ unit: 'pt', format: 'a4' });
      doc.setFont('helvetica', 'normal'); doc.setFontSize(fontSize);
      var margin = 56, pageW = 595.28, pageH = 841.89, maxW = pageW - margin * 2;
      var lineH = fontSize * 1.45, y = margin + fontSize;
      text.split('\n').forEach(function (para) {
        var lines = para.trim() === '' ? [''] : doc.splitTextToSize(para, maxW);
        lines.forEach(function (line) {
          if (y > pageH - margin) { doc.addPage(); y = margin + fontSize; }
          doc.text(line, margin, y); y += lineH;
        });
      });
      var blob = doc.output('blob');
      convertBtn.disabled = false;
      resultUrl = URL.createObjectURL(blob);
      resultName = docItem.file.name.replace(/\.docx$/i, '') + '.pdf';
      downloadBtn.classList.add('show');
      statusEl.textContent = 'Done — your PDF is ready (' + fmtSize(blob.size) + '). Click "Download PDF".';
    }).catch(function () {
      convertBtn.disabled = false;
      statusEl.textContent = 'That file could not be converted. Make sure it is a real .docx file with text in it.';
    });
  });

  downloadBtn.addEventListener('click', function () {
    if (!resultUrl) return;
    var a = document.createElement('a'); a.href = resultUrl; a.download = resultName;
    document.body.appendChild(a); a.click(); a.remove();
  });
})();
