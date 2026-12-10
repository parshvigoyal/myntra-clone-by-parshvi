// Store logic shared by every page: bag, wishlist, search, filters, product view.
// State lives in localStorage so the bag and wishlist survive a refresh.

const BASE = document.body.dataset.base || '';
const PAGE = document.body.dataset.page || 'home';
const CONVENIENCE_FEE = 99;
const FREE_FEE_ABOVE = 999;
const COUPONS = { MYNTRA10: 0.1, FIRST200: 200 }; // demo coupons

const byId = Object.fromEntries(items.map((it) => [it.id, it]));
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rs = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ───────────── state ─────────────
function read(key, fallback) {
  try {
    const v = JSON.parse(localStorage.getItem(key));
    return v ?? fallback;
  } catch {
    return fallback;
  }
}
function save() {
  try {
    localStorage.setItem('bag', JSON.stringify(bag));
    localStorage.setItem('wishlist', JSON.stringify(wishlist));
  } catch {
    /* storage blocked: the page still works for this visit */
  }
}

let bag = read('bag', null);
if (!bag) {
  // migrate the old format: an array of ids, one entry per click
  const old = read('bagItems', []);
  bag = {};
  for (const id of old) {
    const key = String(id).padStart(3, '0');
    if (byId[key]) bag[key] = Math.min(10, (bag[key] || 0) + 1);
  }
  try { localStorage.removeItem('bagItems'); } catch {}
}
let wishlist = read('wishlist', []).filter((id) => byId[id]);
for (const id of Object.keys(bag)) if (!byId[id]) delete bag[id];
save();

const bagCount = () => Object.values(bag).reduce((a, b) => a + b, 0);
const inBag = (id) => !!bag[id];
const inWish = (id) => wishlist.includes(id);

function addToBag(id, qty = 1) {
  bag[id] = Math.min(10, (bag[id] || 0) + qty);
  save();
  refreshCounts();
  toast(`Added to bag`, { label: 'View bag', href: BASE + 'pages/bag.html' });
}
function setQty(id, qty) {
  if (qty <= 0) delete bag[id];
  else bag[id] = Math.min(10, qty);
  save();
  refreshCounts();
}
function toggleWish(id) {
  if (inWish(id)) {
    wishlist = wishlist.filter((x) => x !== id);
    toast('Removed from wishlist');
  } else {
    wishlist.unshift(id);
    toast('Saved to wishlist', { label: 'View', href: BASE + 'pages/wishlist.html' });
  }
  save();
  refreshCounts();
}

// ───────────── header ─────────────
function refreshCounts() {
  const n = bagCount();
  for (const el of $$('.bag-item-count')) {
    el.textContent = n;
    el.hidden = n === 0;
  }
  for (const el of $$('.wish-item-count')) {
    el.textContent = wishlist.length;
    el.hidden = wishlist.length === 0;
  }
}

function setupHeader() {
  const input = $('.search_input');
  const form = $('.search_bar');
  const params = new URLSearchParams(location.search);
  if (input && params.get('q')) input.value = params.get('q');
  form?.addEventListener('submit', (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (PAGE === 'home') {
      state.q = q;
      render();
      $('.items-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else {
      location.href = BASE + 'index.html' + (q ? '?q=' + encodeURIComponent(q) : '');
    }
  });
  if (PAGE === 'home') {
    input?.addEventListener('input', () => {
      state.q = input.value.trim();
      render();
    });
  }
  // keyboard shortcut: "/" focuses search
  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement.tagName !== 'INPUT') {
      e.preventDefault();
      input?.focus();
    }
  });
}

