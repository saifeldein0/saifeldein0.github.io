export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
export const wording = (seconds) => (seconds < 240 ? 0 : seconds < 480 ? 1 : 2);

// How long the page has been in view in this tab, across the two languages and reloads
export function visit(box, calm) {
  const lines = [...box.querySelectorAll('.been > span')], times = lines.map((line) => line.querySelector('[role="timer"]').firstChild), after = [...box.querySelectorAll('.plane, .hints')];
  const read = () => { try { return +sessionStorage.getItem('stay') || 0; } catch { return 0; } };
  let spent = 0, since, next, said;
  const add = () => {
    const now = performance.now();
    spent += Math.min(2000, now - since); // a computer that slept was not a visit
    since = now;
    try { sessionStorage.setItem('stay', Math.round(spent)); } catch {}
  };
  const show = () => {
    const seconds = Math.floor(spent / 1000), i = wording(seconds);
    for (const time of times) time.data = clock(seconds);
    if (i === said) return;
    const from = after.map((el) => el.getBoundingClientRect());
    lines.forEach((line, n) => line.classList.toggle('on', n === i));
    if (said !== undefined && !calm) after.forEach((el, n) => {
      const { left, top } = el.getBoundingClientRect();
      if (left !== from[n].left && top === from[n].top) el.animate({ translate: [`${from[n].left - left}px`, '0px'] }, { duration: 400, easing: 'ease-in-out' });
    });
    said = i;
  };
  const tick = () => {
    add();
    show();
    next = setTimeout(tick, 1000 - (spent % 1000));
  };
  const stop = () => {
    if (since === undefined) return;
    clearTimeout(next);
    add();
    since = undefined;
  };
  const go = () => {
    if (since !== undefined || document.hidden) return;
    spent = Math.max(spent, read()); // the other language may have counted on
    since = performance.now();
    tick();
  };
  document.addEventListener('visibilitychange', () => (document.hidden ? stop() : go()));
  addEventListener('pagehide', stop);
  addEventListener('pageshow', go);
  box.hidden = false;
  go();
}
