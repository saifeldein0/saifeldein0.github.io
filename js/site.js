import { lineAt, linePath } from './fit.js';
import { regreet, stretch } from './greeting.js';
import { fly, land, prepare } from './letters.js';
import { plane } from './plane.js';
import { visit } from './visit.js';
import { withName, yours } from './yours.js';
import { minutesInCairo, timesFor } from './zones.js';

const root = document.documentElement;
root.classList.add('js');
const $ = (s, e = document) => e.querySelector(s);
const $$ = (s, e = document) => [...e.querySelectorAll(s)];
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(pointer: fine)').matches;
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

// Cairo clock: the arc runs from midnight to midnight. The sun can be dragged to another time, and goes back by itself
const cairo = (locale, options) => new Intl.DateTimeFormat(locale, { timeZone: 'Africa/Cairo', ...options });
const time = cairo('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const day = cairo(rtl ? 'ar-EG-u-nu-latn' : 'en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const tick = () => {
  const now = new Date();
  const [h, m, s] = time.format(now).split(':');
  $('#time').textContent = `${h}:${m}`;
  $('#sec').textContent = s;
  $('#date').textContent = day.format(now);
  if (chosen === null && !gliding && !showing && sun.minutes !== h * 60 + +m) { moveSun(h * 60 + +m); saySun(); }
};
const cairoTile = $('#cairo'), arc = $('.arc'), handle = $('.handle'), readings = $$('.readings p'), toNow = $('.invite button');
const sun = {};
let chosen = null, gliding = false, showing = 0, returning, grab;
const moveSun = (minutes) => {
  const a = (Math.PI * minutes) / 1440;
  sun.minutes = minutes;
  sun.x = 214 - 200 * Math.cos(a);
  sun.y = 146 - 134 * Math.sin(a);
  const at = `${sun.x.toFixed(1)} ${sun.y.toFixed(1)}`;
  $('#now').setAttribute('transform', `translate(${at})`);
  $('.gone').setAttribute('d', `M14 146A200 134 0 0 1 ${at}`);
  handle.style.left = `${(sun.x / 4.28).toFixed(2)}cqi`;
  handle.style.bottom = `${((184 - sun.y) / 4.28).toFixed(2)}cqi`;
};
const saySun = (minutes = sun.minutes) => {
  const { incairo, foryou, you, tomorrow, yesterday, same } = handle.dataset;
  const { cairo: there, yours, days } = timesFor(new Date(), minutes);
  const alike = there === yours && !days, comma = rtl ? '، ' : ', ';
  const otherDay = days && (days > 0 ? tomorrow : yesterday);
  if (!showing) {
    handle.setAttribute('aria-valuenow', minutes);
    handle.setAttribute('aria-valuetext', `${there} ${incairo}${comma}${alike ? same : `${yours} ${otherDay ? `${otherDay} ` : ''}${foryou}`}`);
    if (chosen === null) return;
  }
  readings[0].hidden = alike;
  $('b', readings[0]).textContent = there;
  $('b', readings[1]).textContent = yours;
  $('span', readings[1]).textContent = alike ? same : you + (otherDay ? comma + otherDay : '');
};
const backToNow = () => {
  clearTimeout(returning);
  if (chosen === null) return;
  if (document.activeElement === toNow) handle.focus({ preventScroll: true });
  chosen = null;
  cairoTile.classList.remove('chosen');
  const from = sun.minutes;
  let start;
  const step = (t) => {
    if (chosen !== null) return gliding = false;
    start ??= t;
    const left = calm ? 0 : (1 - Math.min(1, (t - start) / 600)) ** 3, to = minutesInCairo(new Date());
    gliding = left > 0;
    moveSun(gliding ? to + (from - to) * left : to);
    if (gliding) return requestAnimationFrame(step);
    saySun();
  };
  gliding = true;
  requestAnimationFrame(step);
};
// Six seconds after the sun is let go, and not while the keyboard is on it
const returnLater = () => {
  clearTimeout(returning);
  if (chosen !== null && !grab && !handle.matches(':focus-visible')) returning = setTimeout(backToNow, 6000);
};
const choose = (minutes) => {
  chosen = Math.min(1425, Math.max(0, Math.round(minutes / 15) * 15));
  cairoTile.classList.add('chosen');
  moveSun(chosen);
  saySun();
  returnLater();
};
tick();
setInterval(tick, 1000);
// The first time the tile is in view, the sun goes two hours along and back to show that it can be dragged. The slider keeps saying the live time
const inView = new IntersectionObserver((entries) => {
  clearTimeout(starting);
  if (entries.at(-1).isIntersecting) starting = setTimeout(demonstrate, 600);
}, { threshold: 0.9, rootMargin: '0px 0px -8% 0px' });
let starting;
const endDemo = () => {
  inView.disconnect();
  clearTimeout(starting);
  if (!showing) return;
  cancelAnimationFrame(showing);
  showing = 0;
  cairoTile.classList.remove('showing');
  moveSun(minutesInCairo(new Date()));
  saySun();
};
const demonstrate = () => {
  if (root.dataset.place) return starting = setTimeout(demonstrate, 600); // the letters are still landing
  inView.disconnect();
  if (handle.matches(':hover')) return;
  const from = sun.minutes, way = from > 1305 ? -120 : 120;
  let start;
  const step = (t) => {
    start ??= t;
    const part = (t - start) / 1500;
    if (part >= 1) return endDemo();
    moveSun(from + (way * (1 - Math.cos(2 * Math.PI * part))) / 2);
    saySun(Math.round(sun.minutes / 15) * 15);
    showing = requestAnimationFrame(step);
  };
  cairoTile.classList.add('showing');
  showing = requestAnimationFrame(step);
};
if (!calm) inView.observe($('.dial'));
handle.addEventListener('pointerdown', (e) => {
  if (e.button) return;
  handle.setPointerCapture(e.pointerId);
  const caught = showing && sun.minutes; // on its way: it stays under the finger
  endDemo();
  if (caught) choose(caught);
  const { left, top, width } = arc.getBoundingClientRect(), k = 428 / width;
  grab = { x: sun.x - (e.clientX - left) * k, y: sun.y - (e.clientY - top) * k, from: [e.clientX, e.clientY] };
  clearTimeout(returning);
});
handle.addEventListener('pointermove', (e) => {
  if (!grab) return;
  e.stopPropagation(); // the tile does not tilt while the sun is held
  if (grab.from && Math.hypot(e.clientX - grab.from[0], e.clientY - grab.from[1]) < 4) return;
  grab.from = null;
  const { left, top, width } = arc.getBoundingClientRect(), k = 428 / width;
  const x = 214 - (e.clientX - left) * k - grab.x, y = 146 - (e.clientY - top) * k - grab.y;
  choose(y > 0 ? (Math.atan2(y / 134, x / 200) / Math.PI) * 1440 : x > 0 ? 0 : 1440);
});
handle.addEventListener('lostpointercapture', () => {
  grab = null;
  returnLater();
});
cairoTile.addEventListener('focusin', endDemo);
cairoTile.addEventListener('pointerdown', () => { if (showing) endDemo(); }); // before that it may only be a swipe down the page
for (const type of ['focus', 'blur']) handle.addEventListener(type, returnLater);
handle.addEventListener('keydown', (e) => {
  const step = { ArrowRight: 30, ArrowUp: 30, ArrowLeft: -30, ArrowDown: -30, Home: -1440, End: 1440 }[e.key]; // the arc runs left to right in both languages
  if (!step || e.ctrlKey || e.metaKey || e.altKey) return;
  e.preventDefault();
  choose(sun.minutes + step);
});
toNow.addEventListener('click', backToNow);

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
  for (const t of $$('.techs li')) t.classList.toggle('on', !!id && t.dataset.fields.split(' ').includes(id));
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
// On phones the gallery is as tall as the slide in view
const middle = (el) => { const { left, width } = el.getBoundingClientRect(); return left + width / 2; };
const fit = (gal) => {
  const slides = $$('.shot', gal), centre = middle(gal), off = slides.map((s) => Math.abs(middle(s) - centre));
  const tall = slides[off.indexOf(Math.min(...off))].offsetHeight;
  if (tall) gal.style.setProperty('--tall', `${tall}px`);
  gal.scrollTop = 0;
};
for (const r of rows) {
  const gal = $('.gal', r), slides = $$('.shot', gal);
  const [prev, next] = $$('.gal-nav button', r);
  const ends = () => {
    const at = Math.abs(gal.scrollLeft);
    const spent = [at < 8, at + gal.clientWidth > gal.scrollWidth - 8];
    [prev, next].forEach((b, i) => {
      if (spent[i] && b === document.activeElement) gal.focus({ preventScroll: true });
      b.disabled = spent[i];
    });
  };
  // The arrows are centred on the pictures, without their captions
  const centre = () => {
    const tallest = slides.map((s) => s.firstElementChild).reduce((a, b) => (b.offsetHeight > a.offsetHeight ? b : a));
    gal.parentElement.style.setProperty('--mid', `${tallest.offsetTop + tallest.offsetHeight / 2}px`);
  };
  const swiped = () => { gal.classList.add('swiped'); fit(gal); };
  let resting;
  gal.addEventListener('scroll', () => {
    ends();
    if ('onscrollend' in window) return;
    clearTimeout(resting);
    resting = setTimeout(swiped, 120);
  }, { passive: true });
  gal.addEventListener('scrollend', swiped);
  // Not measured while the row is closed, which would lay it out: the observer first calls when it opens, before that frame is painted
  const sized = new ResizeObserver(() => { ends(); centre(); fit(gal); });
  for (const el of [gal, ...slides]) sized.observe(el);
  for (const b of [prev, next]) {
    b.addEventListener('click', () => {
      gal.scrollBy({ left: b.dataset.dir * (rtl ? -1 : 1) * gal.clientWidth * 0.7, behavior: jump });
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

// The message writes itself from the choices, until the visitor changes its words
const sentence = $('.sentence'), bubble = $('.bubble'), again = $('.edit button'), byWhatsapp = $('#by-whatsapp'), byMail = $('#by-mail');
const whatsapp = byWhatsapp.href, mailto = byMail.href;
const template = [...bubble.childNodes].map((n) => n.cloneNode(true));
const isPart = (n) => n.matches?.('[class^="p-"]');
const around = (nodes = [...bubble.childNodes]) => nodes.map((n) => (isPart(n) ? `{${n.className}}` : n.outerHTML ?? n.data)).join('');
const written = {}, LIMIT = 1000, size = (text) => [...text].length;
const { before, after } = $('.yours input').dataset;
let letters = 0, called = '', untouched; // letters: added to the greeting; called: the name of the visitor's project
const fresh = () => {
  const nodes = template.map((n) => n.cloneNode(true));
  nodes[0].data = regreet(nodes[0].data, root.lang, letters);
  nodes.at(-1).data = withName(nodes.at(-1).data, [before, after], called);
  return nodes;
};
const address = () => {
  const text = [...bubble.innerText.trim()].slice(0, LIMIT).join(''); // longer only while an input method is composing
  byWhatsapp.href = whatsapp + (text && `?text=${encodeURIComponent(text)}`);
  byMail.href = `${mailto}?subject=${encodeURIComponent(byMail.dataset.subject)}${text && `&body=${encodeURIComponent(text.replaceAll('\n', '\r\n'))}`}`;
  // Nothing to start again from when the message is what the choices write
  if (around() === untouched && $$('input:checked', sentence).every((input) => $(`.p-${input.name}`, bubble).textContent === input.dataset.say)) again.hidden = true;
};
const write = (input) => {
  const part = $(`.p-${input.name}`, bubble);
  part.textContent = written[input.name] = input.dataset.say;
  return part;
};
const rebuild = () => {
  bubble.replaceChildren(...fresh());
  untouched = around();
  $$('input:checked', sentence).forEach(write);
  again.hidden = true;
  bubble.classList.remove('typed');
  address();
};
rebuild();
const pulse = () => bubble.animate(calm ? { opacity: [1, 0.6, 1] } : { scale: [1, 1.02, 1] }, { duration: 450, easing: 'ease-in-out' });
const greet = (n) => {
  bubble.normalize();
  const start = bubble.firstChild?.nodeType === Node.TEXT_NODE ? bubble.firstChild.data : '';
  const room = LIMIT - size(bubble.innerText.trim()) + size(start);
  let fits = n;
  while (fits >= 0 && size(regreet(start, root.lang, fits)) > room) fits--;
  if (fits < 0) return false;
  if (start) bubble.firstChild.data = regreet(start, root.lang, fits);
  else bubble.prepend(regreet('', root.lang, fits));
  letters = n;
  untouched = around(fresh());
  address();
  pulse();
  return true;
};
const showLetters = stretch($('.stretch'), root.lang, greet, calm);
const nameIt = (name) => {
  if (name === called) return;
  const own = around() !== untouched, next = (called = name, fresh());
  untouched = around(next);
  bubble.normalize();
  const ending = bubble.lastChild, { data } = next.at(-1);
  if (own || size(bubble.innerText.trim()) - size(ending.data) + size(data) > LIMIT) return again.hidden = false;
  ending.data = data;
  address();
};
// Brings the message to the middle of the screen, and says when it is there
const scrollToMessage = () => new Promise((resolve) => {
  const from = scrollY, listening = new AbortController(), { signal } = listening;
  const done = () => { listening.abort(); resolve(); };
  let resting;
  bubble.scrollIntoView({ block: 'center', behavior: jump });
  if (calm) return done();
  if ('onscrollend' in window) addEventListener('scrollend', () => { if (scrollY !== from) done(); }, { signal }); // not the end of an earlier scroll
  else addEventListener('scroll', () => { clearTimeout(resting); resting = setTimeout(done, 120); }, { signal });
  setTimeout(() => { if (scrollY === from) done(); }, 200); // it was there already
  setTimeout(done, 2000);
});
const arrive = (caret) => {
  pulse();
  if (!caret) return;
  bubble.focus({ preventScroll: true });
  const at = getSelection();
  at.selectAllChildren(bubble);
  at.collapseToEnd();
};
const ownRow = yours($('.yours'), { fine, start: (name, caret) => { nameIt(name); scrollToMessage().then(() => arrive(caret)); } });
let picked;
sentence.addEventListener('change', (e) => {
  picked = e.target;
  const own = (input) => $(`.p-${input.name}`, bubble).textContent !== written[input.name];
  if (around() !== untouched || own(picked)) return again.hidden = false;
  for (const input of $$('input:checked', sentence)) if (!own(input)) write(input);
  again.hidden = true;
  const part = $(`.p-${picked.name}`, bubble);
  if (!calm) part.animate([{ offset: 0, opacity: 0.3, backgroundSize: `0% ${getComputedStyle(part).backgroundSize.split(' ')[1]}` }], { duration: 700, easing: 'cubic-bezier(.22,.8,.26,1)' });
  address();
});
plane($('.stay'), { calm, fine, rtl, target: bubble, scroll: scrollToMessage, arrive }); // first, so that its hint is right when the line appears
visit($('.stay'), calm);
again.addEventListener('click', () => { rebuild(); (picked ?? $('input:checked', sentence)).focus({ preventScroll: true }); });
let commanding = false;
const command = (name, value) => { commanding = true; document.execCommand(name, false, value); commanding = false; };
// As maxlength does: what does not fit is taken off the end of what was just typed or pasted
const keepToLimit = () => {
  const over = [...bubble.innerText.trim()].length - LIMIT, caret = getSelection();
  if (over <= 0) return;
  caret.collapseToEnd();
  for (let i = 0; i < over; i++) caret.modify('extend', 'backward', 'character');
  command('delete');
};
bubble.addEventListener('input', (e) => {
  if (!commanding && !e.isComposing) keepToLimit();
  bubble.classList.add('typed');
  address();
});
bubble.addEventListener('compositionend', keepToLimit);
let plain = true;
// Older browsers only have rich editing: keep it to plain text
try { bubble.contentEditable = 'plaintext-only'; } catch { plain = false; bubble.contentEditable = 'true'; }
bubble.addEventListener('beforeinput', (e) => {
  if (/^insertFrom(Paste|Drop|Yank)/.test(e.inputType)) {
    const all = [...(e.dataTransfer?.getData('text/plain') || e.data || '').replaceAll('\r\n', '\n')], at = getSelection(), [range] = e.getTargetRanges();
    if (plain && all.length <= LIMIT - [...bubble.innerText].length) return;
    // Cut before it goes in: taking a long paste back out letter by letter would freeze the page
    e.preventDefault();
    if (range) at.setBaseAndExtent(range.startContainer, range.startOffset, range.endContainer, range.endOffset);
    const text = all.slice(0, Math.max(0, LIMIT - [...bubble.innerText.trim()].length + [...at.toString()].length)).join('');
    if (plain) command('insertText', text);
    else text.split('\n').forEach((line, i) => {
      if (i) command('insertLineBreak');
      if (line) command('insertText', line);
    });
    keepToLimit();
  } else if (!plain && /^format|^insert(Paragraph|.*List|HorizontalRule|Link)/.test(e.inputType)) {
    e.preventDefault();
    if (e.inputType === 'insertParagraph') { command('insertLineBreak'); keepToLimit(); }
  }
});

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
// the open row, the filter, the choices and the message; at the end of the page it stays at the end. The other page has the same blocks at other heights;
// layout.mjs hides it until it is in place, and its letters float into place after the old ones lifted off
const blocks = () => $$('section[id], .tile, .group, .row, footer, .row[open] :is(.story, .gal, .feats li, .side)')
  .filter((el) => el.getClientRects().length)
  .map((el) => {
    const owner = el.closest('[id]');
    return { el, key: el === owner ? el.id : `${owner.id} ${$$('.story, .gal, .feats li, .side', owner).indexOf(el)}` };
  });
let leaving = false, waiting;
const restore = () => {
  clearTimeout(waiting);
  leaving = held = false;
  try { sessionStorage.removeItem('spot'); } catch {}
  land();
};
addEventListener('pageshow', (e) => { if (e.persisted) restore(); });
if (!calm) for (const a of $$('a[hreflang]')) a.addEventListener('pointerdown', prepare);
for (const a of $$('a[hreflang]')) a.addEventListener('click', async (e) => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || leaving) return;
  let best;
  for (const { el, key } of blocks()) {
    const { top, height } = el.getBoundingClientRect();
    if (top <= 1 && (!best || top >= best.top)) best = { key, top, part: Math.min(1, -top / height), past: Math.max(0, -top - height) };
  }
  const say = $$('input:checked', sentence);
  const rewritten = around() !== untouched || say.some((input) => $(`.p-${input.name}`, bubble).textContent !== written[input.name]);
  try { sessionStorage.setItem('spot', JSON.stringify({ ...best, end: scrollY + innerHeight > root.scrollHeight - 2, row: $('.row[open]')?.id, filter, letters, called, named: ownRow.typed(), say: $$('input:checked').map((input) => input.value), words: rewritten ? bubble.innerText.trim() : null })); } catch {}
  if (calm) return waiting = setTimeout(restore, 4000);
  e.preventDefault();
  leaving = held = true;
  clearTimeout(back);
  const after = (ms) => new Promise((r) => setTimeout(r, ms));
  const loaded = fetch(a.href).catch(() => {});
  fly(true).catch(() => {});
  await Promise.all([after(420), Promise.race([loaded, after(600)])]); // the last letters still fade while the other page comes
  location.assign(a.href);
  waiting = setTimeout(restore, 4000); // still here: the other page did not come
});
// data-spot hides the page and goes after 2 s; data-place stays for a script that comes later, unless the reader has scrolled by then
const spot = root.dataset.place && JSON.parse(root.dataset.place);
if (spot?.say) {
  for (const input of $$('input')) input.checked = spot.say.includes(input.value);
  ({ letters = 0, called = '' } = spot); // a page from before these were there may still be open
  ownRow.set(spot.named ?? '');
  showLetters(letters);
  rebuild();
  if (spot.words !== null) {
    bubble.textContent = spot.words;
    bubble.classList.add('typed');
    again.hidden = false;
    address();
  }
}
if (spot && !root.dataset.spot && scrollY >= 2) delete root.dataset.place;
else if (spot) {
  const row = rowFor(`#${spot.row}`);
  if (spot.filter !== 'all') applyFilter(spot.filter);
  if (row) { row.classList.add('still'); row.open = true; fit($('.gal', row)); }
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
    const unseen = root.dataset.spot;
    delete root.dataset.spot;
    row?.classList.remove('still');
    const settled = () => { land(); delete root.dataset.place; };
    if (calm || !unseen || document.hidden) return settled();
    for (const a of document.getAnimations()) if (a.animationName === 'rise' || a.transitionProperty) a.finish();
    for (const type of ['wheel', 'touchmove', 'keydown']) addEventListener(type, land, { once: true, passive: true });
    fly(false).catch(() => {}).then(settled);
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
