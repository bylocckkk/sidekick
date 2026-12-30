/* Sidekick — core shop, quiz, fit lab, bag & overlays */
const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
document.documentElement.classList.add('js');

const SIZES = ['US 6', 'US 6.5', 'US 7', 'US 7.5', 'US 8', 'US 8.5', 'US 9', 'US 9.5', 'US 10', 'US 10.5', 'US 11', 'US 12'];
const getProduct = id => PRODUCTS.find(p => p.id === id);
const money = n => '$' + n;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtSize = n => 'US ' + (Number.isInteger(n) ? String(n) : Number(n).toFixed(1));
const nearestSize = n => {
  const num = parseFloat(String(n).replace(/[^\d.]/g, ''));
  let best = SIZES[0], bestDist = Infinity;
  SIZES.forEach(s => {
    const d = Math.abs(parseFloat(s.replace('US ', '')) - num);
    if (d < bestDist) { bestDist = d; best = s; }
  });
  return best;
};

const state = {
  filter: 'all',
  bag: [],
  saved: new Set(),
  currentProduct: null,
  selectedSize: null,
  quizStep: 0,
  quizAnswers: {},
  fit: { usual: 9.5, width: 'regular', arch: 'mid', size: 9.5, confidence: 97 }
};

/* ---------- toast ---------- */
let toastTimer;
function toast(msg, ms = 2800) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), ms);
}

/* ---------- layers: drawers, modal, mobile nav, scrim ---------- */
const scrim = $('#scrim');
const aiDrawer = $('#aiDrawer');
const bagDrawer = $('#bagDrawer');
const productModal = $('#productModal');
const navLinks = $('#navLinks');
const menuBtn = $('#menuBtn');
const layerEls = [aiDrawer, bagDrawer, productModal, navLinks];

let lastFocus = null;
function openLayer(el) {
  const active = document.activeElement;
  if (active && active !== document.body && !layerEls.some(x => x.contains(active))) lastFocus = active;
  layerEls.forEach(x => {
    if (x !== el) {
      x.classList.remove('open');
      if (x.hasAttribute('aria-hidden')) x.setAttribute('aria-hidden', 'true');
    }
  });
  el.classList.add('open');
  if (el.hasAttribute('aria-hidden')) el.setAttribute('aria-hidden', 'false');
  $('#siteHeader').classList.toggle('nav-open', el === navLinks);
  if (el === navLinks) {
    menuBtn.setAttribute('aria-expanded', 'true');
    setTimeout(() => $('#navClose').focus({ preventScroll: true }), 350);
  }
  if (el === aiDrawer) setTimeout(() => $('#chatInput').focus({ preventScroll: true }), 420);
  scrim.classList.add('show');
  document.body.classList.add('no-scroll');
  document.documentElement.classList.add('no-scroll');
}
function closeLayers() {
  layerEls.forEach(x => {
    x.classList.remove('open');
    if (x.hasAttribute('aria-hidden')) x.setAttribute('aria-hidden', 'true');
  });
  menuBtn.setAttribute('aria-expanded', 'false');
  $('#siteHeader').classList.remove('nav-open');
  scrim.classList.remove('show');
  document.body.classList.remove('no-scroll');
  document.documentElement.classList.remove('no-scroll');
  if (lastFocus && document.contains(lastFocus) && typeof lastFocus.focus === 'function') {
    lastFocus.focus({ preventScroll: true });
  }
  lastFocus = null;
}
scrim.addEventListener('click', closeLayers);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && layerEls.some(x => x.classList.contains('open'))) closeLayers();
});
$$('[data-close-drawer],[data-close-modal]').forEach(b => b.addEventListener('click', closeLayers));
$('#navClose').addEventListener('click', closeLayers);
menuBtn.addEventListener('click', () => openLayer(navLinks));
navLinks.addEventListener('click', e => {
  if (e.target.closest('a')) closeLayers();
});
$('#bagBtn').addEventListener('click', () => { renderBag(); openLayer(bagDrawer); });

