import { lineAt, linePath } from './fit.js';

const root = document.documentElement;
root.classList.add('js');
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
const rtl = root.dir === 'rtl';
const jump = calm ? 'instant' : 'smooth';

// Sliding pills in the dock and the filter
const filters = $('.filters');
const dock = $('.dock-links');
const dockLinks = $$('a', dock);
const slideTo = (box, el) => {
  const s = $('.slide', box);
  s.style.width = `${el.offsetWidth}px`;
  s.style.height = `${el.offsetHeight}px`;
  s.style.translate = `${el.offsetLeft}px ${el.offsetTop}px`;
};
let current;
const spy = () => {
  document.body.classList.toggle('scrolled', $('#projects').getBoundingClientRect().top <= 0 && $('#say-hi').getBoundingClientRect().top > 98);
  let link = dockLinks.findLast((a) => $(a.hash).getBoundingClientRect().top <= innerHeight * 0.42) ?? dockLinks[0];
  if (scrollY + innerHeight > root.scrollHeight - 8) link = dockLinks.at(-1);
  if (link === current) return;
  current?.removeAttribute('aria-current');
  current = link;
  current.setAttribute('aria-current', 'true');
  slideTo(dock, current);
};
const relayout = () => {
  slideTo(dock, current);
  slideTo(filters, $('[aria-pressed="true"]', filters));
};
spy();
relayout();
addEventListener('scroll', spy, { passive: true });
addEventListener('resize', relayout);
document.fonts.ready.then(relayout);

