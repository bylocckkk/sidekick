/* Sidekick AI — local, rule-based sneaker stylist */
const chatMessages = $('#chatMessages');
const chatScroll = $('#chatScroll');
const chatSuggestions = $('#chatSuggestions');
const chatForm = $('#chatForm');
const chatInput = $('#chatInput');
const heroAsk = $('#heroAsk');
const heroInput = $('#heroInput');

const CHAT_MATCH = { cloudhopper: 96, pacemaker: 94, afterhours: 93, peachfuzz: 95, static: 95, redalert: 92 };
const CHIPS = {
  clean: { label: 'Clean everyday kicks', prompt: 'I want clean everyday sneakers' },
  run: { label: 'Best for long runs', prompt: 'Best running shoes for long runs' },
  night: { label: 'Night-out blacks', prompt: 'Going-out sneakers that are still comfy' },
  loud: { label: 'Something loud', prompt: 'Show me something loud and limited' },
  pink: { label: 'Pastel & cute', prompt: 'I want something pastel and cute' },
  sizing: { label: 'Help me with sizing', prompt: 'Help me with sizing and fit' },
  top: { label: 'Sidekick top picks', prompt: "What's your top pick right now?" },
  cheap: { label: 'Under $150', prompt: 'Show me sneakers under $150' }
};
const DEFAULT_CHIPS = [CHIPS.clean, CHIPS.run, CHIPS.loud, CHIPS.sizing];

let aiInitialized = false, aiResponding = false;
const aiQueue = [];

/* ---------- chat UI ---------- */
function initChat() {
  if (aiInitialized) return;
  aiInitialized = true;
  addBot(`<p>Hey, I'm <strong>Sidekick</strong> ✦ Your personal sneaker brain.</p><p>Tell me the vibe, where you're going, or a budget — or tap a starter below and I'll take it from there.</p>`, DEFAULT_CHIPS, []);
}
function scrollChat() {
  requestAnimationFrame(() => { chatScroll.scrollTop = chatScroll.scrollHeight; });
}
function setChips(chips) {
  const list = chips && chips.length ? chips : DEFAULT_CHIPS;
  chatSuggestions.innerHTML = list.map(c => `<button type="button" data-chip="${esc(c.prompt)}">${esc(c.label)}</button>`).join('');
}
function productCardsHTML(ids) {
  if (!ids || !ids.length) return '';
  const size = nearestSize(state.fit.size);
  return `<div class="chat-products">${ids.map(id => {
    const p = getProduct(id);
    return `<div class="chat-card">
      <img src="${p.img}" alt="${esc(p.name)}" data-chat-view="${p.id}" title="View ${esc(p.name)}">
      <div class="cc-info">
        <strong>${p.name}</strong>
        <span class="cc-sub">${p.catLabel} · ${p.colorway}</span>
        <span class="cc-price">${money(p.price)}</span><span class="cc-match">${CHAT_MATCH[p.id]}% match</span>
      </div>
      <div class="cc-actions">
        <button type="button" class="cc-add" data-chat-add="${p.id}">+ Add · ${size.replace('US ', '')}</button>
        <button type="button" class="cc-view" data-chat-view="${p.id}">View</button>
      </div>
    </div>`;
  }).join('')}</div>`;
}
function addUser(text) {
  const row = document.createElement('div');
  row.className = 'msg-row user';
  row.innerHTML = `<div class="msg-bubble">${esc(text)}</div>`;
  chatMessages.appendChild(row);
  scrollChat();
}
function addBot(html, chips, productIds) {
  const row = document.createElement('div');
  row.className = 'msg-row bot';
  row.innerHTML = `<span class="bot-av" aria-hidden="true">✳</span><div class="msg-bubble">${html}${productCardsHTML(productIds)}</div>`;
  chatMessages.appendChild(row);
  if (chips) setChips(chips);
  scrollChat();
}
function showTyping() {
  const row = document.createElement('div');
  row.className = 'msg-row bot';
  row.setAttribute('aria-label', 'Sidekick is typing');
  row.innerHTML = `<span class="bot-av" aria-hidden="true">✳</span><div class="typing-dots"><i></i><i></i><i></i></div>`;
  chatMessages.appendChild(row);
  scrollChat();
  return row;
}