/* ---------- product grid ---------- */
const grid = $('#productGrid');
const heartSVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.4s-7.4-4.5-7.4-10.1A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 7.4 2.7c0 5.6-7.4 10.1-7.4 10.1Z"/></svg>';

function renderProducts() {
  grid.innerHTML = PRODUCTS.map((p, i) => `
    <article class="product-card" data-id="${p.id}" data-cat="${p.cat}" style="animation-delay:${i * 55}ms">
      <div class="p-media">
        <img src="${p.img}" alt="${esc(p.alt)}" width="1000" height="1250" loading="${i < 3 ? 'eager' : 'lazy'}">
        <span class="p-badge ${p.badgeType}">${p.badgeType === 'ai' ? '✦ ' : ''}${p.badge}</span>
        <button class="heart-btn" type="button" aria-label="Save ${p.name} to wishlist" aria-pressed="false">${heartSVG}</button>
        <button class="p-quick" type="button">Quick view <span class="arrow">↗</span></button>
      </div>
      <div class="p-info">
        <div>
          <button class="p-title" type="button">${p.name}</button>
          <p class="p-sub">${p.colorway} · ${p.catLabel}</p>
        </div>
        <div class="p-right">
          <span class="p-price">${money(p.price)}</span>
          <button class="p-add" type="button" aria-label="Quick add ${p.name} in ${fmtSize(state.fit.size)}">+</button>
        </div>
      </div>
    </article>`).join('');
}

grid.addEventListener('click', e => {
  const card = e.target.closest('.product-card');
  if (!card) return;
  const id = card.dataset.id;
  if (e.target.closest('.heart-btn')) {
    const btn = e.target.closest('.heart-btn');
    const on = !state.saved.has(id);
    on ? state.saved.add(id) : state.saved.delete(id);
    btn.classList.toggle('saved', on);
    btn.setAttribute('aria-pressed', String(on));
    toast(on ? `Saved ${getProduct(id).name} to your wishlist ♥` : `Removed ${getProduct(id).name} from wishlist`);
    return;
  }
  if (e.target.closest('.p-add')) {
    addToBag(id, nearestSize(state.fit.size));
    return;
  }
  openProduct(id);
});

function applyFilter(filter) {
  state.filter = filter;
  let shown = 0;
  $$('.product-card', grid).forEach(card => {
    const show = filter === 'all' || card.dataset.cat === filter;
    card.classList.toggle('hide', !show);
    if (show) shown++;
  });
  $$('.filter-btn').forEach(b => b.classList.toggle('active', b.dataset.filter === filter));
  $('#resultCount').textContent = `Showing ${shown} ${shown === 1 ? 'pair' : 'pairs'}`;
}
$$('.filter-btn').forEach(b => b.addEventListener('click', () => applyFilter(b.dataset.filter)));
$$('[data-filter-link]').forEach(a => a.addEventListener('click', () => applyFilter(a.dataset.filterLink)));