// Theme
const themeButton = $('#theme');
const labelTheme = () => themeButton.setAttribute('aria-label', root.dataset.theme === 'dark' ? themeButton.dataset.light : themeButton.dataset.dark);
labelTheme();
themeButton.addEventListener('click', () => {
  const set = () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch {}
    $('[name=theme-color]').content = getComputedStyle(root).getPropertyValue('--ground').trim();
    labelTheme();
  };
  if (!document.startViewTransition || calm) return set();
  const r = themeButton.getBoundingClientRect();
  const x = r.x + r.width / 2, y = r.y + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.classList.add('vt-theme');
  const move = document.startViewTransition(set);
  move.ready.then(() => root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${far}px at ${x}px ${y}px)`] },
    { duration: 700, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
  )).catch(() => {});
  move.finished.finally(() => root.classList.remove('vt-theme'));
});

const toButton = (el) => {
  const b = Object.assign(document.createElement('button'), { type: 'button', id: el.id, className: el.className });
  Object.assign(b.dataset, el.dataset);
  b.append(...el.childNodes);
  el.replaceWith(b);
  return b;
};

// The name changes script on hover, on tap, and by itself now and then
const name = toButton($('#name'));
let held = false, back;
const morph = (on) => name.classList.toggle('on', on);
name.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { held = true; morph(true); } });
name.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') { held = false; morph(false); } });
name.addEventListener('click', () => { clearTimeout(back); morph(!name.classList.contains('on')); });
if (!calm) setInterval(() => {
  if (held || document.hidden || scrollY > innerHeight) return;
  morph(true);
  back = setTimeout(() => { if (!held) morph(false); }, 3000);
}, 7000);

const flip = toButton($('.flip'));
flip.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && flip.classList.add('on'));
flip.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && flip.classList.remove('on'));
flip.addEventListener('click', () => flip.classList.toggle('on'));

// Cairo clock: the arc runs from midnight to midnight
const cairo = (locale, options) => new Intl.DateTimeFormat(locale, { timeZone: 'Africa/Cairo', ...options });
const time = cairo('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const day = cairo(rtl ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const tick = () => {
  const now = new Date();
  const [h, m, s] = time.format(now).split(':');
  $('#time').textContent = `${h}:${m}`;
  $('#sec').textContent = s;
  $('#date').textContent = day.format(now);
  const a = (Math.PI * (h * 60 + +m)) / 1440;
  const at = `${(214 - 200 * Math.cos(a)).toFixed(1)} ${(146 - 134 * Math.sin(a)).toFixed(1)}`;
  $('#now').setAttribute('transform', `translate(${at})`);
  $('.gone').setAttribute('d', `M14 146A200 134 0 0 1 ${at}`);
};
tick();
setInterval(tick, 1000);

// By day: a line that settles onto its points
const fitBox = $('.fit'), fitLine = $('path', fitBox), dots = $$('circle', fitBox), sticks = $$('line', fitBox);
const seenPoints = dots.map((d) => !d.classList.contains('test'));
const xs = dots.map((d) => (d.getAttribute('cx') - 170) / 156);
let ys = dots.map((d) => +d.getAttribute('cy')), goal = ys, learned = 1, aimAt = 1;
const drawFit = () => {
  const line = lineAt(xs.map((x, i) => [x, ys[i]]).filter((_, i) => seenPoints[i]), learned);
  fitLine.setAttribute('d', linePath(line));
  dots.forEach((d, i) => { d.setAttribute('cy', ys[i].toFixed(1)); sticks[i].setAttribute('y1', ys[i].toFixed(1)); sticks[i].setAttribute('y2', line(xs[i]).toFixed(1)); });
};
let fitting = false;
const fitStep = () => {
  learned += (aimAt - learned) * 0.06;
  ys = ys.map((y, i) => y + (goal[i] - y) * 0.12);
  fitting = Math.abs(aimAt - learned) > 0.002 || ys.some((y, i) => Math.abs(goal[i] - y) > 0.1);
  if (!fitting) { learned = aimAt; ys = goal; }
  drawFit();
  if (fitting) requestAnimationFrame(fitStep);
};
const refit = () => { if (!fitting) { fitting = true; requestAnimationFrame(fitStep); } };
const scatter = () => {
  const side = Math.random() < 0.5 ? -1 : 1, tilt = 25 + Math.random() * 25, bend = 45 + Math.random() * 25, shift = Math.random() * 0.8 - 0.4;
  goal = xs.map((x) => Math.min(208, Math.max(12, 110 + side * (tilt * x + bend * Math.sin(2.6 * x + shift)) + (Math.random() - 0.5) * 44)));
  if (calm) { ys = goal; return drawFit(); }
  learned = 0;
  refit();
};
fitBox.addEventListener('click', scatter);
$('.again').addEventListener('click', scatter);
if (!calm) {
  fitBox.addEventListener('pointermove', (e) => {
    const r = fitBox.getBoundingClientRect();
    aimAt = Math.min(1, Math.max(0, ((e.clientX - r.left) / r.width - 0.08) / 0.7));
    refit();
  });
  for (const end of ['pointerleave', 'pointerup', 'pointercancel']) fitBox.addEventListener(end, (e) => { if (end === 'pointerleave' || e.pointerType !== 'mouse') { aimAt = 1; refit(); } });
}

// Fields: hover shows one, a click keeps it
const fields = $('.fields');
const fieldButtons = $$('.field', fields).map(toButton);
let kept = '';
const showField = (id) => {
  fields.classList.toggle('picked', !!id);
  for (const b of fieldButtons) b.classList.toggle('on', b.dataset.field === id);
  for (const p of $$('.named > p')) p.classList.toggle('on', p.dataset.field === id);
  for (const t of $$('.techs li')) t.classList.toggle('on', t.dataset.fields.split(' ').includes(id));
};
const keepField = (id) => {
  kept = id;
  for (const b of fieldButtons) b.setAttribute('aria-pressed', b.dataset.field === id);
  showField(id);
};
keepField('');
for (const b of fieldButtons) {
  b.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && showField(b.dataset.field));
  b.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && showField(kept));
  b.addEventListener('click', () => keepField(kept === b.dataset.field ? '' : b.dataset.field));
}

// Filter
const show = (el) => el.classList.remove('wait');
let filter = 'all';
const applyFilter = (id) => {
  filter = id;
  for (const b of $$('button', filters)) b.setAttribute('aria-pressed', b.dataset.filter === id);
  const on = $('[aria-pressed="true"]', filters);
  $('.slide', filters).dataset.cat = id;
  slideTo(filters, on);
  for (const g of $$('.group')) {
    g.hidden = id !== 'all' && g.dataset.cat !== id;
    $$('.rise', g).forEach(show);
  }
};
filters.addEventListener('click', (e) => {
  const id = e.target.closest('button')?.dataset.filter;
  if (!id || id === filter) return;
  if (calm || !document.startViewTransition) return applyFilter(id);
  root.classList.add('vt-filter');
  document.startViewTransition(() => applyFilter(id)).finished.finally(() => root.classList.remove('vt-filter'));
});
for (const c of $$('.cat')) c.addEventListener('click', () => applyFilter(c.dataset.cat));

// Project rows: <details> opens them, this keeps the address, the scroll position and the gallery buttons in step
const rows = $$('.row');
const language = $('.dock .lang');
const rowFor = (hash) => rows.find((r) => `#${r.id}` === hash);
const setHash = (hash) => {
  history.replaceState(null, '', hash || location.pathname + location.search);
  language.hash = hash;
};
const settle = (r) => setTimeout(() => {
  const { top } = r.getBoundingClientRect();
  if (r.open && (top < 0 || top > innerHeight * 0.7)) r.scrollIntoView({ behavior: jump });
}, calm ? 0 : 600);
// Closes the other rows at once, so that this one stays where it is on the screen
const closeOthers = (r) => {
  const { top } = r.getBoundingClientRect();
  const others = rows.filter((o) => o !== r && o.open);
  for (const o of others) { o.classList.add('still'); o.open = false; }
  scrollBy({ top: r.getBoundingClientRect().top - top, behavior: 'instant' });
  for (const o of others) o.classList.remove('still');
};
const reveal = (r) => {
  const group = r.closest('.group');
  if (group.hidden) applyFilter('all');
  $$('.rise', group).forEach(show);
  closeOthers(r);
  r.open = true;
  requestAnimationFrame(() => r.scrollIntoView({ behavior: jump }));
  settle(r);
};
for (const r of rows) {
  const gal = $('.gal', r);
  const [prev, next] = $$('.gal-nav button', r);
  const ends = () => {
    const at = Math.abs(gal.scrollLeft);
    prev.ariaDisabled = at < 8;
    next.ariaDisabled = at + gal.clientWidth > gal.scrollWidth - 8;
  };
  // On phones the gallery is as tall as the slide in view
  const slides = $$('.shot', gal);
  const middle = (el) => { const { left, width } = el.getBoundingClientRect(); return left + width / 2; };
  const fit = () => {
    const centre = middle(gal), off = slides.map((s) => Math.abs(middle(s) - centre));
    const tall = slides[off.indexOf(Math.min(...off))].offsetHeight;
    if (tall) gal.style.setProperty('--tall', `${tall}px`);
    gal.scrollTop = 0;
  };
  fit();
  const swiped = () => { gal.classList.add('swiped'); fit(); };
  let resting;
  gal.addEventListener('scroll', () => {
    ends();
    if ('onscrollend' in window) return;
    clearTimeout(resting);
    resting = setTimeout(swiped, 120);
  }, { passive: true });
  gal.addEventListener('scrollend', swiped);
  const sized = new ResizeObserver(() => { ends(); fit(); });
  for (const el of [gal, ...slides]) sized.observe(el);
  for (const b of [prev, next]) {
    b.addEventListener('click', () => {
      if (b.ariaDisabled !== 'true') gal.scrollBy({ left: b.dataset.dir * (rtl ? -1 : 1) * gal.clientWidth * 0.7, behavior: jump });
    });
  }
  const summary = $('summary', r);
  summary.addEventListener('click', () => { if (!r.open) closeOthers(r); });
  $('.shut', r).addEventListener('click', () => {
    r.open = false;
    summary.focus({ preventScroll: true });
    r.scrollIntoView({ behavior: 'instant' });
  });
  r.addEventListener('toggle', () => {
    const own = `#${r.id}`;
    if (r.open) return setHash(own);
    if (location.hash === own) setHash('');
    if (language.hash === own) language.hash = '';
  });
}
document.addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.button) return;
  const r = rowFor(e.target.closest('a[href^="#"]')?.hash);
  if (!r) return;
  e.preventDefault();
  reveal(r);
  $('summary', r).focus({ preventScroll: true });
});
const openFromHash = () => { const r = rowFor(location.hash); if (r) reveal(r); };
addEventListener('hashchange', openFromHash);
if (!root.dataset.place) document.fonts.ready.then(openFromHash);

