/* ConvertZippy — Currency Converter.
   Live mid-market rates fetched in the browser from the free
   ExchangeRate-API open endpoint (open.er-api.com, no API key).
   Amounts never leave the device; only the rates file is downloaded. */
(function () {
  var API_URL = 'https://open.er-api.com/v6/latest/USD';

  var CURRENCIES = [
    ['USD', 'US Dollar'], ['EUR', 'Euro'], ['GBP', 'British Pound'],
    ['INR', 'Indian Rupee'], ['AED', 'UAE Dirham'], ['AUD', 'Australian Dollar'],
    ['CAD', 'Canadian Dollar'], ['JPY', 'Japanese Yen'], ['CNY', 'Chinese Yuan'],
    ['CHF', 'Swiss Franc'], ['SGD', 'Singapore Dollar'], ['NZD', 'New Zealand Dollar'],
    ['ZAR', 'South African Rand'], ['PKR', 'Pakistani Rupee'], ['BDT', 'Bangladeshi Taka'],
    ['LKR', 'Sri Lankan Rupee'], ['NPR', 'Nepalese Rupee'], ['SAR', 'Saudi Riyal'],
    ['QAR', 'Qatari Riyal'], ['KWD', 'Kuwaiti Dinar'], ['THB', 'Thai Baht'],
    ['MYR', 'Malaysian Ringgit'], ['IDR', 'Indonesian Rupiah'], ['PHP', 'Philippine Peso'],
    ['KRW', 'South Korean Won'], ['HKD', 'Hong Kong Dollar'], ['BRL', 'Brazilian Real']
  ];

  var POPULAR = [
    ['USD', 'INR'], ['INR', 'USD'], ['EUR', 'USD'],
    ['GBP', 'INR'], ['AED', 'INR'], ['USD', 'EUR']
  ];

  var amountFrom = document.getElementById('amountFrom');
  var amountTo = document.getElementById('amountTo');
  var currencyFrom = document.getElementById('currencyFrom');
  var currencyTo = document.getElementById('currencyTo');
  var swapBtn = document.getElementById('swapBtn');
  var chipRow = document.getElementById('chipRow');
  var resultMain = document.getElementById('resultMain');
  var rateLine = document.getElementById('rateLine');
  var updatedLine = document.getElementById('updatedLine');
  if (!amountFrom || !currencyFrom || !resultMain) return;

  var rates = null;
  var lastEdited = 'from';

  function fillSelect(sel, selected) {
    CURRENCIES.forEach(function (c) {
      var opt = document.createElement('option');
      opt.value = c[0];
      opt.textContent = c[0] + ' — ' + c[1];
      sel.appendChild(opt);
    });
    sel.value = selected;
  }
  fillSelect(currencyFrom, 'USD');
  fillSelect(currencyTo, 'INR');

  function rate(from, to) {
    if (!rates || !rates[from] || !rates[to]) return null;
    return rates[to] / rates[from];
  }

  function fmtAmount(n, code) {
    if (isNaN(n) || !isFinite(n)) return '';
    var decimals = (code === 'JPY' || code === 'KRW') ? 0 : (Math.abs(n) > 0 && Math.abs(n) < 0.01 ? 4 : 2);
    return n.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  }

  function fmtRate(n) {
    if (isNaN(n) || !isFinite(n)) return '';
    return String(Math.round(n * 10000) / 10000);
  }

  function showError(msg) {
    resultMain.textContent = msg;
    rateLine.textContent = '';
  }

  function convert() {
    if (!rates) return;
    var from = currencyFrom.value;
    var to = currencyTo.value;
    var r = rate(from, to);
    if (r === null) { showError('That currency pair is not available right now. Please try another pair.'); return; }
    if (lastEdited === 'from') {
      var a = parseFloat(amountFrom.value);
      amountTo.value = isNaN(a) ? '' : String(Math.round((a * r) * 10000) / 10000);
      if (isNaN(a)) { resultMain.textContent = 'Type an amount to see the conversion.'; }
      else { resultMain.textContent = fmtAmount(a, from) + ' ' + from + ' = ' + fmtAmount(a * r, to) + ' ' + to; }
    } else {
      var b = parseFloat(amountTo.value);
      amountFrom.value = isNaN(b) ? '' : String(Math.round((b / r) * 10000) / 10000);
      if (isNaN(b)) { resultMain.textContent = 'Type an amount to see the conversion.'; }
      else { resultMain.textContent = fmtAmount(b / r, from) + ' ' + from + ' = ' + fmtAmount(b, to) + ' ' + to; }
    }
    rateLine.textContent = '1 ' + from + ' = ' + fmtRate(r) + ' ' + to + '  ·  1 ' + to + ' = ' + fmtRate(1 / r) + ' ' + from;
  }

  amountFrom.addEventListener('input', function () { lastEdited = 'from'; convert(); });
  amountTo.addEventListener('input', function () { lastEdited = 'to'; convert(); });
  currencyFrom.addEventListener('change', convert);
  currencyTo.addEventListener('change', convert);
  swapBtn.addEventListener('click', function () {
    var tmp = currencyFrom.value;
    currencyFrom.value = currencyTo.value;
    currencyTo.value = tmp;
    lastEdited = 'from';
    convert();
  });

  POPULAR.forEach(function (pair) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.textContent = pair[0] + ' to ' + pair[1];
    b.addEventListener('click', function () {
      currencyFrom.value = pair[0];
      currencyTo.value = pair[1];
      if (!amountFrom.value) amountFrom.value = '1';
      lastEdited = 'from';
      convert();
      amountFrom.focus();
    });
    chipRow.appendChild(b);
  });

  function load() {
    resultMain.textContent = 'Loading live rates\u2026';
    fetch(API_URL)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .then(function (data) {
        if (!data || data.result !== 'success' || !data.rates) throw new Error('Bad data');
        rates = data.rates;
        var when = data.time_last_update_utc || '';
        updatedLine.textContent = when ? ('Rates updated: ' + when + ' (source: open.er-api.com)') : ('Rates loaded from open.er-api.com on ' + new Date().toLocaleString());
        convert();
      })
      .catch(function () {
        showError('Live rates could not be loaded. Please check your internet connection and reload the page to try again.');
        updatedLine.textContent = '';
      });
  }
  load();
})();
