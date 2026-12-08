// Shared logic for the alternative 1F lobby screens (tpl/N-...-lobby.html), same data and rules as ../lobby.html. ES5 only.
// Data: ../data/lobby.json (written by dt-run.ps1). ?demo=1 sample data marked "(예시)", ?at=HH:mm preview time,
// ?dur=<seconds on screen> (default 20): the picture fades in at the start and out before the end.
// Stage: #stage 1920 x 980, stretched to the area (the 1F wall shows the 960 x 980 device area twice as wide).
// Markup: data-k="hh|mm|ss|clk|date|dateK" for the time, #cards gets one block per room:
//   <div class="rc rN st-now|st-soon|st-done|st-none"><i class="dot"></i><div class="lb">room</div><span class="pl">status</span>
//     <div class="tm">09:00 ~ 18:00</div><div class="tt">title</div><div class="nx"><b>다음 16:30</b>title</div></div>
var Lobby = (function () {
  var S = location.search, api = {}, offset = 0, data = null, last = {}, binds = {}, opt = {}, stage, lastMin = -1, lastHtml = '';
  var DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function tm(s) { return esc(s).replace(/:/g, '<i class="cl">:</i>'); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function mins(hm) { var p = String(hm).split(':'); return parseInt(p[0], 10) * 60 + parseInt(p[1], 10); }
  var DEMO = /[?&]demo=1/.test(S), AT = /[?&]at=(\d\d):(\d\d)/.exec(S), DM = /[?&]dur=(\d+)/.exec(S), DUR = DM ? +DM[1] : 20;
  function now() { var d = new Date(new Date().getTime() + offset + 9 * 3600000); if (AT) d.setUTCHours(+AT[1], +AT[2]); return d; }
  // #d=<base64url JSON { day, rooms, wx, rot }> : bookings and weather carried in the address (public copy of the pages, no data file)
  var INL = null, NOFADE = /[?&]nofade=1/.test(S), SOFT = +((/[?&]soft=([0-9.]+)/.exec(S) || [])[1] || 0);
  (function () {
    var m = /[#&?]d=([A-Za-z0-9_\-]+)/.exec((location.hash || '') + '&' + S), s;
    if (!m) return;
    try {
      s = m[1].replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '=';
      INL = JSON.parse(decodeURIComponent(escape(window.atob(s))));
      window.WX_INLINE = INL.wx ? INL.wx : {};
    } catch (e) { INL = null; }
  })();
  function sync() {
    try {
      var x = new XMLHttpRequest(), t0 = new Date().getTime();
      x.open('HEAD', location.pathname + '?t=' + t0, true);
      x.onreadystatechange = function () { if (x.readyState !== 4) return; var d = Date.parse(x.getResponseHeader('Date') || ''); if (!isNaN(d)) offset = d + 500 - (t0 + new Date().getTime()) / 2; };
      x.send(null);
    } catch (e) { }
  }
  function demo() {
    return { rooms: [
      { label: '지하1층 강의실 1-2', items: [{ s: '09:00', e: '18:00', title: '(예시) 품질경영 실무자 교육' }] },
      { label: '4층 국제회의실', items: [{ s: '10:00', e: '12:00', title: '(예시) 표준화 전문위원회' }, { s: '14:00', e: '16:00', title: '(예시) 협력사 간담회' }, { s: '16:30', e: '18:00', title: '(예시) 부서 업무 회의' }] } ] };
  }
  // No data yet (lobby.json not read: server busy, file missing): after a few seconds draw the room blocks with a neutral line
  // instead of leaving the card area empty (5 Blocks showed a black right half), and try again every 15 s until it comes.
  var WAIT = { nodata: 1, rooms: [{ label: '지하1층 강의실 1-2' }, { label: '4층 국제회의실' }] }, retry = null;
  function again() { if (!retry && (!data || data.nodata)) retry = setTimeout(function () { retry = null; load(); }, 15000); }
  function load() {
    if (/[?&]nodata=1/.test(S)) { data = WAIT; render(); return; }   // preview of the no-data state
    if (DEMO) { data = demo(); render(); return; }
    if (INL) { data = INL; render(); return; }
    try {
      var x = new XMLHttpRequest();
      x.open('GET', '../data/lobby.json?t=' + new Date().getTime(), true);
      x.onreadystatechange = function () { if (x.readyState !== 4) return; if (x.status !== 200) { again(); return; } try { data = JSON.parse(x.responseText); render(); } catch (e) { again(); } };
      x.send(null);
    } catch (e) { again(); }
  }
  // time of a booking on the card. Over more days (dt-run New-Event): ds / de = real start / end with dates
  // (14:00 ~ 12/1(화) 11:00), u = last day of a booking with the same hours every day (09:00 ~ 18:00 · 12/1까지)
  function span(it) { return (it.ds || it.s) + ' ~ ' + (it.de || it.e) + (it.u ? ' · ' + it.u + '까지' : ''); }
  // the same for the card: dates, 'tomorrow' and 'until' in smaller letters (.tx) so the line keeps to its width
  function spanHtml(it, pre) {
    function t(s) { return tm(s).replace(/(\d+\/\d+\([^)]*\))/g, '<span class="tx">$1</span>'); }
    return (pre ? '<span class="tx">' + pre + ' </span>' : '') + t(it.ds || it.s) + ' ~ ' + t(it.de || it.e) + (it.u ? '<span class="tx"> · ' + esc(it.u) + '까지</span>' : '');
  }
  // one block per room: what is on now (or next today) and the one after it
  function rooms() {
    var n = now(), cur = n.getUTCHours() * 60 + n.getUTCMinutes(), out = [], rs = (data && data.rooms) || [], i, k;
    var today = n.getUTCFullYear() + '-' + pad(n.getUTCMonth() + 1) + '-' + pad(n.getUTCDate()), stale = !!(data && data.day) && data.day !== today;
    for (i = 0; i < rs.length; i++) {
      var r = rs[i], list = stale ? [] : (r.items || []), on = null, rest = [];
      var goes = null;
      for (k = 0; k < list.length; k++) { var it = list[k]; if (mins(it.e) <= cur) { if (it.c) goes = it; continue; } if (mins(it.s) <= cur && !on) on = it; else rest.push(it); }
      var main = on || rest.shift();
      // a booking on more days whose hours today are over: 'tomorrow 09:00', not 'ended'
      if (!main && goes && !data.nodata) { out.push({ label: r.label, state: 'soon', stText: '내일 계속', items: list, cur: cur, main: goes, next: null, S: -1, E: -1, f: 0,
        title: goes.title, when: '내일 ' + span(goes), whenHtml: spanHtml(goes, '내일') }); continue; }
      if (data.nodata) { out.push({ label: r.label, state: 'none', stText: '', items: [], cur: cur, main: null, next: null, S: -1, E: -1, f: 0, title: '예약 정보를 불러오고 있습니다' }); continue; }
      out.push({ label: r.label, state: on ? 'now' : main ? 'soon' : list.length ? 'done' : 'none', stText: on ? '진행 중' : main ? '예정' : list.length ? '종료' : '예약 없음',
        items: list, cur: cur, main: main || null, next: rest[0] || null, S: main ? mins(main.s) : -1, E: main ? mins(main.e) : -1,
        f: on ? (cur - mins(on.s)) / Math.max(1, mins(on.e) - mins(on.s)) : 0,
        title: main ? main.title : (list.length ? '오늘 일정이 모두 끝났습니다' : '오늘은 예약이 없습니다'), when: main ? span(main) : '', whenHtml: main ? spanHtml(main) : '' });
    }
    return out;
  }
  function render() {
    if (!data) return;
    var rs = rooms(), h = '', i, r, box = $('cards');
    for (i = 0; i < rs.length; i++) {
      r = rs[i];
      h += '<div class="rc r' + i + ' st-' + r.state + (r.main ? '' : ' empty') + '"><i class="dot"></i><div class="lb">' + esc(r.label) + '</div>' + (r.stText ? '<span class="pl">' + r.stText + '</span>' : '') +
        (r.main ? '<div class="tm">' + r.whenHtml + '</div>' : '') + '<div class="tt">' + esc(r.title) + '</div>' +
        (r.next ? '<div class="nx"><b>다음 ' + tm(r.next.s) + '</b>' + esc(r.next.title) + '</div>' : '') + '</div>';
    }
    if (box && h !== lastHtml) { box.innerHTML = h; lastHtml = h; }   // only when something changed, so entrance animations do not replay every minute
    if (box && window.Fit) Fit.cards(box, '.tt', '.nx', 34, 22);      // every minute: fonts may load after the first draw
    if (opt.render) opt.render(rs);
  }
  function tick() {
    var n = now(), V = {}, k, i, els;
    V.hh = pad(n.getUTCHours()); V.mm = pad(n.getUTCMinutes()); V.ss = pad(n.getUTCSeconds()); V.clk = V.hh + ':' + V.mm;
    V.date = n.getUTCFullYear() + '. ' + (n.getUTCMonth() + 1) + '. ' + n.getUTCDate() + '. (' + DAYS[n.getUTCDay()] + ')';
    V.dateK = (n.getUTCMonth() + 1) + '월 ' + n.getUTCDate() + '일 ' + DAYS[n.getUTCDay()] + '요일';
    for (k in V) if (V.hasOwnProperty(k) && V[k] !== last[k]) {
      els = binds[k] || [];
      for (i = 0; i < els.length; i++) if (!(opt.set && opt.set(els[i], k, V[k]))) els[i].innerHTML = k === 'clk' ? tm(V[k]) : esc(V[k]);
      last[k] = V[k];
    }
    if (n.getUTCMinutes() !== lastMin) { lastMin = n.getUTCMinutes(); render(); }
    if (opt.tick) opt.tick({ h: n.getUTCHours(), m: n.getUTCMinutes(), s: n.getUTCSeconds(), sec: n.getUTCHours() * 3600 + n.getUTCMinutes() * 60 + n.getUTCSeconds(), ms: n.getUTCMilliseconds() });
  }
  function fit() {
    var w = window.innerWidth || 960, h = window.innerHeight || 980, t = 'scale(' + (w / 1920).toFixed(4) + ',' + (h / 980).toFixed(4) + ')';
    stage.style.webkitTransform = t; stage.style.transform = t;
  }
  // ?soft=<s>: slow fade-in (the start of the page is heavy for a player: let it happen in the dark).
  // ?nofade=1: the picture comes in once and stays (the page is the only item of its screen; lobby-pick.js moves on to the next look)
  function trans(s) { stage.style.webkitTransition = 'opacity ' + s + 's'; stage.style.transition = 'opacity ' + s + 's'; }
  function cycle() {
    if (SOFT) { trans(SOFT); setTimeout(function () { trans(0.8); }, SOFT * 1000 + 200); }
    stage.style.opacity = 1;
    if (NOFADE) return;
    setTimeout(function () { stage.style.opacity = 0; }, Math.max(6, DUR - 0.8) * 1000);
    setTimeout(cycle, DUR * 1000);
  }
  // one <span class="ch"> per letter with two animation delays: d0 + i*step for the entrance, then + gap + i*step2 for the repeating one
  api.split = function (id, d0, step, gap, step2) {
    var el = $(id), t = el.textContent || el.innerText || '', h = '', i, a, b;
    for (i = 0; i < t.length; i++) {
      a = (d0 + i * step).toFixed(2); b = (d0 + gap + i * (step2 == null ? step : step2)).toFixed(2);
      h += '<span class="ch" style="-webkit-animation-delay:' + a + 's,' + b + 's;animation-delay:' + a + 's,' + b + 's">' + esc(t.charAt(i)) + '</span>';
    }
    el.innerHTML = h;
  };
  api.$ = $; api.esc = esc; api.tm = tm;
  api.start = function (o) {
    opt = o || {}; stage = $('stage');
    var css = document.createElement('style'), els = stage.querySelectorAll('[data-k]'), i, k;
    css.innerHTML = '.cl{font-style:normal;display:inline-block;margin:0 .045em}.tx{font-size:.6em;font-weight:600;letter-spacing:0}#stage{-webkit-transition:opacity .8s;transition:opacity .8s}#stage *:after,#stage *:before{-webkit-box-sizing:border-box;box-sizing:border-box}';
    document.getElementsByTagName('head')[0].appendChild(css);
    for (i = 0; i < els.length; i++) { k = els[i].getAttribute('data-k'); (binds[k] = binds[k] || []).push(els[i]); }
    fit(); window.onresize = fit;
    stage.style.opacity = 0; setTimeout(cycle, SOFT ? 1500 : 60);
    sync(); setInterval(sync, 10 * 60 * 1000);
    load(); setInterval(load, 5 * 60 * 1000);
    setTimeout(function () { if (!data) { data = WAIT; render(); } }, 6000);
    tick(); setInterval(tick, 250);
    setTimeout(render, 1500); setTimeout(render, 4000);   // fit the cards again once the fonts are in
  };
  return api;
})();