// A tapped screenshot opens large
const viewer = $('.viewer'), big = new Image();
$('.stage', viewer).append(big);
let shots, at, opener;
const view = (i) => {
  at = (i + shots.length) % shots.length;
  const img = $('img', shots[at]);
  big.width = img.getAttribute('width');
  big.height = img.getAttribute('height');
  big.removeAttribute('src'); // or the last picture stays up until this one has loaded
  big.src = shots[at].href;
  $('p', viewer).textContent = big.alt = img.alt;
};
document.addEventListener('click', (e) => {
  const link = e.target.closest('a.frame');
  if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
  e.preventDefault();
  opener = link;
  shots = $$('a.frame', link.closest('.gal'));
  view(shots.indexOf(link));
  viewer.showModal();
});
viewer.addEventListener('click', (e) => {
  const button = e.target.closest('button');
  if (button?.dataset.dir) view(at + +button.dataset.dir);
  else if (button || e.target.matches('.viewer, .stage')) viewer.close();
});
viewer.addEventListener('keydown', (e) => {
  const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
  if (step) view(at + (rtl ? -step : step));
});
viewer.addEventListener('close', () => {
  const last = shots[at], gal = last.closest('.gal');
  if (last !== opener) {
    const a = last.getBoundingClientRect(), b = gal.getBoundingClientRect();
    gal.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, behavior: 'instant' });
  }
  last.focus({ preventScroll: true });
});