// ───────────── toast ─────────────
let toastTimer;
function toast(msg, action) {
  let el = $('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    el.setAttribute('role', 'status');
    document.body.append(el);
  }
  el.innerHTML = esc(msg) + (action ? ` <a href="${action.href}">${esc(action.label)}</a>` : '');
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

// ───────────── product card + quick view ─────────────
function stars(item) {
  return item.rating.count
    ? `<div class="rating">${item.rating.stars.toFixed(1)} <span class="star">★</span> | ${item.rating.count >= 1000 ? (item.rating.count / 1000).toFixed(1) + 'k' : item.rating.count}</div>`
    : `<div class="rating new-tag">New</div>`;
}
function priceLine(item) {
  return `<div class="price">
    <span class="current-price">${rs(item.current_price)}</span>
    ${item.discount_percentage ? `<span class="original-price">${rs(item.original_price)}</span><span class="discount">(${item.discount_percentage}% OFF)</span>` : ''}
  </div>`;
}
function card(item) {
  return `
  <article class="item-container" data-id="${item.id}">
    <button class="wish-btn ${inWish(item.id) ? 'on' : ''}" data-act="wish" aria-pressed="${inWish(item.id)}" aria-label="${inWish(item.id) ? 'Remove from' : 'Add to'} wishlist">
      <span class="material-symbols-outlined">favorite</span>
    </button>
    <button class="img-btn" data-act="view" aria-label="View ${esc(item.item_name)}">
      <img class="item-image" src="${BASE + item.image}" alt="${esc(item.item_name)}" loading="lazy" width="315" height="420">
    </button>
    ${stars(item)}
    <div class="company-name">${esc(item.company)}</div>
    <div class="item-name">${esc(item.item_name)}</div>
    ${priceLine(item)}
    ${inBag(item.id)
      ? `<a class="btn-add-bag in-bag" href="${BASE}pages/bag.html">Go to bag</a>`
      : `<button class="btn-add-bag" data-act="bag">Add to bag</button>`}
  </article>`;
}

function openQuickView(id) {
  const item = byId[id];
  let dlg = $('#quickview');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'quickview';
    document.body.append(dlg);
    dlg.addEventListener('click', (e) => {
      if (e.target === dlg || e.target.closest('[data-close]')) dlg.close();
      const act = e.target.closest('[data-qv]')?.dataset.qv;
      if (act === 'bag') { addToBag(dlg.dataset.id); dlg.close(); render(); }
      if (act === 'wish') { toggleWish(dlg.dataset.id); openQuickView(dlg.dataset.id); render(); }
    });
  }
  dlg.dataset.id = id;
  const date = new Date(Date.now() + item.delivery_days * 864e5).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  dlg.innerHTML = `
    <div class="qv">
      <img src="${BASE + item.image}" alt="${esc(item.item_name)}" width="315" height="420">
      <div class="qv-info">
        <button class="qv-close" data-close aria-label="Close"><span class="material-symbols-outlined">close</span></button>
        <h2>${esc(item.company)}</h2>
        <p class="qv-name">${esc(item.item_name)}</p>
        ${stars(item)}
        <hr>
        ${priceLine(item)}
        <p class="qv-tax">inclusive of all taxes</p>
        <div class="qv-actions">
          ${inBag(id) ? `<a class="qv-primary" href="${BASE}pages/bag.html"><span class="material-symbols-outlined">shopping_bag</span> Go to bag</a>`
                      : `<button class="qv-primary" data-qv="bag"><span class="material-symbols-outlined">shopping_bag</span> Add to bag</button>`}
          <button class="qv-secondary ${inWish(id) ? 'on' : ''}" data-qv="wish"><span class="material-symbols-outlined">favorite</span> ${inWish(id) ? 'Wishlisted' : 'Wishlist'}</button>
        </div>
        <ul class="qv-facts">
          <li><span class="material-symbols-outlined">local_shipping</span> Delivery by <b>${date}</b></li>
          <li><span class="material-symbols-outlined">autorenew</span> ${item.return_period ? `<b>${item.return_period} days</b> easy return` : 'Not returnable'}</li>
          <li><span class="material-symbols-outlined">payments</span> Pay on delivery available</li>
        </ul>
      </div>
    </div>`;
  if (!dlg.open) dlg.showModal();
}

// ───────────── home: search, filters, sort ─────────────
const state = { q: '', cat: '', sort: 'popular', maxPrice: Infinity, minDiscount: 0 };

function matches(item) {
  if (state.cat && item.category !== state.cat) return false;
  if (item.current_price > state.maxPrice) return false;
  if (item.discount_percentage < state.minDiscount) return false;
  if (!state.q) return true;
  const hay = [item.company, item.item_name, CATEGORIES[item.category], ...(item.tags || [])].join(' ').toLowerCase();
  return state.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w));
}
const SORTS = {
  popular: (a, b) => b.rating.count - a.rating.count,
  new: (a, b) => (a.rating.count === 0 ? -1 : 0) - (b.rating.count === 0 ? -1 : 0),
  low: (a, b) => a.current_price - b.current_price,
  high: (a, b) => b.current_price - a.current_price,
  discount: (a, b) => b.discount_percentage - a.discount_percentage,
  rating: (a, b) => b.rating.stars - a.rating.stars,
};

