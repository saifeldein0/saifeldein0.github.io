import { hints } from './hints.js';

const bezier = (a, b, c, t) => ({ x: (1 - t) ** 2 * a.x + 2 * t * (1 - t) * b.x + t * t * c.x, y: (1 - t) ** 2 * a.y + 2 * t * (1 - t) * b.y + t * t * c.y });
const between = (least, n, most) => Math.max(least, Math.min(most, n));
const centre = (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };
const STEADY = 450, GLIDE = 520; // ms: the least time in the air before the glide to the box, and the glide

// The plane flies to the message: up while the page scrolls there, then over and down to the corner of the box. Headings are degrees; it is drawn nose to the right
export function plane(box, { calm, fine, rtl, target, scroll, arrive }) {
  const button = box.querySelector('.plane'), hint = hints(box.querySelector('.hints'), calm ? 1 : 0);
  const dir = rtl ? -1 : 1, REST = rtl ? -150 : -30;
  let sky, model, flying = false, grab;
  // Flying backwards it rolls over, or it would be upside down
  const put = ({ x, y }, heading) => {
    const roll = dir * between(-1, (Math.cos((heading * Math.PI) / 180) * dir + 0.75) * 4, 1);
    model.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -50%) rotate(${heading.toFixed(1)}deg) scaleY(${roll.toFixed(2)})`;
  };
  const takeOff = (from) => {
    sky = document.createElement('div');
    sky.className = 'sky';
    sky.setAttribute('aria-hidden', 'true');
    model = button.firstElementChild.cloneNode(true);
    sky.append(model);
    put(from, REST);
    document.body.append(sky);
    button.classList.add('away');
  };
  const back = () => {
    sky?.remove();
    button.classList.remove('away');
  };
  const corner = () => { const r = target.getBoundingClientRect(); return { x: rtl ? r.left + 12 : r.right - 12, y: r.top + 8 }; };

  const flight = (from, scrolled) => new Promise((landed) => {
    // Over the box, which will be in the middle of the screen, and a little short of its corner
    const mid = { x: corner().x - dir * 50, y: Math.max(60, Math.min(from.y - 20, (innerHeight - target.offsetHeight) / 2 - 100)) };
    const lift = { x: mid.x - dir * 4, y: from.y + (mid.y - from.y) * 0.6 };
    const climb = 650 + Math.hypot(mid.x - from.x, mid.y - from.y) * 0.6;
    let start, last, glide, there = false, at = from, heading = REST;
    scrolled.then(() => { there = true; });
    const frame = (now) => {
      start ??= last = now;
      if (!glide && there && now - start >= STEADY) {
        const end = corner(), far = Math.hypot(end.x - at.x, end.y - at.y) * 0.45, a = (heading * Math.PI) / 180;
        glide = { start: now, from: at, by: { x: at.x + (Math.cos(a) + dir / 2) * far, y: at.y + Math.sin(a) * far } }; // on along its way, and a little forward, so that it noses over and not back
      }
      const t = Math.min(1, glide ? (now - glide.start) / GLIDE : (now - start) / climb);
      const to = glide ? bezier(glide.from, glide.by, corner(), Math.sin((t * Math.PI) / 2)) : bezier(from, lift, mid, 1 - (1 - t) ** 2);
      if (Math.hypot(to.x - at.x, to.y - at.y) > 0.2) {
        const turn = ((Math.atan2(to.y - at.y, to.x - at.x) * 180) / Math.PI - heading + 540) % 360 - 180;
        heading += turn * (1 - Math.exp((last - now) / 80));
      }
      at = to;
      last = now;
      put(at, heading);
      if (glide) model.style.opacity = Math.min(1, (1 - t) / 0.35);
      if (glide && t === 1) landed();
      else requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  });
  const send = async (from, caret) => {
    flying = true;
    hint.quiet();
    if (calm) await scroll();
    else {
      if (!button.classList.contains('away')) takeOff(from);
      await flight(from, scroll());
      back();
    }
    arrive(caret);
    hint(2);
    flying = false;
  };

  button.addEventListener('click', (e) => { if (!flying) send(centre(button), fine || !e.detail); }); // also after a tap; after a drag it is on its way
  if (!calm) {
    button.addEventListener('pointerdown', (e) => {
      if (e.button || flying) return;
      button.setPointerCapture(e.pointerId);
      grab = { from: centre(button), x: e.clientX, y: e.clientY };
    });
    button.addEventListener('pointermove', (e) => {
      if (!grab) return;
      const x = e.clientX - grab.x, y = e.clientY - grab.y;
      if (!grab.at && Math.hypot(x, y) < 6) return;
      if (!grab.at) takeOff(grab.from);
      grab.at = { x: grab.from.x + x, y: grab.from.y + y };
      put(grab.at, REST);
    });
    button.addEventListener('pointerup', () => {
      const at = grab?.at;
      grab = null;
      if (at) send(at, fine);
    });
    button.addEventListener('lostpointercapture', () => {
      if (grab?.at) back();
      grab = null;
    });
    // One small hop, the first time it is in view
    let soon;
    const hop = () => {
      if (document.documentElement.dataset.place) return soon = setTimeout(hop, 600); // the letters are still landing
      seen.disconnect();
      if (!flying && !grab) button.firstElementChild.animate({ translate: ['0 0', '0 -6px', '0 0'] }, { duration: 500, easing: 'ease-in-out' });
    };
    const seen = new IntersectionObserver((entries) => {
      clearTimeout(soon);
      if (entries.at(-1).isIntersecting) soon = setTimeout(hop, 600);
    }, { threshold: 1 });
    seen.observe(button);
  }
}