/* ---------- conversation queue ---------- */
function sendChat(text) {
  const clean = String(text || '').trim();
  if (!clean) return;
  initChat();
  addUser(clean);
  chatInput.value = '';
  aiQueue.push(clean);
  processQueue();
}
function processQueue() {
  if (aiResponding || !aiQueue.length) return;
  aiResponding = true;
  const q = aiQueue.shift();
  const typing = showTyping();
  const res = brain(q);
  const delay = 620 + Math.min(q.length * 7, 320);
  setTimeout(() => {
    typing.remove();
    addBot(res.html, res.chips, res.products);
    aiResponding = false;
    processQueue();
  }, delay);
}

function openAi(message) {
  initChat();
  openLayer(aiDrawer);
  if (message) sendChat(message);
}
window.openAi = openAi;

/* ---------- brain helpers ---------- */
function parseBudget(s) {
  let m = s.match(/(?:under|below|less than|max|max\.?|around|up to|budget(?: of| is| around)?|for)\s*\$?\s*(\d{2,4})/);
  if (m) return parseInt(m[1], 10);
  m = s.match(/\$\s*(\d{2,4})/);
  if (m) return parseInt(m[1], 10);
  m = s.match(/(\d{2,4})\s*(?:dollars|bucks|usd|max)\b/);
  if (m) return parseInt(m[1], 10);
  return null;
}
function withBudget(ids, budget) {
  if (!budget) return { ids, note: '' };
  const ok = ids.filter(id => getProduct(id).price <= budget);
  if (ok.length) return { ids: ok, note: '' };
  const fallback = [...ids].sort((a, b) => getProduct(a).price - getProduct(b).price).slice(0, 2);
  return { ids: fallback, note: `<p>Heads up: nothing in that pick comes in under ${money(budget)}, so here are the closest options.</p>` };
}
function explainWhy(p) {
  return `<p>Here's my working: <strong>${p.name}</strong> is a ${p.catLabel.toLowerCase()} pick at ${money(p.price)} — ${p.why}</p><p><strong>Fit check:</strong> ${p.fit}</p><p>For your profile (${fmtSize(state.fit.size)}, ${state.fit.width} width, ${state.fit.arch} arch), I'd call it a <strong>strong match</strong> — around ${CHAT_MATCH[p.id]}% on my scorecard. Want to see it on the shelf or add it straight to your bag?</p>`;
}