// The message writes itself from the choices
const sentence = $('.sentence'), bubble = $('.bubble'), byWhatsapp = $('#by-whatsapp'), byMail = $('#by-mail');
const whatsapp = byWhatsapp.href, mailto = byMail.href;
const compose = (changed) => {
  for (const input of $$('input:checked', sentence)) {
    const part = $(`.p-${input.name}`, bubble);
    part.textContent = input.dataset.say;
    if (input === changed && !calm) part.animate([{ offset: 0, opacity: 0.3, backgroundSize: `0% ${getComputedStyle(part).backgroundSize.split(' ')[1]}` }], { duration: 700, easing: 'cubic-bezier(.22,.8,.26,1)' });
  }
  const text = encodeURIComponent(bubble.textContent);
  byWhatsapp.href = `${whatsapp}?text=${text}`;
  byMail.href = `${mailto}?subject=${encodeURIComponent(byMail.dataset.subject)}&body=${text}`;
};
sentence.addEventListener('change', (e) => compose(e.target));
compose();

// Copy the address
const copy = $('#copy'), copyText = $('span', copy);
const copyLabel = copyText.textContent;
let copied;
copy.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText($('#mail').textContent); } catch { return getSelection().selectAllChildren($('#mail')); }
  copyText.textContent = copy.dataset.done;
  clearTimeout(copied);
  copied = setTimeout(() => { copyText.textContent = copyLabel; }, 2000);
});

