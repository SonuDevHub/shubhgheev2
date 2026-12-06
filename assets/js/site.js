// Indian Shepherds: progressive enhancements. Every page still works without this file:
// links go to real pages (cart.php, shop.php) and forms post normally.
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Dialogs: menu, search, cart drawer, quick view ---------- */
  var opener = null;
  function openDialog(id) {
    var d = document.getElementById(id);
    if (!d || typeof d.showModal !== 'function') return false;
    opener = document.activeElement;
    d.showModal();
    if (id === 'search-dialog') { var q = d.querySelector('input'); if (q) q.focus(); }
    var menuBtn = document.querySelector('.ish-menu-btn');
    if (id === 'site-drawer' && menuBtn) menuBtn.setAttribute('aria-expanded', 'true');
    return true;
  }
  document.querySelectorAll('[data-open]').forEach(function (el) {
    el.addEventListener('click', function (e) {
      if (openDialog(el.dataset.open)) e.preventDefault();
    });
  });
  var menuBtn = document.querySelector('.ish-menu-btn');
  if (menuBtn) menuBtn.addEventListener('click', function () { openDialog('site-drawer'); });

  document.querySelectorAll('dialog').forEach(function (d) {
    d.addEventListener('click', function (e) {
      // Click on the backdrop (the dialog element itself) closes it
      if (e.target === d) d.close();
    });
    d.addEventListener('close', function () {
      if (d.id === 'site-drawer' && menuBtn) menuBtn.setAttribute('aria-expanded', 'false');
      if (opener && opener.focus) opener.focus();
    });
    d.querySelectorAll('[data-close]').forEach(function (b) {
      b.addEventListener('click', function () { d.close(); });
    });
  });

  /* ---------- Products dropdown ---------- */
  document.querySelectorAll('.nav-dd').forEach(function (dd) {
    var btn = dd.querySelector('.nav-dd__btn');
    var set = function (open) {
      dd.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    };
    btn.addEventListener('click', function () { set(!dd.classList.contains('is-open')); });
    dd.addEventListener('focusout', function (e) { if (!dd.contains(e.relatedTarget)) set(false); });
    dd.addEventListener('keydown', function (e) { if (e.key === 'Escape') { set(false); btn.focus(); } });
  });

  /* ---------- Price display bound to size radios ---------- */
  function showPrice(root, radio) {
    var out = root.querySelector('[data-price-out]');
    if (out) {
      out.querySelector('[data-now]').textContent = radio.dataset.price;
      var mrp = out.querySelector('[data-mrp]');
      var off = out.querySelector('[data-off]');
      var pct = parseInt(radio.dataset.off || '0', 10);
      if (mrp) { mrp.innerHTML = '<span class="visually-hidden">MRP </span>' + radio.dataset.mrp; mrp.hidden = !pct; }
      if (off) { off.textContent = pct + '% off'; off.hidden = !pct; }
    }
    var btn = root.querySelector('[data-add-btn]');
    if (btn) {
      var inStock = radio.dataset.stock === '1';
      btn.disabled = !inStock;
      btn.textContent = inStock ? 'Add to cart' : 'Out of stock';
    }
  }
  function bindSizes(root) {
    root.querySelectorAll('input[name="size"]').forEach(function (radio) {
      radio.addEventListener('change', function () { showPrice(root, radio); });
    });
  }
  document.querySelectorAll('[data-product-card], [data-product-form]').forEach(bindSizes);

  /* ---------- Quick view ---------- */
  var qv = document.getElementById('quick-view');
  document.querySelectorAll('[data-quick-view]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      if (!qv || typeof qv.showModal !== 'function') {
        var d0 = JSON.parse(btn.dataset.quickView);
        window.location.href = d0.url;
        return;
      }
      var d = JSON.parse(btn.dataset.quickView);
      qv.querySelector('[data-qv-slug]').value = d.slug;
      qv.querySelector('[data-qv-name]').textContent = d.name;
      qv.querySelector('[data-qv-short]').textContent = d.short;
      qv.querySelector('[data-qv-tag]').textContent = d.tag;
      qv.querySelector('[data-qv-link]').href = d.url;
      var ul = qv.querySelector('[data-qv-bullets]');
      ul.innerHTML = '';
      d.bullets.forEach(function (b) { var li = document.createElement('li'); li.textContent = b; ul.appendChild(li); });
      var fs = qv.querySelector('[data-qv-sizes]');
      fs.innerHTML = '';
      var checked = null;
      d.sizes.forEach(function (s) {
        var label = document.createElement('label');
        label.className = 'ish-chip';
        var input = document.createElement('input');
        input.type = 'radio'; input.name = 'size'; input.value = s.size;
        input.dataset.price = s.price; input.dataset.mrp = s.mrp; input.dataset.off = s.off;
        input.dataset.stock = s.stock ? '1' : '0';
        if (s.size === d.size) { input.checked = true; checked = input; }
        var span = document.createElement('span');
        span.textContent = s.size;
        label.appendChild(input); label.appendChild(span);
        fs.appendChild(label);
      });
      bindSizes(qv);
      if (checked) showPrice(qv, checked);
      opener = btn;
      qv.showModal();
    });
  });

  /* ---------- Quantity stepper (product page) ---------- */
  document.querySelectorAll('[data-stepper]').forEach(function (stepper) {
    var input = stepper.querySelector('input');
    var out = stepper.querySelector('output');
    var min = parseInt(input.min || '1', 10);
    var max = parseInt(input.max || '20', 10);
    var set = function (v) {
      v = Math.max(min, Math.min(max, v));
      input.value = v;
      out.textContent = v;
      stepper.querySelector('[data-dec]').disabled = v <= min;
      stepper.querySelector('[data-inc]').disabled = v >= max;
    };
    stepper.querySelector('[data-dec]').addEventListener('click', function () { set(parseInt(input.value, 10) - 1); });
    stepper.querySelector('[data-inc]').addEventListener('click', function () { set(parseInt(input.value, 10) + 1); });
    set(parseInt(input.value, 10) || min);
  });

  /* ---------- Hero carousel ---------- */
  var PLAY = '<svg class="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="6 3 20 12 6 21 6 3"/></svg>';
  var PAUSE = '<svg class="icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="14" y="4" width="4" height="16" rx="1"/><rect x="6" y="4" width="4" height="16" rx="1"/></svg>';
  document.querySelectorAll('[data-carousel]').forEach(function (root) {
    var track = root.querySelector('.hero-carousel__track');
    var slides = root.querySelectorAll('.hc-slide');
    var dots = root.querySelectorAll('.dots button');
    var pauseBtn = root.querySelector('[data-pause]');
    var n = slides.length, i = 0, timer = null, paused = reduceMotion, hover = false;
    if (n < 2) { root.querySelectorAll('.hc-arrow, .hc-bar').forEach(function (el) { el.hidden = true; }); return; }

    var show = function (k) {
      i = (k + n) % n;
      track.style.transform = 'translateX(' + (-i * 100) + '%)';
      slides.forEach(function (s, j) {
        var off = j !== i;
        s.setAttribute('aria-hidden', String(off));
        if ('inert' in s) s.inert = off;
      });
      dots.forEach(function (d, j) { d.setAttribute('aria-current', j === i ? 'true' : 'false'); });
    };
    var stop = function () { clearInterval(timer); timer = null; };
    var start = function () { stop(); if (!paused && !hover) timer = setInterval(function () { show(i + 1); }, 5000); };
    var setPaused = function (p) {
      paused = p;
      pauseBtn.setAttribute('aria-label', p ? 'Play slides' : 'Pause slides');
      pauseBtn.innerHTML = p ? PLAY : PAUSE;
      start();
    };

    root.querySelectorAll('[data-prev]').forEach(function (b) { b.addEventListener('click', function () { show(i - 1); start(); }); });
    root.querySelectorAll('[data-next]').forEach(function (b) { b.addEventListener('click', function () { show(i + 1); start(); }); });
    dots.forEach(function (d, j) { d.addEventListener('click', function () { show(j); start(); }); });
    pauseBtn.addEventListener('click', function () { setPaused(!paused); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowLeft') { show(i - 1); start(); }
      if (e.key === 'ArrowRight') { show(i + 1); start(); }
    });
    root.addEventListener('mouseenter', function () { hover = true; stop(); });
    root.addEventListener('mouseleave', function () { hover = false; start(); });
    root.addEventListener('focusin', function () { hover = true; stop(); });
    root.addEventListener('focusout', function (e) { if (!root.contains(e.relatedTarget)) { hover = false; start(); } });

    // Swipe on touch screens
    var x0 = null, dx = 0, w = 1;
    var vp = root.querySelector('.hero-carousel__viewport');
    vp.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') return;
      x0 = e.clientX; dx = 0; w = vp.clientWidth; root.classList.add('is-dragging'); stop();
    });
    vp.addEventListener('pointermove', function (e) {
      if (x0 === null) return;
      dx = e.clientX - x0;
      track.style.transform = 'translateX(calc(' + (-i * 100) + '% + ' + dx + 'px))';
    });
    var end = function () {
      if (x0 === null) return;
      root.classList.remove('is-dragging');
      if (Math.abs(dx) > w * 0.15) show(dx < 0 ? i + 1 : i - 1); else show(i);
      x0 = null; start();
    };
    vp.addEventListener('pointerup', end);
    vp.addEventListener('pointercancel', end);
    // Stop the browser following a link when the visitor was swiping
    vp.addEventListener('click', function (e) { if (Math.abs(dx) > 8) { e.preventDefault(); dx = 0; } }, true);

    show(0);
    setPaused(paused);
  });

  /* ---------- Horizontal scroll rows ---------- */
  document.querySelectorAll('[data-scroll-for]').forEach(function (ctrl) {
    var row = document.getElementById(ctrl.dataset.scrollFor);
    if (!row) return;
    ctrl.querySelectorAll('[data-dir]').forEach(function (b) {
      b.addEventListener('click', function () {
        row.scrollBy({ left: parseInt(b.dataset.dir, 10) * row.clientWidth * 0.8, behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    });
  });

  // Move focus to a form's error summary so screen readers hear it
  var errors = document.querySelector('[data-focus]');
  if (errors) errors.focus();

  /* ---------- Short videos: play muted while on screen; tap to pause ---------- */
  var reels = document.querySelectorAll('video[data-reel]');
  if (reels.length) {
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window);
    reels.forEach(function (v) {
      if (still) { v.controls = true; v.preload = 'metadata'; return; }
      v.addEventListener('click', function () { v.dataset.paused = v.paused ? '' : '1'; if (v.paused) v.play(); else v.pause(); });
    });
    if (!still) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var v = en.target;
          if (en.isIntersecting && !v.dataset.paused) v.play().catch(function () { v.controls = true; });
          else if (!en.isIntersecting) v.pause();
        });
      }, { threshold: 0.5 });
      reels.forEach(function (v) { io.observe(v); });
    }
  }
})();
