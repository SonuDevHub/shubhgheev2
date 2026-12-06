// Indian Shepherds static store: cart, wishlist, shop filter and forms, all in the browser.
// The cart and wishlist are kept in this browser (localStorage).
// Orders and enquiries go to a form service when one is set in config, otherwise
// they open WhatsApp (or email) with the details filled in.
(function () {
  'use strict';
  var D = window.IS_DATA;
  if (!D) return;

  var LOGO = 'assets/img/logo/herd-mark-green.png';

  /* ---------- Helpers ---------- */
  function money(n) {
    var s = String(Math.abs(n));
    if (s.length > 3) {
      var last3 = s.slice(-3), rest = s.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
      s = rest + ',' + last3;
    }
    return '₹ ' + (n < 0 ? '-' : '') + s;
  }
  function esc(v) {
    return String(v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function load(key, fallback) {
    try { var v = JSON.parse(localStorage.getItem(key)); return v == null ? fallback : v; } catch (e) { return fallback; }
  }
  function save(key, value) {
    try { localStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* private mode: keep in memory only */ }
  }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  var toastBox = document.querySelector('[data-toasts]');
  function toast(type, message) {
    if (!toastBox) return;
    var el = document.createElement('div');
    el.className = 'ish-notice ish-notice--' + type + ' toast';
    el.textContent = (type === 'success' ? '✓ ' : '! ') + message;
    toastBox.appendChild(el);
    setTimeout(function () { el.remove(); }, 5000);
  }

  /* ---------- Cart ---------- */
  var cart = load('is_cart', {});
  function cartLines() {
    var lines = [];
    Object.keys(cart).forEach(function (key) {
      var parts = key.split('|'), p = D.products[parts[0]], s = p && p.sizes[parts[1]];
      if (!s) { delete cart[key]; return; }
      lines.push({ key: key, slug: parts[0], name: p.name, size: parts[1], qty: cart[key], price: s.price, total: s.price * cart[key] });
    });
    return lines;
  }
  function summary() {
    var lines = cartLines(), sub = 0, count = 0;
    lines.forEach(function (l) { sub += l.total; count += l.qty; });
    var delivery = (sub === 0 || sub >= D.shipping.free_above) ? 0 : D.shipping.flat_fee;
    return { lines: lines, count: count, subtotal: sub, delivery: delivery, total: sub + delivery };
  }
  function addToCart(slug, size, qty) {
    var p = D.products[slug], s = p && p.sizes[size];
    if (!s || !s.stock) { toast('danger', 'That pack size is out of stock. Choose another size.'); return false; }
    var key = slug + '|' + size;
    cart[key] = Math.min(20, (cart[key] || 0) + Math.max(1, qty || 1));
    save('is_cart', cart);
    renderAll();
    return true;
  }
  function setQty(key, qty) {
    if (qty <= 0) delete cart[key]; else cart[key] = Math.min(20, qty);
    save('is_cart', cart);
    renderAll();
  }

  /* ---------- Wishlist ---------- */
  var wish = load('is_wishlist', []);
  function toggleWish(slug) {
    var i = wish.indexOf(slug);
    if (i >= 0) wish.splice(i, 1); else wish.push(slug);
    save('is_wishlist', wish);
    renderAll();
    return i < 0;
  }

  /* ---------- Rendering ---------- */
  function photo(label) {
    return '<div class="photo-slot photo-slot--block" role="img" aria-label="' + esc(label) + ' (photo to come)"><img src="' + LOGO + '" alt=""><span>' + esc(label) + '</span></div>';
  }

  function renderCounts(sum) {
    $$('[data-cart-count]').forEach(function (el) { el.textContent = sum.count; });
    $$('[data-cart-link]').forEach(function (el) { el.setAttribute('aria-label', 'Cart, ' + sum.count + (sum.count === 1 ? ' item' : ' items')); });
    $$('[data-wish-count]').forEach(function (el) { el.textContent = wish.length; el.hidden = !wish.length; });
    $$('[data-wish-count-text]').forEach(function (el) { el.textContent = wish.length; });
    $$('[data-wish-link]').forEach(function (el) { el.setAttribute('aria-label', 'Wishlist, ' + wish.length + ' saved'); });
    $$('[data-wish]').forEach(function (b) {
      var on = wish.indexOf(b.dataset.wish) >= 0, name = b.dataset.name || '';
      b.classList.toggle('is-on', on);
      b.setAttribute('aria-pressed', String(on));
      b.setAttribute('aria-label', (on ? 'Remove ' : 'Save ') + name + (on ? ' from' : ' to') + ' wishlist');
    });
  }

  function renderMini(sum) {
    var box = document.querySelector('[data-mini-cart]');
    if (!box) return;
    if (!sum.lines.length) {
      box.innerHTML = '<div class="drawer__empty"><p>No products in the cart yet.</p><a class="ish-btn ish-btn--primary" href="shop.html">Shop ghee</a></div>';
      return;
    }
    box.innerHTML =
      '<p class="form-note">There ' + (sum.count === 1 ? 'is 1 item' : 'are ' + sum.count + ' items') + ' in your cart.</p>' +
      '<ul class="mini-lines">' + sum.lines.map(function (l) {
        return '<li><span>' + l.qty + ' × ' + esc(l.name) + ', ' + esc(l.size) + '</span><strong>' + money(l.total) + '</strong></li>';
      }).join('') + '</ul>' +
      '<dl class="mini-total"><dt>Subtotal</dt><dd>' + money(sum.subtotal) + '</dd></dl>' +
      '<div class="drawer__actions"><a class="ish-btn ish-btn--outline ish-btn--block" href="cart.html">View cart</a>' +
      '<a class="ish-btn ish-btn--primary ish-btn--block" href="checkout.html">Checkout</a></div>';
  }

  function fillTotals(root, sum) {
    $$('[data-subtotal]', root).forEach(function (el) { el.textContent = money(sum.subtotal); });
    $$('[data-delivery]', root).forEach(function (el) { el.textContent = sum.delivery ? money(sum.delivery) : 'Free'; });
    $$('[data-total]', root).forEach(function (el) { el.textContent = money(sum.total); });
  }

  function renderCartPage(sum) {
    var root = document.querySelector('[data-cart-page]');
    if (!root) return;
    root.querySelector('[data-empty]').hidden = !!sum.lines.length;
    root.querySelector('[data-filled]').hidden = !sum.lines.length;
    if (!sum.lines.length) return;
    root.querySelector('[data-lines]').innerHTML = sum.lines.map(function (l) {
      return '<li class="cart-line">' + photo(l.name) + '<div>' +
        '<div class="cart-line__top"><div><h2 class="cart-line__name"><a href="product-' + esc(l.slug) + '.html">' + esc(l.name) + '</a></h2>' +
        '<p class="cart-line__meta">' + esc(l.size) + ' · ' + money(l.price) + ' each</p></div>' +
        '<p class="cart-line__price">' + money(l.total) + '</p></div>' +
        '<div class="cart-line__actions">' +
        '<span class="ish-stepper" role="group" aria-label="Quantity of ' + esc(l.name + ', ' + l.size) + '">' +
        '<button type="button" data-qty="' + esc(l.key) + '" data-step="-1" aria-label="Decrease quantity">−</button>' +
        '<output aria-live="polite">' + l.qty + '</output>' +
        '<button type="button" data-qty="' + esc(l.key) + '" data-step="1" aria-label="Increase quantity"' + (l.qty >= 20 ? ' disabled' : '') + '>+</button></span>' +
        '<button class="link-btn" type="button" data-remove="' + esc(l.key) + '">Remove</button>' +
        '</div></div></li>';
    }).join('');
    fillTotals(root, sum);
    var note = root.querySelector('[data-free-note]');
    if (note) note.textContent = sum.delivery ? 'Add ' + money(D.shipping.free_above - sum.subtotal) + ' more for free delivery.' : '';
  }

  function renderCheckout(sum) {
    var root = document.querySelector('[data-checkout-page]');
    if (!root || root.dataset.done) return;
    root.querySelector('[data-empty]').hidden = !!sum.lines.length;
    root.querySelector('[data-filled]').hidden = !sum.lines.length;
    var ul = root.querySelector('[data-co-lines]');
    if (ul) ul.innerHTML = sum.lines.map(function (l) {
      return '<li style="justify-content:space-between"><span>' + l.qty + ' × ' + esc(l.name) + ', ' + esc(l.size) + '</span><span>' + money(l.total) + '</span></li>';
    }).join('');
    fillTotals(root, sum);
  }

  function renderWishlist() {
    var root = document.querySelector('[data-wishlist-page]');
    if (!root) return;
    root.querySelector('[data-empty]').hidden = !!wish.length;
    root.querySelector('[data-filled]').hidden = !wish.length;
    $$('[data-product-card]', root).forEach(function (card) { card.hidden = wish.indexOf(card.dataset.slug) < 0; });
  }

  function renderAll() {
    var sum = summary();
    renderCounts(sum);
    renderMini(sum);
    renderCartPage(sum);
    renderCheckout(sum);
    renderWishlist();
  }

  /* ---------- Shop filter and search (?size= and ?q=) ---------- */
  var params = new URLSearchParams(location.search);
  var shop = document.querySelector('[data-shop]');
  if (shop) {
    var size = params.get('size') || '', q = (params.get('q') || '').trim().toLowerCase();
    var cards = $$('[data-product-card]', shop), shown = 0;
    cards.forEach(function (card) {
      var sizes = card.dataset.sizes.split('|'), hay = card.dataset.search;
      var ok = (!size || sizes.indexOf(size) >= 0) && q.split(/\s+/).every(function (w) { return !w || hay.indexOf(w) >= 0; });
      card.hidden = !ok;
      if (ok) shown++;
      if (ok && size) {
        var r = card.querySelector('input[name="size"][value="' + size.replace(/"/g, '') + '"]');
        if (r) { r.checked = true; r.dispatchEvent(new Event('change')); }
      }
    });
    $$('[data-size]', shop).forEach(function (chip) {
      if (chip.dataset.size === size) chip.setAttribute('aria-current', 'true'); else chip.removeAttribute('aria-current');
    });
    var rc = shop.querySelector('[data-result-count]');
    if (rc) {
      rc.innerHTML = shown + (shown === 1 ? ' product' : ' products') + (size ? ' in ' + esc(size) : '') +
        (q ? ' matching “' + esc(q) + '” · <a href="shop.html">Clear search</a>' : '');
    }
    var qi = document.getElementById('q');
    if (qi && q) qi.value = params.get('q');
  }

  // Product page: preselect ?size=
  var pf = document.querySelector('.product__info[data-product-form]');
  if (pf && params.get('size')) {
    var pr = pf.querySelector('input[name="size"][value="' + params.get('size').replace(/"/g, '') + '"]');
    if (pr) { pr.checked = true; pr.dispatchEvent(new Event('change')); }
  }

  /* ---------- Form validation ---------- */
  var RULES = {
    name: function (v, f) { return v ? '' : (f.hasAttribute('data-checkout') ? 'Enter the name of the person receiving the order.' : 'Enter your name.'); },
    phone: function (v) {
      var d = v.replace(/\D/g, '');
      if (d.length === 12 && d.indexOf('91') === 0) d = d.slice(2);
      return /^[6-9]\d{9}$/.test(d) ? '' : 'Enter a 10-digit mobile number, for example 98765 43210.';
    },
    email: function (v) { return !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? '' : 'Enter an email address like name@example.com, or leave it blank.'; },
    address1: function (v) { return v.length >= 5 ? '' : 'Enter your house number and street.'; },
    city: function (v) { return v ? '' : 'Enter your town or city.'; },
    state: function (v) { return v ? '' : 'Choose your state.'; },
    pin: function (v) { return /^[1-9]\d{5}$/.test(v) ? '' : 'Enter a 6-digit PIN code.'; },
    message: function (v, f) {
      if (v.length > 2000) return 'Keep your message under 2,000 characters.';
      var isContact = f.querySelector('input[name="form"][value="contact"]');
      return isContact && !v ? 'Tell us what you need help with.' : '';
    }
  };

  function setFieldError(form, name, msg) {
    var input = form.querySelector('[name="' + name + '"]');
    if (!input) return;
    var wrap = input.closest('.ish-field');
    var help = wrap.querySelector('.ish-help');
    if (!help && msg) {
      help = document.createElement('span');
      help.className = 'ish-help';
      help.id = input.id + '-help';
      wrap.appendChild(help);
      input.setAttribute('aria-describedby', help.id);
    }
    if (help && help.dataset.orig === undefined) help.dataset.orig = help.textContent;
    wrap.classList.toggle('ish-field--error', !!msg);
    if (msg) {
      input.setAttribute('aria-invalid', 'true');
      help.textContent = '! ' + msg;
    } else {
      input.removeAttribute('aria-invalid');
      if (help) { help.textContent = help.dataset.orig; if (!help.dataset.orig) help.remove(); }
    }
  }

  function validate(form) {
    var errors = [];
    Object.keys(RULES).forEach(function (name) {
      var input = form.querySelector('[name="' + name + '"]');
      if (!input) return;
      var msg = RULES[name](input.value.trim(), form);
      setFieldError(form, name, msg);
      if (msg) errors.push(msg);
    });
    var box = form.querySelector('[data-errors]');
    if (box) {
      box.innerHTML = errors.length
        ? '<div class="ish-notice ish-notice--danger error-summary" role="alert" tabindex="-1"><span>! Please fix the following:</span><ul>' +
          errors.map(function (m) { return '<li>' + esc(m) + '</li>'; }).join('') + '</ul></div>'
        : '';
      if (errors.length) box.firstChild.focus();
    }
    return !errors.length;
  }

  function values(form) {
    var v = {};
    new FormData(form).forEach(function (val, key) { v[key] = String(val).trim(); });
    return v;
  }

  /** Counts an event in analytics, if analytics is switched on. Never sends personal details. */
  function track(name, data) {
    try { if (window.umami && window.umami.track) window.umami.track(name, data); } catch (err) { /* analytics is optional */ }
  }

  /** Sends a message: form service if set, else WhatsApp, else email. Resolves to a channel name or rejects. */
  function send(subject, text, fields) {
    var site = D.site;
    if (site.form_endpoint) {
      var fd = new FormData();
      fd.append('_subject', subject);
      Object.keys(fields).forEach(function (k) { fd.append(k, fields[k]); });
      return fetch(site.form_endpoint, { method: 'POST', body: fd, headers: { Accept: 'application/json' } })
        .then(function (r) { if (!r.ok) throw new Error('send failed'); return 'form'; });
    }
    if (site.whatsapp) {
      window.open('https://wa.me/' + site.whatsapp + '?text=' + encodeURIComponent(subject + '\n\n' + text), '_blank', 'noopener');
      return Promise.resolve('whatsapp');
    }
    if (site.email && site.email.indexOf('@') > 0) {
      location.href = 'mailto:' + site.email + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(text);
      return Promise.resolve('email');
    }
    return Promise.reject(new Error('no channel'));
  }
  var NOT_CONNECTED = 'Online ordering is not connected yet. Please call us on ' + D.site.phone + '.';

  /* ---------- Form submissions ---------- */
  document.addEventListener('submit', function (e) {
    var form = e.target;
    var action = form.querySelector('input[name="action"]');

    // Add to cart (product cards, product page, quick view)
    if (action && action.value === 'add') {
      e.preventDefault();
      var slug = form.querySelector('[name="product"]').value;
      var sizeEl = form.querySelector('[name="size"]:checked') || form.querySelector('input[type="hidden"][name="size"]');
      var qtyEl = form.querySelector('[name="qty"]');
      if (!sizeEl) return;
      if (addToCart(slug, sizeEl.value, qtyEl ? parseInt(qtyEl.value, 10) : 1)) {
        track('add_to_cart', { product: slug, size: sizeEl.value });
        var qv = document.getElementById('quick-view');
        if (qv && qv.open) qv.close();
        var drawer = document.getElementById('cart-drawer');
        if (drawer && drawer.showModal) drawer.showModal();
        else toast('success', 'Added to cart: ' + D.products[slug].name + ', ' + sizeEl.value + '.');
      }
      return;
    }

    // Wishlist heart
    if (/wishlist\.html/.test(form.getAttribute('action') || '')) {
      e.preventDefault();
      var s = form.querySelector('[name="product"]').value;
      var added = toggleWish(s);
      toast('success', (added ? 'Saved to your wishlist: ' : 'Removed from your wishlist: ') + D.products[s].name + '.');
      return;
    }

    // Bulk enquiry and contact forms
    var kind = form.querySelector('input[name="form"]');
    if (kind) {
      e.preventDefault();
      var v = values(form);
      if (v.website) return; // bot
      if (!validate(form)) return;
      var title = kind.value === 'bulk' ? 'Bulk enquiry' : 'Message';
      var lines = [
        'Name: ' + v.name, 'Phone: ' + v.phone, v.email ? 'Email: ' + v.email : '',
        (kind.value === 'bulk' ? 'Quantity: ' : 'About: ') + v.quantity, v.message ? 'Message: ' + v.message : ''
      ].filter(Boolean);
      send(title + ' from the website', lines.join('\n'), { form: kind.value, name: v.name, phone: v.phone, email: v.email, quantity: v.quantity, message: v.message })
        .then(function (via) {
          track('enquiry', { form: kind.value, via: via });
          form.reset();
          if (via === 'form') { location.href = 'thank-you.html?form=' + encodeURIComponent(kind.value); return; }
          toast('success', 'Send the message that just opened, and we will reply within two working days.');
        })
        .catch(function () { toast('danger', NOT_CONNECTED); });
      return;
    }

    // Checkout
    if (form.hasAttribute('data-checkout')) {
      e.preventDefault();
      var sum = summary();
      if (!sum.lines.length) return;
      if (!validate(form)) return;
      var o = values(form);
      var d = new Date();
      var id = 'IS' + String(d.getFullYear()).slice(2) + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' +
        Math.random().toString(16).slice(2, 6).toUpperCase();
      var text = [
        sum.lines.map(function (l) { return l.qty + ' x ' + l.name + ', ' + l.size + ' = ' + money(l.total); }).join('\n'),
        '',
        'Subtotal: ' + money(sum.subtotal),
        'Delivery: ' + (sum.delivery ? money(sum.delivery) : 'Free'),
        'Total: ' + money(sum.total) + ' (cash on delivery)',
        '',
        'Name: ' + o.name,
        'Phone: ' + o.phone,
        o.email ? 'Email: ' + o.email : '',
        'Address: ' + [o.address1, o.address2, o.city, o.state, o.pin].filter(Boolean).join(', ')
      ].filter(function (x) { return x !== ''; }).join('\n').replace(/\n(Subtotal|Name)/g, '\n\n$1');
      var fields = { order: id, items: sum.lines.map(function (l) { return l.qty + ' x ' + l.name + ' ' + l.size; }).join('; '),
        total: sum.total, name: o.name, phone: o.phone, email: o.email,
        address: [o.address1, o.address2, o.city, o.state, o.pin].filter(Boolean).join(', ') };
      send('New order ' + id, text, fields).then(function (via) {
        track('order', { via: via, total: sum.total });
        var root = document.querySelector('[data-checkout-page]');
        root.dataset.done = '1';
        cart = {}; save('is_cart', cart); renderAll();
        root.querySelector('[data-filled]').hidden = true;
        root.querySelector('[data-empty]').hidden = true;
        var done = root.querySelector('[data-done]');
        done.querySelector('[data-order-id]').textContent = 'Order ' + id;
        done.querySelector('[data-order-name]').textContent = o.name;
        done.querySelector('[data-done-text]').textContent = (via === 'form'
          ? 'We have your order for ' + money(sum.total) + '. '
          : 'Send the message that just opened so we receive your order for ' + money(sum.total) + '. ') +
          'We will call you on ' + o.phone + ' to confirm it before we send it. Pay in cash when it arrives.';
        done.hidden = false;
        window.scrollTo(0, 0);
      }).catch(function () { toast('danger', NOT_CONNECTED); });
    }
  });

  /* ---------- Cart page buttons ---------- */
  document.addEventListener('click', function (e) {
    var q = e.target.closest('[data-qty]');
    if (q) { setQty(q.dataset.qty, (cart[q.dataset.qty] || 0) + parseInt(q.dataset.step, 10)); return; }
    var r = e.target.closest('[data-remove]');
    if (r) { setQty(r.dataset.remove, 0); toast('success', 'Removed from cart.'); }
  });

  // Tell the visitor how their order will be sent
  var note = document.querySelector('[data-channel-note]');
  if (note) {
    note.textContent = D.site.form_endpoint ? 'We will call you to confirm your order before we send it.'
      : D.site.whatsapp ? 'When you place the order, WhatsApp opens with your order details. Send the message and we will call you to confirm.'
      : (D.site.email.indexOf('@') > 0 ? 'When you place the order, your email app opens with the order details. Send it and we will call you to confirm.' : NOT_CONNECTED);
  }

  // Keep tabs in sync
  window.addEventListener('storage', function (e) {
    if (e.key === 'is_cart') cart = load('is_cart', {});
    if (e.key === 'is_wishlist') wish = load('is_wishlist', []);
    renderAll();
  });

  renderAll();
})();