// Things that follow the pointer
if (mouse && !calm) {
  for (const t of $$('.tile')) {
    t.addEventListener('pointermove', (e) => {
      const r = t.getBoundingClientRect();
      t.style.setProperty('--ry', `${(((e.clientX - r.left) / r.width - 0.5) * 5).toFixed(2)}deg`);
      t.style.setProperty('--rx', `${((0.5 - (e.clientY - r.top) / r.height) * 5).toFixed(2)}deg`);
    });
    t.addEventListener('pointerleave', () => { t.style.removeProperty('--rx'); t.style.removeProperty('--ry'); });
  }
  for (const b of $$('.magnet')) {
    b.addEventListener('pointermove', (e) => {
      const r = b.getBoundingClientRect();
      b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.12}px ${(e.clientY - r.top - r.height / 2) * 0.2}px`;
    });
    b.addEventListener('pointerleave', () => { b.style.translate = ''; });
  }

  const orbs = $$('.orb').map((el, i) => ({ el, k: [46, -34, 40, -30][i] }));
  let mx = 0, my = 0, ox = 0, oy = 0;
  addEventListener('pointermove', (e) => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });
  const frame = () => {
    ox += (mx - ox) * 0.045;
    oy += (my - oy) * 0.045;
    for (const { el, k } of orbs) el.style.transform = `translate3d(${(ox * (60 + Math.abs(k))).toFixed(1)}px,${(oy * (50 + k)).toFixed(1)}px,0)`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

// Changing the language keeps the place: the last block that starts above the top of the screen, how far into it the screen is,
// the open row and the filter; at the end of the page it stays at the end. The other page has the same blocks at other heights; layout.mjs hides it until it is in place
const blocks = () => $$('section[id], .tile, .group, .row, footer, .row[open] :is(.story, .gal, .feats li, .side)')
  .filter((el) => el.getClientRects().length)
  .map((el) => {
    const owner = el.closest('[id]');
    return { el, key: el === owner ? el.id : `${owner.id} ${$$('.story, .gal, .feats li, .side', owner).indexOf(el)}` };
  });
for (const a of $$('a[hreflang]')) a.addEventListener('click', (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey) return;
  let best;
  for (const { el, key } of blocks()) {
    const { top, height } = el.getBoundingClientRect();
    if (top <= 1 && (!best || top >= best.top)) best = { key, top, part: Math.min(1, -top / height), past: Math.max(0, -top - height) };
  }
  try { sessionStorage.setItem('spot', JSON.stringify({ ...best, end: scrollY + innerHeight > root.scrollHeight - 2, row: $('.row[open]')?.id, filter })); } catch {}
});
// data-spot hides the page and goes after 2 s; data-place stays for a script that comes later, unless the reader has scrolled by then
if (root.dataset.place && (root.dataset.spot || scrollY < 2)) {
  const spot = JSON.parse(root.dataset.place);
  const row = rowFor(`#${spot.row}`);
  if (spot.filter !== 'all') applyFilter(spot.filter);
  if (row) { row.classList.add('still'); row.open = true; }
  const place = () => {
    if (spot.end) return scrollTo({ top: root.scrollHeight, behavior: 'instant' });
    const el = blocks().find((b) => b.key === spot.key)?.el;
    if (!el) return row && reveal(row);
    const { top, height } = el.getBoundingClientRect();
    scrollBy({ top: top + spot.part * height + spot.past, behavior: 'instant' });
  };
  place();
  const placed = scrollY;
  const fonts = document.fonts.ready.then(() => { if (Math.abs(scrollY - placed) < 2) place(); });
  Promise.race([fonts, new Promise((r) => setTimeout(r, 600))]).then(() => {
    delete root.dataset.spot;
    delete root.dataset.place;
    row?.classList.remove('still');
  });
}

// Entrances: only what is still below the fold waits
if (!calm) {
  const seen = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting) continue;
      show(target);
      target.classList.add('in');
      seen.unobserve(target);
    }
  }, { rootMargin: '0px 0px -8% 0px' });
  for (const el of $$('.rise')) {
    if (el.getBoundingClientRect().top < innerHeight) continue;
    el.classList.add('wait');
    seen.observe(el);
  }
}
