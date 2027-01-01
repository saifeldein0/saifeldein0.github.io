// The letters on the screen lift off, or float down into place, as one wave in reading order. Copies fly over the real text,
// which keeps its place and is only made transparent (data-flown), so nothing in the page is split or moved
const root = document.documentElement;
const STILL = 'script, style, svg, .sr, .bubble, .viewer, .row:not([open]) > .open, .group[hidden], #name:not(.on) > .alt, #name.on > :not(.alt), .flip:not(.on) .f2, .flip.on .f1';
let layer;
let fades = [];

// ms: how much later the foot of the screen starts, how much later the end of a text starts, how long one letter takes
const UP = [50, 110, 340], DOWN = [220, 360, 920];

export const land = () => {
  layer?.remove();
  layer = null;
  for (const fade of fades.splice(0)) fade.cancel();
  for (const el of document.querySelectorAll('[data-flown]')) delete el.dataset.flown;
};

const range = document.createRange();
const boxOf = (node, start, end) => {
  range.setStart(node, start);
  range.setEnd(node, end);
  return range.getBoundingClientRect();
};
const onScreen = (b, { left, right } = { left: 0, right: innerWidth }) => b.width && b.right > left && b.left < right && b.bottom > 0 && b.top < innerHeight;

function textsOnScreen() {
  const texts = [];
  const { FILTER_ACCEPT: yes, FILTER_REJECT: no, FILTER_SKIP: inside } = NodeFilter;
  // Whole blocks are left out first: measuring inside a closed row would make the browser lay it out
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, (n) => {
    if (n.nodeType === Node.TEXT_NODE) return n.data.trim() ? yes : no;
    if (n.matches(STILL)) return no;
    return n.matches('section, .tile, .row, footer') && !onScreen(n.getBoundingClientRect()) ? no : inside;
  });
  for (let node; (node = walk.nextNode());) {
    const el = node.parentElement;
    if (!onScreen(boxOf(node, 0, node.length)) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    texts.push({ node, el, style: getComputedStyle(el), frame: el.closest('.gal')?.getBoundingClientRect() });
  }
  return texts;
}

// An Arabic letter keeps its joined shape on its own: a zero-width joiner stands in for each neighbour it was joined to
const JOINER = '\u200d';
const joinsBack = (g) => /^(?!ء)\p{L}/u.test(g) && /^\p{Script=Arabic}/u.test(g);
const joinsOn = (g) => joinsBack(g) && !/^[آأؤإاٱةدذرزو]|^.\p{M}*[آأإاٱرزن]/u.test(g);
// Pairs the font draws as one shape: لا always, and سر or ـين in Alexandria
const isPair = (a, b, joined) => (/^ل\p{M}*$/u.test(a) && /^[آأإاٱ]/.test(b)) || (/^[سشصض]\p{M}*$/u.test(a) && /^[رز]/.test(b)) || (joined && /^[بتثنيئ]\p{M}*$/u.test(a) && /^ن/.test(b));
const lettersIn = (text) => {
  const letters = [];
  for (const { segment, index } of new Intl.Segmenter('ar', { granularity: 'grapheme' }).segment(text)) {
    const last = letters.at(-1);
    if (last && isPair(last.text, segment, joinsOn(letters.at(-2)?.text ?? ''))) last.text += segment;
    else letters.push({ text: segment, index });
  }
  return letters.map(({ text: own, index }, i) => ({
    index,
    length: own.length,
    text: (joinsOn(letters[i - 1]?.text ?? '') && joinsBack(own) ? JOINER : '') + own + (joinsOn(own) && joinsBack(letters[i + 1]?.text ?? '') ? JOINER : ''),
  }));
};
const wordsIn = (text) => [...text.matchAll(/\S+/g)].map(({ 0: word, index }) => ({ text: word, index, length: word.length }));
const linesIn = (text, node) => {
  const lines = [];
  for (const word of wordsIn(text)) {
    const { top, height } = boxOf(node, word.index, word.index + word.length);
    const line = lines.at(-1);
    if (line && Math.abs(top - line.top) < height / 2) line.length = word.index + word.length - line.index;
    else lines.push({ index: word.index, length: word.length, top });
  }
  return lines.map(({ index, length }) => ({ index, length, text: text.slice(index, index + length).replace(/\s+/g, ' ') }));
};

