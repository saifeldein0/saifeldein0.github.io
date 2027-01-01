// A time of day in Cairo, today, and what the clock says then in another time zone (the visitor's own if none is given); days counts from today there
const DAY = 864e5;
const clocks = new Map();
const wall = (at, timeZone) => {
  if (!clocks.has(timeZone)) clocks.set(timeZone, new Intl.DateTimeFormat('en-GB', { timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }));
  const p = Object.fromEntries(clocks.get(timeZone).formatToParts(at).map(({ type, value }) => [type, +value]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute);
};
const CAIRO = 'Africa/Cairo';
const said = (at) => new Date(at).toISOString().slice(11, 16);

export const minutesInCairo = (now) => (wall(now, CAIRO) % DAY) / 6e4;

export function timesFor(now, minutes, timeZone) {
  const today = Math.floor(wall(now, CAIRO) / DAY);
  const cairo = today * DAY + minutes * 6e4;
  let at = cairo;
  for (let i = 0; i < 2; i++) at += cairo - wall(at, CAIRO); // twice: the clocks may change that day
  const yours = wall(at, timeZone);
  return { cairo: said(cairo), yours: said(yours), days: Math.floor(yours / DAY) - Math.floor(wall(now, timeZone) / DAY) };
}
