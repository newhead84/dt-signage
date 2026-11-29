// Which lobby look to show now. Included by lobby.html ('basic') and tpl/<name>-lobby.html. ES5 only.
// The TVZone playlist always opens lobby.html; this script sends the page on to the look that is due, so the
// playlist itself is never touched.
// Rule = "rot" in data/lobby.json (dt-config.json lobby.rotate, copied there by dt-run.ps1), or "rot" in the data
// that came in the address (#d=, the 1F player opens the public copy of the pages, which has no data file):
//   { enabled, templates: ['basic','1-line',...], fixed: '' | name, peak: ['08:00-10:00',...], peakMinutes: 5, minutes: 30 }
//   fixed wins; else with enabled the look moves on every peakMinutes inside the peak hours and every minutes outside.
//   The order starts one look further every day, so the same time of day does not always show the same look.
//   A second copy in the playlist (&v=2) is always one look ahead of the first. No rule = basic.
// Time is the server clock (HTTP Date header): some device clocks are wrong. Not used with ?demo= or ?nopick=1.
(function () {
  var S = location.search, H = location.hash || '';
  if (/[?&](demo|nopick)=/.test(S)) return;
  var m = /tpl\/([\w.\-]+)-lobby\.html/.exec(location.pathname), here = m ? m[1] : 'basic', root = m ? '../' : '';
  var copy = /[?&]v=2/.test(S) ? 1 : 0, dm = /[?&]dur=(\d+)/.exec(S), DUR = dm ? +dm[1] : 20;
  var html = document.documentElement, shown = false, leaving = false;
  function show() { if (!shown) { shown = true; html.style.visibility = ''; } }
  function hm(s) { var p = String(s).split(':'); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
  // the rule that came in the address, if any
  var INL = null;
  (function () {
    var q = /[#&?]d=([A-Za-z0-9_\-]+)/.exec(H + '&' + S), s;
    if (!q) return;
    try { s = q[1].replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; INL = JSON.parse(decodeURIComponent(escape(window.atob(s)))); } catch (e) { INL = null; }
  })();
  function want(r, k) {
    if (!r) return 'basic';
    if (r.fixed) return String(r.fixed);
    var names = r.templates || [], i, p, step = +r.minutes || 30, min = k.getUTCHours() * 60 + k.getUTCMinutes();
    if (!r.enabled || !names.length) return 'basic';
    for (i = 0; i < (r.peak || []).length; i++) { p = String(r.peak[i]).split('-'); if (min >= hm(p[0]) && min < hm(p[1])) step = +r.peakMinutes || 5; }
    var day = Math.floor(k.getTime() / 86400000);   // k is Korea time held in a UTC date: whole days = the Korean calendar day
    return String(names[(Math.floor(min / step) + copy + day) % names.length]);
  }
  function go(w) {
    if (!/^[\w.\-]+$/.test(w)) w = 'basic';
    if (w === here || leaving) return false;
    leaving = true;
    var url = root + (w === 'basic' ? 'lobby.html' : 'tpl/' + w + '-lobby.html') + S + H, st = document.getElementById('stage');
    // a page that is already on screen fades to black before the next look loads
    if (shown && st) { st.style.opacity = 0; setTimeout(function () { location.replace(url); }, 900); } else location.replace(url);
    return true;
  }
  function check() {
    try {
      var x = new XMLHttpRequest();
      // with the rule in the address only the time is asked for (HEAD of this page); otherwise the data file gives both
      if (INL) x.open('HEAD', location.pathname + '?t=' + new Date().getTime(), true);
      else x.open('GET', root + 'data/lobby.json?t=' + new Date().getTime(), true);
      x.onreadystatechange = function () {
        if (x.readyState !== 4) return;
        try {
          if (x.status === 200) {
            var d = Date.parse(x.getResponseHeader('Date') || ''), k = new Date((isNaN(d) ? new Date().getTime() : d) + 9 * 3600000);
            if (go(want(INL ? INL.rot : JSON.parse(x.responseText).rot, k))) return;
          }
        } catch (e) { }
        show();
      };
      x.send(null);
    } catch (e) { show(); }
  }
  html.style.visibility = 'hidden';      // nothing is seen until the look is settled (at most 1.5 s)
  setTimeout(show, 1500);
  check();
  setInterval(check, DUR * 1000);        // a page that stays open changes look when the next one is due
})();
