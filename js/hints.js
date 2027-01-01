// A hint with several wordings that take turns in one place. Screen readers get a copy, which is read out only when the last one comes
export function hints(box, first = 0) {
  const status = box.querySelector('[role="status"]'), all = [...box.querySelectorAll('[aria-hidden]')];
  const hint = (i) => {
    all.forEach((line, n) => line.classList.toggle('on', n === i));
    if (i === all.length - 1) status.textContent = all[i].textContent;
  };
  hint.quiet = () => { status.textContent = ''; };
  hint(first);
  status.textContent = all[first].textContent;
  return hint;
}
