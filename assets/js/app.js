(function () {
  'use strict';
  var S = window.Store, esc = S.esc, cfg = S.settings();
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var digits = function (s) { return '+' + String(s || '').replace(/\D/g, ''); };
  var tel = digits(cfg.phone), tel2 = cfg.phone2 ? digits(cfg.phone2) : '';
  var wa = function (text) { return 'https://wa.me/' + cfg.whatsapp + (text ? '?text=' + encodeURIComponent(text) : ''); };
  var tg = S.tgLink();
  var SALE = 'sale', SETS = 'sets';
  /* Значки мессенджеров для PDF-предложения (Simple Icons, фирменные цвета) */
  var ICON_WA = '<svg viewBox="0 0 24 24" role="img" aria-label="WhatsApp" fill="#25D366"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>';
  var ICON_TG = '<svg viewBox="0 0 24 24" role="img" aria-label="Telegram" fill="#26A5E4"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>';
  var visible = function () { return S.products().filter(function (p) { return p.visible !== false; }); };
  var lead = cfg.leadTime ? ' ' + cfg.leadTime : '';

  function stockHtml(p) {
    var st = S.status(p), text = st.label;
    if (st.key === 'low' && cfg.showCount) text += ' · ' + p.stock + ' шт.';
    if (st.supply) text += ' · ' + S.supplyText(p);
    else if (st.key === 'order' && S.leadOf(p)) text += ' · ' + S.leadOf(p);
    return '<span class="stock stock--' + st.key + '"><span class="bars" aria-hidden="true"><i></i><i></i><i></i></span>' + esc(text) + '</span>';
  }
  /* Цена. Если задана старая цена — она зачёркнута, новая выделена */
  function priceHtml(p) {
    if (S.onSale(p)) return '<span class="price price--sale"><s><span class="sr">Старая цена </span>' + S.price(p.oldPrice) + '</s><b><span class="sr">Цена со скидкой </span>' + S.price(p.price) + '</b></span>';
    var ask = p.price === null || p.price === undefined || p.price === '';
    return '<span class="price' + (ask ? ' price--ask' : '') + '">' + S.price(p.price) + '</span>';
  }
  /* Название товара без разрыва внутри модели: «M 6012», «WQ 1000» не переносятся (18.11) */
  function nbt(t) { return esc(t).replace(/([A-Z]{1,4}) (?=\d)/g, '$1 '); }
  function untilHtml(p) { var t = S.saleUntilText(p); return t ? '<span class="until">' + esc(t) + '</span>' : ''; }
  function saleBadge(p) { return S.onSale(p) ? '<span class="sale">−' + Math.max(1, Math.round((1 - p.price / p.oldPrice) * 100)) + '%</span>' : ''; }
  /* Метка «Есть в шоуруме»: образец выставлен в зале (галочка в кабинете) */
  function showTag(p) { return p.showroom ? '<span class="inshow">Есть в шоуруме</span>' : ''; }
  function addLabel(id) { var n = S.cart()[id]; return n ? 'В корзине · ' + n + ' шт.' : 'В корзину'; }
  function cartCount() {
    var n = S.cartCount();
    document.querySelectorAll('[data-cart-n]').forEach(function (el) { el.textContent = n; el.hidden = !n; });
  }

  /* ---------- Яндекс Метрика: грузится только после согласия посетителя (политика, раздел 4) ---------- */
  var YM_ID = 114984253;
  function metrika() {
    if (!YM_ID || window.ym || /kabinet\.html$/.test(location.pathname)) return;
    window.ym = function () { (window.ym.a = window.ym.a || []).push(arguments); }; window.ym.l = +new Date();
    var sc = document.createElement('script'); sc.async = true; sc.src = 'https://mc.yandex.ru/metrika/tag.js?id=' + YM_ID; document.head.appendChild(sc);
    window.ym(YM_ID, 'init', { clickmap: true, trackLinks: true, accurateTrackBounce: true, ecommerce: false });
  }
  function goal(name) { try { if (window.ym && YM_ID) window.ym(YM_ID, 'reachGoal', name); } catch (e) {} }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href');
    if (/^tel:/.test(h)) goal('phone'); else if (/wa\.me|whatsapp/i.test(h)) goal('whatsapp'); else if (/t\.me\//.test(h)) goal('telegram');
  });

  /* ---------- Шапка, подвал, cookie ---------- */
  function layout() {
    var home = $('body').dataset.page === 'home' ? '' : 'index.html';
    var links = [[home + '#catalog', 'Каталог', ''], ['index.html?cat=' + SALE + '#catalog', 'Акции', SALE], [home + '#showroom', 'Шоурум', null], [home + '#service', 'Сервис', null], ['designers.html', 'Дизайнерам', null]];
    var nav = links.map(function (l) { return '<a href="' + l[0] + '"' + (l[2] !== null ? ' data-cat="' + l[2] + '"' : '') + '>' + l[1] + '</a>'; }).join('');
    var bag = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" aria-hidden="true"><path d="M5 8h14l-1 12H6L5 8Z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/></svg>';
    $('#hdr').innerHTML =
      '<a class="skip" href="#main">Перейти к содержимому</a>' +
      '<header class="hdr"><div class="wrap hdr__in">' +
        '<div><button class="burger" aria-expanded="false" aria-controls="mnav" aria-label="Меню"><span></span></button><nav class="nav" aria-label="Основная навигация">' + nav + '</nav></div>' +
        '<a class="logo" href="index.html" aria-label="Miele Пермь — на главную"><img class="logo__img" src="assets/img/miele-logo.svg" alt="Miele" width="104" height="40"></a>' +
        '<div class="hdr__right"><a class="hdr__tel" href="tel:' + (tel2 || tel) + '">' + esc(tel2 ? cfg.phone2 : cfg.phone) + '</a>' +
          '<a class="hdr__icon" href="tel:' + (tel2 || tel) + '" aria-label="Позвонить: ' + esc(tel2 ? cfg.phone2 : cfg.phone) + '"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.6" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z"/></svg></a>' +
          '<a class="hdr__cart" href="cart.html" aria-label="Корзина">' + bag + '<span class="hdr__n" data-cart-n hidden></span></a>' +
          '<a class="hdr__cta" href="' + home + '#ask">Оставить заявку</a></div>' +
      '</div></header>' +
      '<nav class="mnav" id="mnav" aria-label="Меню">' + nav + '<a href="cart.html">Корзина</a><a href="' + home + '#ask">Оставить заявку</a>' +
        '<a class="mnav__tel" href="tel:' + tel + '">' + esc(cfg.phone) + '</a>' + (tel2 ? '<a class="mnav__tel2" href="tel:' + tel2 + '">' + esc(cfg.phone2) + '</a>' : '') + '</nav>';

    $('#ftr').innerHTML =
      '<footer class="ftr"><div class="wrap"><div class="ftr__grid">' +
        '<div><a class="logo" href="index.html"><img class="logo__img" src="assets/img/miele-logo.svg" alt="Miele" width="104" height="40"></a><p class="ftr__about">Фирменный шоурум бытовой техники Miele в Перми. Подбор, доставка, установка и сервис.</p></div>' +
        '<div><h3>Каталог</h3><ul><li><a href="index.html?cat=' + SALE + '#catalog" data-cat="' + SALE + '">Акции</a></li><li><a href="index.html?cat=' + SETS + '#catalog" data-cat="' + SETS + '">Комплекты</a></li>' + S.cats().map(function (c) { return '<li><a href="index.html?cat=' + encodeURIComponent(c) + '#catalog" data-cat="' + esc(c) + '">' + esc(c) + '</a></li>'; }).join('') + '</ul></div>' +
        '<div><h3>Покупателям</h3><ul><li><a href="cart.html">Корзина</a></li><li><a href="' + home + '#service">Доставка, установка и гарантия</a></li><li><a href="designers.html">Дизайнерам и архитекторам</a></li><li><a href="' + home + '#showroom">Как нас найти</a></li><li><a href="privacy.html">Политика обработки персональных данных</a></li><li><a href="consent.html">Согласие на обработку данных</a></li><li><a href="privacy.html#cookies">Файлы cookie</a></li></ul></div>' +
        '<div><h3>Контакты</h3><ul><li><a href="tel:' + tel + '">' + esc(cfg.phone) + '</a></li>' + (tel2 ? '<li><a href="tel:' + tel2 + '">' + esc(cfg.phone2) + '</a></li>' : '') +
          '<li><a href="' + wa() + '" target="_blank" rel="noopener">WhatsApp</a></li>' + (tg ? '<li><a href="' + esc(tg) + '" target="_blank" rel="noopener">Telegram</a></li>' : '') +
          '<li>' + esc(cfg.address) + '</li><li>' + esc(cfg.hours) + '</li></ul></div>' +
      '</div><div class="ftr__legal">' +
        '<p>© ' + new Date().getFullYear() + ' Шоурум Miele, Пермь. ООО «ВАТЕКС», ИНН 5906178610, ОГРН 1235900021279.</p>' +
        '<p>Информация на сайте носит справочный характер и не является публичной офертой (ст. 437 ГК РФ). Наличие, цены и характеристики уточняйте у консультантов шоурума. Miele — зарегистрированный товарный знак Miele &amp; Cie. KG.</p>' +
      '</div></div></footer>' +
      '<div class="ck" role="region" aria-label="Уведомление о cookie"><p>Мы используем технические файлы cookie для работы сайта, а с вашего согласия — Яндекс Метрику, чтобы понимать, чем пользуются посетители. <a href="privacy.html#cookies">Подробнее</a></p><div class="ck__btns"><button type="button" data-ck="all">Принять</button><button type="button" data-ck="tech" class="ck__min">Только необходимые</button></div></div>';

    var burger = $('.burger'), mnav = $('#mnav');
    function toggle(open) { burger.setAttribute('aria-expanded', open ? 'true' : 'false'); mnav.classList.toggle('on', open); document.body.style.overflow = open ? 'hidden' : ''; }
    burger.addEventListener('click', function () { toggle(burger.getAttribute('aria-expanded') !== 'true'); });
    mnav.addEventListener('click', function (e) { if (e.target.closest('a')) toggle(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') toggle(false); });

    /* Cookie: 'all' — согласие на Метрику, 'tech' — только необходимые. Старое значение '1' (до Метрики) спрашиваем заново */
    var ck = $('.ck'), choice = null;
    try { choice = localStorage.getItem('mp.ck'); } catch (e) {}
    if (choice === 'all') metrika();
    else if (choice !== 'tech') ck.classList.add('on');
    ck.addEventListener('click', function (e) {
      var b = e.target.closest('button[data-ck]'); if (!b) return;
      ck.classList.remove('on');
      try { localStorage.setItem('mp.ck', b.dataset.ck); } catch (er) {}
      if (b.dataset.ck === 'all') metrika();
    });
    cartCount();
  }

  /* ---------- Каталог: папки разделов, внутри папки — товары ---------- */
  function setItems(set) { return set.ids.map(S.product).filter(function (p) { return p && p.visible !== false; }); }
  function addSet(i) {
    setItems(cfg.sets[i]).forEach(function (p) { if (S.status(p).key !== 'out') S.cartAdd(p.id); });
    cartCount();
  }
  function catalog() {
    var grid = $('#grid'); if (!grid) return;
    var list = visible(), cats = S.cats(), only = false, sort = 'price-asc';
    var folders = $('#folders'), tools = $('#cat-tools'), title = $('#cat-title'), back = $('#cat-back');
    var num = function (p) { return typeof p.price === 'number'; };
    var kits = S.kits();
    var kitGoods = list.filter(function (p) { return (p.also || []).indexOf('Комплекты') >= 0; });   // отдельные товары в папке «Комплекты»
    var NAMES = {}; NAMES[SALE] = 'Акции'; NAMES[SETS] = 'Комплекты';
    var valid = function (c) { return c === SALE || (c === SETS && kits.length + kitGoods.length > 0) || cats.indexOf(c) >= 0; };
    var fromUrl = function () { var c = new URLSearchParams(location.search).get('cat') || ''; return valid(c) ? c : ''; };
    var cat = fromUrl();
    var SHOW = /выставочн/i;
    /* Товар показывается в своём разделе и в дополнительных (also); в дополнительных он идёт после «своих» товаров */
    var isAlso = function (p, c) { return (p.also || []).indexOf(c) >= 0; };
    var inCat = function (c) {
      /* В «Акциях» сначала стиральные, затем сушильные, сразу за ними стирально-сушильные (товар отмечен ещё и в разделе стиральных или сушильных), потом всё остальное (правка 17.11) */
      if (c === SALE) {
        var dual = function (p) { return isAlso(p, 'Стиральные машины') || isAlso(p, 'Сушильные машины'); };
        var rank = function (p) { return dual(p) ? 2 : p.category === 'Стиральные машины' ? 0 : p.category === 'Сушильные машины' ? 1 : 3; };
        return [0, 1, 2, 3].reduce(function (out, r) { return out.concat(list.filter(function (p) { return S.onSale(p) && rank(p) === r; })); }, []);
      }
      return list.filter(function (p) { return p.category === c; }).concat(list.filter(function (p) { return p.category !== c && isAlso(p, c); }));
    };
    var SORT = {
      stock: function (a, b) { return S.status(b).level - S.status(a).level || (b.stock || 0) - (a.stock || 0); },
      'price-asc': function (a, b) { return num(a) && num(b) ? a.price - b.price : num(b) - num(a); },
      'price-desc': function (a, b) { return num(a) && num(b) ? b.price - a.price : num(b) - num(a); },
      name: function (a, b) { return a.title.localeCompare(b.title, 'ru'); }
    };
    try { sort = sessionStorage.getItem('mp.sort') || 'price-asc'; } catch (e) {}
    if (!SORT[sort]) sort = 'price-asc';
    $('#sort').value = sort;

    /* Порядок папок: акции, разделы, комплекты — сразу после стиральных и сушильных машин */
    function order() {
      var out = cats.slice(), at = Math.max(out.indexOf('Стиральные машины'), out.indexOf('Сушильные машины')) + 1;
      if (kits.length + kitGoods.length) out.splice(at, 0, SETS);
      return [SALE].concat(out);
    }
    function categoryPage(c) {
      return cats.indexOf(c) >= 0;   /* 05.12: у каждого раздела своя страница — её видят поисковики */
    }
    function folder(c) {
      var n = c === SETS ? kits.length + kitGoods.length : inCat(c).length, pic, cls = '';
      var count = c === SETS ? n + ' ' + S.plural(n, 'комплект', 'комплекта', 'комплектов')
        : n ? n + ' ' + S.plural(n, 'товар', 'товара', 'товаров') : (c === SALE || SHOW.test(c) ? 'Сейчас нет' : 'Под заказ');
      if (c === SALE) { pic = '<span class="folder__pct" aria-hidden="true">%</span>'; cls = ' folder--sale'; }
      else if (c === SETS) {
        cls = ' folder--duo';
        pic = (kits[0] ? kits[0].items.slice(0, 2) : kitGoods.slice(0, 2)).map(function (p) { return '<img src="' + esc((p.images || [])[0] || '') + '" alt="">'; }).join('');
      } else {
        var cover = inCat(c).filter(function (p) { return p.images && p.images[0]; }).sort(SORT['price-desc'])[0];
        var src = cover && cover.images[0];
        pic = src ? '<img src="' + esc(src) + '" alt="">' : '<img class="folder__logo" src="assets/img/miele-logo.svg" alt="">';
        if (src && src.indexOf('/mood/') >= 0) cls = ' folder--cover';
      }
      return '<a class="folder' + cls + '" href="' + (categoryPage(c) ? 'category.php' : 'index.html') + '?cat=' + encodeURIComponent(c) + '#catalog" data-cat="' + esc(c) + '"><span class="folder__pic">' + pic + '</span>' +
        '<span class="folder__name">' + esc(NAMES[c] || c) + '</span><span class="folder__n">' + count + '</span></a>';
    }
    function kitCard(k) {
      var price = k.sum === null ? '<span class="price price--ask">Цена по запросу</span>'
        : k.off ? '<span class="price price--sale"><s><span class="sr">По отдельности </span>' + S.price(k.full) + '</s><b><span class="sr">Комплектом </span>' + S.price(k.sum) + '</b></span>'
        : '<span class="price">' + S.price(k.sum) + '</span>';
      return '<div class="card kit"><div class="kit__pics">' + k.items.map(function (p) {
          return '<a href="product.html?id=' + encodeURIComponent(p.id) + '" tabindex="-1" aria-hidden="true"><img src="' + esc((p.images || [])[0] || '') + '" alt="" loading="lazy"></a>';
        }).join('') + '</div>' +
        '<div class="card__body"><span class="card__cat">' + esc(k.set.note) + '</span><span class="card__title">' + esc(k.set.title) + '</span>' +
        '<ul class="kit__list">' + k.items.map(function (p, n) {
          return '<li><a href="product.html?id=' + encodeURIComponent(p.id) + '">' + esc(p.title) + '</a><span>' + (k.prices[n] === null ? 'по запросу' : S.price(k.prices[n])) + '</span></li>';
        }).join('') + '</ul>' +
        '<div class="card__foot"><span class="kit__lbl">Комплект</span>' + price + '</div></div>' +
        '<button type="button" class="card__add" data-set="' + k.i + '">Добавить комплект в корзину</button></div>';
    }
    function draw() {
      var root = !cat;
      folders.hidden = !root; grid.hidden = root; back.hidden = root; tools.hidden = root || cat === SETS;
      title.textContent = root ? 'Каталог' : NAMES[cat] || cat;
      if (root) { folders.innerHTML = order().map(folder).join(''); return; }
      grid.classList.toggle('grid--kits', cat === SETS);
      if (cat === SETS) { grid.innerHTML = kits.map(kitCard).join('') + kitGoods.map(card).join(''); return; }
      var all = inCat(cat);
      var shown = all.filter(function (p) { return !only || S.status(p).level > 0; });
      if (SORT[sort]) shown = shown.map(function (p, i) { return [p, i]; }).sort(function (a, b) { return SORT[sort](a[0], b[0]) || a[1] - b[1]; }).map(function (x) { return x[0]; });
      $('#count').textContent = shown.length + ' ' + S.plural(shown.length, 'товар', 'товара', 'товаров');
      var none = !all.length
        ? (cat === SALE ? 'Сейчас акционных предложений нет. О новых акциях расскажут консультанты шоурума.' : SHOW.test(cat) ? 'Сейчас выставочных образцов в продаже нет. О новых предложениях расскажут консультанты шоурума.' : 'В этом разделе товары скоро появятся на сайте. Нужную модель привезём под заказ' + lead + ' — позвоните или напишите нам.')
        : 'В этом разделе сейчас ничего нет в наличии. Нужную модель привезём под заказ' + lead + '.';
      grid.innerHTML = shown.length ? shown.map(card).join('') : '<div class="empty"><p>' + esc(none) + '</p><button type="button" class="btn btn--line" id="reset">Все разделы</button></div>';
    }
    function card(p) {
        return '<div class="card"><a class="card__main" href="product.html?id=' + encodeURIComponent(p.id) + '">' +
          '<div class="card__pic">' + saleBadge(p) + '<img src="' + esc((p.images || [])[0] || '') + '" alt="' + esc(p.title) + '" loading="lazy" width="600" height="600"></div>' +
          '<div class="card__body"><span class="card__cat">' + esc(p.category) + '</span><span class="card__title">' + nbt(p.title) + '</span>' +
          showTag(p) + untilHtml(p) + '<div class="card__foot">' + stockHtml(p) + priceHtml(p) + '</div></div></a>' +
          (S.status(p).key !== 'out' ? '<button type="button" class="card__add" data-add="' + esc(p.id) + '">' + addLabel(p.id) + '</button>' : '') + '</div>';
    }
    /* Открыть папку (или вернуться к списку папок). Кнопка «Назад» в браузере возвращает к папкам */
    function go(c, push) {
      if (push && (categoryPage(c) || location.pathname.endsWith('/category.php'))) {
        location.href = (categoryPage(c) ? 'category.php' : 'index.html') + (c ? '?cat=' + encodeURIComponent(c) : '') + '#catalog';
        return;
      }
      cat = valid(c) ? c : ''; only = false; $('#only').checked = false;
      if (push) { try { history.pushState(null, '', (cat ? '?cat=' + encodeURIComponent(cat) : location.pathname) + '#catalog'); } catch (e) {} }
      draw();
      if (push) $('#catalog').scrollIntoView();
    }
    $('#only').addEventListener('change', function (e) { only = e.target.checked; draw(); });
    $('#sort').addEventListener('change', function (e) { sort = e.target.value; try { sessionStorage.setItem('mp.sort', sort); } catch (er) {} draw(); });
    back.addEventListener('click', function () { go('', true); });
    grid.addEventListener('click', function (e) {
      if (e.target.id === 'reset') return go('', true);
      var s = e.target.closest('[data-set]');
      if (s) { addSet(+s.dataset.set); s.textContent = 'Комплект в корзине'; s.classList.add('on'); return; }
      var b = e.target.closest('[data-add]'); if (!b) return;
      S.cartAdd(b.dataset.add); b.textContent = addLabel(b.dataset.add); b.classList.add('on'); cartCount();
    });
    /* Ссылки на разделы из меню и подвала на главной открывают папку без перезагрузки */
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[data-cat]'); if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault(); go(a.dataset.cat, true);
    });
    window.addEventListener('popstate', function () { cat = fromUrl(); draw(); });
    draw();
  }

  /* ---------- Комплекты ---------- */
  function sets() {
    var box = $('#setlist'); if (!box) return;
    var html = cfg.sets.map(function (set, i) {
      var items = set.ids.map(S.product).filter(function (p) { return p && p.visible !== false; });
      if (items.length < 2) return '';
      var known = items.every(function (p) { return typeof p.price === 'number'; });
      var sum = items.reduce(function (a, p) { return a + (p.price || 0); }, 0);
      return '<div class="set"><div class="set__top"><h3>' + esc(set.title) + '</h3><span class="price' + (known ? '' : ' price--ask') + '">' + (known ? S.price(sum) : 'Цена по запросу') + '</span></div>' +
        '<p class="set__note">' + esc(set.note) + '</p><ul>' + items.map(function (p) {
          return '<li><a href="product.html?id=' + encodeURIComponent(p.id) + '">' + esc(p.title) + '</a><span>' + (typeof p.price === 'number' ? S.price(p.price) : 'по запросу') + '</span></li>';
        }).join('') + '</ul><button type="button" class="set__add" data-set="' + i + '">Добавить комплект в корзину</button></div>';
    }).join('');
    if (!html) { $('#sets').hidden = true; return; }
    box.innerHTML = html;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-set]'); if (!b) return;
      addSet(+b.dataset.set);
      b.outerHTML = '<a class="set__add on" href="cart.html">Комплект в корзине — перейти</a>';
    });
  }

  /* ---------- Заявка ---------- */
  function leadForm(box, product, order, cart) {
    if (!box) return;
    box.innerHTML =
      '<form class="form" novalidate>' +
        (product ? '<p class="ask__about">Товар: <b>' + esc(product.title) + '</b></p>' : '') +
        '<div class="fld"><label for="f-name">Имя</label><input id="f-name" name="name" autocomplete="given-name" required><p class="err" id="e-name">Напишите, как к вам обращаться</p></div>' +
        '<div class="fld"><label for="f-phone">Телефон</label><input id="f-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" placeholder="+7 900 000-00-00" required><p class="err" id="e-phone">Проверьте номер: нужно не меньше 10 цифр</p></div>' +
        '<div class="fld"><label for="f-msg">Комментарий <span style="color:var(--muted);font-weight:400">— необязательно</span></label><textarea id="f-msg" name="comment" rows="3"></textarea></div>' +
        '<input class="hp" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        '<label class="agree"><input type="checkbox" name="agree" required><span>Я даю <a href="consent.html" target="_blank">согласие на обработку персональных данных</a> и ознакомлен(а) с <a href="privacy.html" target="_blank">политикой обработки персональных данных</a></span></label>' +
        '<button class="btn btn--m" type="submit">Отправить заявку</button>' +
        '<p class="form__note">Перезвоним в рабочее время: ' + esc(cfg.hours) + '.</p>' +
      '</form>';
    var form = $('form', box), name = form.elements.name, phone = form.elements.phone, agree = form.elements.agree, shown = Date.now();
    var okName = function () { return name.value.trim().length >= 2; };
    var okPhone = function () { return phone.value.replace(/\D/g, '').length >= 10; };
    function mark(input, ok, errId) {
      input.closest('.fld').classList.toggle('bad', !ok);
      input.setAttribute('aria-invalid', ok ? 'false' : 'true');
      if (ok) input.removeAttribute('aria-describedby'); else input.setAttribute('aria-describedby', errId);
      return ok;
    }
    name.addEventListener('blur', function () { if (name.value) mark(name, okName(), 'e-name'); });
    phone.addEventListener('blur', function () { if (phone.value) mark(phone, okPhone(), 'e-phone'); });
    name.addEventListener('input', function () { if (okName()) mark(name, true); });
    phone.addEventListener('input', function () { if (okPhone()) mark(phone, true); });
    agree.addEventListener('change', function () { if (agree.checked) agree.closest('.agree').classList.remove('bad'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var a = mark(name, okName(), 'e-name'), b = mark(phone, okPhone(), 'e-phone');
      agree.closest('.agree').classList.toggle('bad', !agree.checked);
      if (!a) return name.focus();
      if (!b) return phone.focus();
      if (!agree.checked) return agree.focus();
      var btn = $('button[type=submit]', form), who = name.value.trim(), note = $('.form__err', form);
      if (btn.disabled) return;
      btn.disabled = true; if (note) note.remove();
      /* В демо заявка сохраняется сразу; на сервере ждём ответа и показываем ошибку, если отправка не удалась */
      Promise.resolve(S.addLead({ name: who, phone: phone.value.trim(), comment: form.elements.comment.value.trim(), productId: product ? product.id : '', product: product ? product.title : '', order: order ? order() : '', cart: cart ? cart() : null,
        agree: true, hp: form.elements.website.value, ms: Date.now() - shown })).then(function (ok) {
        if (ok === false) {
          btn.disabled = false;
          btn.insertAdjacentHTML('beforebegin', '<p class="form__err" role="alert">' + esc(S.lastError || 'Заявка не отправилась. Проверьте интернет и попробуйте ещё раз') + '. Или позвоните: ' + esc(cfg.phone) + '.</p>');
          return;
        }
        goal('lead');
        box.innerHTML = '<div class="done" role="status" tabindex="-1"><h3>Заявка принята</h3><p>Спасибо, ' + esc(who) + '. Перезвоним в рабочее время: ' + esc(cfg.hours) + '.</p>' + '</div>';
        $('.done', box).focus();
      });
    });
  }

  /* ---------- Страница товара ---------- */
  function productPage() {
    var root = $('#product'); if (!root) return;
    var p = S.product(new URLSearchParams(location.search).get('id'));
    if (!p || p.visible === false) {
      root.innerHTML = '<div class="wrap doc"><h1>Товар не найден</h1><p class="lead">Возможно, его сняли с продажи. Посмотрите каталог или спросите нас — подберём замену.</p><p style="margin-top:28px"><a class="btn" href="index.html#catalog">Открыть каталог</a></p></div>';
      return;
    }
    document.title = p.title + ' — Miele Пермь';
    var imgs = p.images && p.images.length ? p.images : [''];
    var meta = [p.model && 'Модель ' + p.model, p.sku && 'Арт. ' + p.sku].filter(Boolean).join(' · ');
    var st = S.status(p);
    var specs = (p.specs || []).slice();
    if (p.country && !specs.some(function (s) { return /стран/i.test(s[0]); })) specs.unshift(['Страна-производитель', p.country]);
    var ask = 'Здравствуйте! Интересует ' + p.title + '. Подскажите по наличию.';
    root.innerHTML =
      '<div class="wrap"><nav class="crumbs" aria-label="Навигация"><a href="index.html">Главная</a> / <a href="index.html?cat=' + encodeURIComponent(p.category) + '#catalog">' + esc(p.category) + '</a> / ' + esc(p.model || p.title) + '</nav>' +
      '<div class="pd"><div class="gal"><div class="gal__main">' + saleBadge(p) + '<img id="gal-main" src="' + esc(imgs[0]) + '" alt="' + esc(p.title) + '" width="900" height="900"></div>' +
        (imgs.length > 1 ? '<div class="gal__th">' + imgs.map(function (src, i) { return '<button type="button" data-i="' + i + '" aria-current="' + (i === 0) + '" aria-label="Фото ' + (i + 1) + '"><img src="' + esc(src) + '" alt="" loading="lazy"></button>'; }).join('') + '</div>' : '') + '</div>' +
      '<div class="pd__info"><p class="eyebrow">' + esc(p.category) + '</p><h1>' + nbt(p.title) + '</h1><p class="pd__meta">' + esc(meta) + '</p>' +
        '<div class="pd__buy">' + priceHtml(p) + untilHtml(p) + stockHtml(p) + showTag(p) +
          '<div class="pd__btns">' + (st.key !== 'out' ? '<button type="button" class="btn" id="pd-add">' + addLabel(p.id) + '</button>' : '') + '<a class="btn btn--line" href="#ask">' + (st.level > 0 ? 'Оставить заявку' : 'Заказать') + '</a></div>' +
          '<p class="pd__go"' + (S.cart()[p.id] ? '' : ' hidden') + '><a href="cart.html">Перейти в корзину</a></p>' +
          '<p class="pd__msg">Написать: <a target="_blank" rel="noopener" href="' + wa(ask) + '">WhatsApp</a>' + (tg ? '<a target="_blank" rel="noopener" href="' + esc(tg) + '">Telegram</a>' : '') + '</p>' +
          '<p class="pd__hint">' + [p.showroom ? 'Товар можно посмотреть в шоуруме: ' + esc(cfg.address) + '.' : st.level > 0 ? 'Товар в наличии. Адрес шоурума: ' + esc(cfg.address) + '.' : '',
            st.level > 0 ? '' : st.supply ? 'Поставка ожидается ' + esc(S.supplyText(p)) + '. Можно оформить заявку заранее — консультант подтвердит срок.' : 'Привезём под заказ' + esc(S.leadOf(p) ? ' ' + S.leadOf(p) : '') + '. Точный срок назовёт консультант.'].filter(Boolean).join(' ') + '</p></div>' +
        (p.features && p.features.length ? '<ul class="feat">' + p.features.map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>' : '') +
      '</div></div></div>' +
      '<section class="sec sec--soft"><div class="wrap pd__more"><div><h2>Описание</h2><p>' + esc(p.description) + '</p></div>' +
        (specs.length ? '<div><h2>Характеристики</h2><table class="specs"><tbody>' + specs.map(function (s) { return s[1] ? '<tr><th scope="row">' + esc(s[0]) + '</th><td>' + esc(s[1]) + '</td></tr>' : '<tr><td colspan="2">' + esc(s[0]) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '') +
      '</div>' + ((p.schemes || []).length ? '<div class="wrap pd__sch"><div class="pd__schh"><h2>Схемы встройки</h2><span>Нажмите на схему, чтобы увеличить</span></div><div class="sch">' + p.schemes.map(function (src, i) { return '<a href="' + esc(src) + '" data-sch="' + i + '"><span class="sch__img"><img src="' + esc(src) + '" alt="Схема встройки ' + (i + 1) + ': ' + esc(p.title) + '" loading="lazy"></span><span class="sch__cap">Схема ' + (i + 1) + '</span></a>'; }).join('') + '</div></div>' : '') + '</section>' +
      '<section class="sec" id="ask"><div class="wrap ask"><div><p class="eyebrow">Заявка</p><h2>Узнать о наличии и заказать</h2><p class="lead">Оставьте телефон — консультант подтвердит наличие, расскажет об условиях доставки и установки.</p></div><div id="lead"></div></div></section>';
    /* Схемы встройки (25.11): плитки одного размера, по нажатию — просмотр крупно с листанием */
    var schs = p.schemes || [];
    if (schs.length) {
      var lb = document.createElement('dialog'), cur = 0; lb.className = 'lb lb--sch'; lb.setAttribute('aria-label', 'Схемы встройки');
      lb.innerHTML = '<div class="lb__top"><span class="lb__n"></span><button type="button" class="lb__x" aria-label="Закрыть">×</button></div><div class="lb__stage"><img alt=""><button type="button" class="lb__btn lb__prev" aria-label="Предыдущая схема"' + (schs.length < 2 ? ' hidden' : '') + '>←</button><button type="button" class="lb__btn lb__next" aria-label="Следующая схема"' + (schs.length < 2 ? ' hidden' : '') + '>→</button></div>';
      document.body.appendChild(lb);
      var lbShow = function (i) { cur = (i + schs.length) % schs.length; $('.lb__stage img', lb).src = schs[cur]; $('.lb__n', lb).textContent = 'Схема ' + (cur + 1) + ' из ' + schs.length; };
      root.addEventListener('click', function (e) { var a = e.target.closest('[data-sch]'); if (!a || typeof lb.showModal !== 'function') return; e.preventDefault(); lbShow(+a.dataset.sch); lb.showModal(); });
      lb.addEventListener('click', function (e) {
        if (e.target.closest('.lb__x') || e.target.classList.contains('lb__stage')) return lb.close();
        if (e.target.closest('.lb__prev')) lbShow(cur - 1); else if (e.target.closest('.lb__next')) lbShow(cur + 1);
      });
      lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') lbShow(cur - 1); else if (e.key === 'ArrowRight') lbShow(cur + 1); });
    }
    var main = $('#gal-main'), wrapEl = main.parentNode;
    /* Фото товара всегда целиком (правка 18.11): широкие снимки — с меньшими полями, без обрезки */
    function fit() { wrapEl.classList.remove('cover'); wrapEl.classList.toggle('wide', main.naturalWidth > main.naturalHeight * 1.25); }
    main.addEventListener('load', fit); if (main.complete) fit();
    root.addEventListener('click', function (e) {
      if (e.target.id === 'pd-add') { S.cartAdd(p.id); e.target.textContent = addLabel(p.id); $('.pd__go', root).hidden = false; return cartCount(); }
      var b = e.target.closest('.gal__th button'); if (!b) return;
      main.src = imgs[+b.dataset.i];
      root.querySelectorAll('.gal__th button').forEach(function (x) { x.setAttribute('aria-current', x === b ? 'true' : 'false'); });
    });
    leadForm($('#lead'), p);
  }

  /* ---------- Корзина и печатное предложение ---------- */
  function cartPage() {
    var root = $('#cart'); if (!root) return;
    var body = $('#cart-body'), offer = $('#offer'), askSec = $('#ask');
    var money = function (v) { return S.price(v); };
    function tiersText(c) { return c.tiers.map(function (t) { return 'от ' + money(t.from) + ' — ' + t.pct + '%'; }).join(', '); }
    /* Телефоны в шапке предложения: у номера, на котором работают WhatsApp и Telegram, стоят их значки */
    function offerPhones() {
      var fmt = function (v) { return String(v).replace(/^7(\d{3})(\d{3})(\d{2})(\d{2})$/, '+7($1)$2-$3-$4'); };
      var digits = function (v) { return String(v || '').replace(/\D/g, ''); };
      var wa = digits(cfg.whatsapp), t = String(cfg.telegram || '').replace(/^@|\s/g, ''), tgNum = /^\+?\d+$/.test(t) ? digits(t) : '';
      var icons = function (num) { return (wa && num === wa ? ICON_WA : '') + (tgNum && num === tgNum ? ICON_TG : ''); };
      var nums = [cfg.phone, cfg.phone2].filter(Boolean), shown = {};
      var html = nums.map(function (n) { shown[digits(n)] = 1; return '<span class="offer__m"><span>' + esc(n) + icons(digits(n)) + '</span></span>'; }).join('');
      if (wa && !shown[wa]) html += '<span class="offer__m"><span>' + esc(fmt(wa)) + icons(wa) + '</span></span>';
      if (t && (!tgNum || (!shown[tgNum] && tgNum !== wa))) html += '<span class="offer__m"><span>' + esc(tgNum ? fmt(tgNum) : '@' + t) + ICON_TG + '</span></span>';
      return html;
    }
    function orderText() {
      var c = S.cartCalc();
      return c.rows.map(function (r) { return r.p.title + ' × ' + r.qty + (r.sum === null ? ' (цена по запросу)' : ' — ' + money(r.sum)); }).join('; ') +
        '. Итого: ' + money(c.total) + (c.setOff ? ' (цена комплекта: −' + money(c.setOff) + ')' : '') + (c.pct ? ' (скидка за объём ' + c.pct + '%)' : '') + (c.promo ? ' (промокод ' + c.promo.code + ', ещё ' + c.promo.pct + '%)' : '');
    }
    /* Состав заказа для кабинета: строки с фото, ценой и суммой и итоги — как в печатном предложении, на момент отправки заявки */
    function orderData() {
      var c = S.cartCalc();
      return { items: c.rows.map(function (r) {
        var p = r.p;
        return { id: p.id, title: p.title, sub: [p.model && 'Модель ' + p.model, p.sku && 'арт. ' + p.sku].filter(Boolean).join(', '), img: (p.images || [])[0] || '', qty: r.qty,
          price: typeof p.price === 'number' ? p.price : null, old: S.onSale(p) ? p.oldPrice : null, sum: r.sum, price2: r.unit2, sum2: r.sum2 };
      }), kits: c.kits.map(function (k) { return { title: k.title, n: k.n, off: k.off }; }), goods: c.goods, pct: c.pct, discount: c.discount, total: c.total, ask: c.ask };
    }
    function draw() {
      var c = S.cartCalc();
      cartCount();
      askSec.hidden = !c.rows.length;
      if (!c.rows.length) {
        body.innerHTML = '<div class="cart__none"><p>В корзине пока пусто. Добавьте технику из каталога — соберём предложение со скидкой за объём заказа.</p><a class="btn" href="index.html#catalog">Открыть каталог</a></div>';
        offer.innerHTML = ''; return;
      }
      body.innerHTML = '<div class="cart"><div class="cart__list">' + c.rows.map(function (r) {
        var p = r.p, href = 'product.html?id=' + encodeURIComponent(p.id);
        return '<div class="ci" data-id="' + esc(p.id) + '">' +
          '<a class="ci__pic" href="' + href + '" tabindex="-1" aria-hidden="true"><img src="' + esc((p.images || [])[0] || '') + '" alt="" loading="lazy"></a>' +
          '<div class="ci__info"><a class="ci__title" href="' + href + '">' + nbt(p.title) + '</a>' + stockHtml(p) + '<span class="ci__each">' + priceHtml(p) + (r.sum !== null ? ' за шт.' : '') + '</span></div>' +
          '<div class="qty"><button type="button" data-q="-1" aria-label="Уменьшить количество">−</button><input type="number" min="1" max="99" step="1" inputmode="numeric" value="' + r.qty + '" aria-label="Количество: ' + esc(p.title) + '"><button type="button" data-q="1" aria-label="Увеличить количество">+</button></div>' +
          '<div class="ci__sum">' + (r.sum === null ? '<span class="price price--ask">по запросу</span>' : '<span class="price">' + money(r.sum) + '</span>') + '</div>' +
          '<button type="button" class="ci__rm" data-rm aria-label="Убрать из корзины: ' + esc(p.title) + '">×</button></div>';
      }).join('') + '</div>' +
      '<aside class="sum"><h2>Ваш заказ</h2><dl>' +
        '<div><dt>Товары, ' + c.count + ' шт.</dt><dd>' + money(c.goods) + '</dd></div>' +
        c.kits.map(function (k) { return '<div class="sum__disc"><dt>Цена комплекта: ' + esc(k.title) + (k.n > 1 ? ' × ' + k.n : '') + '</dt><dd>−' + money(k.off) + '</dd></div>'; }).join('') +
        (c.pct ? '<div class="sum__disc"><dt>Скидка за объём ' + c.pct + '%</dt><dd>−' + money(c.volDisc) + '</dd></div>' : '') +
        (c.promo ? '<div class="sum__disc"><dt>Промокод ' + esc(c.promo.code) + ' — ' + c.promo.pct + '%</dt><dd>−' + money(c.promoDisc) + '</dd></div>' : '') +
        '<div class="sum__total"><dt>Итого</dt><dd>' + money(c.total) + '</dd></div></dl>' +
        '<div class="promo">' + (c.promo
          ? '<p class="promo__ok">Промокод <b>' + esc(c.promo.code) + '</b> применён <button type="button" id="promo-x">убрать</button></p>'
          : '<div class="promo__row"><input id="promo-in" type="text" placeholder="Промокод" aria-label="Промокод" autocomplete="off" spellcheck="false"><button type="button" class="btn btn--line" id="promo-go">Применить</button></div><p class="promo__err" id="promo-err" hidden>Такого промокода нет</p>') + '</div>' +
        (c.ask ? '<p class="sum__note">Товары с ценой по запросу (' + c.ask + ' шт.) в сумму не входят — цену назовёт консультант.</p>' : '') +
        (c.tiers.length ? '<p class="sum__next">' + (c.next ? 'До скидки ' + c.next.pct + '% не хватает ' + money(c.next.need) + '.' : 'Применена максимальная скидка за объём.') + '</p><p class="sum__note">Скидка за объём заказа: ' + tiersText(c) + '.</p>' : '') +
        '<a class="btn btn--wide" href="#ask">Оформить заявку</a>' +
        '<button type="button" class="btn btn--line btn--wide" id="print">Предложение в PDF</button>' +
        (c.rows.some(function (r) { return (r.p.schemes || []).length; }) ? '<button type="button" class="btn btn--line btn--wide" id="print-sch">Предложение со схемами</button>' : '') +
        '<p class="sum__note">Откроется окно печати: выберите «Сохранить как PDF» или сразу распечатайте.</p>' +
      '</aside></div>';

      var today = new Date().toLocaleDateString('ru-RU');
      /* Поля страницы заданы пустыми строками таблицы (шапка и подвал повторяются на каждом листе): у самой страницы поля нулевые,
         поэтому браузер не печатает свои колонтитулы с датой и адресом сайта */
      var cut = c.kits.length || c.pct || c.promo;
      var top = '<div class="offer__top"><div class="offer__co"><b>Шоурум Miele</b><span>' + esc(String(cfg.address).replace(/^Шоурум Miele,?\s*/i, '')) + '</span><span>' + esc(cfg.hours) + '</span></div>' +
          '<img src="assets/img/miele-logo.svg" alt="Miele" width="130" height="50"><div class="offer__co offer__co--r">' + offerPhones() + '</div></div>';
      offer.innerHTML = '<table class="offer__page"><thead><tr><td></td></tr></thead><tfoot><tr><td></td></tr></tfoot><tbody><tr><td>' + top +
        '<h1>Коммерческое предложение <span class="offer__date">от ' + today + '</span></h1>' +
        '<table class="offer__tbl' + (cut ? ' offer__tbl--cut' : '') + '"><thead><tr><th>№</th><th></th><th>Наименование</th><th>Кол-во</th><th>Цена</th>' + (cut ? '<th>Цена со %</th>' : '') + '<th>Сумма</th></tr></thead><tbody>' + c.rows.map(function (r, i) {
          var p = r.p, sub = [p.model && 'Модель ' + p.model, p.sku && 'арт. ' + p.sku, p.country && 'страна-производитель: ' + p.country].filter(Boolean).join(', ');
          return '<tr><td>' + (i + 1) + '</td><td class="offer__pic">' + ((p.images || [])[0] ? '<img src="' + esc(p.images[0]) + '" alt="">' : '') + '</td><td>' + esc(p.title) + (sub ? '<small>' + esc(sub) + '</small>' : '') + offerSpecs(p) + '</td><td>' + r.qty + '</td><td>' + (r.sum === null ? 'по запросу' : (S.onSale(p) ? '<s>' + money(p.oldPrice) + '</s> ' : '') + money(p.price)) + '</td>' + (cut ? '<td class="offer__cut">' + (r.sum === null ? '—' : money(r.unit2)) + '</td>' : '') + '<td>' + (r.sum === null ? 'по запросу' : money(cut ? r.sum2 : r.sum)) + '</td></tr>';
        }).join('') + '</tbody></table>' +
        '<table class="offer__sum"><tbody>' + (cut ? '<tr><th>Итого</th><td>' + money(c.goods) + '</td></tr>' : '') +
          c.kits.map(function (k) { return '<tr><th>Цена комплекта: ' + esc(k.title) + (k.n > 1 ? ' × ' + k.n : '') + '</th><td>−' + money(k.off) + '</td></tr>'; }).join('') +
          (c.pct ? '<tr><th>Скидка за объём заказа ' + c.pct + '%</th><td>−' + money(c.volDisc) + '</td></tr>' : '') +
          (c.promo ? '<tr><th>Дополнительная скидка ' + c.promo.pct + '%</th><td>−' + money(c.promoDisc) + '</td></tr>' : '') +
          '<tr class="offer__total"><th>' + (cut ? 'Итого со скидкой' : 'Итого') + '</th><td>' + money(c.total) + '</td></tr></tbody></table>' +
        (c.ask ? '<p class="offer__p">Позиции с ценой по запросу в сумму не включены — стоимость уточнит консультант.</p>' : '') +
        '<div class="offer__terms"><p>Доставка, погрузочно-разгрузочные работы оплачиваются дополнительно.</p><p>Подключение бытовой техники оплачивается согласно прайс-листу.</p><p>Бесплатное хранение товара на складе Поставщика — 2 месяца.</p></div>' +
        '<p class="offer__legal">Предложение сформировано на сайте ' + today + ', носит информационный характер и не является публичной офертой (ст. 437 ГК РФ). Цены и наличие действительны на дату формирования — уточняйте у консультантов шоурума.</p>' +
        (function () { var rs = c.rows.filter(function (r) { return (r.p.schemes || []).length; }); if (!rs.length) return '';
          return '<section class="offer__sch">' + top + '<h2 class="offer__schh">Схемы для встраивания</h2>' + rs.map(function (r) { var p = r.p;
            return '<div class="offer__schr"><div class="offer__schn"><b>' + esc(p.title) + '</b>' + (p.model ? '<span>Модель ' + esc(p.model) + '</span>' : '') + '</div><div class="offer__schg">' + p.schemes.map(function (src) { return '<img src="' + esc(src) + '" alt="">'; }).join('') + '</div></div>';
          }).join('') + '</section>'; })() +
        '</td></tr></tbody></table>';
    }
    body.addEventListener('click', function (e) {
      if (e.target.id === 'print' || e.target.id === 'print-sch') {
        var sch = e.target.id === 'print-sch', t = document.title;
        document.title = 'Предложение Miele Пермь' + (sch ? ' со схемами встройки' : '') + ' от ' + new Date().toLocaleDateString('ru-RU');
        document.body.classList.toggle('print-sch', sch);
        window.print(); document.title = t; return;
      }
      if (e.target.id === 'promo-go') return applyPromo();
      if (e.target.id === 'promo-x') { S.setPromo(''); return draw(); }
      var row = e.target.closest('.ci'); if (!row) return;
      var id = row.dataset.id, step = e.target.closest('[data-q]');
      if (step) { S.cartSet(id, Math.max(1, (S.cart()[id] || 1) + +step.dataset.q)); return draw(); }
      if (e.target.closest('[data-rm]')) { S.cartSet(id, 0); draw(); }
    });
    body.addEventListener('change', function (e) {
      var row = e.target.closest('.ci'); if (!row || !e.target.matches('.qty input')) return;
      S.cartSet(row.dataset.id, Math.max(1, parseInt(e.target.value, 10) || 1)); draw();
    });
    function applyPromo() {
      var inp = $('#promo-in'); if (!inp) return;
      if (S.setPromo(inp.value)) return draw();
      var er = $('#promo-err'); if (er) er.hidden = !inp.value.trim(); inp.focus();
    }
    body.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.id === 'promo-in') { e.preventDefault(); applyPromo(); } });
    window.addEventListener('afterprint', function () { document.body.classList.remove('print-sch'); });
    window.addEventListener('storage', draw);
    draw();
    leadForm($('#lead'), null, orderText, orderData);
  }

  /* ---------- Контакты шоурума на главной ---------- */
  function contacts() {
    document.querySelectorAll('[data-cfg]').forEach(function (el) {
      var k = el.dataset.cfg;
      if (k === 'tel') { el.textContent = cfg.phone; el.href = 'tel:' + tel; }
      else if (k === 'tel2') { if (tel2) { el.textContent = cfg.phone2; el.href = 'tel:' + tel2; } else el.hidden = true; }
      else if (k === 'wa') el.href = wa('Здравствуйте! Хочу проконсультироваться по технике Miele.');
      else if (k === 'wa-designer') el.href = wa('Здравствуйте! Я дизайнер интерьеров, хочу обсудить подбор техники Miele для проекта.');
      else if (k === 'tg') { if (tg) el.href = tg; else el.hidden = true; }
      else if (k === 'gis' || k === 'ymaps') el.href = cfg[k];
      else el.textContent = cfg[k];
    });
  }

  /* ---------- Галерея шоурума: мозаика на главной и просмотр во весь экран ---------- */
  function showroomGallery() {
    var openers = document.querySelectorAll('[data-sr]'); if (!openers.length) return;
    /* Только самые удачные кадры (просьба владельца 17.11) */
    var tiles = Array.prototype.slice.call(document.querySelectorAll('.shw__t'));
    var pics = ['s01', 's09', 's11', 's04', 's07'].map(function (f) { return 'assets/img/showroom/' + f; }), N = pics.length, cur = 0, x0 = null;
    var caps = pics.map(function (p, i) { var b = tiles[i] && tiles[i].querySelector('b'); return b ? b.textContent : ''; });
    var lb = document.createElement('dialog'); lb.className = 'lb'; lb.setAttribute('aria-label', 'Фото шоурума');
    lb.innerHTML = '<div class="lb__top"><span><span class="lb__n"></span><span class="lb__cap"></span></span><button type="button" class="lb__x" aria-label="Закрыть">×</button></div>' +
      '<div class="lb__stage"><img alt="Шоурум Miele в Перми"><button type="button" class="lb__btn lb__prev" aria-label="Предыдущее фото">←</button><button type="button" class="lb__btn lb__next" aria-label="Следующее фото">→</button></div>' +
      '<div class="lb__strip">' + pics.map(function (p, i) { return '<button type="button" data-k="' + i + '" aria-label="Фото ' + (i + 1) + '"><img src="' + p + '-t.webp?v=2" alt="" loading="lazy"></button>'; }).join('') + '</div>';
    document.body.appendChild(lb);
    var img = $('.lb__stage img', lb), n = $('.lb__n', lb), cap = $('.lb__cap', lb);
    function show(i) {
      cur = (i + N) % N; img.src = pics[cur] + '.webp?v=2'; n.textContent = ('0' + (cur + 1)).slice(-2) + ' / ' + ('0' + N).slice(-2); cap.textContent = caps[cur];
      lb.querySelectorAll('.lb__strip button').forEach(function (b, k) { b.setAttribute('aria-current', k === cur ? 'true' : 'false'); if (k === cur) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
      var nx = new Image(); nx.src = pics[(cur + 1) % N] + '.webp';
    }
    function open(i) { if (typeof lb.showModal !== 'function') { window.open(pics[i] + '.webp', '_blank'); return; } lb.showModal(); document.body.style.overflow = 'hidden'; show(i); }
    lb.addEventListener('close', function () { document.body.style.overflow = ''; });
    openers.forEach(function (b) { b.addEventListener('click', function () { open(+b.dataset.sr || 0); }); });
    lb.addEventListener('click', function (e) {
      if (e.target.closest('.lb__x')) return lb.close();
      if (e.target.closest('.lb__prev')) return show(cur - 1);
      if (e.target.closest('.lb__next')) return show(cur + 1);
      var k = e.target.closest('[data-k]'); if (k) return show(+k.dataset.k);
      if (e.target.classList.contains('lb__stage')) lb.close();
    });
    lb.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft') show(cur - 1); else if (e.key === 'ArrowRight') show(cur + 1); });
    var st = $('.lb__stage', lb);
    st.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    st.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1)); });
  }

  /* Слайдер фото шоурума (18.11): кадры сменяются сами, стрелками и свайпом; по нажатию ничего не открывается */
  function showroomRail() {
    var box = $('.shw__slider'); if (!box) return;
    var sl = box.querySelectorAll('.shw__s'), n = $('.shw__n', box), N = sl.length, cur = 0, hold = false, t, x0 = null;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function pad(i) { return (i < 10 ? '0' : '') + i; }
    function show(i) {
      cur = (i + N) % N;
      sl.forEach(function (s, k) { s.classList.toggle('on', k === cur); });
      if (n) n.textContent = pad(cur + 1) + ' / ' + pad(N);
    }
    function restart() { clearInterval(t); if (!still) t = setInterval(function () { if (!hold && !document.hidden) show(cur + 1); }, 4500); }
    box.querySelectorAll('.shw__arr').forEach(function (b) { b.addEventListener('click', function () { show(cur + +b.dataset.d); restart(); }); });
    box.addEventListener('mouseenter', function () { hold = true; });
    box.addEventListener('mouseleave', function () { hold = false; });
    box.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; hold = true; }, { passive: true });
    box.addEventListener('touchend', function (e) { hold = false; if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 40) { show(cur + (dx < 0 ? 1 : -1)); restart(); } });
    show(0); restart();
  }

  /* Первый экран (20.11): фото сменяются сами каждые 6 с, полоски внизу показывают прогресс и переключают кадр */
  /* Характеристики товара в КП (27.11): до 4 строк из «Характеристик», без страны; если их нет — главные особенности */
  function offerSpecs(p) {
    var sp = (p.specs || []).filter(function (x) { return x && x[1] && !/страна/i.test(x[0]); }).slice(0, 4).map(function (x) { return x[0] + ': ' + x[1]; });
    if (sp.length < 2) sp = (p.features || []).slice(0, 3);
    return sp.length ? '<span class="offer__spec">' + sp.map(esc).join('<br>') + '</span>' : '';
  }
  /* Первый экран (27.11): фото и видео из настроек кабинета. Фото — 6 секунд, видео — до конца, без звука; кнопка «Звук» */
  function heroSlides() {
    var box = $('.hero__slides'); if (!box) return;
    var dotsBox = $('.hero__dots'), lbl = $('.hero__lbl'), snd = $('.hero__snd');
    var list = (cfg.hero || []).filter(function (h) { return h && h.src; });
    if (list.length) {
      var was = Array.prototype.map.call(box.children, function (x) { return x.getAttribute('src'); }).join('|');
      if (was !== list.map(function (h) { return h.src; }).join('|')) {
        box.innerHTML = list.map(function (h) {
          var st = h.pos ? ' style="--mp:' + esc(h.pos) + '"' : '';
          return h.type === 'video'
            ? '<video class="hero__img" src="' + esc(h.src) + '"' + (h.poster ? ' poster="' + esc(h.poster) + '"' : '') + st + ' muted playsinline preload="auto"></video>'
            : '<img class="hero__img" src="' + esc(h.src) + '" alt="' + esc(h.label || '') + '"' + st + '>';
        }).join('');
        if (dotsBox) dotsBox.innerHTML = list.map(function (h, i) { return '<button type="button" data-h="' + i + '" aria-label="Слайд ' + (i + 1) + '"><i></i></button>'; }).join('');
      }
      Array.prototype.forEach.call(box.children, function (x, i) { x.dataset.label = list[i].label || ''; });
    }
    var im = Array.prototype.slice.call(box.children), dots = Array.prototype.slice.call(document.querySelectorAll('.hero__dots button')), N = im.length, cur = 0, t;
    if (!N) return;
    var still = window.matchMedia('(prefers-reduced-motion: reduce)').matches, loud = false;
    function isV(x) { return x && x.tagName === 'VIDEO'; }
    function barTime(sec) { var d = dots[cur]; if (d) d.style.setProperty('--hd', (sec > 0 && isFinite(sec) ? sec : 6) + 's'); }
    function later(ms) { clearTimeout(t); if (!still && N > 1) t = setTimeout(function () { if (document.hidden) return later(ms); show(cur + 1); }, ms); }
    function show(i) {
      cur = (i + N) % N; clearTimeout(t);
      im.forEach(function (x, k) { x.classList.toggle('on', k === cur); if (isV(x) && k !== cur) x.pause(); });
      dots.forEach(function (d, k) { d.classList.remove('on'); void d.offsetWidth; d.classList.toggle('on', k === cur); d.classList.toggle('done', k < cur); });
      if (lbl) lbl.innerHTML = '<b>' + (cur < 9 ? '0' : '') + (cur + 1) + '</b> ' + esc(im[cur].dataset.label || '');
      var v = im[cur];
      if (snd) snd.hidden = !isV(v);
      if (!isV(v)) { barTime(6); return later(6000); }
      v.muted = !loud; v.loop = N === 1;
      try { v.currentTime = 0; } catch (e) {}
      barTime(v.duration || 30);
      if (still && !loud) return;
      var p = v.play(); if (p && p.catch) p.catch(function () { barTime(6); later(6000); });
    }
    im.forEach(function (x) {
      if (!isV(x)) return;
      x.addEventListener('loadedmetadata', function () { if (im[cur] === x) barTime(x.duration); });
      x.addEventListener('ended', function () { if (im[cur] === x && N > 1) show(cur + 1); });
    });
    if (snd) snd.addEventListener('click', function () {
      loud = !loud; var v = im[cur];
      snd.setAttribute('aria-pressed', loud ? 'true' : 'false'); snd.querySelector('span').textContent = loud ? 'Выключить звук' : 'Включить звук';
      if (isV(v)) { v.muted = !loud; if (v.paused) v.play().catch(function () {}); }
    });
    dots.forEach(function (d) { d.addEventListener('click', function () { show(+d.dataset.h); }); });
    show(0);
  }

  layout(); catalog(); sets(); contacts(); productPage(); cartPage(); showroomGallery(); showroomRail(); heroSlides();
  S.isOwner().then(function (ok) {
    if (!ok) return;
    var bar = document.createElement('div'); bar.className = 'demo';
    bar.innerHTML = 'Кабинет включён на этом устройстве. <a href="kabinet.html">Товары, остатки и заявки</a>';
    $('#hdr').insertBefore(bar, $('#hdr .hdr'));
  });
  leadForm($('#lead-home'));
  leadForm($('#lead-designer'), null, function () { return 'Заявка со страницы «Дизайнерам и архитекторам»'; });
})();
