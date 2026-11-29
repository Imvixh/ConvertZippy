// ConvertZippy — small helpers: mobile menu, nav panels on tap, homepage file box, year.
(function () {
  var toggle = document.getElementById('menuToggle');
  var nav = document.getElementById('mainNav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    // On touch screens the hover menu does not work, so tap toggles the panel.
    nav.querySelectorAll('.nav-item .nav-label').forEach(function (label) {
      label.addEventListener('click', function () {
        if (window.innerWidth <= 720) {
          label.parentElement.classList.toggle('open');
        }
      });
    });
  }

  // Homepage drop box: show the chosen file name and point the user to the tools.
  var box = document.getElementById('dropBox');
  var input = document.getElementById('homeFileInput');
  var note = document.getElementById('dropNote');
  function showFile(file) {
    if (file && note) {
      note.textContent = 'You picked "' + file.name + '". Now choose the tool you need from the list below — your file is never uploaded.';
    }
  }
  if (box && input) {
    input.addEventListener('change', function () { showFile(input.files[0]); });
    ['dragover', 'dragenter'].forEach(function (ev) {
      box.addEventListener(ev, function (e) { e.preventDefault(); box.classList.add('drag'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      box.addEventListener(ev, function (e) { e.preventDefault(); box.classList.remove('drag'); });
    });
    box.addEventListener('drop', function (e) {
      var files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length) showFile(files[0]);
    });
  }


  // FAQ accordion on tool pages only: answers stay closed until the question is tapped.
  if (window.location.pathname.indexOf('/tools/') !== -1) {
    document.querySelectorAll('.faq').forEach(function (faq) {
      faq.classList.add('faq-acc');
      faq.querySelectorAll('.faq-item').forEach(function (item) {
        var q = item.querySelector('h3');
        if (!q) return;
        q.addEventListener('click', function () {
          var wasOpen = item.classList.contains('open');
          faq.querySelectorAll('.faq-item.open').forEach(function (o) { o.classList.remove('open'); });
          if (!wasOpen) item.classList.add('open');
        });
      });
    });
  }

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
