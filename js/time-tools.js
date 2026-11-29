/* ConvertZippy — Time zone converters (PST to EST / CST to EST).
   Runs fully in the browser. All conversion goes through Intl with real
   IANA time zones, so daylight saving changes are handled correctly —
   no fixed offsets are hardcoded for the conversion itself.
   Page behaviour is set by window.CZ_TIME_TOOL:
   { fromZone, fromCity, fromName, toZone, toCity, toName } */
(function () {
  var cfg = window.CZ_TIME_TOOL;
  if (!cfg) return;
  var input = document.getElementById('timeInput');
  var convertBtn = document.getElementById('convertBtn');
  var resultMain = document.getElementById('resultMain');
  var resultSub = document.getElementById('resultSub');
  var zoneBody = document.getElementById('zoneTableBody');
  var liveFrom = document.getElementById('liveFrom');
  var liveTo = document.getElementById('liveTo');

  var TABLE_ZONES = [
    { label: 'Pacific Time — Los Angeles', tz: 'America/Los_Angeles' },
    { label: 'Mountain Time — Denver', tz: 'America/Denver' },
    { label: 'Central Time — Chicago', tz: 'America/Chicago' },
    { label: 'Eastern Time — New York', tz: 'America/New_York' },
    { label: 'UTC', tz: 'UTC' },
    { label: 'London', tz: 'Europe/London' }
  ];

  function partsInZone(date, tz) {
    var dtf = new Intl.DateTimeFormat('en-US', {
      timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23'
    });
    var out = {};
    dtf.formatToParts(date).forEach(function (p) { out[p.type] = p.value; });
    return out;
  }

  function offsetMinutesAt(date, tz) {
    var p = partsInZone(date, tz);
    var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second);
    return Math.round((asUTC - Math.floor(date.getTime() / 1000) * 1000) / 60000);
  }

  // Treat the picked wall-clock time as local time in the source zone and
  // find the matching UTC instant (two passes settle DST edge cases).
  function zonedTimeToUtc(value, tz) {
    var m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(value);
    if (!m) return null;
    var guess = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]);
    var off1 = offsetMinutesAt(new Date(guess), tz);
    var utc = guess - off1 * 60000;
    var off2 = offsetMinutesAt(new Date(utc), tz);
    if (off2 !== off1) utc = guess - off2 * 60000;
    return new Date(utc);
  }

  function fmtFull(date, tz) {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz, weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
      hour: 'numeric', minute: '2-digit', hourCycle: 'h12', timeZoneName: 'short'
    }).format(date);
  }

  function fmtClock(date, tz) {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz, weekday: 'short', day: 'numeric', month: 'short',
      hour: 'numeric', minute: '2-digit', second: '2-digit', hourCycle: 'h12', timeZoneName: 'short'
    }).format(date);
  }

  function fmtTableTime(date, tz) {
    return new Intl.DateTimeFormat('en-US', {
      timeZone: tz, day: 'numeric', month: 'short',
      hour: 'numeric', minute: '2-digit', hourCycle: 'h12', timeZoneName: 'short'
    }).format(date);
  }

  function diffText(instant) {
    var diff = offsetMinutesAt(instant, cfg.toZone) - offsetMinutesAt(instant, cfg.fromZone);
    if (diff === 0) return cfg.toName + ' and ' + cfg.fromName + ' are on the same offset on this date.';
    var ahead = diff > 0;
    var abs = Math.abs(diff);
    var h = Math.floor(abs / 60), min = abs % 60;
    var dur = (h ? h + ' hour' + (h === 1 ? '' : 's') : '') + (h && min ? ' ' : '') + (min ? min + ' minutes' : '');
    return cfg.toName + ' is ' + dur + ' ' + (ahead ? 'ahead of' : 'behind') + ' ' + cfg.fromName + ' on this date.';
  }

  function renderTable(instant) {
    zoneBody.innerHTML = '';
    TABLE_ZONES.forEach(function (z) {
      var tr = document.createElement('tr');
      var td1 = document.createElement('td');
      td1.textContent = z.label;
      var td2 = document.createElement('td');
      td2.textContent = fmtTableTime(instant, z.tz);
      tr.appendChild(td1); tr.appendChild(td2);
      zoneBody.appendChild(tr);
    });
  }

  function convert() {
    if (!input.value) {
      resultMain.textContent = 'Pick a date and time above to see the converted time.';
      resultSub.textContent = '';
      return;
    }
    var instant = zonedTimeToUtc(input.value, cfg.fromZone);
    if (!instant) return;
    resultMain.textContent = fmtFull(instant, cfg.toZone);
    resultSub.textContent = diffText(instant);
    renderTable(instant);
  }

  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function setDefaultInput() {
    var p = partsInZone(new Date(), cfg.fromZone);
    input.value = p.year + '-' + pad(+p.month) + '-' + pad(+p.day) + 'T' + pad(+p.hour) + ':' + pad(+p.minute);
  }

  function tickClock() {
    var now = new Date();
    liveFrom.textContent = fmtClock(now, cfg.fromZone);
    liveTo.textContent = fmtClock(now, cfg.toZone);
  }

  input.addEventListener('input', convert);
  input.addEventListener('change', convert);
  convertBtn.addEventListener('click', convert);
  setDefaultInput();
  convert();
  tickClock();
  setInterval(tickClock, 1000);
})();
