/* =========================================================
   fx.js — 대리석 먼지 버스트 파티클 (monochrome dust FX)
   API 는 기존 엔진(main.js)과 동일한 이름을 유지한다.
   ========================================================= */
(function () {
  'use strict';
  var cv = document.createElement('canvas');
  cv.className = 'fx-canvas';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:33;pointer-events:none';
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  var DPR = Math.min(2, window.devicePixelRatio || 1);
  var W = 0, H = 0;
  var parts = [];
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pointer = { x: -999, y: -999, on: false };

  function resize() {
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  window.addEventListener('resize', resize, { passive: true });
  resize();

  function spawn(x, y, n, power, up) {
    if (reduced) return;
    for (var i = 0; i < n; i++) {
      var a = Math.random() * 6.2832;
      var sp = (0.3 + Math.random() * 1.0) * power;
      parts.push({
        x: x, y: y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - (up || 0.35) * power,
        r: 0.8 + Math.random() * 2.6,
        life: 0.7 + Math.random() * 0.9, age: 0,
        a: 0.35 + Math.random() * 0.5
      });
    }
    if (parts.length > 320) parts.splice(0, parts.length - 320);
  }

  var last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(50, now - last) / 1000; last = now;
    ctx.clearRect(0, 0, W, H);
    if (!parts.length) return;
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.age += dt;
      if (p.age >= p.life) { parts.splice(i, 1); continue; }
      p.vy += 24 * dt;            // 먼지는 천천히 가라앉는다
      p.vx *= (1 - 1.6 * dt);
      p.x += p.vx * dt * 60; p.y += p.vy * dt * 60;
      var k = 1 - p.age / p.life;
      ctx.globalAlpha = p.a * k * k;
      ctx.fillStyle = '#f6f4ef';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (0.5 + 0.5 * k), 0, 6.2832); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  requestAnimationFrame(frame);

  window.FX = {
    setZone: function () {},
    setPointer: function (x, y, on) { pointer.x = x; pointer.y = y; pointer.on = !!on; },
    starBurst: function (x, y) { spawn(x, y, 22, 3.4, 0.5); },
    goldBurst: function (x, y, n) { spawn(x, y, n || 26, 4.6, 0.7); },
    puff: function (x, y, n) { spawn(x, y, n || 3, 1.6, 0.8); },
    setGallop: function () {},
    setPlush: function () {},
    setZoneClip: function () {}
  };
})();
