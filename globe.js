// Futuristic 3D globe (CSS 3D only, ES5 - old Android WebView): meridians, dotted latitudes (city lights),
// glowing core and atmosphere, a scan ring sweeping pole to pole, and two full orbits with satellites.
// usage: Globe(containerElement, sizePx)
(function () {
  var css =
    '.gb{position:absolute;-webkit-perspective:2000px;perspective:2000px}' +
    '.gb .atmo{position:absolute;border-radius:50%;background:-webkit-radial-gradient(center,circle,rgba(0,0,0,0) 46%,rgba(80,170,255,.28) 50%,rgba(106,92,255,.16) 58%,rgba(106,92,255,0) 70%);background:radial-gradient(circle,rgba(0,0,0,0) 46%,rgba(80,170,255,.28) 50%,rgba(106,92,255,.16) 58%,rgba(106,92,255,0) 70%);-webkit-animation:gbBreathe 7s ease-in-out infinite alternate;animation:gbBreathe 7s ease-in-out infinite alternate}' +
    '.gb .core{position:absolute;border-radius:50%;background:-webkit-radial-gradient(38% 34%,circle,rgba(255,226,150,.55) 0%,rgba(255,150,90,.22) 30%,rgba(60,90,200,.10) 60%,rgba(20,20,60,0) 72%);background:radial-gradient(circle at 38% 34%,rgba(255,226,150,.55) 0%,rgba(255,150,90,.22) 30%,rgba(60,90,200,.10) 60%,rgba(20,20,60,0) 72%)}' +
    '.gb .w,.gb .tilt,.gb .spin,.gb .pl,.gb .rot{position:absolute;left:0;top:0;width:100%;height:100%;-webkit-transform-style:preserve-3d;transform-style:preserve-3d}' +
    '.gb .tilt{-webkit-transform:rotateX(-16deg) rotateZ(12deg);transform:rotateX(-16deg) rotateZ(12deg)}' +
    '.gb .spin{-webkit-animation:gbSpin 46s linear infinite;animation:gbSpin 46s linear infinite}' +
    '.gb i{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:50%;-webkit-box-sizing:border-box;box-sizing:border-box}' +
    '.gb i.m{border:1.5px solid rgba(120,200,255,.26)}' +
    '.gb i.m.h{border-color:rgba(255,194,51,.55)}' +
    '.gb i.l{border:4px dotted rgba(255,255,255,.55)}' +
    '.gb i.e{border:2px solid rgba(255,194,51,.75)}' +
    '.gb .scan{position:absolute;left:0;top:0;width:100%;height:100%;-webkit-animation:gbScan 9s ease-in-out infinite alternate;animation:gbScan 9s ease-in-out infinite alternate}' +
    '.gb .scan i{border:3px solid rgba(0,229,255,.85);box-shadow:0 0 18px rgba(0,229,255,.7),inset 0 0 18px rgba(0,229,255,.5)}' +
    '.gb .orb1{-webkit-transform:rotateX(74deg) rotateY(-8deg) scale(1.32);transform:rotateX(74deg) rotateY(-8deg) scale(1.32)}' +
    '.gb .orb2{-webkit-transform:rotateX(62deg) rotateY(38deg) scale(1.16);transform:rotateX(62deg) rotateY(38deg) scale(1.16)}' +
    '.gb .pl i.o{border:1.5px solid rgba(255,255,255,.18)}' +
    '.gb .orb2 i.o{border-color:rgba(255,79,139,.22)}' +
    '.gb .rot{-webkit-animation:gbRot 14s linear infinite;animation:gbRot 14s linear infinite}' +
    '.gb .orb2 .rot{-webkit-animation-duration:22s;animation-duration:22s;-webkit-animation-direction:reverse;animation-direction:reverse}' +
    '.gb b{position:absolute;left:50%;top:0;width:18px;height:18px;margin:-9px 0 0 -9px;border-radius:50%;background:#fff;box-shadow:0 0 22px 8px rgba(0,229,255,.9)}' +
    '.gb .orb2 b{width:13px;height:13px;margin:-6px 0 0 -6px;box-shadow:0 0 20px 7px rgba(255,79,139,.9)}' +
    '@-webkit-keyframes gbSpin{to{-webkit-transform:rotateY(360deg)}}@keyframes gbSpin{to{transform:rotateY(360deg)}}' +
    '@-webkit-keyframes gbRot{to{-webkit-transform:rotateZ(360deg)}}@keyframes gbRot{to{transform:rotateZ(360deg)}}' +
    '@-webkit-keyframes gbBreathe{from{opacity:.65;-webkit-transform:scale(.97)}to{opacity:1;-webkit-transform:scale(1.04)}}@keyframes gbBreathe{from{opacity:.65;transform:scale(.97)}to{opacity:1;transform:scale(1.04)}}';
  // scan ring: a latitude ring moving pole to pole (radius follows the sphere)
  var kf = '', kfw = '', st = [[0, -0.92], [12.5, -0.7], [25, -0.38], [37.5, -0.13], [50, 0], [62.5, 0.13], [75, 0.38], [87.5, 0.7], [100, 0.92]];
  function scanKf(R) {
    var a = '', b = '';
    for (var k = 0; k < st.length; k++) {
      var y = st[k][1], t = 'translateY(' + Math.round(y * R) + 'px) rotateX(90deg) scale(' + Math.sqrt(1 - y * y).toFixed(3) + ')';
      a += st[k][0] + '%{-webkit-transform:' + t + '}'; b += st[k][0] + '%{transform:' + t + '}';
    }
    return '@-webkit-keyframes gbScan{' + a + '}@keyframes gbScan{' + b + '}';
  }
  var added = false;
  window.Globe = function (box, size) {
    var R = size / 2;
    if (!added) { var s = document.createElement('style'); s.innerHTML = css + scanKf(R); document.getElementsByTagName('head')[0].appendChild(s); added = true; }
    function el(tag, cls, parent, tf) { var e = document.createElement(tag); if (cls) e.className = cls; if (tf) { e.style.webkitTransform = tf; e.style.transform = tf; } parent.appendChild(e); return e; }
    var g = el('div', 'gb', box); g.style.width = size + 'px'; g.style.height = size + 'px';
    var at = el('div', 'atmo', g); at.style.left = at.style.top = Math.round(-size * 0.2) + 'px'; at.style.width = at.style.height = Math.round(size * 1.4) + 'px';
    var co = el('div', 'core', g); co.style.left = co.style.top = '0'; co.style.width = co.style.height = size + 'px';
    var w = el('div', 'w', g), tilt = el('div', 'tilt', w), spin = el('div', 'spin', tilt), k;
    for (k = 0; k < 12; k++) el('i', 'm' + (k % 4 === 0 ? ' h' : ''), spin, 'rotateY(' + (k * 15) + 'deg)');
    var lat = [-0.78, -0.5, -0.22, 0.22, 0.5, 0.78];
    for (k = 0; k < lat.length; k++) el('i', 'l', spin, 'translateY(' + Math.round(lat[k] * R) + 'px) rotateX(90deg) scale(' + Math.sqrt(1 - lat[k] * lat[k]).toFixed(3) + ')');
    el('i', 'e', spin, 'rotateX(90deg)');                     // equator
    var sc = el('div', 'scan', tilt); el('i', '', sc);         // scan ring
    var o1 = el('div', 'pl orb1', tilt); el('i', 'o', o1); var r1 = el('div', 'rot', o1); el('b', '', r1);
    var o2 = el('div', 'pl orb2', tilt); el('i', 'o', o2); var r2 = el('div', 'rot', o2); el('b', '', r2);
    return g;
  };
})();
