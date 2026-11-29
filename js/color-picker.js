/* ConvertZippy — Color Picker (runs fully in the browser, nothing is uploaded)
   Photo pe click karke kisi bhi pixel ka color lo, ya neeche color box se
   khud color chuno. HEX / RGB / HSL teeno format + copy button. Uploaded
   photo se 5-color palette bhi auto banta hai (canvas pixel sampling). */
(function () {
  var input = document.getElementById('toolFileInput');
  var dropBox = document.getElementById('toolDropBox');
  var listEl = document.getElementById('fileList');
  var statusEl = document.getElementById('toolStatus');
  var previewEmpty = document.getElementById('previewEmpty');
  var canvas = document.getElementById('pickerCanvas');
  var ctx = canvas.getContext('2d', { willReadFrequently: true });
  var manualColor = document.getElementById('manualColor');
  var swatch = document.getElementById('pickedSwatch');
  var hexText = document.getElementById('hexValue');
  var rgbText = document.getElementById('rgbValue');
  var hslText = document.getElementById('hslValue');
  var paletteWrap = document.getElementById('paletteWrap');
  var paletteRow = document.getElementById('paletteRow');

  var current = null; // {name, url, img}

  function toHex(r, g, b) {
    function h(v) { return ('0' + v.toString(16)).slice(-2); }
    return ('#' + h(r) + h(g) + h(b)).toUpperCase();
  }

  function rgbToHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    var max = Math.max(r, g, b), min = Math.min(r, g, b);
    var l = (max + min) / 2, h = 0, s = 0;
    if (max !== min) {
      var d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h *= 60;
    }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }

  function copyText(text, btn) {
    function done() {
      if (!btn) return;
      var old = btn.textContent;
      btn.textContent = 'Copied';
      setTimeout(function () { btn.textContent = old; }, 1200);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallback(); });
    } else { fallback(); }
    function fallback() {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); done(); } catch (e) {}
      ta.remove();
    }
  }

  function setColor(r, g, b) {
    var hex = toHex(r, g, b);
    var hsl = rgbToHsl(r, g, b);
    swatch.style.background = hex;
    hexText.textContent = hex;
    rgbText.textContent = 'rgb(' + r + ', ' + g + ', ' + b + ')';
    hslText.textContent = 'hsl(' + hsl[0] + ', ' + hsl[1] + '%, ' + hsl[2] + '%)';
    manualColor.value = hex.toLowerCase();
  }

  /* Palette: pixels ko 32-step buckets mein daal ke sabse zyada aane wale
     5 rang — simple quantization, koi library nahi. */
  function buildPalette() {
    paletteRow.innerHTML = '';
    paletteWrap.hidden = true;
    if (!current) return;
    try {
      var w = canvas.width, h = canvas.height;
      var data = ctx.getImageData(0, 0, w, h).data;
      var step = Math.max(1, Math.floor(Math.min(w, h) / 90));
      var buckets = {};
      for (var y = 0; y < h; y += step) {
        for (var x = 0; x < w; x += step) {
          var i = (y * w + x) * 4;
          if (data[i + 3] < 200) continue;
          var r = Math.round(data[i] / 32) * 32;
          var g = Math.round(data[i + 1] / 32) * 32;
          var b = Math.round(data[i + 2] / 32) * 32;
          var key = r + ',' + g + ',' + b;
          if (!buckets[key]) buckets[key] = { r: 0, g: 0, b: 0, n: 0 };
          buckets[key].r += data[i];
          buckets[key].g += data[i + 1];
          buckets[key].b += data[i + 2];
          buckets[key].n++;
        }
      }
      var list = Object.keys(buckets).map(function (k) { return buckets[k]; })
        .sort(function (a, b2) { return b2.n - a.n; })
        .slice(0, 5);
      if (!list.length) return;
      list.forEach(function (bk) {
        var hex = toHex(Math.round(bk.r / bk.n), Math.round(bk.g / bk.n), Math.round(bk.b / bk.n));
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'palette-swatch';
        btn.title = 'Copy ' + hex;
        var colorSpan = document.createElement('span');
        colorSpan.className = 'ps-color';
        colorSpan.style.background = hex;
        var hexSpan = document.createElement('span');
        hexSpan.className = 'ps-hex';
        hexSpan.textContent = hex;
        btn.appendChild(colorSpan);
        btn.appendChild(hexSpan);
        btn.addEventListener('click', function () {
          var parts = /^#(..)(..)(..)$/.exec(hex);
          setColor(parseInt(parts[1], 16), parseInt(parts[2], 16), parseInt(parts[3], 16));
          copyText(hex, null);
          statusEl.textContent = hex + ' copied to clipboard.';
        });
        paletteRow.appendChild(btn);
      });
      paletteWrap.hidden = false;
    } catch (e) {
      paletteWrap.hidden = true;
    }
  }

  function showImage(file) {
    var url = URL.createObjectURL(file);
    var img = new Image();
    img.onload = function () {
      if (current) URL.revokeObjectURL(current.url);
      current = { name: file.name, url: url, img: img };
      var maxW = 900;
      var scale = Math.min(1, maxW / img.naturalWidth);
      canvas.width = Math.round(img.naturalWidth * scale);
      canvas.height = Math.round(img.naturalHeight * scale);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      canvas.hidden = false;
      previewEmpty.hidden = true;
      listEl.innerHTML = '';
      listEl.classList.add('show');
      var rowEl = document.createElement('div');
      rowEl.className = 'file-row';
      var thumb = document.createElement('img');
      thumb.src = url;
      thumb.alt = '';
      var name = document.createElement('span');
      name.className = 'file-name';
      name.textContent = file.name;
      var rm = document.createElement('button');
      rm.type = 'button';
      rm.className = 'file-remove';
      rm.textContent = 'Remove';
      rm.addEventListener('click', clearImage);
      rowEl.appendChild(thumb);
      rowEl.appendChild(name);
      rowEl.appendChild(rm);
      listEl.appendChild(rowEl);
      statusEl.textContent = 'Click anywhere on the photo to pick a color.';
      buildPalette();
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      statusEl.textContent = 'That file could not be read as an image.';
    };
    img.src = url;
  }

  function clearImage() {
    if (current) URL.revokeObjectURL(current.url);
    current = null;
    canvas.hidden = true;
    previewEmpty.hidden = false;
    listEl.innerHTML = '';
    listEl.classList.remove('show');
    paletteRow.innerHTML = '';
    paletteWrap.hidden = true;
    statusEl.textContent = '';
  }

  canvas.addEventListener('click', function (e) {
    if (!current) return;
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    var x = Math.floor((e.clientX - rect.left) * canvas.width / rect.width);
    var y = Math.floor((e.clientY - rect.top) * canvas.height / rect.height);
    x = Math.max(0, Math.min(canvas.width - 1, x));
    y = Math.max(0, Math.min(canvas.height - 1, y));
    try {
      var px = ctx.getImageData(x, y, 1, 1).data;
      setColor(px[0], px[1], px[2]);
      statusEl.textContent = 'Color picked from the photo.';
    } catch (err) {
      statusEl.textContent = 'This photo could not be read. Please try another image.';
    }
  });

  manualColor.addEventListener('input', function () {
    var v = manualColor.value; // #rrggbb
    setColor(parseInt(v.substr(1, 2), 16), parseInt(v.substr(3, 2), 16), parseInt(v.substr(5, 2), 16));
  });

  document.querySelectorAll('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = document.getElementById(btn.getAttribute('data-copy'));
      if (target) copyText(target.textContent, btn);
    });
  });

  input.addEventListener('change', function () {
    if (input.files && input.files[0]) showImage(input.files[0]);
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
    var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
    if (f && f.type.indexOf('image/') === 0) showImage(f);
    else statusEl.textContent = 'Please drop an image file (JPG, PNG, WebP...).';
  });

  setColor(232, 106, 23); /* default: ConvertZippy orange #E86A17 */
})();