/* ---------- the brain: keyword-based stylist ---------- */
function brain(q) {
  const s = q.toLowerCase();
  const budget = parseBudget(s);
  const wantWhy = /\bwhy\b|reason|how did you/.test(s);
  const productNamed = PRODUCTS.find(p => s.includes(p.name.toLowerCase()) || s.includes(p.id) || (p.id === 'afterhours' && /after hours/.test(s)));

  if (wantWhy && productNamed) {
    return { html: explainWhy(productNamed), products: [productNamed.id], chips: [CHIPS.top, CHIPS.sizing, CHIPS.clean] };
  }
  if (/^(hi|hey|hello|yo|sup|hiya|howdy)\b/.test(s) || /good (morning|afternoon|evening)/.test(s)) {
    return {
      html: `<p>Hey hey! ✦ Ready when you are. What are we solving today — <strong>everyday</strong>, <strong>running</strong>, <strong>a night out</strong>, or a specific budget?</p>`,
      products: [], chips: DEFAULT_CHIPS
    };
  }
  if (/size|sizing|\bfit\b|wide|narrow|arch|true to|half size|too big|too small|my feet/.test(s)) {
    const size = fmtSize(state.fit.size);
    return {
      html: `<p>Easy — I already ran your numbers. Your Fit Lab profile says <strong>${size}</strong> (${state.fit.width} width, ${state.fit.arch} arch).</p><p><strong>Cloudhopper 01</strong> runs true to size, <strong>After Hours</strong> is snug so wide feet should go up half a size, and <strong>Static</strong> is my go-to for high arches. Every size I add to your bag uses your profile automatically.</p>`,
      products: ['cloudhopper', 'static'], chips: [CHIPS.clean, CHIPS.run, CHIPS.top]
    };
  }
  if (/run|jog|marathon|5k|10k|gym|training|workout|walk|standing|on my feet|cushion|cardio|sprint/.test(s)) {
    const pick = withBudget(['pacemaker', 'static', 'redalert'], budget);
    return {
      html: `<p>For roads, gym and long days on your feet, cushioning is king. <strong>Pacemaker</strong> is the featherweight daily trainer, <strong>Static</strong> brings extra arch support, and <strong>Red Alert</strong> is the limited-run flex.${budget ? ` I kept everything at or under <strong>${money(budget)}</strong>.` : ''}</p>${pick.note}`,
      products: pick.ids, chips: [CHIPS.sizing, CHIPS.clean, CHIPS.loud]
    };
  }
  if (/black|dark|night|date|evening|party|going out|dinner|club|formal|after hours/.test(s)) {
    const pick = withBudget(['afterhours', 'redalert', 'peachfuzz'], budget);
    return {
      html: `<p>For nights out you want dark, sleek and comfy enough to close the place down. <strong>After Hours</strong> is the no-brainer, <strong>Red Alert</strong> is for when you'd rather be the main character, and <strong>Peach Fuzz</strong> is the softer flex.${budget ? ` All at or under <strong>${money(budget)}</strong>.` : ''}</p>${pick.note}`,
      products: pick.ids.slice(0, 2), chips: [CHIPS.loud, CHIPS.clean, CHIPS.sizing]
    };
  }
  if (/pink|pastel|cute|soft|sweet|peach|girl|spring/.test(s)) {
    const pick = withBudget(['peachfuzz', 'cloudhopper', 'redalert'], budget);
    return {
      html: `<p>Soft, sunny, a little sweet — <strong>Peach Fuzz</strong> was literally made for this brief. <strong>Cloudhopper 01</strong> keeps things clean, while <strong>Red Alert</strong> adds a warm sunset pop.${budget ? ` I kept it under <strong>${money(budget)}</strong>.` : ''}</p>${pick.note}`,
      products: pick.ids.slice(0, 2), chips: [CHIPS.loud, CHIPS.clean, CHIPS.sizing]
    };
  }
  if (/loud|chunky|bold|color|colour|statement|festival|notice|stand out|fun|limited|rare|drop|hype|main character/.test(s)) {
    const pick = withBudget(['pacemaker', 'redalert', 'cloudhopper'], budget);
    return {
      html: `<p>Say less — main-character shoes incoming. <strong>Pacemaker</strong> is loud in the best lime-and-blue way, <strong>Red Alert</strong> is a proper limited-run flex, and <strong>Cloudhopper 01</strong> gives you chunky without going full highlighter.${budget ? ` Everything here is at or under <strong>${money(budget)}</strong>.` : ''}</p>${pick.note}`,
      products: pick.ids, chips: [CHIPS.clean, CHIPS.run, CHIPS.sizing]
    };
  }
  if (/clean|white|classic|minimal|everyday|daily|neutral|simple|commute|work|basic|timeless/.test(s)) {
    const pick = withBudget(['cloudhopper', 'peachfuzz', 'static'], budget);
    return {
      html: `<p>Clean energy — respect. <strong>Cloudhopper 01</strong> is the obvious first try: crisp grey-and-bone with a pop of solar yellow. <strong>Peach Fuzz</strong> keeps it soft, and <strong>Static</strong> goes full minimalist.${budget ? ` All at or under <strong>${money(budget)}</strong>.` : ''}</p>${pick.note}`,
      products: pick.ids, chips: [CHIPS.run, CHIPS.loud, CHIPS.sizing]
    };
  }
  if (/gift|present|boyfriend|girlfriend|friend|mom|dad|sister|brother|partner|him|her/.test(s)) {
    const pick = withBudget(['cloudhopper', 'peachfuzz', 'afterhours'], budget);
    return {
      html: `<p>Strong gift-giver energy. If you're not 100% sure of their vibe, <strong>Cloudhopper 01</strong> is the safest crowd-pleaser, <strong>Peach Fuzz</strong> wins for something playful, and <strong>After Hours</strong> feels like a proper treat.${budget ? ` I kept them under <strong>${money(budget)}</strong>.` : ''}</p>${pick.note}`,
      products: pick.ids, chips: [CHIPS.sizing, CHIPS.clean, CHIPS.run]
    };
  }
  if (/comfy|comfort|all day|pillow|soft sole|feet hurt|support/.test(s)) {
    const pick = withBudget(['cloudhopper', 'static', 'pacemaker'], budget);
    return {
      html: `<p>Certified cushion connoisseur, I see. <strong>Cloudhopper 01</strong> is pillowy without looking like a cloud, <strong>Static</strong> has air pods for days, and <strong>Pacemaker</strong> is the lightest of the bunch.${budget ? ` All under <strong>${money(budget)}</strong>.` : ''}</p>${pick.note}`,
      products: pick.ids, chips: [CHIPS.sizing, CHIPS.clean, CHIPS.top]
    };
  }
  if (budget || /cheap|budget|afford|under|below|save|deal|price|\$|dollar/.test(s)) {
    if (budget) {
      const affordable = PRODUCTS.filter(p => p.price <= budget).sort((a, b) => a.price - b.price).slice(0, 3);
      if (affordable.length) {
        return {
          html: `<p>Shopping with <strong>${money(budget)}</strong> in mind? Say less. These are the pairs I'd shortlist first — same taste, sensible damage. <strong>${affordable[0].name}</strong> is the best value of the bunch at ${money(affordable[0].price)}.</p>`,
          products: affordable.map(p => p.id), chips: [CHIPS.clean, CHIPS.run, CHIPS.sizing]
        };
      }
      const cheapest = [...PRODUCTS].sort((a, b) => a.price - b.price).slice(0, 2);
      return {
        html: `<p>Our current line-up starts at <strong>${money(cheapest[0].price)}</strong> (${cheapest[0].name}), so under ${money(budget)} is a tough ask right now. Here are the two closest — and the Pacemaker is worth every cent.</p>`,
        products: cheapest.map(p => p.id), chips: [CHIPS.top, CHIPS.clean, CHIPS.sizing]
      };
    }
    return {
      html: `<p>Tell me your ceiling and I'll respect it — try <strong>"under $150"</strong> or <strong>"around $170"</strong>. In the meantime, these are the best-value picks in the drop.</p>`,
      products: ['pacemaker', 'cloudhopper', 'peachfuzz'], chips: [CHIPS.cheap, CHIPS.clean, CHIPS.run]
    };
  }
  if (/best|top|recommend|suggest|pick|favorite|favourite|start|help|solemate|what should|anything|surprise/.test(s)) {
    return {
      html: `<p>If I had to dress one pair on you today: <strong>Cloudhopper 01</strong> is the crowd-pleaser, <strong>Static</strong> is the pick for high arches, and <strong>After Hours</strong> owns every night out. Tap View for the full breakdown.</p>`,
      products: ['cloudhopper', 'static', 'afterhours'], chips: [CHIPS.clean, CHIPS.run, CHIPS.night, CHIPS.sizing]
    };
  }
  // default: read their message as a vibe and show a tight edit
  const pick = withBudget(['cloudhopper', 'afterhours', 'pacemaker'], budget);
  return {
    html: `<p>Ooh, I love a challenge. I'm reading "${esc(q)}" as equal parts comfort and main-character style — here's the edit I'd start with.${budget ? ` Everything under <strong>${money(budget)}</strong>.` : ''}</p>${pick.note}<p>Want to go cleaner, louder or more sporty? Tap a chip below and I'll narrow it down.</p>`,
    products: pick.ids, chips: DEFAULT_CHIPS
  };
}