/* ---------- product quick view modal ---------- */
function renderSizes() {
  const p = getProduct(state.currentProduct);
  if (!p) return;
  $('#pmSizes').innerHTML = SIZES.map(s => `<button type="button" data-size="${s}" class="${s === state.selectedSize ? 'active' : ''}" aria-pressed="${s === state.selectedSize}">${s.replace('US ', '')}</button>`).join('');
  $('#pmAdd').innerHTML = `Add to bag · ${state.selectedSize} <span>+</span>`;
}
function openProduct(id) {
  const p = getProduct(id);
  if (!p) return;
  state.currentProduct = id;
  state.selectedSize = nearestSize(state.fit.size);
  $('#pmImage').src = p.img;
  $('#pmImage').alt = p.alt;
  $('#pmCat').textContent = `${p.catLabel} — ${p.badge}`;
  $('#pmTitle').textContent = p.name;
  $('#pmPrice').textContent = money(p.price);
  $('#pmRating').textContent = `★ ${p.rating} · ${p.reviews} reviews`;
  $('#pmDesc').textContent = p.desc;
  $('#pmFit').textContent = `Sidekick fit note: ${p.fit}`;
  renderSizes();
  openLayer(productModal);
  productModal.scrollTop = 0;
}
$('#pmSizes').addEventListener('click', e => {
  const b = e.target.closest('button[data-size]');
  if (!b) return;
  state.selectedSize = b.dataset.size;
  renderSizes();
});
$('#pmAdd').addEventListener('click', () => {
  if (!state.currentProduct) return;
  const id = state.currentProduct;
  addToBag(id, state.selectedSize);
  openLayer(bagDrawer);
});
$('#pmSizeHelp').addEventListener('click', () => {
  closeLayers();
  $('#fitlab').scrollIntoView({ behavior: 'smooth' });
});
$('#pmAsk').addEventListener('click', () => {
  const p = getProduct(state.currentProduct);
  if (!p) return;
  closeLayers();
  if (typeof openAi === 'function') openAi(`Tell me more about ${p.name} — is it right for me?`);
});
productModal.addEventListener('click', e => { if (e.target === productModal) closeLayers(); });

/* generic [data-open-product] hooks (phone mock, reviews, fit picks, chat) */
document.addEventListener('click', e => {
  const trigger = e.target.closest('[data-open-product]');
  if (trigger && !e.target.closest('.chat-messages')) openProduct(trigger.dataset.openProduct);
  const toastLink = e.target.closest('a[data-toast]');
  if (toastLink) { e.preventDefault(); toast(toastLink.dataset.toast, 3800); }
});
document.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('.mini-product[data-open-product]')) {
    e.preventDefault();
    openProduct(e.target.dataset.openProduct);
  }
});

/* ---------- bag ---------- */
function addToBag(id, size) {
  const p = getProduct(id);
  if (!p) return;
  const s = size || nearestSize(state.fit.size);
  const line = state.bag.find(x => x.id === id && x.size === s);
  if (line) line.qty++;
  else state.bag.push({ id, size: s, qty: 1 });
  updateBagUI(true);
  toast(`Added ${p.name} (${s}) to your bag ✦`);
}
function updateBagUI(bump = false) {
  const qty = state.bag.reduce((n, x) => n + x.qty, 0);
  const countEl = $('#bagCount');
  countEl.textContent = qty;
  if (bump) {
    countEl.classList.remove('bump');
    void countEl.offsetWidth;
    countEl.classList.add('bump');
  }
  renderBag();
}
function renderBag() {
  const body = $('#bagBody');
  const foot = $('#bagFoot');
  const qty = state.bag.reduce((n, x) => n + x.qty, 0);
  const subtotal = state.bag.reduce((n, x) => n + getProduct(x.id).price * x.qty, 0);
  $('#bagCount').textContent = qty;
  $('#bagSubtitle').textContent = `${qty} ${qty === 1 ? 'item' : 'items'} · size ${fmtSize(state.fit.size)} profile`;
  if (!state.bag.length) {
    body.innerHTML = `<div class="bag-empty">
      <div class="empty-ic" aria-hidden="true">👟</div>
      <h3>Your bag's feeling light.</h3>
      <p>Let Sidekick find your solemate, or browse the full line-up.</p>
      <button class="btn btn-dark" type="button" data-bag-shop>Browse the line-up <span>↗</span></button>
    </div>`;
    foot.hidden = true;
    return;
  }
  body.innerHTML = state.bag.map((line, i) => {
    const p = getProduct(line.id);
    return `<div class="bag-item">
      <img src="${p.img}" alt="${esc(p.name)}">
      <div class="bi-info">
        <span class="bi-name">${p.name}</span>
        <span class="bi-meta">${p.colorway} · ${line.size}</span>
        <div class="qty-row">
          <button class="qty-btn" type="button" data-bag-action="dec" data-i="${i}" aria-label="Decrease quantity of ${p.name}">−</button>
          <span class="qty-val">${line.qty}</span>
          <button class="qty-btn" type="button" data-bag-action="inc" data-i="${i}" aria-label="Increase quantity of ${p.name}">+</button>
        </div>
      </div>
      <div class="bi-right">
        <span class="bi-price">${money(p.price * line.qty)}</span>
        <button class="bi-remove" type="button" data-bag-action="remove" data-i="${i}">Remove</button>
      </div>
    </div>`;
  }).join('');
  const shipping = subtotal >= 120 ? 0 : 12;
  foot.hidden = false;
  $('#bagSubtotal').textContent = money(subtotal);
  $('#bagShipping').textContent = shipping === 0 ? 'Free ✦' : money(shipping) + ' (free over $120)';
}
$('#bagBody').addEventListener('click', e => {
  if (e.target.closest('[data-bag-shop]')) {
    closeLayers();
    $('#shop').scrollIntoView({ behavior: 'smooth' });
    return;
  }
  const btn = e.target.closest('[data-bag-action]');
  if (!btn) return;
  const i = +btn.dataset.i;
  const line = state.bag[i];
  if (!line) return;
  const action = btn.dataset.bagAction;
  if (action === 'inc') line.qty++;
  if (action === 'dec') {
    line.qty--;
    if (line.qty <= 0) state.bag.splice(i, 1);
  }
  if (action === 'remove') state.bag.splice(i, 1);
  updateBagUI();
});
$('#checkoutBtn').addEventListener('click', () => {
  if (!state.bag.length) return;
  toast('Demo checkout — Sidekick is a concept store, so no payment was taken ✦', 3600);
});

