// The sentence with the project's name goes right before the closing question
export const withName = (ending, [before, after], name) => (name ? ending.replace('. ', () => `. ${before}${name}${after} `) : ending);
export const tidy = (name) => name.trim().replace(/\s+/g, ' ');

// The visitor's own row in the list. start(name, caret) goes to the message
export function yours(form, { fine, start }) {
  const field = form.querySelector('input'), pane = form.querySelector('.pane'), sign = pane.firstElementChild, empty = sign.textContent;
  // As large as the picture's place allows; only a name too long for the smallest size is broken inside a word
  const draw = () => {
    sign.textContent = tidy(field.value) || empty;
    sign.style.overflowWrap = '';
    for (let size = 44; size >= 20; size -= 2) {
      sign.style.fontSize = `${size}px`;
      if (sign.scrollWidth <= sign.clientWidth && sign.offsetHeight <= pane.clientHeight - 28) return;
    }
    sign.style.overflowWrap = 'anywhere';
  };
  form.querySelector('.year').textContent = new Date().getFullYear();
  field.addEventListener('input', draw);
  // Enter in the field presses the button too, and on a phone it comes from the keyboard on the screen: that one goes away
  form.querySelector('button').addEventListener('click', (e) => {
    e.preventDefault();
    const typing = document.activeElement === field;
    if (typing && !fine) field.blur();
    start(tidy(field.value), fine || (!e.detail && !typing));
  });
  form.hidden = false;
  new ResizeObserver(draw).observe(pane);
  document.fonts.ready.then(draw);
  return { typed: () => field.value, set: (name) => { field.value = name; draw(); } };
}
