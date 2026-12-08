// Shared data logic for the alternative room-screen templates (tpl/*.html). ES5 only (old Android WebView).
// One template file draws both screens:
//   idle  (no booking)  ?r=<room>&s=<gw|crs>&n=<next HH:mm>&x=<next title>            (same query as index.html)
//   room  (booking)     ?r=<room>&x=<title>&d=<date line>&m=<manager line>&s=<HH:mm>&e=<HH:mm>&n=<next HH:mm>&y=<next title>   (same as room.html)
// Extra: v=idle|room (forces the screen), at=HH:mm (preview at a given time), demo=idle|room (sample data, marked "(예시)").
// Korea time comes from the web server clock (HTTP Date header), not the device clock.
//
// Markup contract: #stage (1920 x 1080), #v-idle and #v-room (the unused one is removed),
//   data-k="key"      text of a value (room, clk, hh, mm, ss, date, dateK, st, title, when, mgr, mgrV, remain, nx, next, nextTitle, left, how, ask)
//   data-if="key"     shown only while the value is not empty,  data-ifnot="key"  shown only while it is empty
//   data-bar          scaleX(progress)
// #stage gets the classes m-idle|m-room and st-free|st-soon|st-now|st-done.
var Sig = (function () {
  var S = location.search, api = {}, V = {}, last = {}, binds = {}, conds = [], bars = [], opt = {}, offset = 0, startLeft = -1, lastCls = '', stage, baseCls;
  var DAYS = ['일', '월', '화', '수', '목', '금', '토'];
  function $(id) { return document.getElementById(id); }
  function q(name) { var m = new RegExp('[?&]' + name + '=([^&#]*)').exec(S); if (!m) return ''; try { return decodeURIComponent(m[1].replace(/\+/g, ' ')); } catch (e) { return m[1]; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function mins(hm) { if (!/^\d{1,2}:\d{2}$/.test(hm)) return -1; var p = hm.split(':'); return +p[0] * 60 + +p[1]; }
  // times get a little air around the colon (digits and colon sit too tight in this font)
  var TM = { clk: 1, next: 1, when: 1 };
  function tm(s) { return esc(s).replace(/:/g, '<i class="cl">:</i>'); }
  function dur(sec) { var h = Math.floor(sec / 3600), m = Math.ceil((sec % 3600) / 60); if (m === 60) { h++; m = 0; } return (h ? h + '시간 ' : '') + m + '분'; }

  var AT = /[?&]at=(\d\d):(\d\d)/.exec(S), DM = /[?&]demo=(\w+)/.exec(S);
  function now() { var d = new Date(new Date().getTime() + offset + 9 * 3600000); if (AT) d.setUTCHours(+AT[1], +AT[2]); return d; }
  var mode, P, isDemo = !!(DM || !q('r'));
  if (isDemo) {
    mode = (DM && DM[1] === 'room') || q('v') === 'room' ? 'room' : 'idle';
    var n0 = now(), nh = (n0.getUTCHours() + 1) % 24;
    P = mode === 'room'
      ? { r: '국제회의실', x: '(예시) 표준화 전문위원회 정기회의', d: '11/30(월) 14:00 ~ 16:00', m: '담당: 표준정책실/홍길동', s: '14:00', e: '16:00', n: '16:30', y: '(예시) 부서 업무 회의' }
      : { r: '국제회의실', s: 'gw', n: nh ? pad(nh) + ':30' : '', x: '(예시) 부서 업무 회의' };
  } else {
    mode = q('v') || ((q('d') || q('e')) ? 'room' : 'idle');
    P = { r: q('r'), x: q('x'), d: q('d'), m: q('m'), s: q('s'), e: q('e'), n: q('n'), y: q('y') };
  }
  var Sm = mode === 'room' ? mins(P.s) : -1, Em = mode === 'room' ? mins(P.e) : -1, Nm = mins(P.n);
  if (Em === 0) Em = 1440;

  function compute(n) {
    var h = n.getUTCHours(), m = n.getUTCMinutes(), s = n.getUTCSeconds(), sec = h * 3600 + m * 60 + s, st, f = 0, left;
    V.room = P.r; V.hh = pad(h); V.mm = pad(m); V.ss = pad(s); V.clk = V.hh + ':' + V.mm;
    V.date = n.getUTCFullYear() + '. ' + (n.getUTCMonth() + 1) + '. ' + n.getUTCDate() + '. (' + DAYS[n.getUTCDay()] + ')';
    V.dateK = (n.getUTCMonth() + 1) + '월 ' + n.getUTCDate() + '일 ' + DAYS[n.getUTCDay()] + '요일';
    V.ask = '문의: 회원홍보자산실';
    if (mode === 'room') {
      V.title = P.x; V.when = P.d; V.mgr = P.m; V.mgrV = String(P.m || '').replace(/^\s*담당\s*[:：]\s*/, '');
      V.next = Nm >= 0 && P.y ? P.n : ''; V.nextTitle = V.next ? P.y : ''; V.nx = V.next ? '다음 ' + P.n + '  ' + P.y : '';
      V.remain = '';
      if (Sm < 0 || Em < 0) { st = 'now'; V.st = '오늘의 일정'; }
      else if (sec < Sm * 60) { left = Sm * 60 - sec; st = 'soon'; V.st = left > 3600 ? P.s + ' 시작' : Math.ceil(left / 60) + '분 후 시작'; }
      else if (sec < Em * 60) { st = 'now'; V.st = '진행 중'; f = (sec - Sm * 60) / Math.max(60, (Em - Sm) * 60); if (Em < 1440) V.remain = dur(Em * 60 - sec) + ' 남음'; }
      else { st = 'done'; V.st = '종료'; f = 1; }
    } else {
      st = 'free'; V.st = '지금 이용 가능';
      V.how = P.s === 'crs' ? '예약: 강의실 예약관리 시스템' : '예약: 그룹웨어 공용설비예약';
      if (Nm >= 0) {
        left = Nm * 60 - sec; if (left < 0) left = 0;
        if (startLeft < 0 || left > startLeft) startLeft = Math.max(left, 1);
        V.next = P.n; V.nextTitle = P.x || '';
        V.left = left > 0 ? ((left >= 3600 ? Math.floor(left / 3600) + '시간 ' : '') + Math.floor((left % 3600) / 60) + '분 ' + pad(left % 60) + '초 남음') : '곧 시작';
        f = left / startLeft;
      } else { V.next = ''; V.nextTitle = ''; V.left = ''; }
    }
    return { h: h, m: m, s: s, sec: sec, ms: n.getUTCMilliseconds(), st: st, f: f, S: Sm, E: Em, N: Nm };
  }
  function tick() {
    var n = now(), I = compute(n), k, i, els, c, on;
    for (k in V) if (V.hasOwnProperty(k) && V[k] !== last[k]) {
      els = binds[k] || [];
      for (i = 0; i < els.length; i++) if (!(opt.set && opt.set(els[i], k, V[k], last[k]))) els[i].innerHTML = TM[k] ? tm(V[k]) : esc(V[k]);
      last[k] = V[k];
    }
    for (i = 0; i < conds.length; i++) { c = conds[i]; on = !!V[c.k] === c.want; if (on !== c.on) { c.el.style.display = on ? '' : 'none'; c.on = on; } }
    for (i = 0; i < bars.length; i++) { bars[i].style.webkitTransform = 'scaleX(' + I.f.toFixed(4) + ')'; bars[i].style.transform = 'scaleX(' + I.f.toFixed(4) + ')'; }
    c = baseCls + ' m-' + mode + ' st-' + I.st;
    if (c !== lastCls) { stage.className = c; lastCls = c; if (opt.state) opt.state(I.st, V); }
    if (opt.tick) opt.tick(I, V);
  }
  function sync() {
    try {
      var x = new XMLHttpRequest(), t0 = new Date().getTime();
      x.open('HEAD', location.pathname + '?t=' + t0, true);
      x.onreadystatechange = function () { if (x.readyState !== 4) return; var d = Date.parse(x.getResponseHeader('Date') || ''); if (!isNaN(d)) offset = d + 500 - (t0 + new Date().getTime()) / 2; };
      x.send(null);
    } catch (e) { }
  }
  // fixed 1920 x 1080 stage scaled to the window (devices draw pages at different sizes)
  function fit() {
    var w = window.innerWidth || 1920, h = window.innerHeight || 1080, k = Math.min(w / 1920, h / 1080);
    var tf = 'translate(' + Math.round((w - 1920 * k) / 2) + 'px,' + Math.round((h - 1080 * k) / 2) + 'px) scale(' + k + ')';
    stage.style.webkitTransform = tf; stage.style.transform = tf;
  }
  // largest font size (max..min) at which el is no taller than boxH; el needs a fixed width
  api.fitText = function (el, boxH, max, min, step) {
    var fs = max; el.style.width = ''; el.style.marginLeft = ''; el.style.fontSize = fs + 'px';   // width back first (Fit.balance narrows it)
    while (fs > min && el.offsetHeight > boxH) { fs -= (step || 4); el.style.fontSize = fs + 'px'; }
    return fs;
  };
  // title: largest size that fits, then lines balanced (no lonely last word), see ../fit.js
  api.fitTitle = function (el, boxH, max, min, step) {
    var fs = api.fitText(el, boxH, max, min, step);
    if (window.Fit) Fit.balance(el);
    return fs;
  };
  // largest font size at which a one-line el (white-space: nowrap, width auto) is no wider than maxW
  api.fitLine = function (el, maxW, max, min) {
    var fs = max; el.style.fontSize = fs + 'px';
    while (fs > min && el.offsetWidth > maxW) { fs -= 2; el.style.fontSize = fs + 'px'; }
    return fs;
  };
  api.tm = tm; api.$ = $; api.q = q; api.esc = esc; api.pad = pad; api.mode = mode; api.P = P; api.V = V;
  // opt: set(el, key, value, old) -> true when the template drew it itself; tick(info, V); state(st, V); layout() (text fitting, run again after fonts load)
  api.start = function (o) {
    opt = o || {}; stage = $('stage'); baseCls = stage.className || '';
    var other = $(mode === 'room' ? 'v-idle' : 'v-room'), i, els, k;
    if (other) other.parentNode.removeChild(other);
    els = stage.querySelectorAll('[data-k]');
    for (i = 0; i < els.length; i++) { k = els[i].getAttribute('data-k'); (binds[k] = binds[k] || []).push(els[i]); }
    els = stage.querySelectorAll('[data-if]'); for (i = 0; i < els.length; i++) conds.push({ el: els[i], k: els[i].getAttribute('data-if'), want: true, on: null });
    els = stage.querySelectorAll('[data-ifnot]'); for (i = 0; i < els.length; i++) conds.push({ el: els[i], k: els[i].getAttribute('data-ifnot'), want: false, on: null });
    els = stage.querySelectorAll('[data-bar]'); for (i = 0; i < els.length; i++) bars.push(els[i]);
    var css = document.createElement('style'); css.innerHTML = '.cl{font-style:normal;display:inline-block;margin:0 .045em}#stage *:after,#stage *:before{-webkit-box-sizing:border-box;box-sizing:border-box}'; document.getElementsByTagName('head')[0].appendChild(css);
    fit(); window.onresize = fit;
    if (isDemo) {   // sample data only: a small switch between the two screens (never shown on a real screen address)
      var sw = document.createElement('div'), cur = mode === 'room';
      sw.style.cssText = 'position:fixed;left:50%;bottom:10px;margin-left:-170px;width:340px;z-index:99;text-align:center;font:600 15px/34px sans-serif;background:rgba(0,0,0,.72);color:#fff;border-radius:18px';
      sw.innerHTML = '예시 ' + '<a href="?demo=idle" style="margin:0 8px;color:' + (cur ? '#9cc8ff' : '#ffd24a') + '">대기 화면</a>' + '<a href="?demo=room" style="margin:0 8px;color:' + (cur ? '#ffd24a' : '#9cc8ff') + '">예약 안내 화면</a>';
      document.body.appendChild(sw);
    }
    tick();
    if (opt.layout) { opt.layout(); setTimeout(opt.layout, 700); setTimeout(opt.layout, 2500); }
    sync(); setInterval(sync, 10 * 60 * 1000);
    setInterval(tick, 250);
  };
  return api;
})();