/* ---------- fit lab ---------- */
function updateFit() {
  const f = state.fit;
  let rec = f.usual;
  if (f.width === 'wide') rec += 0.5;
  if (f.width === 'narrow') rec -= 0.5;
  if (f.arch === 'high') rec += 0.5;
  if (f.arch === 'low' && f.width === 'narrow') rec -= 0.5;
  rec = Math.min(13, Math.max(5, rec));
  f.size = rec;
  f.confidence = Math.min(98, 95 + (f.width === 'regular' ? 2 : 1) + (f.arch === 'mid' ? 1 : 0));

  $('#sizeOut').textContent = fmtSize(f.usual);
  $('#fitSize').textContent = fmtSize(rec);
  $('#fitConfidence').textContent = f.confidence + '%';
  const slider = $('#usualSize');
  const pct = ((f.usual - 5) / (13 - 5)) * 100;
  slider.style.setProperty('--val', pct + '%');

  let tip = '';
  if (f.width === 'wide' && f.arch === 'high') tip = 'Wide width + high arch: we are going up a full size from your usual, with extra room through the toe box and stable arch support. Think Cloudhopper 01 or Static.';
  else if (f.width === 'wide') tip = 'Wide width: we have added half a size to give your forefoot room to breathe. Roomy toe boxes like Cloudhopper 01 will feel like home.';
  else if (f.width === 'narrow' && f.arch === 'low') tip = 'Narrow width + low arch: we have dropped half a size so the upper hugs your foot without sliding. After Hours is a snug, supportive pick.';
  else if (f.width === 'narrow') tip = 'Narrow width: we have gone down half a size for a closer hug. Lace a little looser through the midfoot and you are golden.';
  else if (f.arch === 'high') tip = 'High arch: we have added half a size to give your instep room. Pairs with supportive midsoles like Static were basically made for you.';
  else if (f.arch === 'low') tip = 'Low arch: your usual size is spot on. A slightly firmer midsole like Cloudhopper 01 will keep you supported all day.';
  else tip = 'Regular width + mid arch: true to size. Cloudhopper 01 will hug the midfoot without pinching — our most-loved fit for a reason.';
  $('#fitTip').textContent = tip;

  let picks;
  if (f.width === 'wide') picks = ['cloudhopper', 'pacemaker'];
  else if (f.width === 'narrow') picks = ['afterhours', 'peachfuzz'];
  else if (f.arch === 'high') picks = ['static', 'cloudhopper'];
  else if (f.arch === 'low') picks = ['cloudhopper', 'pacemaker'];
  else picks = ['cloudhopper', 'afterhours'];
  if (f.width === 'wide' && f.arch === 'high') picks = ['cloudhopper', 'static'];

  $('#fitPicks').innerHTML = picks.map((id, i) => {
    const p = getProduct(id);
    return `<button class="fit-pick" type="button" data-open-product="${p.id}"><img src="${p.img}" alt=""><span>${p.name} · ${money(p.price)}</span><strong>${f.confidence - i}% fit</strong></button>`;
  }).join('');
  const addBtn = $('#pmAdd');
  if (state.currentProduct && addBtn) {
    state.selectedSize = nearestSize(f.size);
    renderSizes();
  }
}
$('#usualSize').addEventListener('input', e => {
  state.fit.usual = parseFloat(e.target.value);
  updateFit();
});
['widthSeg', 'archSeg'].forEach(id => {
  $('#' + id).addEventListener('click', e => {
    const b = e.target.closest('button[data-value]');
    if (!b) return;
    $$('button', $('#' + id)).forEach(x => x.classList.toggle('active', x === b));
    state.fit[id === 'widthSeg' ? 'width' : 'arch'] = b.dataset.value;
    updateFit();
  });
});