function render() {
  if (PAGE === 'home') renderHome();
  if (PAGE === 'bag') renderBag();
  if (PAGE === 'wishlist') renderWishlist();
  refreshCounts();
}

function renderHome() {
  const box = $('.items-container');
  const list = items.filter(matches).sort(SORTS[state.sort]);
  const title = [state.cat ? CATEGORIES[state.cat] : 'All products', state.q ? `matching "${esc(state.q)}"` : ''].filter(Boolean).join(' ');
  $('.results-title').innerHTML = `${title} <span>- ${list.length} item${list.length === 1 ? '' : 's'}</span>`;
  for (const a of $$('.nav_bar a[data-cat]')) a.classList.toggle('active', a.dataset.cat === state.cat);
  const chips = [];
  if (state.cat) chips.push(['cat', CATEGORIES[state.cat]]);
  if (state.q) chips.push(['q', `"${state.q}"`]);
  if (state.maxPrice !== Infinity) chips.push(['price', `Under ${rs(state.maxPrice)}`]);
  if (state.minDiscount) chips.push(['disc', `${state.minDiscount}%+ off`]);
  $('.active-filters').innerHTML = chips.map(([k, l]) => `<button class="chip" data-clear="${k}">${esc(l)} <span aria-hidden="true">×</span></button>`).join('')
    + (chips.length > 1 ? `<button class="chip clear-all" data-clear="all">Clear all</button>` : '');
  box.innerHTML = list.length
    ? list.map(card).join('')
    : `<div class="empty">
        <span class="material-symbols-outlined">search_off</span>
        <h3>No products match your search</h3>
        <p>Try another word, or clear the filters.</p>
        <button class="btn-outline" data-clear="all">Clear filters</button>
      </div>`;
}

function setupHome() {
  const params = new URLSearchParams(location.search);
  state.q = params.get('q') || '';
  state.cat = CATEGORIES[location.hash.slice(1)] ? location.hash.slice(1) : '';
  window.addEventListener('hashchange', () => {
    state.cat = CATEGORIES[location.hash.slice(1)] ? location.hash.slice(1) : '';
    render();
  });
  $('#sort').addEventListener('change', (e) => { state.sort = e.target.value; render(); });
  $('#price').addEventListener('change', (e) => { state.maxPrice = e.target.value ? +e.target.value : Infinity; render(); });
  $('#discount').addEventListener('change', (e) => { state.minDiscount = +e.target.value; render(); });

  document.addEventListener('click', (e) => {
    const clear = e.target.closest('[data-clear]')?.dataset.clear;
    if (clear) {
      if (clear === 'cat' || clear === 'all') { state.cat = ''; history.replaceState(null, '', location.pathname + location.search); }
      if (clear === 'q' || clear === 'all') { state.q = ''; $('.search_input').value = ''; }
      if (clear === 'price' || clear === 'all') { state.maxPrice = Infinity; $('#price').value = ''; }
      if (clear === 'disc' || clear === 'all') { state.minDiscount = 0; $('#discount').value = '0'; }
      render();
    }
  });
}

// product grid actions (home + wishlist)
document.addEventListener('click', (e) => {
  const btn = e.target.closest('[data-act]');
  if (!btn) return;
  const id = btn.closest('[data-id]')?.dataset.id;
  if (!id) return;
  const act = btn.dataset.act;
  if (act === 'bag') addToBag(id);
  if (act === 'wish') toggleWish(id);
  if (act === 'view') return openQuickView(id);
  if (act === 'move-to-bag') { addToBag(id); wishlist = wishlist.filter((x) => x !== id); save(); }
  if (act === 'unwish') { wishlist = wishlist.filter((x) => x !== id); save(); toast('Removed from wishlist'); }
  if (act === 'inc') setQty(id, bag[id] + 1);
  if (act === 'dec') setQty(id, bag[id] - 1);
  if (act === 'remove') { delete bag[id]; save(); toast('Removed from bag'); }
  if (act === 'bag-to-wish') { delete bag[id]; if (!inWish(id)) wishlist.unshift(id); save(); toast('Moved to wishlist'); }
  render();
});

