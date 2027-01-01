import { hints } from './hints.js';

// A greeting grows by its last letter in English and by the joining stroke in Arabic
export const MOST = 24;
const WORDS = {
  en: [/^(\s*)Hi+(?![\p{L}\p{M}\p{N}])/iu, (n) => `Hi${'i'.repeat(n)}`],
  ar: [/^(\s*)[أا]هـ*ل(?:ًا|اً|ا)(?![\p{L}\p{M}\p{N}])/u, (n) => `أه${'ـ'.repeat(n)}لًا`],
};
export const greeting = (locale, letters) => WORDS[locale][1](Math.min(MOST, Math.max(0, letters)));
// The greeting a text starts with grows in its own language; a text without one gets the page's in front
export const regreet = (text, locale, letters) => {
  for (const [own, [found]] of Object.entries(WORDS)) if (found.test(text)) return text.replace(found, (_, space) => space + greeting(own, letters));
  return `${greeting(locale, letters)} ${text}`;
};

const HOLD = 250, EVERY = 80, SHORT = 3;
// For this tab, in both languages: '' at first, 'shown' once the button has stretched by itself, 'used' once the visitor has
const past = () => { try { return sessionStorage.getItem('hi') ?? ''; } catch { return ''; } };
const keep = (what) => { try { sessionStorage.setItem('hi', what); } catch {} };

// use(letters) puts the greeting in the message and says whether it went in
export function stretch(line, locale, use, calm) {
  const button = line.querySelector('button'), says = line.querySelector('.hints'), hint = hints(says);
  let shown = 0, pressed = false, holding = false, timer, released = -Infinity, soon, showing;
  const fits = (n) => { button.textContent = greeting(locale, n); return line.scrollWidth <= line.clientWidth; };
  const largest = (n) => { while (!fits(n) && n) n--; return n; };
  const show = (n) => { shown = n; largest(n); };
  const grow = () => {
    const next = shown < MOST ? largest(shown + 1) : shown;
    if (next > shown) return shown = next;
    clearInterval(timer);
    hint(1);
  };
  // The hint drifts until the button is used for the first time
  const used = () => {
    if (line.classList.contains('used')) return;
    const { translate } = getComputedStyle(says);
    line.classList.add('used');
    keep('used');
    if (!calm) says.animate({ translate: [translate, '0px'] }, { duration: 250, easing: 'ease-out' });
  };
  const press = () => {
    if (pressed) return;
    pressed = true;
    endDemo();
    button.classList.add('held');
    hint.quiet();
    timer = setTimeout(() => {
      holding = true;
      used();
      shown = 0;
      hint(0);
      grow();
      timer = setInterval(grow, EVERY);
    }, HOLD);
  };
  const release = (e, cancelled) => {
    if (!pressed) return;
    clearTimeout(timer);
    button.classList.remove('held');
    const short = !holding;
    pressed = holding = false;
    released = e.timeStamp;
    if (short && cancelled) return; // a swipe down the page that began on the button
    used();
    if (short) {
      const next = largest(Math.min(MOST, shown + SHORT));
      show(next > shown ? next : 0);
    }
    hint(use(shown) ? 2 : 0);
  };
  button.addEventListener('pointerdown', (e) => {
    if (e.button) return;
    button.setPointerCapture(e.pointerId);
    press();
  });
  button.addEventListener('pointerup', (e) => release(e));
  button.addEventListener('pointercancel', (e) => release(e, true));
  button.addEventListener('blur', (e) => release(e, true));
  button.addEventListener('contextmenu', (e) => e.preventDefault());
  const isPress = (e) => (e.key === ' ' || e.key === 'Enter') && !e.ctrlKey && !e.metaKey && !e.altKey;
  button.addEventListener('keydown', (e) => { if (isPress(e)) { e.preventDefault(); press(); } });
  button.addEventListener('keyup', (e) => { if (isPress(e)) { e.preventDefault(); release(e); } });
  // A screen reader may click without a press before it
  button.addEventListener('click', (e) => { if (e.timeStamp - released > 700) { press(); release(e); } });
  addEventListener('resize', () => show(shown));
  // Once, the first time it is in view, the button stretches by itself and comes back; the message is not touched
  const seen = new IntersectionObserver((entries) => {
    clearTimeout(soon);
    if (entries.at(-1).isIntersecting) soon = setTimeout(demonstrate, 600);
  }, { threshold: 1, rootMargin: '0px 0px -10% 0px' });
  const endDemo = () => {
    seen.disconnect();
    clearTimeout(soon);
    if (!showing) return;
    cancelAnimationFrame(showing);
    showing = 0;
    show(shown);
  };
  const demonstrate = () => {
    if (document.documentElement.dataset.place) return soon = setTimeout(demonstrate, 600); // the letters are still landing
    seen.disconnect();
    keep('shown');
    let start;
    const step = (now) => {
      start ??= now;
      const part = (now - start) / 1600;
      if (part >= 1) return endDemo();
      largest(Math.round(5 * (1 - Math.cos(2 * Math.PI * part))));
      showing = requestAnimationFrame(step);
    };
    showing = requestAnimationFrame(step);
  };
  line.classList.toggle('used', past() === 'used');
  line.hidden = false;
  if (!calm && !past()) seen.observe(line);
  return show;
}