// Neighbours move almost alike, so a word stays a word in the air: n runs along the text and the sines give each letter its own lean
const deg = (n) => `${n.toFixed(1)}deg`;
const path = (n, far, lean) => {
  const bend = Math.sin(n * 0.9) * lean, spin = Math.sin(n * 1.7 + 1) * lean;
  const off = far * (0.88 + 0.12 * Math.sin(n * 1.3));
  // a curve in two keyframes: the direction turns while the distance changes
  return [`rotate(${deg(bend)}) translateY(${(-off).toFixed(1)}px) rotate(${deg(spin - bend)})`, 'rotate(0deg) translateY(0px) rotate(0deg)'];
};
const flight = (leaving, kind, size, n, count, depth) => {
  const [foot, end, time] = leaving ? UP : DOWN;
  const far = { letter: Math.min(110, Math.max(40, size * 0.65)), word: 26, line: 10 }[kind];
  const lean = { letter: 14, word: 5, line: 0 }[kind];
  const [off, home] = path(n, far * (leaving ? 0.75 : 1), lean);
  return [
    leaving ? { transform: [home, off], opacity: [1, 0] } : { transform: [off, home], opacity: [0, 1, 1], offset: [0, 0.55, 1] },
    { duration: time, delay: depth * foot + n * Math.min(leaving ? 16 : 42, end / count), easing: leaving ? 'cubic-bezier(.4,.1,.7,.9)' : 'cubic-bezier(.3,.35,.15,1)', fill: 'both' },
  ];
};

function copies() {
  const texts = textsOnScreen();
  for (const t of texts) t.size = parseFloat(t.style.fontSize);
  let room = innerWidth <= 720 ? 110 : 160;
  // Headlines and labels go by letter, the rest by line. The largest first: when the room is used up, the small ones go by line too
  for (const t of texts.sort((a, b) => b.size - a.size)) {
    const measure = (parts) => parts.map((p) => ({ ...p, box: boxOf(t.node, p.index, p.index + p.length) })).filter((p) => p.text.trim() && onScreen(p.box, t.frame));
    const long = t.node.data.trim().length;
    const solo = (t.size >= 22 && long <= 60) || (long <= 24 && t.el.closest('a, button, label'));
    const drawn = t.style.fontFamily.includes('Ruqaa'); // its letters change shape and height with the whole word, so they only fly together
    for (const [kind, split] of [solo && !drawn && ['letter', lettersIn], solo && ['word', wordsIn], ['line', linesIn]].filter(Boolean)) {
      t.kind = kind;
      t.pieces = measure(split(t.node.data, t.node));
      if (t.pieces.length <= room) break;
    }
    room -= t.kind === 'line' ? 0 : t.pieces.length;
  }

  const pieces = [];
  const sheet = document.createElement('div');
  sheet.className = 'letters';
  sheet.setAttribute('aria-hidden', 'true');
  sheet.style.height = `${root.scrollHeight}px`;
  for (const { el, style, size, kind, pieces: parts } of texts) {
    const group = document.createElement('div');
    const fixed = !!el.closest('.dock');
    if (fixed) group.className = 'over';
    group.lang = el.closest('[lang]').lang;
    for (const p of ['fontFamily', 'fontSize', 'fontWeight', 'letterSpacing', 'direction', 'color']) group.style[p] = style[p];
    const painted = style.webkitBackgroundClip === 'text' && el.getBoundingClientRect();
    parts.forEach(({ text, box }, n) => {
      const piece = document.createElement('span');
      piece.textContent = text;
      piece.style.cssText = `left:${box.left + (fixed ? 0 : scrollX)}px;top:${box.top + (fixed ? 0 : scrollY)}px;line-height:${box.height}px`;
      if (painted) {
        const spare = Math.ceil(size * 0.08); // the hook of an f reaches past its own box, and paint stops at the box
        piece.style.padding = `0 ${spare}px`;
        piece.style.marginLeft = `${-spare}px`;
        piece.style.background = `${style.backgroundImage} ${painted.left - box.left + spare}px ${painted.top - box.top}px / ${painted.width}px ${painted.height}px text`;
      }
      group.append(piece);
      pieces.push([piece, kind, size, n, parts.length, Math.min(1, Math.max(0, box.top / innerHeight))]);
    });
    sheet.append(group);
  }
  return { sheet, texts, pieces, at: performance.now(), from: scrollY };
}

// Measuring takes a slow phone a few frames: done on the press, the letters can move as soon as the finger lifts
let ready;
export const prepare = () => { ready = copies(); };

export async function fly(leaving) {
  land();
  const { sheet, texts, pieces } = ready && performance.now() - ready.at < 1000 && ready.from === scrollY ? ready : copies();
  ready = null;
  layer = sheet;
  const flights = pieces.map(([piece, ...how]) => piece.animate(...flight(leaving, ...how)).finished); // before the layer is in the page, or each call would settle its styles
  document.body.append(layer);
  for (const { el } of texts) el.dataset.flown = '';
  // A browser that cannot blend two pages fades each one by itself
  if (!('CSSViewTransitionRule' in window)) {
    fades = [...document.body.children].filter((el) => el !== layer).map((el) => el.animate({ opacity: leaving ? [1, 0] : [0, 1] }, { duration: leaving ? 380 : 500, easing: 'ease', fill: 'both' }));
  }
  await Promise.race([Promise.all(flights), new Promise((r) => setTimeout(r, 2200))]);
}
