/* =========================================================
   cosmos.js — 흑백 대리석 먼지 / 별가루 필드 (B&W museum dust)
   ========================================================= */
(function () {
  'use strict';
  var cv = document.getElementById('cosmos');
  if (!cv) return;
  var ctx = cv.getContext('2d', { alpha: false });
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  var W = 0, H = 0;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tint = [1, 1, 1];
  var scrollP = 0, scrollVis = 0;

  var stars = [], motes = [];

  function rnd(a, b) { return a + Math.random() * (b - a); }

  function build() {
    var n = Math.round(Math.min(120, Math.max(48, (W * H) / 16000)));
    stars = [];
    for (var i = 0; i < n; i++) {
      stars.push({
        x: Math.random() * W, y: Math.random() * H,
        r: rnd(0.4, 1.5), a: rnd(0.08, 0.5), tw: rnd(0.0006, 0.0022), ph: Math.random() * 6.28
      });
    }
    motes = [];
    var m = Math.round(Math.min(36, Math.max(16, W / 16)));
    for (var j = 0; j < m; j++) {
      motes.push({
        x: Math.random() * W, y: Math.random() * H,
        r: rnd(0.7, 2.4), a: rnd(0.05, 0.28), vy: rnd(-0.12, -0.04), vx: rnd(-0.05, 0.05), ph: Math.random() * 6.28
      });
    }
  }

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    build();
  }

  var last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    var dt = Math.min(50, now - last); last = now;
    // smooth scroll parallax
    scrollVis += (scrollP - scrollVis) * 0.06;

    ctx.fillStyle = '#050505';
    ctx.fillRect(0, 0, W, H);

    var t = reduced ? 0 : now;
    // stars
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      var a = s.a * (0.62 + 0.38 * Math.sin(t * s.tw + s.ph));
      var y = (s.y - scrollVis * H * 0.12 + H) % H;
      ctx.globalAlpha = Math.max(0, a) * 0.85;
      ctx.fillStyle = tint[0] > 1.02 ? '#f2f4ff' : '#e9e9e6';
      ctx.beginPath(); ctx.arc(s.x, y, s.r, 0, 6.2832); ctx.fill();
    }
    // marble dust motes
    for (var j = 0; j < motes.length; j++) {
      var m = motes[j];
      if (!reduced) { m.y += m.vy * dt * 0.06; m.x += m.vx * dt * 0.06 + Math.sin((now * 0.0004) + m.ph) * 0.08; }
      if (m.y < -6) { m.y = H + 6; m.x = Math.random() * W; }
      if (m.x < -6) m.x = W + 6; else if (m.x > W + 6) m.x = -6;
      ctx.globalAlpha = m.a * (0.6 + 0.4 * Math.sin(now * 0.001 + m.ph));
      ctx.fillStyle = '#f4f3ef';
      ctx.beginPath(); ctx.arc(m.x, m.y, m.r, 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();
  requestAnimationFrame(frame);

  window.Cosmos = {
    setScroll: function (p) { scrollP = p || 0; },
    setMood: function (r, g, b) { tint = [r || 1, g || 1, b || 1]; },
    resize: resize
  };
})();
