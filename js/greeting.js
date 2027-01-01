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

// use(letters) puts the greeting in the message and says whether it went in
export function stretch(line, locale, use) {
  const button = line.querySelector('button'), hint = hints(line.querySelector('.hints'));
  let shown = 0, pressed = false, holding = false, timer, released = -Infinity;
  const fits = (n) => { button.textContent = greeting(locale, n); return line.scrollWidth <= line.clientWidth; };
  const largest = (n) => { while (!fits(n) && n) n--; return n; };
  const show = (n) => { shown = n; largest(n); };
  const grow = () => {
    const next = shown < MOST ? largest(shown + 1) : shown;
    if (next > shown) return shown = next;
    clearInterval(timer);
    hint(1);
  };
  const press = () => {
    if (pressed) return;
    pressed = true;
    button.classList.add('held');
    hint.quiet();
    timer = setTimeout(() => {
      holding = true;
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
  line.hidden = false;
  return show;
}
