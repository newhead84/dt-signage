// Weather card for every screen (ES5, old Android WebView). Reads data/weather.json written by dt-run.ps1 on this PC
// (KMA short-term forecast + AirKorea, numbers and codes only) and draws its own small card on the stage:
//   지금 날씨 · 삼성동
//   [icon] 구름많음 3°  최저 -2° · 최고 6°
//   미세먼지 ● 보통   초미세먼지 ● 좋음
// Script tag attributes (stage px): data-x, data-y (left / top; data-right instead of data-x = distance from the right
// edge), data-size (letter size, default 36), data-theme dark | light | clear (clear = no box, for dark pages;
// clear-light = no box, for light pages), data-rows 2 (default) | 1, data-mm 0 (no low / high), data-max (widest the line may get; longer text shrinks), data-parent (id, default "stage").
// A page can instead hold its own <div id="wx">. Readings older than 2 hours (weather) / 3 hours (dust) are hidden;
// with nothing to show the card is not drawn. ?wx=0 hides it, ?wxdemo=1 shows example values (previews only).
(function () {
  if (/[?&]wx=0/.test(location.search)) return;
  var DEMO = /[?&]wxdemo=1/.test(location.search), INL = false;
  var me = document.currentScript || (function () { var s = document.getElementsByTagName('script'); return s[s.length - 1]; })();
  function at(n, d) { var v = me && me.getAttribute('data-' + n); return v == null || v === '' ? d : v; }
  var theme = at('theme', 'dark'), light = /light/.test(theme), boxed = !/clear/.test(theme), rows = +at('rows', 2), size = parseFloat(at('size', 36));
  var ink = light ? '#16202c' : '#ffffff', dim = light ? 'rgba(22,32,44,.62)' : 'rgba(255,255,255,.66)', cloudC = light ? '#8f9db5' : '#dfe5f0';
  var CLOUD = '<path d="M7 19h10.2a4.3 4.3 0 0 0 .7-8.55A5.6 5.6 0 0 0 7.2 9.6 4.7 4.7 0 0 0 7 19z" fill="' + cloudC + '"/>';
  var SUN = '<circle cx="12" cy="12" r="4.6" fill="#ffb300"/><g stroke="#ffb300" stroke-width="2" stroke-linecap="round">' +
    '<path d="M12 2.2v2.6M12 19.2v2.6M2.2 12h2.6M19.2 12h2.6M5.1 5.1l1.8 1.8M17.1 17.1l1.8 1.8M5.1 18.9l1.8-1.8M17.1 6.9l1.8-1.8"/></g>';
  var ICON = {
    sun: SUN,
    moon: '<path d="M20.2 14.6A8.6 8.6 0 0 1 9.4 3.8a8.6 8.6 0 1 0 10.8 10.8z" fill="#ffd66b"/>',
    part: '<g transform="translate(5,-3) scale(.72)">' + SUN + '</g><g transform="translate(-1,2)">' + CLOUD + '</g>',
    cloud: '<g transform="translate(0,-2)">' + CLOUD + '</g>',
    rain: '<g transform="translate(0,-5)">' + CLOUD + '</g><g stroke="#3d9cf0" stroke-width="2.2" stroke-linecap="round"><path d="M8 17.5l-1.2 3.6M12.4 17.5l-1.2 3.6M16.8 17.5l-1.2 3.6"/></g>',
    snow: '<g transform="translate(0,-5)">' + CLOUD + '</g><g fill="' + (light ? '#6fb7ff' : '#ffffff') + '"><circle cx="7.6" cy="19.4" r="1.5"/><circle cx="12.2" cy="20.6" r="1.5"/><circle cx="16.8" cy="19.4" r="1.5"/></g>'
  };
  function sky(w) {
    var p = +w.pty || 0, s = +w.sky || 0;
    if (p === 1 || p === 4) return ['rain', p === 4 ? '소나기' : '비'];
    if (p === 5) return ['rain', '빗방울'];
    if (p === 2 || p === 6) return ['snow', '비/눈'];
    if (p === 3) return ['snow', '눈'];
    if (p === 7) return ['snow', '눈날림'];
    if (s === 1) return ['sun', '맑음'];
    if (s === 3) return ['part', '구름많음'];
    if (s === 4) return ['cloud', '흐림'];
    return ['', ''];
  }
  function grade(v, a, b, c) { return v <= a ? ['좋음', '#1f7ae0'] : v <= b ? ['보통', '#149a55'] : v <= c ? ['나쁨', '#e07a00'] : ['매우나쁨', '#d93030']; }
  function ms(s) { var m = /^(\d+)-(\d+)-(\d+) (\d+):(\d+)/.exec(s || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4] - 9, +m[5]) : 0; }
  function box() {
    var b = document.getElementById('wx');
    if (b) return b;
    var p = document.getElementById(at('parent', 'stage'));
    if (!p) return null;
    b = document.createElement('div'); b.id = 'wx';
    b.style.cssText = 'position:absolute;white-space:nowrap;font-weight:600;line-height:1.25;opacity:0;-webkit-transition:opacity .8s;transition:opacity .8s;z-index:5;';
    b.style.fontSize = size + 'px'; b.style.color = ink;
    if (at('right', '') !== '') b.style.right = at('right', 0) + 'px'; else b.style.left = at('x', 100) + 'px';
    b.style.top = at('y', 100) + 'px';
    if (boxed) {
      b.style.background = light ? 'rgba(255,255,255,.88)' : 'rgba(10,10,28,.74)';
      b.style.border = '2px solid ' + (light ? 'rgba(22,32,44,.14)' : 'rgba(255,255,255,.18)');
      b.style.borderRadius = '.6em'; b.style.padding = rows === 1 ? '.34em .8em' : '.5em .9em .56em';
    }
    p.appendChild(b);
    return b;
  }
  // the grade as a badge in the grade's own colour
  function badge(g) { return '<span style="display:inline-block;background:' + g[1] + ';color:#fff;font-size:.82em;font-weight:800;line-height:1.5;padding:0 .55em;border-radius:.4em;margin-left:.4em;vertical-align:.06em">' + g[0] + '</span>'; }
  // readings can come from the page address (#d=, public copy): only numbers and plain text ever reach the HTML
  function num(v) { var n = Math.round(+v); return v === null || v === '' || !isFinite(n) ? null : n; }
  function txt(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, ''); }
  function draw(w, nowMs) {
    var b = box(); if (!b) return;
    if (w) { w = { t: num(w.t), tmn: num(w.tmn), tmx: num(w.tmx), pm10: num(w.pm10), pm25: num(w.pm25), sky: num(w.sky), pty: num(w.pty), at: w.at, dustAt: w.dustAt, label: txt(w.label), day: w.day }; }
    var a = '', d = '', okW = w && w.t != null && (DEMO || INL || nowMs - ms(w.at) < 2 * 3600000), okD = w && (DEMO || INL || nowMs - ms(w.dustAt) < 3 * 3600000);
    if (okW) {
      var k = sky(w), hr = nowMs ? new Date(nowMs + 9 * 3600000).getUTCHours() : 12;
      if (k[0] === 'sun' && (hr >= 18 || hr < 6)) k[0] = 'moon';   // clear night
      if (k[0]) a += '<svg viewBox="0 0 24 24" style="width:1.7em;height:1.7em;vertical-align:-.5em;margin-right:.28em">' + ICON[k[0]] + '</svg>';
      a += (k[1] ? k[1] + ' ' : '') + '<b style="font-weight:800;font-size:1.3em">' + w.t + '°</b>';
      if (w.tmn != null && w.tmx != null && at('mm', '1') !== '0') a += '<span style="color:' + dim + ';margin-left:.6em;font-size:.8em">최저 ' + w.tmn + '° · 최고 ' + w.tmx + '°</span>';
    }
    if (okD && (w.pm10 != null || w.pm25 != null)) {
      var g, lab = 'color:' + dim + ';font-size:.8em';
      if (w.pm10 != null) { g = grade(+w.pm10, 30, 80, 150); d += '<span style="' + lab + '">미세먼지</span>' + badge(g); }
      if (w.pm25 != null) { g = grade(+w.pm25, 15, 35, 75); d += (d ? '<span style="display:inline-block;width:.9em"></span>' : '') + '<span style="' + lab + '">초미세먼지</span>' + badge(g); }
    }
    var h = '';
    if (a || d) {
      if (rows === 1) h = a + (a && d ? '<span style="display:inline-block;width:1.1em"></span>' : '') + d;
      else h = '<div style="font-size:.6em;font-weight:800;letter-spacing:.06em;color:' + dim + ';margin-bottom:.2em">지금 날씨' + (w.label ? ' · ' + w.label : '') + '</div>' +
        (a ? '<div>' + a + '</div>' : '') + (d ? '<div style="margin-top:.16em">' + d + '</div>' : '');
    }
    b.innerHTML = h; b.style.opacity = h ? '1' : '0'; b.style.display = h ? '' : 'none';
    // data-max: room for the line (stage px). A longer reading (구름많음, 매우나쁨 ...) gets smaller letters to fit it.
    var maxW = parseFloat(at('max', 0));
    if (maxW && h) { b.style.fontSize = size + 'px'; if (b.scrollWidth > maxW) b.style.fontSize = Math.floor(size * maxW / b.scrollWidth) + 'px'; }
  }
  function load() {
    if (DEMO) { draw({ t: -10, sky: 3, pty: 0, tmn: -12, tmx: -4, pm10: 160, pm25: 80, label: '삼성동' }, 0); return; }   // the longest reading
    // window.WX_INLINE (set by the page from its address, lobby.html #d=): the readings came with the page; good for that day only
    if (window.WX_INLINE) {
      var wi = window.WX_INLINE, kn = new Date(new Date().getTime() + 9 * 3600000);
      var td = kn.getUTCFullYear() + '-' + (kn.getUTCMonth() < 9 ? '0' : '') + (kn.getUTCMonth() + 1) + '-' + (kn.getUTCDate() < 10 ? '0' : '') + kn.getUTCDate();
      INL = true; draw(wi.day === td ? wi : null, new Date().getTime()); return;
    }
    try {
      var x = new XMLHttpRequest();
      x.open('GET', at('src', 'data/weather.json') + '?t=' + new Date().getTime(), true);
      x.onreadystatechange = function () {
        if (x.readyState !== 4) return;
        if (x.status !== 200) { draw(null, 0); return; }
        // "now" = this PC's clock (HTTP Date header): the players' own clocks are an hour off
        var t = Date.parse(x.getResponseHeader('Date') || ''); if (isNaN(t)) t = new Date().getTime();
        try { draw(JSON.parse(x.responseText), t); } catch (e) { }
      };
      x.send(null);
    } catch (e) { }
  }
  function start() { load(); setInterval(load, 600000); }
  if (document.readyState === 'complete') setTimeout(start, 300); else window.addEventListener('load', function () { setTimeout(start, 300); }, false);
})();
