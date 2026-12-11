'use strict';
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
const read = id => JSON.parse(document.getElementById(id)?.textContent || 'null');
const items = read('bag-data');
const home = document.body.dataset.home;
const samePage = href => new URL(href, location.href).pathname === location.pathname;
const preview = read('preview-data');
const money = n => new Intl.NumberFormat('en-US', {style:'currency', currency:'USD', maximumFractionDigits:0}).format(n / 100);
const text = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
const close = '<button class="icon-btn" data-close aria-label="Close"><span aria-hidden="true">×</span></button>';
const bag = $('#bag');
const modal = $('#modal');
const key = 'whiskly-bag-v1';
let selection = [], galleryIndex = 0, pageIndex = 0;
try {
  const stored = JSON.parse(localStorage.getItem(key));
  if (Array.isArray(stored)) selection = [...new Set(stored.filter(id => Object.hasOwn(items, id)))];
} catch {}
const total = () => selection.reduce((sum,id) => sum + items[id].price, 0);
function gumroadLink(id) {
  try {
    const configured = new URL(window.WHISKLY_CONFIG?.gumroad?.[id]);
    // Local placeholders stay disabled until a settings entry contains a Gumroad URL.
    return configured.protocol === 'https:' && /(^|\.)gumroad\.com$/i.test(configured.hostname) ? configured.href : null;
  } catch { return null; }
}
function saveBag() {
  try { localStorage.setItem(key, JSON.stringify(selection)); } catch {}
  $$('.bag-count').forEach(el => el.textContent = selection.length);
  const checkout = $('#checkout-summary');
  if (checkout) {
    $('#checkout-note').textContent = selection.some(id => gumroadLink(id))
      ? 'Available items open individually on Gumroad. Items without a purchase link are still in preview.'
      : 'Checkout is not live. Purchase buttons are placeholders; no orders or payments are processed.';
    checkout.innerHTML = selection.length ? selection.map(id => {
      const item = items[id];
      const link = gumroadLink(id);
      return `<div class="demo-order-line"><span>${text(item.title)}</span><strong>${money(item.price)}</strong></div><div class="checkout-item-action">${link ? `<a class="text-link gumroad-button" data-gumroad-single-product="true" href="${text(link)}" rel="noopener noreferrer">Buy ${text(item.title)} on Gumroad ↗</a>` : '<button type="button" class="btn outline" disabled>Gumroad checkout coming soon</button>'}</div>`;
    }).join('') + `<div class="demo-order-line"><strong>Subtotal</strong><strong>${money(total())}</strong></div>` : '<p>Your bag is empty.</p>';
  }
}
function drawBag(open = true) {
  bag.innerHTML = `<div class="modal-top"><h2 id="bag-title">Your bag</h2>${close}</div><div class="bag-body">${selection.length ? selection.map(id => {
    const item = items[id];
    return `<div class="bag-line"><img src="${text(item.art.replace('.webp','-360.webp'))}" alt="" width="80" height="100"><div><h3><a href="${text(item.url)}">${text(item.title)}</a></h3><p>${item.quantity === 1 ? 'Digital cookbook' : item.quantity + ' cookbooks'} · PDF</p><div class="bag-line-row"><span>${money(item.price)}</span><button class="remove-line" data-remove="${text(id)}" aria-label="Remove ${text(item.title)}">Remove</button></div></div></div>`;
  }).join('') : `<div class="bag-empty"><h3>Your next dinner starts here.</h3><p>Pick a cookbook that sounds like your kind of meal.</p><a class="btn" href="${text(home)}#shop" data-close>Explore the cookbooks →</a></div>`}</div>${selection.length ? `<div class="bag-total"><div class="demo-order-line"><strong>Subtotal</strong><strong>${money(total())}</strong></div><p>Digital PDFs · Store preview</p><a class="btn wide" href="${text(document.body.dataset.checkout)}">Checkout preview →</a></div>` : ''}`;
  if (open && !bag.open) bag.showModal();
}
const samplePages = preview?.legacy || [];
function drawSample(index = 0, focus = null) {
  if (!samplePages[index]) return;
  pageIndex = index;
  const page = samplePages[index];
  modal.className = 'recipe-preview';
  modal.innerHTML = `<div class="modal-top"><div><span class="eyebrow red">EXISTING SAMPLE · UNCHANGED</span><h2>Illustrated layout preview</h2></div>${close}</div><div class="preview-disclosure"><strong>Layout reference</strong><span>This page shows the previous layout, not a recipe from the new Whiskly PDF.</span></div><div class="preview-page-tabs" role="tablist" aria-label="Sample pages">${samplePages.map((entry,i) => `<button role="tab" id="sample-${i}" data-preview-index="${i}" aria-controls="sample-panel" aria-selected="${i === index}" tabindex="${i === index ? 0 : -1}">${text(entry.label)}</button>`).join('')}</div><div class="preview-canvas pasta-preview-canvas"><article id="sample-panel" class="pasta-real-page" role="tabpanel" aria-labelledby="sample-${index}"><img src="${text(page.src)}" alt="${text(page.alt)}" width="1080" height="1980"></article></div><div class="preview-page-footer"><div class="page-navigation"><button class="icon-btn" data-step="-1" aria-label="Previous sample page" ${index === 0 ? 'disabled' : ''}>←</button><span aria-live="polite">${index+1} of ${samplePages.length}</span><button class="icon-btn" data-step="1" aria-label="Next sample page" ${index === samplePages.length-1 ? 'disabled' : ''}>→</button></div><a class="btn outline" href="${text(preview.url)}" ${samePage(preview.url) ? 'data-close' : ''}>${samePage(preview.url) ? 'Back to the cookbook' : 'See the cookbook'} ↗</a></div>`;
  if (!modal.open) modal.showModal();
  if (focus) ($(focus, modal) || $('[aria-selected="true"]', modal))?.focus();
  modal.scrollTop = 0;
}
function setGallery(index) {
  const image = preview.gallery[index];
  const stage = $('#cookbook-gallery-image');
  galleryIndex = index;
  stage.src = image.src; stage.alt = image.alt; stage.className = `gallery-${image.kind}`;
  $('.cookbook-gallery-caption').textContent = image.caption;
  $$('[data-gallery-image]').forEach(b => b.setAttribute('aria-pressed', Number(b.dataset.galleryImage) === index));
}
const products = $('#product-grid');
if (products) {
  const cards = $$('[data-category]', products);
  const edit = $('#mobile-edit');
  let category = 'All cookbooks';
  const sort = $('#sort');
  function update() {
    const visible = cards.filter(c => category === 'All cookbooks' || c.dataset.category === category);
    if (sort.value !== 'featured') visible.sort((a,b) => (Number(a.dataset.price) - Number(b.dataset.price)) * (sort.value === 'low' ? 1 : -1));
    edit.hidden = !(sort.value === 'featured' && category === 'All cookbooks');
    products.replaceChildren(...visible);
    if (!edit.hidden) visible[2].after(edit);
    $('#results-count').textContent = `${visible.length} cookbook${visible.length === 1 ? '' : 's'}`;
  }
  sort.addEventListener('change', update);
  $$('[data-filter]').forEach(button => button.addEventListener('click', () => {
    category = button.dataset.filter;
    $$('[data-filter]').forEach(el => {
      el.classList.toggle('active', el === button);
      el.setAttribute('aria-pressed', el === button);
    });
    update();
  }));
}
const nav = $('#mobile-nav');
const menu = $('[data-menu]');
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('a')) toggleMenu(false); });
if ('ResizeObserver' in window) new ResizeObserver(([entry]) => document.documentElement.style.setProperty('--header-h', `${entry.target.offsetHeight}px`)).observe($('.site-header'));
$('#free-book-form')?.addEventListener('submit', e => {
  e.preventDefault();
  const status = $('.free-book-status', e.target);
  status.textContent = 'Email delivery is not live. Your address was not saved. ';
  const next = document.createElement('a');
  next.href = document.body.dataset.sampler + '#sampler-recipes';
  next.textContent = 'Read the ten recipes here ↗';
  status.append(next);
  e.target.reset();
});
document.addEventListener('click', e => {
  const target = e.target.closest('button, a');
  if (!target) return;
  const d = target.dataset;
  if ('openSample' in d) {
    $('#sample-text').open = true;
  } else if ('close' in d) {
    target.closest('dialog')?.close();
    if (target.tagName === 'A' && target.pathname === location.pathname && !target.hash) e.preventDefault();
  } else if ('bag' in d) drawBag();
  else if ('add' in d && Object.hasOwn(items, d.add)) {
    if (!selection.includes(d.add)) selection.push(d.add);
    saveBag(); drawBag();
  } else if ('remove' in d) {
    selection = selection.filter(id => id !== d.remove);
    saveBag(); drawBag(false); $('button[data-remove], button[data-close]', bag)?.focus();
  } else if ('sample' in d) drawSample();
  else if ('previewIndex' in d) drawSample(Number(d.previewIndex), '[aria-selected="true"]');
  else if ('step' in d) drawSample(pageIndex + Number(d.step), `[data-step="${d.step}"]:not(:disabled)`);
  else if ('galleryImage' in d) setGallery(Number(d.galleryImage));
  else if ('galleryEnlarge' in d) {
    const image = preview.gallery[galleryIndex];
    modal.className = '';
    modal.innerHTML = `<div class="modal-top"><h2>${text(image.label)}</h2>${close}</div><div class="demo-enlarge"><img src="${text(image.src)}" alt="${text(image.alt)}"></div>`;
    modal.showModal();
  } else if ('expand' in d) {
    const open = target.getAttribute('aria-expanded') !== 'true';
    target.setAttribute('aria-expanded', open);
    $$('[data-extra-recipe]').forEach(recipe => { recipe.hidden = !open; });
    target.textContent = open ? 'Show fewer recipes −' : `See all ${preview.count} recipes ＋`;
  }
});
modal.addEventListener('keydown', e => {
  if (!e.target.matches('[role="tab"]')) return;
  const n = samplePages.length;
  const next = {ArrowRight:(pageIndex+1)%n, ArrowLeft:(pageIndex+n-1)%n, Home:0, End:n-1}[e.key];
  if (next !== undefined) { e.preventDefault(); drawSample(next, '[aria-selected="true"]'); }
});
[bag, modal].forEach(dialog => dialog.addEventListener('click', e => {
  if (e.target !== dialog) return;
  const r = dialog.getBoundingClientRect();
  if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) dialog.close();
}));
saveBag();