/* ---------- solemate quiz ---------- */
const quizBody = $('#quizBody');
function startQuiz() {
  state.quizStep = 0;
  state.quizAnswers = {};
  renderQuiz();
}
function quizPickProduct(a) {
  let best = null, bestScore = -Infinity;
  PRODUCTS.forEach(p => {
    let score = 0;
    Object.keys(a).forEach(key => {
      const w = QUIZ_WEIGHTS[key] && QUIZ_WEIGHTS[key][a[key]];
      if (w && w[p.id]) score += w[p.id];
    });
    if (score > bestScore) { bestScore = score; best = { p, score }; }
  });
  return { ...best, confidence: Math.min(98, Math.round(88 + bestScore * 1.15)) };
}
function renderQuiz() {
  const step = state.quizStep;
  const label = $('#quizStepLabel');
  const bar = $('#quizProgressBar');
  if (step < QUIZ_QUESTIONS.length) {
    const q = QUIZ_QUESTIONS[step];
    label.textContent = `Question ${step + 1} of ${QUIZ_QUESTIONS.length}`;
    bar.style.width = ((step + 1) / (QUIZ_QUESTIONS.length + 1) * 100) + '%';
    quizBody.innerHTML = `
      <h3 class="quiz-q">${q.q}</h3>
      <p class="quiz-hint">${q.hint}</p>
      <div class="quiz-options">
        ${q.options.map((o, i) => `<button class="quiz-opt" type="button" data-quiz-key="${q.key}" data-quiz-val="${o.value}">
          <span class="opt-num" aria-hidden="true">0${i + 1}</span>
          <span class="opt-text"><strong>${o.label}</strong><span>${o.sub}</span></span>
          <span class="opt-arrow" aria-hidden="true">→</span>
        </button>`).join('')}
      </div>
      ${step > 0 ? '<div class="quiz-back"><button type="button" data-quiz-back>← Back a step</button></div>' : ''}`;
    return;
  }
  const { p, confidence } = quizPickProduct(state.quizAnswers);
  const a = state.quizAnswers;
  const reason = `${p.name} is ${QUIZ_REASONS[a.vibe]}, ${QUIZ_REASONS[a.occasion]} and ${QUIZ_REASONS[a.budget]} — plus ${p.why}`;
  label.textContent = 'Your solemate ✦';
  bar.style.width = '100%';
  quizBody.innerHTML = `
    <div class="quiz-result">
      <div class="quiz-result-media"><img src="${p.img}" alt="${esc(p.alt)}"></div>
      <div class="quiz-result-info">
        <span class="result-badge">✦ ${confidence}% match</span>
        <h3>${p.name}</h3>
        <div class="result-sub"><span class="result-price">${money(p.price)}</span><span class="result-cat">${p.catLabel} · ${p.colorway}</span></div>
        <p>${reason}</p>
        <div class="quiz-result-actions">
          <button class="btn btn-dark" type="button" data-quiz-add="${p.id}">Add to bag · ${fmtSize(state.fit.size)} <span>+</span></button>
          <button class="btn btn-outline" type="button" data-quiz-why="${p.id}">Ask why <span>✦</span></button>
        </div>
        <br><button class="quiz-restart" type="button" data-quiz-restart>↺ Retake the quiz</button>
      </div>
    </div>`;
}
quizBody.addEventListener('click', e => {
  const opt = e.target.closest('[data-quiz-key]');
  if (opt) {
    state.quizAnswers[opt.dataset.quizKey] = opt.dataset.quizVal;
    state.quizStep++;
    renderQuiz();
    return;
  }
  if (e.target.closest('[data-quiz-back]')) { state.quizStep--; renderQuiz(); return; }
  if (e.target.closest('[data-quiz-restart]')) { startQuiz(); return; }
  const add = e.target.closest('[data-quiz-add]');
  if (add) {
    addToBag(add.dataset.quizAdd, nearestSize(state.fit.size));
    openLayer(bagDrawer);
    return;
  }
  const why = e.target.closest('[data-quiz-why]');
  if (why) {
    const p = getProduct(why.dataset.quizWhy);
    if (typeof openAi === 'function') openAi(`Why did you match me with ${p.name}?`);
  }
});
$$('[data-open-quiz]').forEach(b => b.addEventListener('click', () => {
  closeLayers();
  startQuiz();
  $('#solemate').scrollIntoView({ behavior: 'smooth', block: 'start' });
}));

