// Text fitting shared by every screen (room, idle, lobby pages). ES5 only (old Android WebView).
// Rules (2026-12-08): Korean text breaks only between words (word-break: keep-all), never inside a word and never a
// line of one letter. Text that is too long first gets smaller (down to a minimum), then breaks in two at a natural
// point ("&", "·", "/", a space, before "센터"...), and only as the last resort is cut with "…".
var Fit = (function () {
  var api = {}, SUF = ['센터', '본부', '사업단', '연구원', '연구소', '위원회', '사무국'];
  function css(el, p) { return window.getComputedStyle(el, null)[p]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // the size from the style sheet, kept on the element so that fitting again does not shrink twice
  function base(el) {
    var f = el.getAttribute('data-fs0');
    if (!f) { f = parseFloat(css(el, 'fontSize')); el.setAttribute('data-fs0', f); }
    return +f;
  }
  // bottom edge of el inside box, from the layout (offsets), so entrance animations (transforms) do not count; -1 if not inside
  function below(el, box) {
    var y = el.offsetHeight, e = el;
    while (e && e !== box) { y += e.offsetTop; e = e.offsetParent; }
    return e === box ? y : -1;
  }
  function size(el, fs, ratio) { el.style.fontSize = fs + 'px'; if (ratio) el.style.lineHeight = Math.round(fs * ratio) + 'px'; }

  // same number of lines at the narrowest width, so the last line is not one lonely word ("회의" alone under a full line)
  api.balance = function (el) {
    el.style.width = ''; el.style.marginLeft = '';
    var W = el.clientWidth, H = el.scrollHeight, lh = parseFloat(css(el, 'lineHeight')) || parseFloat(css(el, 'fontSize')) * 1.2, lo, hi, mid;
    if (!W || H < lh * 1.6) return;
    lo = Math.round(W * 0.35); hi = W;
    while (hi - lo > 3) { mid = (lo + hi) >> 1; el.style.width = mid + 'px'; if (el.scrollHeight > H + 1) lo = mid; else hi = mid; }
    el.style.width = hi + 'px';
    if (css(el, 'textAlign') === 'center') el.style.marginLeft = Math.round((W - hi) / 2) + 'px';
  };
  // a box of fixed height or max-height (overflow hidden): largest size (style sheet size .. min) at which nothing is
  // hidden, line height kept in proportion; then balanced
  api.box = function (el, min) {
    var fs = base(el), r = el.getAttribute('data-lh0');
    if (!r) { r = (parseFloat(css(el, 'lineHeight')) || fs * 1.25) / fs; el.setAttribute('data-lh0', r); }
    el.style.width = ''; el.style.marginLeft = '';
    size(el, fs, +r);
    while (fs > min && el.scrollHeight > el.clientHeight + 1) { fs -= 2; size(el, fs, +r); }
    api.balance(el);
    return fs;
  };
  // one line with a fixed or max width (overflow hidden, ellipsis in the style sheet): smaller first, "…" only below min
  api.line = function (el, min) {
    var fs = base(el);
    size(el, fs);
    while (fs > min && el.scrollWidth > el.clientWidth + 1) { fs -= 1; size(el, fs); }
    return el.scrollWidth <= el.clientWidth + 1;
  };
  // two parts at a natural point nearest the middle, or null (never inside a word)
  api.split = function (t) {
    t = String(t || '');
    var best = null, i, c, p, a, b, s, k, j;
    for (i = 1; i < t.length; i++) {
      c = t.charAt(i); p = t.charAt(i - 1);
      if (c === ' ' || c === '(' || '&·,/)'.indexOf(p) >= 0) {
        a = t.slice(0, i).replace(/\s+$/, ''); b = t.slice(i).replace(/^\s+/, '');
        if (a.length < 2 || b.length < 2) continue;
        s = Math.max(a.length, b.length);
        if (!best || s < best.s) best = { s: s, a: a, b: b };
      }
    }
    if (!best) for (k = 0; k < SUF.length; k++) { j = t.length - SUF[k].length; if (j >= 2 && t.slice(j) === SUF[k]) { best = { a: t.slice(0, j), b: SUF[k] }; break; } }
    return best ? [best.a, best.b] : null;
  };
  // given lines, one per row: largest size (max..min) at which every row is no wider than maxW (and the block no taller than maxH)
  api.lines = function (el, rows, maxW, max, min, maxH) {
    var h = [], i, fs = max, sp;
    for (i = 0; i < rows.length; i++) h.push('<span style="white-space:nowrap">' + esc(rows[i]) + '</span>');
    el.innerHTML = h.join('<br>'); el.style.whiteSpace = 'nowrap'; el.style.overflow = ''; el.style.textOverflow = '';
    sp = el.getElementsByTagName('span');
    function ok() { for (var n = 0; n < sp.length; n++) if (sp[n].offsetWidth > maxW + 1) return false; return !maxH || el.scrollHeight <= maxH + 1; }
    size(el, fs);
    while (fs > min && !ok()) { fs -= 1; size(el, fs); }
    return ok();
  };
  // a name or a department: one line if it fits at min or larger, else (two) two lines at a natural point, else a little
  // smaller on one line, else "…"
  api.words = function (el, text, maxW, max, min, two, maxH) {
    if (api.lines(el, [text], maxW, max, min, maxH)) return 1;
    var p = two ? api.split(text) : null;
    if (p && api.lines(el, p, maxW, max, min, maxH)) return 2;
    if (api.lines(el, [text], maxW, min, Math.round(min * 0.8), maxH)) return 1;
    el.style.overflow = 'hidden'; el.style.textOverflow = 'ellipsis'; el.style.maxWidth = maxW + 'px';
    return 0;
  };
  // "부서/이름" -> { d: 부서, n: 이름 } (no slash: the whole text is the name)
  api.mgr = function (v) {
    var s = String(v || '').replace(/^\s*담당\s*[:：]\s*/, ''), i = s.lastIndexOf('/');
    return i > 0 ? { d: s.slice(0, i), n: s.slice(i + 1) } : { d: '', n: s };
  };
  // cards of the lobby pages: titles kept whole (smaller, balanced), the "next" line smaller before "…"
  api.cards = function (box, titleSel, lineSel, titleMin, lineMin) {
    if (!box) return;
    var t = box.querySelectorAll(titleSel), l = box.querySelectorAll(lineSel), i;
    for (i = 0; i < l.length; i++) api.line(l[i], lineMin);
    for (i = 0; i < t.length; i++) {
      var el = t[i], c = el.parentNode, n = c.querySelector(lineSel), fs = api.box(el, titleMin), r = +el.getAttribute('data-lh0');
      // the card is too short (a two-line title pushes the next line below its edge): the title a little smaller.
      // Measured on the next line only: some cards carry shapes that stick out on purpose.
      while (n && fs > titleMin && below(n, c) > c.clientHeight + 1) { fs -= 2; size(el, fs, r); api.balance(el); }
    }
  };
  api.esc = esc;
  return api;
})();
