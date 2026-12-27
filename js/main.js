/* =========================================================
   main.js — COOL GOOD GUY · 『멋진 남자가 되는 법』
   게이트 오픈 · 지연 로드 · 스크롤 패럴랙스 · reveal · 공유 · 모달 · 오디오 글루
   (기술 엔진: jungyuworld.github.io f16f087 구조 승계, 콘텐츠·연출 100% 신작)
   ========================================================= */
(function () {
  'use strict';
  var doc = document;
  var root = doc.documentElement;
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  /* ================= 0a. iOS 롱프레스 콜아웃·이미지 선택·드래그 차단 ================= */
  doc.addEventListener('contextmenu', function (e) {
    var t = e.target;
    if (t && t.closest && t.closest('.cut, .art-hold, .opening, canvas, img')) e.preventDefault();
  });
  doc.addEventListener('dragstart', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'IMG' || (t.closest && t.closest('.cut, .art-hold, .opening')))) e.preventDefault();
  });
  $$('.cut img, .opening img, .hero-art-fallback').forEach(function (im) { im.setAttribute('draggable', 'false'); });

  /* ================= 0. opening gate — 대리석 먼지 불빛(.hero-star)이 로딩 게이트 =================
     웹폰트(document.fonts.load) + hero 이미지 디코드 + 초반 컷 포스터(c01·c02)가 준비된 순간
     html.ready → 빛 번짐(starFlash) + 타이틀 상승.  안전 상한 3초(헤드 인라인 타이머)와 이중화. */
  var GATE_MAX = 3000;
  var gateOpenedLocal = false;
  var warmStarted = false;

  function gateOpen(why) {
    if (gateOpenedLocal) return;
    gateOpenedLocal = true;
    try { clearTimeout(window.__gateFailsafe); } catch (e) {}
    window.__gateOpened = true;
    root.classList.remove('is-gate');
    root.classList.add('ready');
    window.__gateWhy = window.__gateWhy || why;
    window.__gateOpenedAt = Math.round(performance.now());
    startDeferredLoader();
    startAudio();
    scheduleWarmup();
  }

  var audioStarted = false;
  function startAudio() {
    if (audioStarted || !window.AudioEngine) return;
    audioStarted = true;
    window.AudioEngine.bindGesture();
    window.AudioEngine.init();
  }

  /* 아래 컷 이미지는 data-src 로 미뤄 두고 게이트가 열린 뒤에만 당긴다 (게이트 중에는 폰트·hero·c01·c02 만) */
  var deferredImgs = $$('img[data-src]');
  var deferredIO = null;
  function loadDeferred(im) {
    if (!im || im.getAttribute('src')) return;
    var src = im.getAttribute('data-src');
    if (src) im.setAttribute('src', src);
  }
  function startDeferredLoader() {
    if (!('IntersectionObserver' in window)) { deferredImgs.forEach(loadDeferred); return; }
    if (deferredIO) return;
    deferredIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { loadDeferred(en.target); deferredIO.unobserve(en.target); }
      });
    }, { rootMargin: '60% 0px 60% 0px', threshold: 0 });
    deferredImgs.forEach(function (im) { deferredIO.observe(im); });
  }

  function imgReady(im) {
    return new Promise(function (res) {
      if (!im) { res(); return; }
      var done = function () {
        if (im.decode) im.decode().then(res, res); else res();
      };
      if (im.complete && im.naturalWidth) done();
      else { im.addEventListener('load', done, { once: true }); im.addEventListener('error', res, { once: true }); }
    });
  }

  var heroImg = $('.hero-art-fallback');
  var earlyImgs = [heroImg, $('#ch1 .art-fallback'), $('#ch2 .art-fallback')].filter(Boolean);

  (function startGate() {
    if (window.__gateOpened) { gateOpen('preopened'); return; }
    var waits = [];
    try {
      if (doc.fonts && doc.fonts.load) {
        waits.push(doc.fonts.load('400 1em "Cool Serif"', '멋진 남자가 되는 법'));
        waits.push(doc.fonts.load('400 1em "Cool Sans"', '오늘의 끌'));
        waits.push(doc.fonts.load('600 1em "Cinzel"', 'i'));
      }
    } catch (e) {}
    earlyImgs.forEach(function (im) { waits.push(imgReady(im)); });
    var left = Math.max(0, GATE_MAX - performance.now());
    Promise.race([
      Promise.all(waits.map(function (p) { return p && p.then ? p : Promise.resolve(); })),
      new Promise(function (res) { setTimeout(res, left); })
    ]).then(function () { gateOpen('ready'); });
  })();

  /* ================= 0b. 게이트가 열린 직후: 아래 컷 이미지를 순서대로 워밍업 ================= */
  function scheduleWarmup() {
    if (warmStarted) return;
    warmStarted = true;
    var go = function () { setTimeout(runWarmup, 250); };
    if (window.requestIdleCallback) { try { requestIdleCallback(go, { timeout: 1500 }); return; } catch (e) {} }
    go();
  }
  function runWarmup() {
    if (root.classList.contains('is-gate')) return;
    var conn = navigator.connection || {};
    if (conn.saveData) return;
    var imgs = deferredImgs.slice();
    var vi = 0;
    function nextImg() {
      if (vi >= imgs.length) return;
      var im = imgs[vi++];
      if (im.complete && im.naturalWidth) { nextImg(); return; }
      if (!im.getAttribute('src')) loadDeferred(im);
      var done = false;
      var fin = function () { if (done) return; done = true; nextImg(); };
      im.addEventListener('load', fin, { once: true });
      im.addEventListener('error', fin, { once: true });
      setTimeout(fin, 2200);
      if (im.decode) im.decode().then(fin, function () {});
    }
    nextImg();
  }

  /* ================= 1. reveal on scroll ================= */
  var revealEls = $$('.reveal, .silence-line');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach(function (el) {
      var sibs = el.parentNode ? Array.prototype.slice.call(el.parentNode.children).filter(function (c) {
        return c.classList.contains('reveal');
      }) : [];
      var idx = sibs.indexOf(el);
      if (idx > 0) el.style.transitionDelay = (Math.min(idx, 4) * 0.16).toFixed(2) + 's';
      io.observe(el);
    });
  } else {
    revealEls.forEach(function (el) { el.classList.add('in'); });
  }

  /* ================= 2. scroll state, zones, moods ================= */
  var sections = $$('[data-zone]');
  var activeZone = 'opening';
  var scrollY = window.pageYOffset || 0;
  var vh = window.innerHeight;

  var MOODS = {
    opening: 'silver', marmor: 'void', hall: 'mist', creation: 'beam', jaw: 'silver',
    weight: 'stone', colossus: 'silver', overhead: 'beam', thinker: 'shade', stride: 'frost',
    atlas: 'beam', chisel: 'mist', silence: 'void', reveal: 'white'
  };
  var COSMOS_TINT = {
    void: [0.92, 0.94, 1.0], silver: [1.0, 1.0, 1.02], mist: [0.96, 0.98, 1.04], stone: [0.9, 0.9, 0.9],
    beam: [1.06, 1.05, 1.0], shade: [0.8, 0.8, 0.82], frost: [0.94, 0.99, 1.08], white: [1.08, 1.08, 1.06]
  };
  var moodEls = $$('.mood i');
  function setMood(zone) {
    var m = MOODS[zone] || 'void';
    moodEls.forEach(function (el) { el.classList.toggle('on', el.getAttribute('data-m') === m); });
    var t = COSMOS_TINT[m] || [1, 1, 1];
    if (window.Cosmos && window.Cosmos.setMood) window.Cosmos.setMood(t[0], t[1], t[2]);
  }
  setMood('opening');

  function updateActiveZone() {
    var mid = scrollY + vh * 0.5;
    var best = null;
    for (var i = 0; i < sections.length; i++) {
      var s = sections[i];
      var top = s.offsetTop;
      if (mid >= top && mid < top + s.offsetHeight) { best = s; break; }
    }
    if (!best) {
      var bd = Infinity;
      for (var j = 0; j < sections.length; j++) {
        var c = sections[j].offsetTop + sections[j].offsetHeight / 2;
        var d = Math.abs(c - mid);
        if (d < bd) { bd = d; best = sections[j]; }
      }
    }
    var z = best ? best.getAttribute('data-zone') : 'opening';
    if (z !== activeZone) {
      activeZone = z;
      if (window.FX) window.FX.setZone(z);
      setMood(z);
    }
  }

  /* ================= 3. scroll arrow ================= */
  var scrollArrow = doc.getElementById('scrollArrow');
  function updateArrow() {
    if (!scrollArrow) return;
    scrollArrow.classList.toggle('gone', scrollY > 40);
  }

  /* ================= 4. cut measure ================= */
  var cutEls = $$('.cut');
  var measured = [];
  function measure() {
    vh = window.innerHeight;
    var sy = window.pageYOffset || doc.documentElement.scrollTop;
    measured = cutEls.map(function (el, i) {
      var r = el.getBoundingClientRect();
      return { el: el, art: el.querySelector('.art-fallback'), top: r.top + sy, h: r.height, i: i, lp: null, lsc: null };
    });
  }
  measure();
  window.addEventListener('resize', function () { measure(); onScroll(); }, { passive: true });
  window.addEventListener('orientationchange', function () { setTimeout(measure, 300); }, { passive: true });
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(measure);
  setTimeout(measure, 700);
  setTimeout(measure, 2200);

  /* ================= 5. scroll handler ================= */
  var heroStage = $('.hero-stage');
  function onScroll() {
    scrollY = window.pageYOffset || doc.documentElement.scrollTop;
    vh = window.innerHeight;
    var max = doc.documentElement.scrollHeight - vh;
    var p = max > 0 ? scrollY / max : 0;
    if (window.Cosmos) window.Cosmos.setScroll(p);
    updateActiveZone();
    updateArrow();
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ================= 6. pointer tracking ================= */
  doc.addEventListener('pointermove', function (e) {
    if (window.FX) window.FX.setPointer(e.clientX, e.clientY, true);
  }, { passive: true });
  doc.addEventListener('pointerleave', function () {
    if (window.FX) window.FX.setPointer(-999, -999, false);
  }, { passive: true });

  /* ================= 7. opening — dust burst on touch ================= */
  var opening = doc.getElementById('opening');
  if (opening) {
    opening.addEventListener('pointerdown', function (e) {
      if (e.target.closest && e.target.closest('button, a')) return;
      if (window.FX) window.FX.starBurst(e.clientX, e.clientY);
      if (window.AudioEngine && window.AudioEngine.unlocked) window.AudioEngine.sfxWhoosh();
    });
  }

  /* ================= 11. REVEAL — slam-in + light flash ================= */
  var revealStage = doc.getElementById('revealStage');
  if (revealStage && 'IntersectionObserver' in window) {
    var revealInner = revealStage.querySelector('.reveal-inner');
    var revealFired = false;
    function fireReveal() {
      if (revealFired) return;
      revealFired = true;
      revealStage.classList.add('is-live');
      var flash = doc.createElement('div');
      flash.className = 'flashfx'; flash.setAttribute('aria-hidden', 'true');
      doc.body.appendChild(flash);
      requestAnimationFrame(function () { flash.classList.add('go'); });
      setTimeout(function () { if (flash.parentNode) flash.parentNode.removeChild(flash); }, 1200);
      if (window.FX) {
        var cx = window.innerWidth / 2, cy = window.innerHeight * 0.42;
        window.FX.goldBurst(cx, cy, 40);
        window.FX.setPlush(cx, cy);
      }
      if (window.AudioEngine && window.AudioEngine.unlocked) window.AudioEngine.sfxChime();
    }
    var ioR = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { ioR.disconnect(); fireReveal(); }
      });
    }, { threshold: 0.22, rootMargin: '0px 0px -12% 0px' });
    ioR.observe(revealInner || revealStage);
  } else if (revealStage) {
    revealStage.classList.add('is-live');
  }

  /* ================= 12. 『멋진 남자가 되는 법』 CTA / modal ================= */
  var toastEl = doc.getElementById('toast');
  var toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  }

  var CFG = window.COOLGOODGUY_CONFIG || {};
  var SET_URL = (CFG.PRODUCT_URL || '').trim();
  var setModal = doc.getElementById('setModal');
  var setCta = doc.getElementById('jungyu-set-cta');
  function openSetModal() {
    if (!setModal) return;
    setModal.hidden = false;
    var mImg = setModal.querySelector('img[data-src]');
    if (mImg && !mImg.getAttribute('src')) mImg.setAttribute('src', mImg.getAttribute('data-src'));
    requestAnimationFrame(function () { setModal.classList.add('open'); });
    showToast('『멋진 남자가 되는 법』 1,990원 — 스마트스토어 오픈 준비 중');
    if (window.AudioEngine && window.AudioEngine.unlocked) window.AudioEngine.sfxChime();
    var c = setModal.querySelector('.modal-close');
    if (c) c.focus({ preventScroll: true });
  }
  function closeSetModal() {
    if (!setModal) return;
    setModal.classList.remove('open');
    setTimeout(function () { setModal.hidden = true; }, 280);
  }
  if (setCta) {
    if (SET_URL) {
      setCta.setAttribute('href', SET_URL);
      setCta.setAttribute('target', '_blank');
      setCta.setAttribute('rel', 'noopener noreferrer');
      setCta.removeAttribute('aria-haspopup');
      setCta.removeAttribute('role');
      setCta.setAttribute('aria-label', '『멋진 남자가 되는 법』 보러가기 · 1,990원 (새 탭에서 열림)');
    } else {
      setCta.setAttribute('href', '#');
      setCta.addEventListener('click', function (e) { e.preventDefault(); openSetModal(); });
      setCta.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openSetModal(); }
      });
    }
  }
  if (setModal) {
    setModal.addEventListener('click', function (e) {
      var t = e.target;
      if (t && t.getAttribute && t.getAttribute('data-close')) closeSetModal();
    });
    doc.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !setModal.hidden) closeSetModal();
    });
  }

  /* ================= 13. share ================= */
  var SITE_URL = (CFG.SITE_URL || 'https://coolgoodguy.github.io/').trim();
  function fallbackCopy(text) {
    var ta = doc.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0;';
    doc.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = doc.execCommand('copy'); } catch (e) { ok = false; }
    doc.body.removeChild(ta);
    return ok;
  }
  var shareBtn = doc.getElementById('shareBtn');
  if (shareBtn) {
    var shareLabel = shareBtn.textContent;
    var shareTimer = null;
    var showCopied = function () {
      shareBtn.textContent = '복사됨';
      clearTimeout(shareTimer);
      shareTimer = setTimeout(function () { shareBtn.textContent = shareLabel; }, 1500);
    };
    shareBtn.addEventListener('click', function () {
      if (navigator.share) {
        navigator.share({ title: '멋진 남자가 되는 법 — COOL GOOD GUY', url: SITE_URL }).catch(function () {});
        return;
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(SITE_URL).then(showCopied).catch(function () {
          if (fallbackCopy(SITE_URL)) showCopied(); else showToast('주소를 길게 눌러 복사해 주세요');
        });
      } else if (fallbackCopy(SITE_URL)) {
        showCopied();
      } else {
        showToast('주소를 길게 눌러 복사해 주세요');
      }
    });
  }

  /* ================= 14. audio ================= */
  var bgmToggle = doc.getElementById('bgmToggle');
  if (bgmToggle) {
    bgmToggle.addEventListener('click', function () {
      if (window.AudioEngine) window.AudioEngine.toggle();
    });
  }
  if (gateOpenedLocal) startAudio();

  /* ================= 14b. lossless offscreen pause ================= */
  if ('IntersectionObserver' in window) {
    var pauseEls = $$('.cut, .opening, .reveal-stage');
    var ioOff = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('is-off', !en.isIntersecting); });
    }, { rootMargin: '12% 0px 12% 0px', threshold: 0 });
    var ioNear = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { en.target.classList.toggle('is-near', en.isIntersecting); });
    }, { rootMargin: '35% 0px 35% 0px', threshold: 0 });
    pauseEls.forEach(function (el) { ioOff.observe(el); ioNear.observe(el); });
  }

  /* ================= 15. rAF life loop ================= */
  var lastNow = performance.now();
  var lastHeroKey = '';

  function frame(now) {
    requestAnimationFrame(frame);
    if (doc.hidden) { lastNow = now; return; }
    lastNow = now;
    var vhNow = window.innerHeight || vh;

    if (!reduced) {
      /* opening hero — lag + zoom-in = pulled into the statue */
      if (heroStage) {
        var hp = clamp(scrollY / vhNow, 0, 1.5);
        var heroKey = scrollY.toFixed(1) + '|' + hp.toFixed(4);
        if (heroKey !== lastHeroKey) {
          lastHeroKey = heroKey;
          heroStage.style.transform = 'translate3d(0,' + (scrollY * 0.06).toFixed(1) + 'px,0) scale(' + (1 + hp * 0.04).toFixed(4) + ')';
          var heroOp = clamp(1 - Math.max(0, hp - 0.45) / 0.36, 0, 1).toFixed(3);
          heroStage.style.opacity = heroOp;
        }
      }
      /* cuts — scroll-linked life: breathing scale (매우 은은하게) */
      for (var i = 0; i < measured.length; i++) {
        var m = measured[i];
        if (!m.art) continue;
        var screenTop = m.top - scrollY;
        if (screenTop > vhNow * 1.4 || screenTop + m.h < -vhNow * 0.5) continue;
        var mid = scrollY + vhNow / 2;
        var p = clamp((mid - (m.top + m.h / 2)) / ((m.h + vhNow) / 2), -1, 1);
        if (m.lp === null || Math.abs(p - m.lp) > 0.008) {
          m.lp = p;
          m.el.style.setProperty('--p', p.toFixed(3));
          var sc = 1.002 + 0.016 * (1 - Math.abs(p));
          if (m.lsc === null || Math.abs(sc - m.lsc) > 0.0006) {
            m.lsc = sc;
            m.art.style.transform = 'scale(' + sc.toFixed(4) + ')';
          }
        }
      }
    }
  }
  requestAnimationFrame(frame);
})();