// ───────────── wishlist page ─────────────
function renderWishlist() {
  const box = $('.items-container');
  $('.results-title').innerHTML = `My wishlist <span>- ${wishlist.length} item${wishlist.length === 1 ? '' : 's'}</span>`;
  box.innerHTML = wishlist.length
    ? wishlist.map((id) => {
        const item = byId[id];
        return `
        <article class="item-container" data-id="${id}">
          <button class="wish-btn remove" data-act="unwish" aria-label="Remove from wishlist"><span class="material-symbols-outlined">close</span></button>
          <button class="img-btn" data-act="view" aria-label="View ${esc(item.item_name)}"><img class="item-image" src="${BASE + item.image}" alt="${esc(item.item_name)}" loading="lazy" width="315" height="420"></button>
          <div class="company-name">${esc(item.company)}</div>
          <div class="item-name">${esc(item.item_name)}</div>
          ${priceLine(item)}
          ${inBag(id) ? `<a class="btn-add-bag in-bag" href="${BASE}pages/bag.html">In your bag</a>` : `<button class="btn-add-bag" data-act="move-to-bag">Move to bag</button>`}
        </article>`;
      }).join('')
    : `<div class="empty">
        <span class="material-symbols-outlined">favorite</span>
        <h3>Your wishlist is empty</h3>
        <p>Tap the heart on any product to save it here.</p>
        <a class="btn-outline" href="${BASE}index.html">Continue shopping</a>
      </div>`;
}

// ───────────── bag page ─────────────
let coupon = read('coupon', '');
function totals() {
  let mrp = 0, price = 0;
  for (const [id, q] of Object.entries(bag)) {
    mrp += byId[id].original_price * q;
    price += byId[id].current_price * q;
  }
  let couponOff = 0;
  if (coupon && COUPONS[coupon] !== undefined) {
    const c = COUPONS[coupon];
    couponOff = c < 1 ? Math.round(price * c) : Math.min(c, price);
  }
  const fee = price === 0 || price - couponOff > FREE_FEE_ABOVE ? 0 : CONVENIENCE_FEE;
  return { mrp, discount: mrp - price, couponOff, fee, total: price - couponOff + fee };
}

