/* ============================================================
   La Caverne de Micka — Bijoux en acier inoxydable
   Application frontale (vanilla JS). Données : localStorage.
   Paiement : simulation (aucun débit réel).
   ============================================================ */
(function () {
  'use strict';

  var K = {
    catalog: 'caverne_catalog_v1',
    users: 'caverne_users_v1',
    session: 'caverne_session_v1',
    orders: 'caverne_orders_v1',
    cart: 'caverne_cart_v1'
  };
  var ADMIN_EMAIL = 'admin@caverne-micka.fr';
  var ADMIN_DEFAULT_PASSWORD = 'Caverne-Micka-2026';
  var SHIPPING_FLAT = 4.9;
  var FREE_SHIPPING_FROM = 59;

  var app = document.getElementById('app');
  var state = { collFilter: { cat: '', q: '', sort: 'sel' }, adminTab: 'bijoux', next: null, payMethod: 'cb', qty: 1 };

  /* ---------------- utilitaires ---------------- */
  function get(k, def) {
    try { var v = localStorage.getItem(k); return v === null ? def : JSON.parse(v); } catch (e) { return def; }
  }
  function set(k, v) {
    try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function money(n) {
    try { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(n); }
    catch (e) { return n + ' €'; }
  }
  function money2(n) {
    try { return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n); }
    catch (e) { return n.toFixed(2).replace('.', ',') + ' €'; }
  }
  function dateFr(iso) {
    try { return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: 'long', year: 'numeric' }); }
    catch (e) { return iso; }
  }
  function dateTimeFr(iso) {
    try { return new Date(iso).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit', year: '2-digit' }) + ' ' + new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
    catch (e) { return iso; }
  }
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(t._to);
    t._to = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }
  function go(hash) { location.hash = '#/' + hash.replace(/^#?\/?/, ''); }

  function sha256Hex(str) {
    if (window.crypto && crypto.subtle && window.TextEncoder) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
      });
    }
    // repli hors contexte sécurisé (démo uniquement)
    var h = 2166136261, i;
    for (i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
    return Promise.resolve('fnv-' + h.toString(16));
  }

  /* ---------------- catalogue ---------------- */
  function defaultProducts() { return JSON.parse(JSON.stringify(window.BIJOUX.products)); }
  function getProducts() {
    var p = get(K.catalog, null);
    if (!p || !Array.isArray(p) || !p.length) { p = defaultProducts(); set(K.catalog, p); }
    return p;
  }
  function saveProducts(p) { set(K.catalog, p); }
  function productBySlug(slug) {
    var p = getProducts(), i;
    for (i = 0; i < p.length; i++) if (p[i].slug === slug) return p[i];
    return null;
  }
  function categories() { return window.BIJOUX.categories; }
  function categoryName(slug) {
    var c = categories(), i;
    for (i = 0; i < c.length; i++) if (c[i].slug === slug) return c[i].name;
    return slug;
  }
  function allImages() {
    var c = categories(), p = defaultProducts(), out = [], i;
    for (i = 0; i < c.length; i++) out.push(c[i].img);
    for (i = 0; i < p.length; i++) if (out.indexOf(p[i].img) === -1) out.push(p[i].img);
    p = getProducts();
    for (i = 0; i < p.length; i++) if (out.indexOf(p[i].img) === -1) out.push(p[i].img);
    return out;
  }

  /* ---------------- comptes ---------------- */
  function getUsers() {
    var u = get(K.users, null);
    if (!u || !Array.isArray(u)) { u = []; }
    return u;
  }
  function saveUsers(u) { set(K.users, u); }

  function ensureAdmin() {
    var users = getUsers();
    if (users.some(function (x) { return x.role === 'admin'; })) return Promise.resolve();
    var salt = 'caverne-admin-' + Math.random().toString(36).slice(2, 10);
    return sha256Hex(salt + ADMIN_DEFAULT_PASSWORD).then(function (hash) {
      users.push({ id: uid('u'), name: 'Administration', email: ADMIN_EMAIL, role: 'admin', salt: salt, hash: hash, createdAt: new Date().toISOString() });
      saveUsers(users);
    });
  }
  function currentUser() {
    var s = get(K.session, null);
    if (!s || !s.userId) return null;
    var users = getUsers(), i;
    for (i = 0; i < users.length; i++) if (users[i].id === s.userId) return users[i];
    return null;
  }
  function isAdmin() { var u = currentUser(); return !!u && u.role === 'admin'; }

  function registerUser(name, email, password) {
    email = String(email || '').trim().toLowerCase();
    name = String(name || '').trim();
    if (name.length < 2) return Promise.reject(new Error('Indiquez votre nom (2 caractères minimum).'));
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return Promise.reject(new Error('Adresse e-mail invalide.'));
    if (String(password || '').length < 8) return Promise.reject(new Error('Le mot de passe doit contenir au moins 8 caractères.'));
    var users = getUsers();
    if (users.some(function (u) { return u.email === email; })) return Promise.reject(new Error('Un compte existe déjà avec cette adresse.'));
    var salt = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
    return sha256Hex(salt + password).then(function (hash) {
      var user = { id: uid('u'), name: name, email: email, role: 'client', salt: salt, hash: hash, createdAt: new Date().toISOString() };
      users.push(user); saveUsers(users);
      set(K.session, { userId: user.id });
      return user;
    });
  }
  function loginUser(email, password) {
    email = String(email || '').trim().toLowerCase();
    var users = getUsers(), user = null, i;
    for (i = 0; i < users.length; i++) if (users[i].email === email) { user = users[i]; break; }
    if (!user) return Promise.reject(new Error('E-mail ou mot de passe incorrect.'));
    return sha256Hex(user.salt + password).then(function (hash) {
      if (hash !== user.hash) throw new Error('E-mail ou mot de passe incorrect.');
      set(K.session, { userId: user.id });
      return user;
    });
  }
  function logout() { try { localStorage.removeItem(K.session); } catch (e) {} }

  function changePassword(oldPw, newPw) {
    var user = currentUser();
    if (!user) return Promise.reject(new Error('Non connecté.'));
    if (String(newPw || '').length < 8) return Promise.reject(new Error('Le nouveau mot de passe doit contenir au moins 8 caractères.'));
    return sha256Hex(user.salt + oldPw).then(function (hash) {
      if (hash !== user.hash) throw new Error('Mot de passe actuel incorrect.');
      var salt = Math.random().toString(36).slice(2, 12) + Date.now().toString(36);
      return sha256Hex(salt + newPw).then(function (h2) {
        var users = getUsers(), i;
        for (i = 0; i < users.length; i++) if (users[i].id === user.id) { users[i].salt = salt; users[i].hash = h2; }
        saveUsers(users);
      });
    });
  }

  /* ---------------- panier ---------------- */
  function getCart() { var c = get(K.cart, []); return Array.isArray(c) ? c : []; }
  function saveCart(c) { set(K.cart, c); updateCartBadge(); }
  function cartCount() { return getCart().reduce(function (n, l) { return n + l.qty; }, 0); }
  function addToCart(slug, qty) {
    qty = Math.max(1, parseInt(qty || 1, 10) || 1);
    var p = productBySlug(slug);
    if (!p) return;
    var cart = getCart(), found = null, i;
    for (i = 0; i < cart.length; i++) if (cart[i].slug === slug) { found = cart[i]; break; }
    var max = Math.max(0, parseInt(p.stock, 10) || 0);
    if (found) found.qty = Math.min(max || 99, found.qty + qty);
    else cart.push({ slug: slug, qty: Math.min(max || 99, qty) });
    saveCart(cart);
    toast('« ' + p.name + ' » ajoutée au panier');
  }
  function setCartQty(slug, qty) {
    var cart = getCart(), i;
    for (i = 0; i < cart.length; i++) if (cart[i].slug === slug) {
      cart[i].qty = Math.max(1, Math.min(99, parseInt(qty, 10) || 1));
    }
    saveCart(cart);
  }
  function removeFromCart(slug) {
    saveCart(getCart().filter(function (l) { return l.slug !== slug; }));
  }
  function cartLines() {
    var out = [], cart = getCart(), i, p;
    for (i = 0; i < cart.length; i++) {
      p = productBySlug(cart[i].slug);
      if (p) out.push({ slug: p.slug, name: p.name, price: p.price, img: p.img, material: p.material, qty: cart[i].qty, line: p.price * cart[i].qty });
    }
    return out;
  }
  function totals(lines) {
    var sub = lines.reduce(function (n, l) { return n + l.line; }, 0);
    var ship = lines.length === 0 ? 0 : (sub >= FREE_SHIPPING_FROM ? 0 : SHIPPING_FLAT);
    return { sub: sub, ship: ship, total: sub + ship };
  }
  function updateCartBadge() {
    var b = document.getElementById('cartBadge'), n = cartCount();
    if (!b) return;
    b.textContent = String(n);
    b.hidden = n === 0;
  }

  /* ---------------- commandes ---------------- */
  function getOrders() { var o = get(K.orders, []); return Array.isArray(o) ? o : []; }
  function saveOrders(o) { set(K.orders, o); }
  function newOrderNumber(orders) {
    var y = String(new Date().getFullYear()).slice(2);
    return 'CM-' + y + '-' + String(orders.length + 1).padStart(4, '0');
  }
  function createOrder(payment) {
    var user = currentUser();
    var lines = cartLines();
    if (!user || !lines.length) return null;
    var t = totals(lines);
    var orders = getOrders();
    var order = {
      id: uid('o'), number: newOrderNumber(orders), userId: user.id, customer: user.name, email: user.email,
      items: lines.map(function (l) { return { slug: l.slug, name: l.name, price: l.price, qty: l.qty, img: l.img }; }),
      subtotal: t.sub, shipping: t.ship, total: t.total,
      payment: payment, status: 'payée', createdAt: new Date().toISOString()
    };
    orders.push(order); saveOrders(orders);
    // décrément du stock
    var prods = getProducts(), i, j;
    for (i = 0; i < prods.length; i++) for (j = 0; j < order.items.length; j++) {
      if (prods[i].slug === order.items[j].slug) prods[i].stock = Math.max(0, (parseInt(prods[i].stock, 10) || 0) - order.items[j].qty);
    }
    saveProducts(prods);
    saveCart([]);
    return order;
  }

  /* ---------------- vues ---------------- */
  function productCard(p) {
    var soldOut = (parseInt(p.stock, 10) || 0) <= 0;
    return '' +
      '<article class="piece reveal">' +
        '<a class="stretch" href="#/piece/' + encodeURIComponent(p.slug) + '" aria-label="Voir ' + esc(p.name) + '"></a>' +
        '<div class="piece-img">' +
          (p.badge ? '<span class="badge">' + esc(p.badge) + '</span>' : '') +
          (!soldOut ? '' : '<span class="badge" style="left:auto;right:.8rem;border-color:var(--rouge);color:#fff;background:rgba(110,25,20,.8)">Épuisée</span>') +
          '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + ' — ' + esc(p.material) + '" loading="lazy">' +
        '</div>' +
        '<div class="piece-info">' +
          '<div class="piece-cat">' + esc(categoryName(p.category)) + '</div>' +
          '<h3>' + esc(p.name) + '</h3>' +
          '<div class="piece-mat">' + esc(p.material) + '</div>' +
          '<div class="piece-row"><span class="price">' + money(p.price) + '</span><span class="vu">Voir la pièce →</span></div>' +
        '</div>' +
      '</article>';
  }

  function viewHome() {
    var prods = getProducts();
    var feat = prods.filter(function (p) { return p.featured; });
    if (feat.length < 4) feat = prods.slice(0, 4);
    feat = feat.slice(0, 4);
    var cats = categories().filter(function (c) { return ['bagues', 'colliers', 'parures'].indexOf(c.slug) !== -1; });
    var heroP = productBySlug('bagues-eclat-caverne') || prods[0];

    var h = '';
    h += '<section class="hero">' +
      '<div class="hero-thread" aria-hidden="true"><svg preserveAspectRatio="none" viewBox="0 0 1440 760"><path d="M-20 560 C 240 520, 420 640, 760 600 S 1220 520, 1460 570" fill="none" stroke="rgba(185,194,202,.35)" stroke-width="1"/></svg></div>' +
      '<div class="hero-grid">' +
        '<div class="hero-copy">' +
          '<p class="eyebrow">Bijoux en acier inoxydable · 316L</p>' +
          '<h1><span class="l">L\'acier</span><span class="l ital">avant l\'éclat.</span></h1>' +
          '<p class="lede">Bagues, colliers, bracelets et boucles en acier inoxydable 316L : résistants à l\'eau, hypoallergéniques, pensés pour être portés tous les jours.</p>' +
          '<div class="hero-cta">' +
            '<a class="btn" href="#/collection">Découvrir les pièces</a>' +
            '<a class="btn btn--ghost" href="#/atelier">Entrer dans la caverne</a>' +
          '</div>' +
          '<div class="hero-facts">' +
            '<div><strong>Acier 316L</strong>inoxydable</div>' +
            '<div><strong>316L</strong>hypoallergénique</div>' +
            '<div><strong>Résistant à l\'eau</strong>douche, mer, sport</div>' +
          '</div>' +
        '</div>' +
        '<figure class="hero-art" style="margin:0">' +
          '<img src="' + esc(heroP.img) + '" alt="' + esc(heroP.name) + ' — ' + esc(heroP.material) + '" fetchpriority="high">' +
          '<figcaption>' + esc(heroP.name) + ' · ' + esc(heroP.badge || 'pièce unique') + '</figcaption>' +
        '</figure>' +
      '</div>' +
    '</section>';

    h += '<section class="services"><div class="wrap"><div class="services-grid">' +
      '<div class="service"><span class="n">01</span><div><h4>Livraison suivie</h4><p>Offer­te dès ' + money(FREE_SHIPPING_FROM) + ', expédition sous 48 h.</p></div></div>' +
      '<div class="service"><span class="n">02</span><div><h4>Résistant à l\'eau</h4><p>Douche, mer, sport : l\'acier reste au poignet, sans noircir.</p></div></div>' +
      '<div class="service"><span class="n">03</span><div><h4>Retours 14 jours</h4><p>Vous changez d\'avis ? On reprend, on ajuste, on rembourse.</p></div></div>' +
      '<div class="service"><span class="n">04</span><div><h4>Écrin &amp; pochon</h4><p>Chaque pièce part dans son écrin, avec son pochon d\'entretien.</p></div></div>' +
      '</div></div></section>';

    h += '<section class="section"><div class="wrap">' +
      '<div class="section-head">' +
        '<div><p class="eyebrow">Collections</p><h2 class="h-display">Trois familles, <em>un même acier</em></h2></div>' +
        '<a class="link-more" href="#/collection">Toute la collection</a>' +
      '</div>' +
      '<div class="coll-grid">' + cats.map(function (c) {
        return '<a class="coll-card reveal" href="#/collection/' + encodeURIComponent(c.slug) + '">' +
          '<img src="' + esc(c.img) + '" alt="' + esc(c.name) + '" loading="lazy">' +
          '<div class="coll-txt"><span>' + esc(c.slug === 'bagues' ? '01' : c.slug === 'colliers' ? '02' : '03') + ' — Collection</span><h3>' + esc(c.name) + '</h3><p>' + esc(c.desc) + '</p></div>' +
        '</a>';
      }).join('') + '</div>' +
    '</div></section>';

    h += '<section class="section section--ivoire2"><div class="wrap">' +
      '<div class="section-head">' +
        '<div><p class="eyebrow">La sélection</p><h2 class="h-display">Les pièces <em>de tous les jours</em></h2></div>' +
        '<a class="link-more" href="#/collection">Tout voir</a>' +
      '</div>' +
      '<div class="grid-pieces">' + feat.map(productCard).join('') + '</div>' +
    '</div></section>';

    h += '<section class="section section--vert"><div class="wrap"><div class="atelier-grid">' +
      '<div>' +
        '<p class="eyebrow">La caverne</p>' +
        '<h2 class="h-display">L\'acier, <em>puis la finition</em></h2>' +
        '<p class="lede" style="margin-top:1.2rem">Pas de production à la chaîne : quelques lignes en acier inoxydable 316L, choisies, finies et contrôlées une par une, du croquis au dernier coup de chiffon.</p>' +
        '<div style="margin-top:2rem"><a class="btn" href="#/atelier">Entrer dans la caverne</a></div>' +
      '</div>' +
      '<div>' +
        '<div class="atelier-item reveal"><span class="num">I</span><div><h3>Le dessin</h3><p>Un trait au crayon, une proportion. Une pièce ne part en finition qu\'une fois la ligne juste sur le papier.</p></div></div>' +
        '<div class="atelier-item reveal"><span class="num">II</span><div><h3>Le métal</h3><p>Acier inoxydable 316L : brossé, satiné ou poli miroir, arêtes limées une à une.</p></div></div>' +
        '<div class="atelier-item reveal" style="border-bottom:0"><span class="num">III</span><div><h3>La finition</h3><p>Chaque pièce est contrôlée à la lumière, fermoirs compris, puis pochée à la main.</p></div></div>' +
      '</div>' +
    '</div></div></section>';

    h += '<section class="section"><div class="wrap">' +
      '<p class="eyebrow" style="text-align:center">Elles &amp; ils en parlent</p>' +
      '<div class="temoignages" style="margin-top:1.8rem">' +
        '<blockquote class="temoignage reveal" style="margin:0"><p>« La bague est encore plus fine en vrai que sur les photos. L\'écrin est magnifique. »</p><footer>Claire, Lyon — Bague Faille</footer></blockquote>' +
        '<blockquote class="temoignage reveal" style="margin:0"><p>« Commande un mardi, reçue le jeudi. Le collier n\'a pas bougé d\'un cran, même sous la pluie. »</p><footer>Thomas, Nantes — Collier Veine</footer></blockquote>' +
        '<blockquote class="temoignage reveal" style="margin:0"><p>« Le fermoir tient depuis six mois, et l\'acier n\'a pas pris une trace. »</p><footer>Inès, Bordeaux — Bracelet Grille</footer></blockquote>' +
      '</div>' +
    '</div></section>';
    return h;
  }

  function viewCollection(cat) {
    if (cat && state.collFilter.cat !== cat) { state.collFilter.cat = cat; state.collFilter.q = ''; }
    var f = state.collFilter;
    var chips = '<button type="button" class="chip' + (f.cat === '' ? ' on' : '') + '" data-act="filter-cat" data-cat="">Toutes</button>' +
      categories().map(function (c) { return '<button type="button" class="chip' + (f.cat === c.slug ? ' on' : '') + '" data-act="filter-cat" data-cat="' + c.slug + '">' + esc(c.name) + '</button>'; }).join('');
    var h = '<section class="section"><div class="wrap">' +
      '<p class="eyebrow">La collection</p>' +
      '<h1 class="h-display" style="margin-bottom:1.6rem">' + (f.cat ? esc(categoryName(f.cat)) : 'Toutes les <em>pièces</em>') + '</h1>' +
      '<div class="filters" id="collFilters">' + chips + '<span class="spacer"></span>' +
        '<input type="search" id="collQ" placeholder="Rechercher une pièce…" value="' + esc(f.q) + '" aria-label="Rechercher une pièce">' +
        '<select id="collSort" aria-label="Trier">' +
          '<option value="sel"' + (f.sort === 'sel' ? ' selected' : '') + '>Sélection</option>' +
          '<option value="asc"' + (f.sort === 'asc' ? ' selected' : '') + '>Prix croissant</option>' +
          '<option value="desc"' + (f.sort === 'desc' ? ' selected' : '') + '>Prix décroissant</option>' +
        '</select>' +
      '</div>' +
      '<div id="collGrid">' + collGridHtml() + '</div>' +
    '</div></section>';
    return h;
  }
  function collGridHtml() {
    var f = state.collFilter;
    var list = getProducts().filter(function (p) {
      if (f.cat && p.category !== f.cat) return false;
      if (f.q) {
        var s = (p.name + ' ' + p.material + ' ' + p.description + ' ' + categoryName(p.category)).toLowerCase();
        if (s.indexOf(f.q.toLowerCase()) === -1) return false;
      }
      return true;
    });
    if (f.sort === 'asc') list = list.slice().sort(function (a, b) { return a.price - b.price; });
    if (f.sort === 'desc') list = list.slice().sort(function (a, b) { return b.price - a.price; });
    if (!list.length) return '<div class="empty"><span class="ital">Aucune pièce ne correspond</span>Essayez une autre recherche ou une autre catégorie.</div>';
    return '<div class="grid-pieces grid-pieces--3">' + list.map(productCard).join('') + '</div>' +
      '<p class="hint" style="margin-top:1.6rem">' + list.length + ' pièce' + (list.length > 1 ? 's' : '') + ' affichée' + (list.length > 1 ? 's' : '') + '</p>';
  }
  function refreshCollGrid() {
    var g = document.getElementById('collGrid');
    if (g) { g.innerHTML = collGridHtml(); initReveal(); }
    var wrap = document.querySelector('#collFilters');
    if (wrap) {
      Array.prototype.forEach.call(wrap.querySelectorAll('.chip'), function (c) {
        c.classList.toggle('on', c.getAttribute('data-cat') === state.collFilter.cat);
      });
    }
    var h1 = document.querySelector('section .h-display');
    if (h1) h1.innerHTML = state.collFilter.cat ? esc(categoryName(state.collFilter.cat)) : 'Toutes les <em>pièces</em>';
  }

  function viewPiece(slug) {
    var p = productBySlug(slug);
    if (!p) return viewNotFound();
    var soldOut = (parseInt(p.stock, 10) || 0) <= 0;
    var details = Array.isArray(p.details) ? p.details : [];
    return '<section class="section" style="padding-top:2.4rem"><div class="wrap">' +
      '<nav class="crumb"><a href="#/collection">Collection</a> / <a href="#/collection/' + encodeURIComponent(p.category) + '">' + esc(categoryName(p.category)) + '</a> / ' + esc(p.name) + '</nav>' +
      '<div class="piece-page">' +
        '<figure class="gal" style="margin:0"><img src="' + esc(p.img) + '" alt="' + esc(p.name) + ' — ' + esc(p.material) + '"><span class="frame"></span></figure>' +
        '<div>' +
          '<p class="eyebrow" style="margin-bottom:.4rem">' + esc(categoryName(p.category)) + (p.badge ? ' · ' + esc(p.badge) : '') + '</p>' +
          '<h1>' + esc(p.name) + '</h1>' +
          '<p class="mat-line">' + esc(p.material) + '</p>' +
          '<div class="price-big">' + money(p.price) + '</div>' +
          '<p class="pay-note">Paiement carte bancaire ou PayPal · Livraison ' + (p.price >= FREE_SHIPPING_FROM ? 'offerte' : money2(SHIPPING_FLAT)) + ' · Retours 14 jours</p>' +
          '<div class="desc"><p>' + esc(p.description) + '</p></div>' +
          (details.length ? '<ul class="specs">' + details.map(function (d) { return '<li><span>Détail</span><span>' + esc(d) + '</span></li>'; }).join('') + '</ul>' : '') +
          (!soldOut ?
            '<div class="buy-row">' +
              '<div style="display:flex; gap:.9rem; align-items:center; flex-wrap:wrap">' +
                '<div class="qty" role="group" aria-label="Quantité"><button type="button" data-act="piece-qty" data-d="-1" aria-label="Diminuer">−</button><span id="pieceQty">' + state.qty + '</span><button type="button" data-act="piece-qty" data-d="1" aria-label="Augmenter">+</button></div>' +
                '<span class="hint">' + (p.stock <= 5 ? 'Plus que ' + p.stock + ' en stock' : 'En stock') + '</span>' +
              '</div>' +
              '<button type="button" class="btn btn--block" data-act="add-cart" data-slug="' + esc(p.slug) + '">Ajouter au panier — ' + money(p.price) + '</button>' +
              '<button type="button" class="btn btn--dark btn--block" data-act="buy-now" data-slug="' + esc(p.slug) + '">Acheter maintenant</button>' +
            '</div>'
          : '<p style="margin-top:1.2rem"><span class="status annulee">Épuisée</span> — cette pièce n\'est plus disponible.</p>') +
          '<div class="trust-line"><span>Écrin &amp; pochon fournis</span><span>Résistant à l\'eau</span><span>Expédition suivie 48 h</span></div>' +
        '</div>' +
      '</div>' +
    '</div></section>';
  }

  function viewCart() {
    var lines = cartLines();
    if (!lines.length) {
      return '<section class="section"><div class="wrap"><div class="empty"><span class="ital">Votre panier est vide</span>Les pièces n\'attendent que vous : <a href="#/collection" style="border-bottom:1px solid var(--or-fonce)">parcourir la collection</a>.</div></div></section>';
    }
    var t = totals(lines);
    var h = '<section class="section" style="padding-top:2.4rem"><div class="wrap">' +
      '<p class="eyebrow">Panier</p><h1 class="h-display" style="margin-bottom:1.8rem">Votre <em>sélection</em></h1>' +
      '<div class="cart-layout"><div>';
    lines.forEach(function (l) {
      h += '<div class="cart-line">' +
        '<a href="#/piece/' + encodeURIComponent(l.slug) + '"><img src="' + esc(l.img) + '" alt="' + esc(l.name) + '"></a>' +
        '<div><h3><a href="#/piece/' + encodeURIComponent(l.slug) + '">' + esc(l.name) + '</a></h3><div class="mat">' + esc(l.material) + '</div>' +
          '<div class="qty" style="margin-top:.6rem; display:inline-flex"><button type="button" data-act="cart-qty" data-slug="' + esc(l.slug) + '" data-d="-1" aria-label="Diminuer">−</button><span>' + l.qty + '</span><button type="button" data-act="cart-qty" data-slug="' + esc(l.slug) + '" data-d="1" aria-label="Augmenter">+</button></div></div>' +
        '<div class="right"><span class="price">' + money(l.line) + '</span><button type="button" class="link-remove" data-act="cart-remove" data-slug="' + esc(l.slug) + '">Retirer</button></div>' +
      '</div>';
    });
    h += '<p style="margin-top:1.2rem"><a class="link-more" href="#/collection" style="border-bottom:1px solid var(--ligne)">← Continuer mes achats</a></p>';
    h += '</div><aside class="summary">' +
      '<h3>Récapitulatif</h3>' +
      '<div class="sum-row"><span>Sous-total</span><span>' + money2(t.sub) + '</span></div>' +
      '<div class="sum-row"><span>Livraison suivie</span><span>' + (t.ship === 0 ? 'Offerte' : money2(t.ship)) + '</span></div>' +
      (t.ship > 0 ? '<p class="note">Livraison offerte à partir de ' + money(FREE_SHIPPING_FROM) + ' — il manque ' + money(FREE_SHIPPING_FROM - t.sub) + '.</p>' : '') +
      '<div class="sum-row total"><span>Total</span><span>' + money2(t.total) + '</span></div>' +
      '<div style="margin-top:1.3rem"><a class="btn btn--block" href="#/commande">Passer commande</a></div>' +
      '<p class="note">Paiement par carte bancaire ou PayPal. Écrin et pochon inclus.</p>' +
    '</aside></div></div></section>';
    return h;
  }

  /* ---------------- PayPal réel (activé seulement si js/paypal-config.js donne un clientId) ---------------- */
  function paypalClientId() {
    var c = window.CAVERNE_PAYPAL || {};
    return String(c.clientId || '').trim();
  }
  function paypalButtonsReady() {
    return !!(window.paypal && window.paypal.Buttons);
  }
  function loadPaypalSdk(done) {
    var id = paypalClientId();
    if (!id) { done(false); return; }
    if (paypalButtonsReady()) { done(true); return; }
    var tries = 0, timer = setInterval(function () {
      tries += 1;
      if (paypalButtonsReady()) { clearInterval(timer); done(true); }
      else if (tries > 120) { clearInterval(timer); done(false); }
    }, 100);
    if (document.getElementById('paypal-sdk')) return;
    var s = document.createElement('script');
    s.id = 'paypal-sdk';
    s.src = 'https://www.paypal.com/sdk/js?client-id=' + encodeURIComponent(id) +
            '&currency=EUR&intent=capture&components=buttons&locale=fr_FR';
    s.onerror = function () { clearInterval(timer); done(false); };
    document.head.appendChild(s);
  }

  function viewCheckout() {
    var lines = cartLines();
    if (!lines.length) return '<section class="section"><div class="wrap"><div class="empty"><span class="ital">Votre panier est vide</span><a href="#/collection" style="border-bottom:1px solid var(--or-fonce)">Parcourir la collection</a></div></div></section>';
    var user = currentUser();
    var t = totals(lines);
    var ppLive = !!paypalClientId();
    if (ppLive) state.payMethod = 'paypal';
    var h = '<section class="section" style="padding-top:2.4rem"><div class="wrap">' +
      '<p class="eyebrow">Commande</p><h1 class="h-display" style="margin-bottom:1.8rem">Finaliser <em>la commande</em></h1>';
    if (!user) {
      h += '<div class="card-box" style="max-width:640px"><h2>Un compte, c\'est plus simple</h2>' +
        '<p class="sub">Connectez-vous ou créez un compte client pour suivre votre commande et retrouver vos pièces.</p>' +
        '<div style="display:flex; gap:.8rem; flex-wrap:wrap"><a class="btn" href="#/compte?next=commande">Se connecter</a><a class="btn btn--line" href="#/compte?next=commande&mode=signup">Créer mon compte</a></div></div>';
      return h + '</div></section>';
    }
    h += '<div class="cart-layout"><form id="checkoutForm" novalidate><div class="card-box" style="margin-bottom:1.2rem">' +
      '<h2>Coordonnées &amp; livraison</h2>' +
      '<div class="f-row"><div class="field"><label for="ckName">Nom et prénom</label><input id="ckName" required value="' + esc(user.name) + '"></div>' +
      '<div class="field"><label for="ckEmail">E-mail</label><input id="ckEmail" type="email" required value="' + esc(user.email) + '"></div></div>' +
      '<div class="field"><label for="ckAddr">Adresse</label><input id="ckAddr" required autocomplete="street-address" placeholder="12 rue des Ateliers"></div>' +
      '<div class="f-row-3"><div class="field"><label for="ckZip">Code postal</label><input id="ckZip" required inputmode="numeric" value=""></div>' +
      '<div class="field"><label for="ckCity">Ville</label><input id="ckCity" required></div>' +
      '<div class="field"><label for="ckCountry">Pays</label><select id="ckCountry"><option>France</option><option>Belgique</option><option>Suisse</option><option>Luxembourg</option></select></div></div>' +
      '<div class="field" style="margin-bottom:0"><label for="ckPhone">Téléphone (facultatif, pour le transporteur)</label><input id="ckPhone" type="tel"></div>' +
    '</div>' +
    '<div class="card-box">' +
      '<h2>Paiement</h2>' +
      '<p class="sub">Choisissez votre moyen de paiement.</p>' +
      '<div class="pay-options" role="radiogroup" aria-label="Moyen de paiement">' +
        (ppLive ? '' : '<label class="pay-opt' + (state.payMethod === 'cb' ? ' on' : '') + '" data-pay-opt="cb"><input type="radio" name="payMethod" value="cb"' + (state.payMethod === 'cb' ? ' checked' : '') + '><span><strong>Carte bancaire</strong><small>Visa, Mastercard, CB — paiement sécurisé</small></span><span class="logos"><span class="pay-logo cb">CB</span><span class="pay-logo" style="background:#111; color:#fff">VISA</span><span class="pay-logo" style="background:#EB001B; color:#fff">MC</span></span></label>') +
        '<label class="pay-opt' + (state.payMethod === 'paypal' ? ' on' : '') + '" data-pay-opt="paypal"><input type="radio" name="payMethod" value="paypal"' + (state.payMethod === 'paypal' ? ' checked' : '') + '><span><strong>PayPal</strong><small>' + (ppLive ? 'Carte bancaire ou compte PayPal — paiement sécurisé' : 'Payez avec votre compte PayPal en deux clics') + '</small></span><span class="logos"><span class="pay-logo pp">PayPal</span></span></label>' +
      '</div>' +
      '<div id="cbForm" class="pay-form"' + (state.payMethod === 'cb' ? '' : ' hidden') + '>' +
        '<div class="field"><label for="ccName">Nom sur la carte</label><input id="ccName" autocomplete="cc-name" value="' + esc(user.name) + '"></div>' +
        '<div class="field"><label for="ccNum">Numéro de carte</label><input id="ccNum" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" maxlength="23"></div>' +
        '<div class="f-row"><div class="field"><label for="ccExp">Expiration</label><input id="ccExp" placeholder="MM/AA" maxlength="5" inputmode="numeric"></div>' +
        '<div class="field"><label for="ccCvc">CVC</label><input id="ccCvc" placeholder="123" maxlength="4" inputmode="numeric"></div></div>' +
        '<p class="demo-pay-note">Mode démonstration : utilisez 4242 4242 4242 4242, une date future et un CVC. Aucun débit réel.</p>' +
        '<p class="err" id="cardErr" hidden></p>' +
      '</div>' +
      '<div id="paypalBox" class="pay-form"' + (state.payMethod === 'paypal' ? '' : ' hidden') + '>' +
        (ppLive
          ? '<div id="paypalButtons"></div><p class="hint" style="margin-top:.6rem">Paiement traité par PayPal : vous validez dans la fenêtre PayPal, puis vous revenez ici.</p>'
          : '<p class="hint" style="margin-top:0">Vous serez redirigé vers PayPal pour valider le paiement (simulation dans cette démo).</p>') +
      '</div>' +
      (ppLive ? '' : '<button type="submit" class="btn btn--block" id="payBtn">Payer ' + money2(t.total) + '</button>') +
      '<p class="note" style="font-size:.78rem; color:var(--texte-2); margin-top:.8rem">' + (ppLive
        ? 'Paiement sécurisé par PayPal. En validant, vous acceptez nos conditions de vente.'
        : 'En validant, vous acceptez nos conditions de vente de démonstration. Aucun paiement réel n\'est débité.') + '</p>' +
    '</div></form>' +
    '<aside class="summary"><h3>Votre commande</h3>' +
      lines.map(function (l) { return '<div class="sum-row"><span>' + esc(l.name) + ' × ' + l.qty + '</span><span>' + money2(l.line) + '</span></div>'; }).join('') +
      '<div class="sum-row"><span>Livraison</span><span>' + (t.ship === 0 ? 'Offerte' : money2(t.ship)) + '</span></div>' +
      '<div class="sum-row total"><span>Total</span><span>' + money2(t.total) + '</span></div>' +
      '<p class="note">Chaque pièce part sous 48 h dans son écrin, avec son pochon d\'entretien.</p>' +
    '</aside></div></div></section>';
    return h;
  }

  function luhn(num) {
    var s = String(num).replace(/\D/g, ''), sum = 0, alt = false, i, n;
    if (s.length < 13) return false;
    for (i = s.length - 1; i >= 0; i--) {
      n = parseInt(s.charAt(i), 10);
      if (alt) { n *= 2; if (n > 9) n -= 9; }
      sum += n; alt = !alt;
    }
    return sum % 10 === 0;
  }

  function viewMerci(num) {
    var orders = getOrders();
    var o = null, i;
    for (i = 0; i < orders.length; i++) if (orders[i].number === num) { o = orders[i]; break; }
    if (!o) return viewNotFound();
    return '<section class="section" style="padding-top:2.8rem"><div class="wrap" style="max-width:760px">' +
      '<p class="eyebrow">Merci</p>' +
      '<h1 class="h-display">Votre commande <em>est confirmée</em></h1>' +
      '<p class="lede" style="margin-top:1rem">Un e-mail de confirmation part vers ' + esc(o.email) + '. Votre pièce quitte la caverne sous 48 h.</p>' +
      '<div class="card-box" style="margin-top:1.8rem">' +
        '<div class="sum-row"><span>Numéro de commande</span><span><b>' + esc(o.number) + '</b></span></div>' +
        '<div class="sum-row"><span>Date</span><span>' + dateFr(o.createdAt) + '</span></div>' +
        '<div class="sum-row"><span>Paiement</span><span>' + esc(paymentLabel(o.payment)) + '</span></div>' +
        o.items.map(function (it) { return '<div class="sum-row"><span>' + esc(it.name) + ' × ' + it.qty + '</span><span>' + money2(it.price * it.qty) + '</span></div>'; }).join('') +
        '<div class="sum-row"><span>Livraison</span><span>' + (o.shipping === 0 ? 'Offerte' : money2(o.shipping)) + '</span></div>' +
        '<div class="sum-row total"><span>Total réglé</span><span>' + money2(o.total) + '</span></div>' +
      '</div>' +
      '<div style="display:flex; gap:.8rem; flex-wrap:wrap; margin-top:1.4rem"><a class="btn" href="#/compte">Suivre ma commande</a><a class="btn btn--line" href="#/collection">Continuer mes achats</a></div>' +
    '</div></section>';
  }
  function paymentLabel(p) {
    if (!p) return '—';
    if (p.method === 'cb') return 'Carte bancaire' + (p.last4 ? ' •••• ' + p.last4 : '') + ' (démo)';
    if (p.method === 'paypal') return p.paypalId ? 'PayPal' : 'PayPal (démo)';
    return '—';
  }

  function viewAccount(qs) {
    var params = new URLSearchParams(qs || '');
    if (params.get('next')) state.next = params.get('next');
    var user = currentUser();
    if (!user) {
      var mode = params.get('mode') === 'signup' ? 'signup' : 'login';
      return '<section class="section" style="padding-top:2.6rem"><div class="wrap">' +
        '<p class="eyebrow">Mon compte</p><h1 class="h-display" style="margin-bottom:1.8rem">Votre <em>espace client</em></h1>' +
        '<div class="auth-grid">' +
          '<div class="card-box"><h2>Se connecter</h2><p class="sub">Retrouvez vos commandes et leur suivi.</p>' +
            '<form id="loginForm" novalidate><div class="field"><label for="liEmail">E-mail</label><input id="liEmail" type="email" autocomplete="email" required></div>' +
            '<div class="field"><label for="liPw">Mot de passe</label><input id="liPw" type="password" autocomplete="current-password" required></div>' +
            '<p class="err" id="loginErr" hidden></p><button class="btn btn--block" type="submit">Se connecter</button></form></div>' +
          '<div class="card-box"><h2>Créer un compte</h2><p class="sub">Un compte client, gratuit, en 20 secondes.</p>' +
            '<form id="signupForm" novalidate><div class="field"><label for="suName">Nom et prénom</label><input id="suName" autocomplete="name" required></div>' +
            '<div class="field"><label for="suEmail">E-mail</label><input id="suEmail" type="email" autocomplete="email" required></div>' +
            '<div class="field"><label for="suPw">Mot de passe (8 caractères minimum)</label><input id="suPw" type="password" autocomplete="new-password" required minlength="8"></div>' +
            '<p class="err" id="signupErr" hidden></p><button class="btn btn--dark btn--block" type="submit">Créer mon compte</button></form></div>' +
        '</div>' +
        '<p class="hint" style="margin-top:1.6rem">Démonstration : les comptes sont enregistrés dans ce navigateur uniquement (localStorage). Ne saisissez pas de mot de passe réel.</p>' +
      '</div></section>';
    }
    var orders = getOrders().filter(function (o) { return o.userId === user.id; }).slice().reverse();
    var h = '<section class="section" style="padding-top:2.4rem"><div class="wrap">' +
      '<div class="account-head"><div><p class="eyebrow" style="margin-bottom:.5rem">Mon compte' + (user.role === 'admin' ? ' · administrateur' : '') + '</p><h1 class="h-display">Bonjour, <em>' + esc(user.name) + '</em></h1></div>' +
      '<div style="display:flex; gap:.6rem; flex-wrap:wrap">' + (user.role === 'admin' ? '<a class="btn btn--small" href="#/admin">Administration</a>' : '') + '<button type="button" class="btn btn--small btn--line" data-act="logout">Se déconnecter</button></div></div>' +
      '<div class="auth-grid">' +
        '<div><h2 class="h-display" style="font-size:1.5rem; margin-bottom:1rem">Mes commandes <span style="font-family:var(--body); font-size:.8rem; letter-spacing:.1em; color:var(--texte-2)">(' + orders.length + ')</span></h2>';
    if (!orders.length) h += '<div class="card-box"><p style="margin:0" class="hint">Aucune commande pour l\'instant. <a href="#/collection" style="border-bottom:1px solid var(--or-fonce)">Découvrir la collection</a>.</p></div>';
    orders.forEach(function (o) {
      h += '<div class="order-card"><div class="order-head" data-act="toggle-order"><b>' + esc(o.number) + '</b><span>' + dateFr(o.createdAt) + '</span><span class="status ' + esc(o.status === 'payée' ? 'payee' : o.status === 'en préparation' ? 'preparation' : o.status === 'expédiée' ? 'expediee' : o.status === 'livrée' ? 'livree' : 'annulee') + '">' + esc(o.status) + '</span><span class="price">' + money2(o.total) + '</span></div>' +
        '<div class="order-body" hidden>' + o.items.map(function (it) { return '<div class="ol"><span>' + esc(it.name) + ' × ' + it.qty + '</span><span>' + money2(it.price * it.qty) + '</span></div>'; }).join('') +
        '<div class="ol" style="margin-top:.4rem; color:var(--texte-2)"><span>Paiement</span><span>' + esc(paymentLabel(o.payment)) + '</span></div></div></div>';
    });
    h += '</div>' +
        '<div><div class="card-box" style="margin-bottom:1.2rem"><h2 style="font-size:1.35rem">Mes informations</h2>' +
          '<div class="sum-row"><span>Nom</span><span>' + esc(user.name) + '</span></div>' +
          '<div class="sum-row"><span>E-mail</span><span>' + esc(user.email) + '</span></div>' +
          '<div class="sum-row"><span>Membre depuis</span><span>' + dateFr(user.createdAt) + '</span></div></div>' +
          '<div class="card-box"><h2 style="font-size:1.35rem">Changer mon mot de passe</h2>' +
          '<form id="pwForm" novalidate><div class="field"><label for="pwOld">Mot de passe actuel</label><input id="pwOld" type="password" autocomplete="current-password" required></div>' +
          '<div class="field"><label for="pwNew">Nouveau mot de passe (8 caractères minimum)</label><input id="pwNew" type="password" autocomplete="new-password" required minlength="8"></div>' +
          '<p class="err" id="pwErr" hidden></p><p class="ok-msg" id="pwOk" hidden></p><button class="btn btn--line btn--small" type="submit">Mettre à jour</button></form></div>' +
        '</div>' +
      '</div>' +
    '</div></section>';
    return h;
  }

  function viewAtelier() {
    var img = productBySlug('bracelets-grille') || getProducts()[0];
    return '<section class="section section--vert" style="padding-bottom:0"><div class="wrap">' +
      '<div class="atelier-grid">' +
        '<div><p class="eyebrow">La caverne</p><h1 class="h-display">L\'acier, <em>puis la finition</em></h1>' +
        '<p class="lede" style="margin-top:1.2rem">La Caverne de Micka est une petite boutique de bijoux en acier inoxydable : pas de vitrine à la chaîne, pas de collection de quatre-vingts pièces. Quelques lignes, tenues d\'un bout à l\'autre.</p>' +
        '<p class="lede">Chaque pièce est dessinée, finie et polie à la main. On garde le même acier 316L, les mêmes gestes, et on signe au dos.</p>' +
        '<p style="margin-top:1.6rem"><a class="btn" href="#/collection">Voir les pièces disponibles</a></p></div>' +
        '<figure style="margin:0; position:relative"><img src="' + esc(img.img) + '" alt="' + esc(img.name) + '" style="width:100%; aspect-ratio:4/5; object-fit:cover">' +
        '<span style="position:absolute; inset:14px; border:1px solid rgba(185,194,202,.4); pointer-events:none"></span></figure>' +
      '</div></div>' +
      '<div class="wrap" style="padding-top:var(--air); padding-bottom:var(--air)">' +
        '<div class="atelier-grid" style="align-items:start">' +
          '<div>' +
            '<div class="atelier-item"><span class="num">I</span><div><h3>Le dessin</h3><p>Un trait au crayon, une proportion. Une pièce ne part en finition qu\'une fois la ligne juste : une bague doit se dessiner sans être portée pour se porter sans y penser.</p></div></div>' +
            '<div class="atelier-item"><span class="num">II</span><div><h3>Le métal</h3><p>Acier inoxydable 316L, travaillé à la main : brossé, satiné ou poli miroir, à la lime et à l\'échoppe — jusqu\'à ce que la lumière glisse au lieu de briller.</p></div></div>' +
            '<div class="atelier-item"><span class="num">III</span><div><h3>La finition</h3><p>Chaque pièce est contrôlée à la lumière — fermoir, soudure, poli — puis pochée à la main. Les séries sont petites et numérotées : il n\'y en aura pas deux tout à fait pareilles.</p></div></div>' +
          '</div>' +
          '<div class="card-box" style="background:rgba(242,239,233,.06); border-color:rgba(185,194,202,.3)">' +
            '<h2 style="font-family:var(--display); font-size:1.5rem; margin-bottom:.8rem">Une question ?</h2>' +
            '<p style="color:var(--texte-clair-2); font-size:.95rem">Pour une taille, une gravure ou une commande particulière, laissez un mot dans votre commande : on répond dans la journée.</p>' +
            '<ul style="list-style:none; padding:0; margin:1.2rem 0 0; font-size:.92rem">' +
            '<li style="padding:.45rem 0; border-bottom:1px solid rgba(185,194,202,.2)">Écrin et pochon d\'entretien inclus</li>' +
            '<li style="padding:.45rem 0; border-bottom:1px solid rgba(185,194,202,.2)">Retours gratuits sous 14 jours</li>' +
            '<li style="padding:.45rem 0">Livraison suivie et assurée, expédition sous 48 h</li></ul>' +
          '</div>' +
        '</div>' +
      '</div></section>';
  }

  function viewInfos() {
    return '<section class="section"><div class="wrap infos" style="max-width:820px">' +
      '<p class="eyebrow">Informations</p><h1 class="h-display" style="margin-bottom:1.8rem">Livraison, entretien <em>&amp; mentions</em></h1>' +
      '<h2>Livraison &amp; retours</h2>' +
      '<p>Chaque commande part sous 48 h ouvrées dans son écrin, accompagnée de son pochon d\'entretien. La livraison est assurée et suivie en France métropolitaine : ' + money2(SHIPPING_FLAT) + ', offerte à partir de ' + money(FREE_SHIPPING_FROM) + '. Vous disposez de 14 jours pour changer d\'avis : la pièce repart à nos frais sur simple demande depuis votre compte.</p>' +
      '<h2>Entretien</h2>' +
      '<ul><li>L\'acier inoxydable ne craint ni l\'eau ni le sport : douche, mer, piscine, on le garde.</li>' +
      '<li>Après la mer ou le chlore, rincez à l\'eau claire et séchez avec un chiffon doux.</li>' +
      '<li>Évitez les produits abrasifs et les éponges métalliques ; un chiffon doux suffit à rendre l\'éclat.</li><li>L\'acier 316L est hypoallergénique ; comme tout inoxydable, il contient du nickel lié dans l\'alliage, qui ne migre pas au contact de la peau.</li></ul>' +
      '<h2>Paiement</h2>' +
      '<p>Les paiements sont acceptés par carte bancaire (Visa, Mastercard, CB) ou par PayPal. Sur cette démonstration, le paiement est <strong>simulé</strong> : aucune somme n\'est débitée et aucune donnée bancaire n\'est transmise.</p>' +
      '<h2>Mentions</h2>' +
      '<p>La Caverne de Micka — bijoux en acier inoxydable (éditée par Aillm Maison, EI). Site de démonstration technique : les comptes clients, les commandes, le catalogue et le contenu du panier sont stockés dans le navigateur de chaque visiteur et ne sont pas partagés entre appareils. Pour une boutique en production, prévoir un hébergement avec base de données, un prestataire de paiement (Stripe ou PayPal Business) et les conditions générales de vente.</p>' +
    '</div></section>';
  }

  function viewNotFound() {
    return '<section class="section"><div class="wrap"><div class="empty"><span class="ital">Cette page n\'existe pas</span><a href="#/" style="border-bottom:1px solid var(--or-fonce)">Retour à l\'accueil</a></div></div></section>';
  }

  /* ---------------- administration ---------------- */
  function viewAdmin(qs) {
    if (!currentUser()) {
      return '<section class="section"><div class="wrap"><div class="empty"><span class="ital">Espace réservé</span><a href="#/compte?next=admin" style="border-bottom:1px solid var(--or-fonce)">Connectez-vous</a> avec le compte administrateur.</div></div></section>';
    }
    if (!isAdmin()) {
      return '<section class="section"><div class="wrap"><div class="empty"><span class="ital">Accès réservé à l\'administration</span>Ce compte n\'a pas les droits administrateur. <a href="#/compte" style="border-bottom:1px solid var(--or-fonce)">Retour à mon compte</a></div></div></section>';
    }
    var tab = state.adminTab;
    var prods = getProducts(), orders = getOrders(), users = getUsers();
    var h = '<section class="section" style="padding-top:2.2rem"><div class="wrap">' +
      '<p class="eyebrow">Administration</p><h1 class="h-display" style="margin-bottom:.4rem">La <em>caverne</em></h1>' +
      '<p class="hint" style="margin-bottom:1.6rem">Démonstration : vos modifications sont enregistrées dans ce navigateur (localStorage).</p>' +
      '<div class="tabs" role="tablist">' +
        '<button class="tab' + (tab === 'bijoux' ? ' on' : '') + '" data-act="admin-tab" data-tab="bijoux">Bijoux <span class="n">' + prods.length + '</span></button>' +
        '<button class="tab' + (tab === 'commandes' ? ' on' : '') + '" data-act="admin-tab" data-tab="commandes">Commandes <span class="n">' + orders.length + '</span></button>' +
        '<button class="tab' + (tab === 'clientes' ? ' on' : '') + '" data-act="admin-tab" data-tab="clientes">Client·es <span class="n">' + users.length + '</span></button>' +
        '<button class="tab' + (tab === 'reglages' ? ' on' : '') + '" data-act="admin-tab" data-tab="reglages">Réglages</button>' +
      '</div>';
    if (tab === 'bijoux') {
      h += '<div class="admin-bar"><button type="button" class="btn btn--small" data-act="product-new">＋ Nouvelle pièce</button><span class="hint">Ordre d\'affichage = ordre du catalogue. Les modifications sont visibles immédiatement sur le site.</span></div>' +
        '<div class="tbl-wrap"><table class="tbl"><thead><tr><th></th><th>Pièce</th><th>Catégorie</th><th>Prix</th><th>Stock</th><th>Mise en avant</th><th>Actions</th></tr></thead><tbody>' +
        prods.map(function (p, idx) {
          return '<tr><td><img src="' + esc(p.img) + '" alt=""></td>' +
            '<td><b>' + esc(p.name) + '</b><br><span class="hint">' + esc(p.material) + (p.badge ? ' · ' + esc(p.badge) : '') + '</span></td>' +
            '<td>' + esc(categoryName(p.category)) + '</td><td>' + money(p.price) + '</td>' +
            '<td>' + (parseInt(p.stock, 10) || 0) + '</td><td>' + (p.featured ? 'Oui' : '—') + '</td>' +
            '<td><div class="actions">' +
              '<button class="btn btn--small btn--line" data-act="product-edit" data-slug="' + esc(p.slug) + '">Modifier</button>' +
              '<button class="btn btn--small btn--line" data-act="product-move" data-slug="' + esc(p.slug) + '" data-dir="-1"' + (idx === 0 ? ' disabled' : '') + ' aria-label="Monter">↑</button>' +
              '<button class="btn btn--small btn--line" data-act="product-move" data-slug="' + esc(p.slug) + '" data-dir="1"' + (idx === prods.length - 1 ? ' disabled' : '') + ' aria-label="Descendre">↓</button>' +
              '<button class="btn btn--small btn--danger" data-act="product-del" data-slug="' + esc(p.slug) + '">Suppr.</button>' +
            '</div></td></tr>';
        }).join('') + '</tbody></table></div>';
    } else if (tab === 'commandes') {
      h += '<div class="kpis">' + kpisHtml(orders) + '</div>';
      if (!orders.length) h += '<div class="card-box"><p style="margin:0" class="hint">Aucune commande pour l\'instant. Passez une commande depuis le site pour la voir arriver ici.</p></div>';
      else h += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>N°</th><th>Date</th><th>Cliente / client</th><th>Articles</th><th>Total</th><th>Paiement</th><th>Statut</th><th></th></tr></thead><tbody>' +
        orders.slice().reverse().map(function (o) {
          return '<tr><td><b>' + esc(o.number) + '</b></td><td>' + dateTimeFr(o.createdAt) + '</td><td>' + esc(o.customer) + '<br><span class="hint">' + esc(o.email) + '</span></td>' +
            '<td>' + o.items.reduce(function (n, it) { return n + it.qty; }, 0) + '</td><td>' + money2(o.total) + '</td><td>' + esc(paymentLabel(o.payment)) + '</td>' +
            '<td><select data-act="order-status" data-id="' + esc(o.id) + '">' +
              ['payée', 'en préparation', 'expédiée', 'livrée', 'annulée'].map(function (s) { return '<option' + (o.status === s ? ' selected' : '') + '>' + s + '</option>'; }).join('') +
            '</select></td>' +
            '<td><button class="btn btn--small btn--line" data-act="order-view" data-id="' + esc(o.id) + '">Détail</button></td></tr>';
        }).join('') + '</tbody></table></div>';
    } else if (tab === 'clientes') {
      h += '<div class="tbl-wrap"><table class="tbl"><thead><tr><th>Nom</th><th>E-mail</th><th>Rôle</th><th>Inscrit le</th><th>Commandes</th></tr></thead><tbody>' +
        users.map(function (u) {
          var nb = orders.filter(function (o) { return o.userId === u.id; }).length;
          return '<tr><td>' + esc(u.name) + '</td><td>' + esc(u.email) + '</td><td>' + (u.role === 'admin' ? 'Administrateur' : 'Client') + '</td><td>' + dateFr(u.createdAt) + '</td><td>' + nb + '</td></tr>';
        }).join('') + '</tbody></table></div>' +
        '<p class="hint" style="margin-top:1rem">Les comptes sont stockés dans ce navigateur. Le compte administrateur par défaut est ' + esc(ADMIN_EMAIL) + ' — changez son mot de passe depuis « Mon compte ».</p>';
    } else {
      h += '<div class="kpis">' + kpisHtml(orders) + '</div>' +
        '<div class="card-box" style="margin-bottom:1.2rem"><h2 style="font-size:1.35rem">Sauvegarde du catalogue</h2>' +
        '<p class="hint" style="margin-top:0">Exportez le catalogue (bijoux) au format JSON pour l\'archiver ou le transmettre, ou collez un JSON pour le restaurer.</p>' +
        '<div class="field"><label for="catJson">Catalogue JSON</label><textarea id="catJson" rows="7" style="font-family:ui-monospace, monospace; font-size:12.5px">' + esc(JSON.stringify(prods, null, 2)) + '</textarea></div>' +
        '<div style="display:flex; gap:.7rem; flex-wrap:wrap"><button type="button" class="btn btn--small btn--line" data-act="cat-download">Télécharger le JSON</button>' +
        '<button type="button" class="btn btn--small" data-act="cat-import">Importer ce JSON</button>' +
        '<button type="button" class="btn btn--small btn--danger" data-act="cat-reset">Réinitialiser le catalogue de démonstration</button></div></div>' +
        '<div class="card-box"><h2 style="font-size:1.35rem">Aller plus loin (production)</h2>' +
        '<p class="hint" style="margin-top:0">Pour une vraie boutique en ligne : comptes partagés et commandes durables (Supabase, Firebase ou petit serveur), paiement réel via Stripe (carte bancaire) et PayPal Business, e-mails transactionnels, et conditions générales de vente rédigées.</p></div>';
    }
    return h + '</div></section>';
  }
  function kpisHtml(orders) {
    var valid = orders.filter(function (o) { return o.status !== 'annulée'; });
    var ca = valid.reduce(function (n, o) { return n + o.total; }, 0);
    var clients = getUsers().filter(function (u) { return u.role === 'client'; }).length;
    return '<div class="kpi"><div class="v">' + money(ca) + '</div><div class="k">Chiffre d\'affaires (démo)</div></div>' +
      '<div class="kpi"><div class="v">' + orders.length + '</div><div class="k">Commandes</div></div>' +
      '<div class="kpi"><div class="v">' + (valid.length ? money(Math.round(ca / valid.length)) : '—') + '</div><div class="k">Panier moyen</div></div>' +
      '<div class="kpi"><div class="v">' + clients + '</div><div class="k">Clients inscrits</div></div>';
  }

  function openProductModal(slug) {
    var p = slug ? productBySlug(slug) : null;
    var editing = !!p;
    p = p || { slug: '', name: '', category: 'bagues', price: 0, material: '', description: '', details: [], stock: 1, badge: '', img: allImages()[0], featured: false };
    var cats = categories().map(function (c) { return '<option value="' + c.slug + '"' + (p.category === c.slug ? ' selected' : '') + '>' + esc(c.name) + '</option>'; }).join('');
    var imgs = allImages().map(function (i) { return '<option value="' + esc(i) + '"' + (p.img === i ? ' selected' : '') + '>' + esc(i.split('/').pop()) + '</option>'; }).join('');
    var m = document.getElementById('modal');
    m.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true" aria-label="' + (editing ? 'Modifier une pièce' : 'Nouvelle pièce') + '">' +
      '<button type="button" class="modal-x" data-act="modal-close" aria-label="Fermer">×</button>' +
      '<h2>' + (editing ? 'Modifier <em>' + esc(p.name) + '</em>' : 'Nouvelle <em>pièce</em>') + '</h2>' +
      '<form id="productForm" novalidate>' +
        '<div class="f-row"><div class="field"><label for="pfName">Nom de la pièce</label><input id="pfName" required value="' + esc(p.name) + '"></div>' +
        '<div class="field"><label for="pfCat">Catégorie</label><select id="pfCat">' + cats + '</select></div></div>' +
        '<div class="f-row"><div class="field"><label for="pfPrice">Prix (€)</label><input id="pfPrice" type="number" min="0" step="1" required value="' + esc(p.price) + '"></div>' +
        '<div class="field"><label for="pfStock">Stock</label><input id="pfStock" type="number" min="0" step="1" value="' + esc(p.stock) + '"></div></div>' +
        '<div class="field"><label for="pfMat">Matière &amp; pierres</label><input id="pfMat" value="' + esc(p.material) + '" placeholder="Acier inoxydable 316L · finition polie"></div>' +
        '<div class="field"><label for="pfDesc">Description</label><textarea id="pfDesc" rows="4">' + esc(p.description) + '</textarea></div>' +
        '<div class="field"><label for="pfDetails">Détails techniques (un par ligne)</label><textarea id="pfDetails" rows="4">' + esc((p.details || []).join('\n')) + '</textarea></div>' +
        '<div class="f-row"><div class="field"><label for="pfBadge">Badge (facultatif)</label><input id="pfBadge" value="' + esc(p.badge || '') + '" placeholder="Nouveauté, Pièce unique…"></div>' +
        '<div class="field"><label for="pfImg">Image</label><select id="pfImg">' + imgs + '</select></div></div>' +
        '<div class="field"><label style="display:flex; align-items:center; gap:.6rem; text-transform:none; letter-spacing:0; font-size:.95rem"><input id="pfFeat" type="checkbox" style="width:auto"' + (p.featured ? ' checked' : '') + '> Mettre en avant sur la page d\'accueil</label></div>' +
        '<p class="err" id="pfErr" hidden></p>' +
        '<div class="modal-actions"><button type="button" class="btn btn--line btn--small" data-act="modal-close">Annuler</button><button type="submit" class="btn btn--small">Enregistrer</button></div>' +
      '</form></div>';
    m.hidden = false;
    var form = document.getElementById('productForm');
    form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var name = document.getElementById('pfName').value.trim();
      var price = parseFloat(document.getElementById('pfPrice').value);
      var errEl = document.getElementById('pfErr');
      if (name.length < 2) { errEl.textContent = 'Indiquez un nom (2 caractères minimum).'; errEl.hidden = false; return; }
      if (isNaN(price) || price < 0) { errEl.textContent = 'Prix invalide.'; errEl.hidden = false; return; }
      var prods = getProducts();
      var obj = {
        slug: editing ? p.slug : uniqueSlug(name, prods),
        name: name,
        category: document.getElementById('pfCat').value,
        price: Math.round(price),
        material: document.getElementById('pfMat').value.trim(),
        description: document.getElementById('pfDesc').value.trim(),
        details: document.getElementById('pfDetails').value.split('\n').map(function (s) { return s.trim(); }).filter(Boolean),
        stock: Math.max(0, parseInt(document.getElementById('pfStock').value, 10) || 0),
        badge: document.getElementById('pfBadge').value.trim(),
        img: document.getElementById('pfImg').value,
        featured: document.getElementById('pfFeat').checked
      };
      if (editing) {
        prods = prods.map(function (x) { return x.slug === p.slug ? obj : x; });
      } else {
        prods.push(obj);
      }
      saveProducts(prods);
      m.hidden = true; m.innerHTML = '';
      toast(editing ? 'Pièce mise à jour' : 'Pièce ajoutée au catalogue');
      route(true);
    });
  }
  function uniqueSlug(name, prods) {
    var s = name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'piece';
    var base = s, n = 2;
    while (prods.some(function (p) { return p.slug === s; })) { s = base + '-' + n; n++; }
    return s;
  }
  function openOrderModal(id) {
    var orders = getOrders(), o = null, i;
    for (i = 0; i < orders.length; i++) if (orders[i].id === id) o = orders[i];
    if (!o) return;
    var m = document.getElementById('modal');
    m.innerHTML = '<div class="modal-box" role="dialog" aria-modal="true"><button type="button" class="modal-x" data-act="modal-close" aria-label="Fermer">×</button>' +
      '<h2>Commande <em>' + esc(o.number) + '</em></h2>' +
      '<div class="sum-row"><span>Date</span><span>' + dateTimeFr(o.createdAt) + '</span></div>' +
      '<div class="sum-row"><span>Cliente / client</span><span>' + esc(o.customer) + ' — ' + esc(o.email) + '</span></div>' +
      '<div class="sum-row"><span>Livraison</span><span>' + esc(o.address || '—') + '</span></div>' +
      '<div class="sum-row"><span>Paiement</span><span>' + esc(paymentLabel(o.payment)) + '</span></div>' +
      '<div style="border-top:1px solid var(--ligne-sombre); margin:1rem 0 .4rem; padding-top:.8rem">' +
      o.items.map(function (it) { return '<div class="sum-row"><span>' + esc(it.name) + ' × ' + it.qty + '</span><span>' + money2(it.price * it.qty) + '</span></div>'; }).join('') + '</div>' +
      '<div class="sum-row total"><span>Total</span><span>' + money2(o.total) + '</span></div>' +
      '<div class="modal-actions"><button type="button" class="btn btn--small btn--line" data-act="modal-close">Fermer</button></div></div>';
    m.hidden = false;
  }

  /* ---------------- routeur ---------------- */
  function parseRoute() {
    var raw = location.hash.replace(/^#\/?/, '');
    var qs = '';
    var qi = raw.indexOf('?');
    if (qi !== -1) { qs = raw.slice(qi + 1); raw = raw.slice(0, qi); }
    var parts = raw.split('/').filter(Boolean).map(function (s) { try { return decodeURIComponent(s); } catch (e) { return s; } });
    return { parts: parts, qs: qs };
  }

  function updateNav(routeName) {
    var links = document.querySelectorAll('.nav a[data-nav]');
    Array.prototype.forEach.call(links, function (a) {
      a.classList.toggle('on', a.getAttribute('data-nav') === routeName);
    });
    var adminLink = document.getElementById('navAdmin');
    if (adminLink) adminLink.hidden = !isAdmin();
    updateCartBadge();
    var y = document.getElementById('year');
    if (y) y.textContent = String(new Date().getFullYear());
  }

  function route(keepScroll) {
    var r = parseRoute(), p = r.parts, navName = '', html = '';
    if (!p.length) { html = viewHome(); navName = 'accueil'; }
    else if (p[0] === 'collection') { html = viewCollection(p[1] || ''); navName = 'collection'; }
    else if (p[0] === 'piece') { html = viewPiece(p[1] || ''); navName = 'collection'; }
    else if (p[0] === 'panier') { html = viewCart(); navName = 'panier'; }
    else if (p[0] === 'commande') { html = viewCheckout(); navName = 'panier'; }
    else if (p[0] === 'merci') { html = viewMerci(p[1] || ''); navName = 'panier'; }
    else if (p[0] === 'compte') { html = viewAccount(r.qs); navName = 'compte'; }
    else if (p[0] === 'atelier') { html = viewAtelier(); navName = 'atelier'; }
    else if (p[0] === 'infos') { html = viewInfos(); navName = ''; }
    else if (p[0] === 'admin') { html = viewAdmin(r.qs); navName = 'admin'; }
    else { html = viewNotFound(); }

    app.innerHTML = html;
    updateNav(navName);
    if (!keepScroll) window.scrollTo(0, 0);
    initReveal();
    bindPage(p[0] || 'accueil');
  }

  /* ---------------- liaisons (événements) ---------------- */
  function initReveal() {
    var els = document.querySelectorAll('.reveal');
    if (!('IntersectionObserver' in window)) {
      Array.prototype.forEach.call(els, function (el) { el.classList.add('vu'); });
      return;
    }
    var obs = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('vu'); obs.unobserve(e.target); } });
    }, { threshold: 0.08 });
    Array.prototype.forEach.call(els, function (el) { obs.observe(el); });
    setTimeout(function () { Array.prototype.forEach.call(els, function (el) { el.classList.add('vu'); }); }, 1800);
  }

  function bindPage(page) {
    var f;
    if (page === 'collection') {
      var chips = document.querySelectorAll('#collFilters .chip');
      var q = document.getElementById('collQ');
      var sel = document.getElementById('collSort');
      if (q) q.addEventListener('input', function () { state.collFilter.q = q.value; refreshCollGrid(); });
      if (sel) sel.addEventListener('change', function () { state.collFilter.sort = sel.value; refreshCollGrid(); });
    }
    if (page === 'compte') {
      var loginForm = document.getElementById('loginForm');
      if (loginForm) loginForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var err = document.getElementById('loginErr'); err.hidden = true;
        loginUser(document.getElementById('liEmail').value, document.getElementById('liPw').value).then(function (u) {
          toast('Bonjour, ' + u.name.split(' ')[0]);
          redirectAfterAuth(u);
        }).catch(function (e) { err.textContent = e.message; err.hidden = false; });
      });
      var signupForm = document.getElementById('signupForm');
      if (signupForm) signupForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var err = document.getElementById('signupErr'); err.hidden = true;
        registerUser(document.getElementById('suName').value, document.getElementById('suEmail').value, document.getElementById('suPw').value).then(function (u) {
          toast('Compte créé — bienvenue, ' + u.name.split(' ')[0]);
          redirectAfterAuth(u);
        }).catch(function (e) { err.textContent = e.message; err.hidden = false; });
      });
      var pwForm = document.getElementById('pwForm');
      if (pwForm) pwForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var err = document.getElementById('pwErr'), ok = document.getElementById('pwOk');
        err.hidden = true; ok.hidden = true;
        changePassword(document.getElementById('pwOld').value, document.getElementById('pwNew').value).then(function () {
          ok.textContent = 'Mot de passe mis à jour.'; ok.hidden = false;
          pwForm.reset();
        }).catch(function (e) { err.textContent = e.message; err.hidden = false; });
      });
    }
    if (page === 'commande') {
      var form = document.getElementById('checkoutForm');
      if (form) {
        var radios = form.querySelectorAll('input[name=payMethod]');
        Array.prototype.forEach.call(radios, function (r) {
          r.addEventListener('change', function () {
            state.payMethod = r.value;
            Array.prototype.forEach.call(form.querySelectorAll('.pay-opt'), function (o) { o.classList.toggle('on', o.getAttribute('data-pay-opt') === state.payMethod); });
            document.getElementById('cbForm').hidden = state.payMethod !== 'cb';
            document.getElementById('paypalBox').hidden = state.payMethod !== 'paypal';
          });
        });
        var ccNum = document.getElementById('ccNum');
        if (ccNum) ccNum.addEventListener('input', function () {
          var d = ccNum.value.replace(/\D/g, '').slice(0, 16);
          ccNum.value = d.replace(/(\d{4})(?=\d)/g, '$1 ');
        });
        var ccExp = document.getElementById('ccExp');
        if (ccExp) ccExp.addEventListener('input', function () {
          var d = ccExp.value.replace(/\D/g, '').slice(0, 4);
          ccExp.value = d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d;
        });
        form.addEventListener('submit', function (ev) {
          ev.preventDefault();
          var errEl = document.getElementById('cardErr');
          if (errEl) errEl.hidden = true;
          var name = document.getElementById('ckName').value.trim();
          var email = document.getElementById('ckEmail').value.trim();
          var addr = document.getElementById('ckAddr').value.trim();
          var zip = document.getElementById('ckZip').value.trim();
          var city = document.getElementById('ckCity').value.trim();
          var country = document.getElementById('ckCountry').value;
          var phone = document.getElementById('ckPhone').value.trim();
          if (name.length < 2 || !addr || !zip || !city) { showFormError('Merci de compléter vos coordonnées.'); return; }
          var payment;
          if (state.payMethod === 'cb') {
            var num = document.getElementById('ccNum').value.replace(/\s/g, '');
            var exp = document.getElementById('ccExp').value.trim();
            var cvc = document.getElementById('ccCvc').value.trim();
            var okExp = /^(0[1-9]|1[0-2])\/\d{2}$/.test(exp);
            if (!luhn(num)) { showFormError('Le numéro de carte est invalide (essayez 4242 4242 4242 4242).'); return; }
            if (!okExp) { showFormError('La date d\'expiration doit être au format MM/AA.'); return; }
            if (!/^\d{3,4}$/.test(cvc)) { showFormError('Le CVC doit contenir 3 ou 4 chiffres.'); return; }
            payment = { method: 'cb', last4: num.slice(-4), label: 'Carte bancaire' };
          } else {
            payment = { method: 'paypal', label: 'PayPal' };
          }
          var btn = document.getElementById('payBtn');
          btn.disabled = true;
          btn.textContent = state.payMethod === 'cb' ? 'Paiement en cours…' : 'Redirection vers PayPal…';
          setTimeout(function () {
            var order = createOrder(payment);
            if (!order) { btn.disabled = false; btn.textContent = 'Réessayer'; return; }
            order.address = addr + ', ' + zip + ' ' + city + ', ' + country + (phone ? ' · ' + phone : '');
            var orders = getOrders();
            for (var i = 0; i < orders.length; i++) if (orders[i].id === order.id) orders[i].address = order.address;
            saveOrders(orders);
            toast('Paiement accepté (démo) — commande ' + order.number);
            go('merci/' + encodeURIComponent(order.number));
          }, state.payMethod === 'cb' ? 1100 : 1500);
        });
        function showFormError(msg) {
          var e1 = document.getElementById('cardErr');
          if (e1) { e1.textContent = msg; e1.hidden = false; e1.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
          else toast(msg);
        }
        /* PayPal réel : boutons officiels (uniquement si js/paypal-config.js fournit un clientId) */
        if (paypalClientId()) {
          var ppHost = document.getElementById('paypalButtons');
          if (ppHost) {
            loadPaypalSdk(function (ok) {
              if (!ok) {
                ppHost.innerHTML = '<p class="err">PayPal est momentanément indisponible. Réessayez dans un instant.</p>';
                return;
              }
              ppHost.innerHTML = '';
              window.paypal.Buttons({
                style: { shape: 'rect', color: 'gold', layout: 'vertical', label: 'paypal', height: 46 },
                createOrder: function (data, actions) {
                  var errEl = document.getElementById('cardErr'); if (errEl) errEl.hidden = true;
                  var name = document.getElementById('ckName').value.trim();
                  var email = document.getElementById('ckEmail').value.trim();
                  var addr = document.getElementById('ckAddr').value.trim();
                  var zip = document.getElementById('ckZip').value.trim();
                  var city = document.getElementById('ckCity').value.trim();
                  if (name.length < 2 || !/^\S+@\S+\.\S+$/.test(email) || !addr || !zip || !city) {
                    showFormError('Merci de compléter vos coordonnées avant le paiement PayPal.');
                    return Promise.reject(new Error('coordonnées incomplètes'));
                  }
                  var tt = totals(cartLines());
                  return actions.order.create({
                    purchase_units: [{
                      description: 'La Caverne de Micka',
                      amount: { value: tt.total.toFixed(2), currency_code: 'EUR' }
                    }]
                  });
                },
                onApprove: function (data, actions) {
                  return actions.order.capture().then(function (details) {
                    var payment = { method: 'paypal', label: 'PayPal', paypalId: (details && details.id) || data.orderID || '' };
                    var order = createOrder(payment);
                    if (!order) return;
                    order.address = document.getElementById('ckAddr').value.trim() + ', ' +
                      document.getElementById('ckZip').value.trim() + ' ' +
                      document.getElementById('ckCity').value.trim() + ', ' +
                      document.getElementById('ckCountry').value +
                      (document.getElementById('ckPhone').value.trim() ? ' · ' + document.getElementById('ckPhone').value.trim() : '');
                    var orders = getOrders();
                    for (var i = 0; i < orders.length; i++) if (orders[i].id === order.id) orders[i].address = order.address;
                    saveOrders(orders);
                    toast('Paiement reçu — commande ' + order.number);
                    go('merci/' + encodeURIComponent(order.number));
                  });
                },
                onError: function (err) {
                  showFormError('PayPal n\'a pas pu finaliser le paiement : ' + ((err && err.message) ? err.message : 'réessayez.'));
                }
              }).render('#paypalButtons');
            });
          }
        }
      }
    }
  }

  function redirectAfterAuth(user) {
    if (state.next === 'commande') { state.next = null; go('commande'); return; }
    if (state.next === 'admin' && user.role === 'admin') { state.next = null; go('admin'); return; }
    state.next = null;
    route();
  }

  /* délégation globale des clics */
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest ? ev.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (act === 'filter-cat') { state.collFilter.cat = el.getAttribute('data-cat') || ''; refreshCollGrid(); }
    else if (act === 'piece-qty') {
      ev.preventDefault();
      var p = productBySlug(parseRoute().parts[1] || '');
      var max = p ? Math.max(1, parseInt(p.stock, 10) || 1) : 99;
      state.qty = Math.max(1, Math.min(max, state.qty + parseInt(el.getAttribute('data-d'), 10)));
      var s = document.getElementById('pieceQty'); if (s) s.textContent = state.qty;
    }
    else if (act === 'add-cart') {
      ev.preventDefault();
      var slug = el.getAttribute('data-slug');
      addToCart(slug, state.qty || 1);
      state.qty = 1;
      var q = document.getElementById('pieceQty'); if (q) q.textContent = '1';
    }
    else if (act === 'buy-now') {
      ev.preventDefault();
      addToCart(el.getAttribute('data-slug'), state.qty || 1);
      state.qty = 1;
      var u = currentUser();
      go(u ? 'commande' : 'compte?next=commande&mode=signup');
    }
    else if (act === 'cart-qty') {
      var sl = el.getAttribute('data-slug');
      var cur = getCart().filter(function (l) { return l.slug === sl; })[0];
      if (cur) setCartQty(sl, cur.qty + parseInt(el.getAttribute('data-d'), 10));
      route(true);
    }
    else if (act === 'cart-remove') { removeFromCart(el.getAttribute('data-slug')); route(true); toast('Pièce retirée du panier'); }
    else if (act === 'logout') { logout(); toast('Vous êtes déconnecté'); go(''); }
    else if (act === 'toggle-order') { var b = el.parentElement.querySelector('.order-body'); if (b) b.hidden = !b.hidden; }
    else if (act === 'modal-close') { var m = document.getElementById('modal'); m.hidden = true; m.innerHTML = ''; }
    else if (act === 'admin-tab') { state.adminTab = el.getAttribute('data-tab'); route(true); }
    else if (act === 'product-new') { openProductModal(''); }
    else if (act === 'product-edit') { openProductModal(el.getAttribute('data-slug')); }
    else if (act === 'product-del') {
      var pr = productBySlug(el.getAttribute('data-slug'));
      if (pr && confirm('Supprimer « ' + pr.name + ' » du catalogue ?')) {
        saveProducts(getProducts().filter(function (x) { return x.slug !== pr.slug; }));
        saveCart(getCart().filter(function (l) { return l.slug !== pr.slug; }));
        toast('Pièce supprimée'); route(true);
      }
    }
    else if (act === 'product-move') {
      var list = getProducts(), i = -1, k;
      for (k = 0; k < list.length; k++) if (list[k].slug === el.getAttribute('data-slug')) i = k;
      var j = i + parseInt(el.getAttribute('data-dir'), 10);
      if (i !== -1 && j >= 0 && j < list.length) { var tmp = list[i]; list[i] = list[j]; list[j] = tmp; saveProducts(list); route(true); }
    }
    else if (act === 'order-view') { openOrderModal(el.getAttribute('data-id')); }
    else if (act === 'order-status') { /* géré par change */ }
    else if (act === 'cat-download') {
      var blob = new Blob([document.getElementById('catJson').value], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'catalogue-caverne-micka.json'; a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }
    else if (act === 'cat-import') {
      try {
        var data = JSON.parse(document.getElementById('catJson').value);
        if (!Array.isArray(data) || !data.length) throw new Error('Le JSON doit être une liste de pièces.');
        data.forEach(function (x) { if (!x.slug || !x.name) throw new Error('Chaque pièce doit avoir un "slug" et un "name".'); });
        saveProducts(data); toast('Catalogue importé'); route(true);
      } catch (e) { alert('JSON invalide : ' + e.message); }
    }
    else if (act === 'cat-reset') {
      if (confirm('Réinitialiser le catalogue de démonstration ? Vos modifications de bijoux seront perdues.')) {
        saveProducts(defaultProducts()); toast('Catalogue réinitialisé'); route(true);
      }
    }
  });

  document.addEventListener('change', function (ev) {
    var el = ev.target;
    if (el && el.getAttribute && el.getAttribute('data-act') === 'order-status') {
      var orders = getOrders(), id = el.getAttribute('data-id'), i;
      for (i = 0; i < orders.length; i++) if (orders[i].id === id) orders[i].status = el.value;
      saveOrders(orders);
      toast('Statut de la commande mis à jour');
    }
  });

  window.addEventListener('hashchange', function () { route(); });

  /* ---------------- démarrage ---------------- */
  ensureAdmin().then(function () { route(); }, function () { route(); });
})();
