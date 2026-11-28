// Which 1F lobby look to show now. Included by lobby.html ('basic') and tpl/<name>-lobby.html. ES5 only.
// The TVZone playlist always opens lobby.html (two copies, the second with &v=2); this script sends the page on to
// the look that is due, so the playlist itself is never touched.
// Rule = "rot" in data/lobby.json (dt-config.json lobby.rotate, copied there by dt-run.ps1):
//   { enabled, templates: ['basic','1-line',...], fixed: '' | name, peak: ['08:00-10:00',...], peakMinutes: 3, minutes: 30 }
//   fixed wins; else with enabled the look moves on every peakMinutes inside the peak hours and every minutes outside,
//   and the second copy is always one look ahead of the first. No rule = basic.
// Time is the server clock (HTTP Date header): the device clock is wrong. Not used with ?demo= or ?nopick=1.
(function () {
  var S = location.search;
  if (/[?&](demo|nopick)=/.test(S)) return;
  var m = /tpl\/([\w.\-]+)-lobby\.html/.exec(location.pathname), here = m ? m[1] : 'basic', root = m ? '../' : '';
  var copy = /[?&]v=2/.test(S) ? 1 : 0, dm = /[?&]dur=(\d+)/.exec(S), DUR = dm ? +dm[1] : 20;
  var html = document.documentElement, shown = false;
  function show() { if (!shown) { shown = true; html.style.visibility = ''; } }
  function hm(s) { var p = String(s).split(':'); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
  function want(r, min) {
    if (!r) return 'basic';
    if (r.fixed) return String(r.fixed);
    var names = r.templates || [], i, p, step = +r.minutes || 30;
    if (!r.enabled || !names.length) return 'basic';
    for (i = 0; i < (r.peak || []).length; i++) { p = String(r.peak[i]).split('-'); if (min >= hm(p[0]) && min < hm(p[1])) step = +r.peakMinutes || 3; }
    return String(names[(Math.floor(min / step) + copy) % names.length]);
  }
  function check(first) {
    try {
      var x = new XMLHttpRequest();
      x.open('GET', root + 'data/lobby.json?t=' + new Date().getTime(), true);
      x.onreadystatechange = function () {
        if (x.readyState !== 4) return;
        try {
          if (x.status === 200) {
            var d = Date.parse(x.getResponseHeader('Date') || ''), k = new Date((isNaN(d) ? new Date().getTime() : d) + 9 * 3600000);
            var w = want(JSON.parse(x.responseText).rot, k.getUTCHours() * 60 + k.getUTCMinutes());
            if (!/^[\w.\-]+$/.test(w)) w = 'basic';
            if (w !== here) { location.replace(root + (w === 'basic' ? 'lobby.html' : 'tpl/' + w + '-lobby.html') + S); return; }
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
  setInterval(check, DUR * 1000);        // a page that stays open changes look between two showings
})();
