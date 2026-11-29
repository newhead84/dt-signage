// Neon grid floor without CSS 3D (the old signage WebView and its remote capture do not show a rotateX plane).
// NeonFloor(el): el = the .floor box (its height = floor height, top edge = horizon). ES5, 2D transforms only.
//   lines running away  : thin boxes turned around the vanishing point (static)
//   lines coming closer : thin boxes moving down, slow at the horizon and fast near the viewer (1 / distance)
function NeonFloor(el, h) {   // h: floor height if the box is not laid out yet
  var H = h || el.offsetHeight, W = el.offsetWidth || 1920, CX = W / 2, k, d, css = '', id = 'nf' + H;
  if (!H) return;
  var FAR = 12, N = FAR - 1, CELL = 1.6, DUR = N * CELL;       // a line travels from 12x the near distance, one cell per 1.6 s
  var STOPS = [0, .3, .5, .65, .75, .83, .89, .93, .96, .98, 1];
  function kf(pre) {
    var s = '@' + pre + 'keyframes ' + id + ' {', i, t, y;
    for (i = 0; i < STOPS.length; i++) {
      t = STOPS[i]; y = H / (FAR - N * t);
      s += ' ' + (t * 100) + '% { ' + pre + 'transform: translateY(' + y.toFixed(1) + 'px) scaleY(' + (0.5 + 1.5 * y / H).toFixed(2) + '); }';
    }
    return s + ' }\n';
  }
  css += kf('-webkit-') + kf('');
  css += '.nf-v { position: absolute; top: 0; width: 3px; margin-left: -1px; background: rgba(41,240,255,.7); -webkit-transform-origin: 50% 0; transform-origin: 50% 0; }\n';
  css += '.nf-h { position: absolute; left: 0; top: -2px; width: 100%; height: 3px; background: rgba(255,61,242,.9); -webkit-animation: ' + id + ' ' + DUR + 's linear infinite; animation: ' + id + ' ' + DUR + 's linear infinite; }\n';
  var st = document.createElement('style'); st.appendChild(document.createTextNode(css)); document.getElementsByTagName('head')[0].appendChild(st);
  var box = document.createElement('div'), SP = H * 0.86, a;   // SP: cell width at the bottom edge
  box.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden';
  for (k = -34; k <= 34; k++) {
    a = Math.atan(k * SP / H);
    d = document.createElement('i'); d.className = 'nf-v';
    d.style.left = CX + 'px'; d.style.height = Math.ceil(H / Math.cos(a)) + 4 + 'px';
    d.style.webkitTransform = 'rotate(' + (-a).toFixed(4) + 'rad)'; d.style.transform = 'rotate(' + (-a).toFixed(4) + 'rad)';
    box.appendChild(d);
  }
  for (k = 0; k < N; k++) {
    d = document.createElement('i'); d.className = 'nf-h';
    d.style.webkitAnimationDelay = (-k * CELL) + 's'; d.style.animationDelay = (-k * CELL) + 's';
    box.appendChild(d);
  }
  el.insertBefore(box, el.firstChild);
}