function renderBag() {
  const list = $('.bag-items-container');
  const summary = $('.bag-summary');
  const ids = Object.keys(bag);
  if (!ids.length) {
    $('.bag-page').classList.add('is-empty');
    list.innerHTML = `<div class="empty">
        <span class="material-symbols-outlined">shopping_bag</span>
        <h3>Hey, it feels so light!</h3>
        <p>There is nothing in your bag. Let's add some items.</p>
        ${wishlist.length ? `<a class="btn-outline" href="${BASE}pages/wishlist.html">Add items from wishlist</a>` : `<a class="btn-outline" href="${BASE}index.html">Continue shopping</a>`}
      </div>`;
    summary.innerHTML = '';
    return;
  }
  $('.bag-page').classList.remove('is-empty');
  list.innerHTML = ids.map((id) => {
    const item = byId[id];
    const date = new Date(Date.now() + item.delivery_days * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    return `
    <div class="bag-item-container" data-id="${id}">
      <div class="item-left-part"><img class="bag-item-img" src="${BASE + item.image}" alt="${esc(item.item_name)}" width="111" height="148"></div>
      <div class="item-right-part">
        <div class="company">${esc(item.company)}</div>
        <div class="item-name">${esc(item.item_name)}</div>
        <div class="qty">
          <button data-act="dec" aria-label="Decrease quantity">−</button>
          <span aria-live="polite">Qty ${bag[id]}</span>
          <button data-act="inc" aria-label="Increase quantity" ${bag[id] >= 10 ? 'disabled' : ''}>+</button>
        </div>
        <div class="price-container">
          <span class="current-price">${rs(item.current_price * bag[id])}</span>
          ${item.discount_percentage ? `<span class="original-price">${rs(item.original_price * bag[id])}</span><span class="discount-percentage">(${item.discount_percentage}% OFF)</span>` : ''}
        </div>
        <div class="return-period">${item.return_period ? `<span class="return-period-days">${item.return_period} days</span> return available` : 'Not returnable'}</div>
        <div class="delivery-details">Delivery by <span class="delivery-details-days">${date}</span></div>
        <button class="link-btn" data-act="bag-to-wish">Move to wishlist</button>
      </div>
      <button class="remove-from-cart" data-act="remove" aria-label="Remove from bag"><span class="material-symbols-outlined">close</span></button>
    </div>`;
  }).join('');

  const t = totals();
  const n = bagCount();
  summary.innerHTML = `
    <div class="coupon-box">
      <div class="price-header">COUPONS</div>
      <form class="coupon-form">
        <input id="coupon" placeholder="Try MYNTRA10 or FIRST200" value="${esc(coupon)}" autocomplete="off" aria-label="Coupon code">
        <button>${coupon ? 'Change' : 'Apply'}</button>
      </form>
      <p class="coupon-msg" aria-live="polite"></p>
    </div>
    <div class="bag-details-container">
      <div class="price-header">PRICE DETAILS (${n} Item${n === 1 ? '' : 's'})</div>
      <div class="price-item"><span class="price-item-tag">Total MRP</span><span class="price-item-value">${rs(t.mrp)}</span></div>
      <div class="price-item"><span class="price-item-tag">Discount on MRP</span><span class="price-item-value priceDetail-base-discount">-${rs(t.discount)}</span></div>
      ${t.couponOff ? `<div class="price-item"><span class="price-item-tag">Coupon ${esc(coupon)}</span><span class="price-item-value priceDetail-base-discount">-${rs(t.couponOff)}</span></div>` : ''}
      <div class="price-item"><span class="price-item-tag">Convenience Fee</span><span class="price-item-value">${t.fee ? rs(t.fee) : '<s>₹99</s> <span class="priceDetail-base-discount">FREE</span>'}</span></div>
      <div class="price-footer"><span class="price-item-tag">Total Amount</span><span class="price-item-value">${rs(t.total)}</span></div>
      ${t.fee ? `<p class="fee-note">Add ${rs(FREE_FEE_ABOVE + 1 - (t.total - t.fee))} more for a free convenience fee.</p>` : ''}
    </div>
    <button class="btn-place-order">PLACE ORDER</button>`;

  $('.coupon-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const code = $('#coupon').value.trim().toUpperCase();
    const msg = $('.coupon-msg');
    if (!code) { coupon = ''; try { localStorage.removeItem('coupon'); } catch {} renderBag(); return; }
    if (COUPONS[code] === undefined) { msg.textContent = `"${code}" is not a valid coupon. Try MYNTRA10 or FIRST200.`; msg.className = 'coupon-msg err'; return; }
    coupon = code;
    try { localStorage.setItem('coupon', JSON.stringify(code)); } catch {}
    renderBag();
    toast(`Coupon ${code} applied`);
  });
  $('.btn-place-order').addEventListener('click', placeOrder);
}

function placeOrder() {
  const t = totals();
  let dlg = $('#order');
  if (!dlg) {
    dlg = document.createElement('dialog');
    dlg.id = 'order';
    document.body.append(dlg);
    dlg.addEventListener('click', (e) => { if (e.target === dlg || e.target.closest('[data-close]')) dlg.close(); });
  }
  const ref = 'DEMO-' + Date.now().toString(36).toUpperCase().slice(-6);
  dlg.innerHTML = `
    <div class="order-done">
      <span class="material-symbols-outlined">check_circle</span>
      <h2>Order placed (demo)</h2>
      <p>${bagCount()} item${bagCount() === 1 ? '' : 's'} · ${rs(t.total)} · reference <b>${ref}</b></p>
      <p class="muted">This is a portfolio demo: nothing is charged or shipped.</p>
      <a class="qv-primary" href="${BASE}index.html">Continue shopping</a>
    </div>`;
  bag = {};
  coupon = '';
  try { localStorage.removeItem('coupon'); } catch {}
  save();
  render();
  dlg.showModal();
}

// ───────────── boot ─────────────
setupHeader();
if (PAGE === 'home') setupHome();
render();