/* ---------- events ---------- */
chatForm.addEventListener('submit', e => {
  e.preventDefault();
  const value = chatInput.value.trim();
  if (!value) { chatInput.focus(); return; }
  sendChat(value);
});
chatSuggestions.addEventListener('click', e => {
  const b = e.target.closest('[data-chip]');
  if (b) sendChat(b.dataset.chip);
});
chatMessages.addEventListener('click', e => {
  const add = e.target.closest('[data-chat-add]');
  if (add) {
    if (add.disabled) return;
    addToBag(add.dataset.chatAdd, nearestSize(state.fit.size));
    add.textContent = 'Added ✓';
    add.classList.add('added');
    add.disabled = true;
    return;
  }
  const view = e.target.closest('[data-chat-view]');
  if (view) openProduct(view.dataset.chatView);
});
chatMessages.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('img[data-chat-view]')) {
    e.preventDefault();
    openProduct(e.target.dataset.chatView);
  }
});

/* entry points */
$$('[data-open-ai]').forEach(b => b.addEventListener('click', () => openAi()));
heroAsk.addEventListener('submit', e => {
  e.preventDefault();
  const value = heroInput.value.trim();
  if (!value) {
    heroInput.focus();
    toast('Tell Sidekick a vibe, occasion or budget to get started ✦');
    return;
  }
  heroInput.value = '';
  openAi(value);
});
$$('[data-prompt]').forEach(b => b.addEventListener('click', () => openAi(b.dataset.prompt)));