/* ---------- newsletter, header, scrollspy, reveals ---------- */
$('#newsletterForm').addEventListener('submit', e => {
  e.preventDefault();
  const input = $('#emailInput');
  const note = $('#newsletterNote');
  const email = input.value.trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
    note.textContent = 'Hmm, that email looks a little off — mind double-checking?';
    note.classList.remove('success');
    input.focus();
    return;
  }
  note.textContent = "You're in! Keep an eye on your inbox for a welcome drop ✦";
  note.classList.add('success');
  toast('Welcome to the group chat ✦ Check your inbox for 10% off your first pair.');
  input.value = '';
});
const header = $('#siteHeader');
const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 8);
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

const navMap = { shop: 'shop', ai: 'ai', solemate: 'solemate', fitlab: 'fitlab', reviews: 'reviews' };
const spy = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    const id = en.target.id;
    $$('.nav-links>a').forEach(a => a.classList.toggle('active', a.dataset.nav === id));
  });
}, { rootMargin: '-42% 0px -52% 0px', threshold: 0 });
Object.values(navMap).forEach(id => { const el = document.getElementById(id); if (el) spy.observe(el); });

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
function animateCount(el) {
  const target = +el.dataset.count;
  const suffix = el.dataset.suffix || '';
  if (el.dataset.done) return;
  el.dataset.done = '1';
  if (reduceMotion) { el.textContent = target + suffix; return; }
  const t0 = performance.now(), dur = 1350;
  const tick = now => {
    const k = Math.min((now - t0) / dur, 1);
    el.textContent = Math.round(target * (1 - Math.pow(1 - k, 3))) + suffix;
    if (k < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
const revealIO = new IntersectionObserver(entries => {
  entries.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('in');
    $$('[data-count]', en.target).forEach(animateCount);
    revealIO.unobserve(en.target);
  });
}, { threshold: .12, rootMargin: '0px 0px -36px 0px' });
$$('.reveal').forEach(el => revealIO.observe(el));

/* ---------- hero carousel ---------- */
(function initHero() {
  if (typeof HERO_SLIDES === 'undefined' || !HERO_SLIDES.length) return;
  const img = $('#heroImg'), content = $('#heroContent'), eyebrow = $('#heroEyebrow'), title = $('#heroTitle'), sub = $('#heroSub'), dots = $('#heroDots');
  if (!img || !dots) return;
  let idx = 0, timer = null, busy = false;
  HERO_SLIDES.forEach(s => { const pre = new Image(); pre.src = s.img; });
  dots.innerHTML = HERO_SLIDES.map((s, i) => `<button type="button" class="${i === 0 ? 'active' : ''}" data-slide="${i}" aria-label="Show slide ${i + 1}: ${esc(s.title)}"></button>`).join('');
  function paint(i) {
    const s = HERO_SLIDES[i];
    img.src = s.img; img.alt = s.alt;
    eyebrow.textContent = s.eyebrow; title.textContent = s.title; sub.textContent = s.sub;
  }
  function go(i) {
    if (busy) return;
    const next = (i + HERO_SLIDES.length) % HERO_SLIDES.length;
    if (next === idx) return;
    idx = next;
    $$('button', dots).forEach((d, k) => d.classList.toggle('active', k === idx));
    if (reduceMotion) { paint(idx); return; }
    busy = true;
    img.classList.add('swap'); content.classList.add('swap');
    setTimeout(() => {
      paint(idx);
      img.classList.remove('swap'); content.classList.remove('swap');
      setTimeout(() => { busy = false; }, 320);
    }, 260);
    restart();
  }
  function restart() {
    clearInterval(timer);
    timer = setInterval(() => go(idx + 1), 6500);
  }
  $('#heroPrev').addEventListener('click', () => go(idx - 1));
  $('#heroNext').addEventListener('click', () => go(idx + 1));
  dots.addEventListener('click', e => {
    const d = e.target.closest('button[data-slide]');
    if (d) go(+d.dataset.slide);
  });
  const slide = $('#heroSlide');
  slide.addEventListener('mouseenter', () => clearInterval(timer));
  slide.addEventListener('mouseleave', restart);
  slide.addEventListener('focusin', () => clearInterval(timer));
  restart();
})();

/* ---------- editorial tiles ---------- */
function tileHTML(id) {
  const p = getProduct(id);
  if (!p) return '';
  return `<button class="tile" type="button" data-open-product="${p.id}" aria-label="View ${esc(p.name)} — ${money(p.price)}">
    <span class="tile-media">
      <img src="${p.img}" alt="${esc(p.alt)}" loading="lazy" width="1000" height="1250">
      <span class="tile-flag${p.badgeType === 'new' ? ' hot' : ''}">${p.badgeType === 'ai' ? '✦ ' : ''}${p.badge}</span>
    </span>
    <span class="tile-bar"><span class="tile-name">${p.name}</span><span class="tile-price">${money(p.price)}</span></span>
  </button>`;
}
(function initEdit() {
  const editRow = $('#editRow');
  if (editRow && typeof EDIT_COLUMNS !== 'undefined') {
    editRow.innerHTML = EDIT_COLUMNS.map(col => `
      <div class="edit-col">
        <div class="edit-head">
          <div><h3 class="row-title">${col.title}</h3><p class="edit-sub">${col.sub}</p></div>
          <a class="edit-view" href="#shop" data-filter-link="all">View all</a>
        </div>
        <div class="edit-grid">${col.ids.map(tileHTML).join('')}</div>
      </div>`).join('');
    editRow.addEventListener('click', e => {
      const a = e.target.closest('a[data-filter-link]');
      if (a) applyFilter(a.dataset.filterLink);
    });
  }
  const aiPicks = $('#aiPicks');
  if (aiPicks && typeof AI_PICKS !== 'undefined') aiPicks.innerHTML = AI_PICKS.map(tileHTML).join('');
})();

/* ---------- trust strip dismiss ---------- */
(function initStrip() {
  const btn = $('#stripClose'), strip = $('#trustStrip');
  if (!btn || !strip) return;
  btn.addEventListener('click', () => {
    strip.style.display = 'none';
  });
})();

/* ---------- boot ---------- */
renderProducts();
applyFilter('all');
renderQuiz();
updateFit();
updateBagUI();