// Keep the hero stable as the whole catalog rotates, and respect reduced motion.
const typing = $('#typing-text');
const typeButton = $('.typing-toggle');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const titles = (read('recipe-rotation') || []).flat();
if (typing && titles.length > 1) {
  let index = 0, offset = titles[0].length, deleting = true, paused = false, tick;
  const caret = $('.recipe-caret');
  const schedule = delay => { clearTimeout(tick); tick = setTimeout(type, delay); };
  function type() {
    if (document.hidden || motion.matches || paused) return;
    const title = titles[index];
    if (deleting) {
      if (offset > 0) { typing.textContent = title.slice(0, --offset); schedule(27); }
      else { index = (index + 1) % titles.length; deleting = false; schedule(150); }
    } else if (offset < title.length) {
      typing.textContent = title.slice(0, ++offset);
      schedule(42);
    } else { deleting = true; schedule(1900); }
  }
  function sync() {
    typeButton.hidden = motion.matches;
    const stopped = paused || motion.matches || document.hidden;
    caret.classList.toggle('is-paused', stopped);
    typeButton.textContent = paused ? 'Play' : 'Pause';
    typeButton.setAttribute('aria-label', paused ? 'Play recipe animation' : 'Pause recipe animation');
    clearTimeout(tick);
    if (motion.matches) typing.textContent = titles[0];
    else if (!stopped) schedule(1450);
  }
  typeButton.addEventListener('click', () => {
    paused = !paused;
    if (paused) { offset = titles[index].length; typing.textContent = titles[index]; deleting = true; }
    sync();
  });
  motion.addEventListener('change', () => { index = 0; offset = titles[0].length; deleting = true; typing.textContent = titles[0]; sync(); });
  document.addEventListener('visibilitychange', sync);
  sync();
}
if ('IntersectionObserver' in window && !motion.matches) {
  const animations = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      if (!motion.matches) entry.target.classList.add('whiskly-revealed');
      animations.unobserve(entry.target);
    });
  }, {threshold: 0.08});
  $$('[data-reveal]').forEach(el => animations.observe(el));
}
