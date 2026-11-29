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

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
