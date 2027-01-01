// What was typed into "try to break this field": the first that fits, by the key of its reply. It only looks, nothing is run
const TESTS = [
  ['empty', (v) => !v],
  ['spaces', (v) => !v.trim()],
  ['markup', (v) => v.includes('<') && v.includes('>')],
  ['database', (v) => /['"‘’“”]\s*(or\b|--|—)|drop\s+table|1\s*=\s*1|;\s*(--|—)/i.test(v)], // phones turn ' and -- into ’ and —
  ['long', (v) => [...v].length >= 120],
  ['emoji', (v) => /\p{Emoji_Presentation}|\p{Extended_Pictographic}\ufe0f|\u20e3/u.test(v)],
  ['script', (v, lang) => (lang === 'ar' ? /\p{Script=Latin}/u : /(?=\p{L})\p{Script=Arabic}/u).test(v)],
  ['number', (v) => /^\s*[+-]?nan\s*$/i.test(v) || Number(v) <= 0 || Number(v) > 2 ** 31 - 1],
];
export const replyTo = (value, lang) => TESTS.find(([, fits]) => fits(value, lang))?.[0] ?? 'polite';
