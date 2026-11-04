/* hourlo.co v4, shared by every page: the hour ruler, the logo clock, section time stamps,
   the "can I call now?" line, copy buttons and the scroll reveal. Sections carry data-t="09:00". */
(function () {
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var secs = [].slice.call(document.querySelectorAll('[data-t]'));
  function mins(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  function two(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(m) { m = Math.round(m); return two(Math.floor(m / 60)) + ':' + two(m % 60); }
  var times = secs.map(function (s) { return mins(s.getAttribute('data-t')); });
  var START = times.length ? times[0] : 480, END = times.length ? times[times.length - 1] : 1020;

  // A small clock in the logo's style: the circle, and a blue wedge from 12 to the hour hand
  function clockSvg(m) {
    var a = ((m / 60) % 12) / 12 * 2 * Math.PI, r = 4.6;
    var x = (8 + r * Math.sin(a)).toFixed(2), y = (8 - r * Math.cos(a)).toFixed(2);
    var wedge = a < 0.01 ? '' : '<path d="M8,8V3.4A4.6,4.6 0 ' + (a > Math.PI ? 1 : 0) + ' 1 ' + x + ',' + y + 'Z"/>';
    return '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="6.6" fill="none" stroke="currentColor" stroke-width="1.6"/>' + wedge + '</svg>';
  }

  // Each section label gets its time of day
  secs.forEach(function (s, i) {
    var target = s.querySelector('[data-stamp]') || s.querySelector('.sec-head');
    if (!target) return;
    var row = document.createElement('div'); row.className = 'stamp-row';
    row.innerHTML = '<span class="tchip">' + clockSvg(times[i]) + s.getAttribute('data-t') + '</span>';
    [].slice.call(target.children).filter(function (c) { return c.classList.contains('label'); })
      .forEach(function (l) { row.appendChild(l); });
    target.insertBefore(row, target.firstChild);
  });

  // The hour ruler in the left margin, and the day bar under the top bar
  var ruler = null, mark = null, markT = null, night = document.querySelector('.night');
  if (secs.length > 1) {
    ruler = document.createElement('div'); ruler.className = 'ruler'; ruler.setAttribute('aria-hidden', 'true');
    var q = (END - START) / 15, html = '<div class="scale" style="background-image:repeating-linear-gradient(to bottom, var(--rl) 0 1px, transparent 1px ' + (100 / q) + '%)"></div>';
    for (var h = Math.ceil(START / 60); h * 60 <= END; h++) html += '<div class="h" style="top:' + ((h * 60 - START) / (END - START) * 100) + '%"><span>' + two(h) + '</span></div>';
    ruler.innerHTML = html + '<div class="mark"><span></span></div>';
    document.body.appendChild(ruler);
    mark = ruler.querySelector('.mark'); markT = mark.querySelector('span');
  }
  var logoWedge = document.querySelector('.logo svg path[style]');
  function setLogo(frac) {
    if (!logoWedge) return;
    var a = (90 + frac * 270) * Math.PI / 180;
    if (frac > .995) { logoWedge.setAttribute('d', 'M306,53.5A16.5,16.5 0 1 1 306,86.5A16.5,16.5 0 1 1 306,53.5Z'); return; }
    var x = (306 + 16.5 * Math.sin(a)).toFixed(2), y = (70 - 16.5 * Math.cos(a)).toFixed(2);
    logoWedge.setAttribute('d', 'M306,70V53.5A16.5,16.5 0 ' + (a > Math.PI ? 1 : 0) + ' 1 ' + x + ',' + y + 'Z');
  }
  var queued = false;
  function update() {
    queued = false;
    if (secs.length < 2) return;
    var y = window.scrollY + window.innerHeight * .4, m = END;
    var tops = secs.map(function (s) { return s.getBoundingClientRect().top + window.scrollY; });
    tops[0] = Math.max(tops[0], window.innerHeight * .4);
    if (y <= tops[0]) m = START;
    for (var i = 0; i < secs.length - 1; i++) {
      if (y >= tops[i] && y < tops[i + 1]) { m = times[i] + (times[i + 1] - times[i]) * (y - tops[i]) / (tops[i + 1] - tops[i]); break; }
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) m = END;
    var frac = (m - START) / (END - START);
    root.style.setProperty('--day', (frac * 100).toFixed(2) + '%');
    setLogo(frac);
    if (ruler) {
      mark.style.transform = 'translateY(' + (frac * ruler.clientHeight).toFixed(1) + 'px)';
      markT.textContent = fmt(Math.floor(m / 5) * 5);
      ruler.classList.toggle('dark', !!night && night.getBoundingClientRect().top < window.innerHeight * .5);
    }
  }
  function queue() { if (!queued) { queued = true; requestAnimationFrame(update); } }
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  window.addEventListener('load', queue);
  update();

  // "Can I call now?" Weekdays 10 to 13, Berlin time.
  var cn = document.getElementById('callnow');
  function callStatus() {
    if (!cn) return;
    try {
      var p = {};
      new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Berlin', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
      var wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday), hm = +p.hour * 60 + +p.minute;
      var open = wd < 5 && hm >= 600 && hm < 780, when;
      if (wd < 5 && hm < 600) when = 0; else if (wd < 4) when = 1; else when = 2;
      var en = ['today', 'tomorrow', 'Monday'][when], de = ['heute', 'morgen', 'Montag'][when];
      cn.className = 'callnow' + (open ? ' open' : '');
      cn.innerHTML = '<i></i><span data-l="en">Berlin ' + p.hour + ':' + p.minute + ' · ' + (open ? 'calls open now, until 13:00' : 'next call window ' + en + ' 10:00') + '</span>' +
        '<span data-l="de">Berlin ' + p.hour + ':' + p.minute + ' Uhr · ' + (open ? 'jetzt erreichbar, bis 13 Uhr' : 'nächstes Telefonfenster ' + de + ' 10 Uhr') + '</span>';
    } catch (e) { cn.hidden = true; }
  }
  callStatus(); setInterval(callStatus, 30000);

  // Copy buttons
  document.querySelectorAll('.copy').forEach(function (b) {
    var orig = b.innerHTML;
    b.addEventListener('click', function () {
      var el = document.getElementById(b.getAttribute('data-copy'));
      var done = function () { b.textContent = '✓'; setTimeout(function () { b.innerHTML = orig; }, 1500); };
      if (navigator.clipboard) navigator.clipboard.writeText(el.textContent).then(done, function () { window.getSelection().selectAllChildren(el); });
      else window.getSelection().selectAllChildren(el);
    });
  });

  // Sections below the first screen glide in as they arrive. Everything is visible without this.
  if (!reduce && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('on'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px' });
    document.querySelectorAll('main > .sec > .in').forEach(function (el) {
      if (el.getBoundingClientRect().top > window.innerHeight) { el.classList.add('rv'); io.observe(el); }
    });
  }
})();
