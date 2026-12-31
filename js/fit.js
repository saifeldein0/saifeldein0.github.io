// Least squares: the polynomial of the given degree that sits closest to the points
export function leastSquares(points, degree) {
  const n = degree + 1;
  const m = Array.from({ length: n }, (_, i) => Array.from({ length: n + 1 }, (_, j) => points.reduce((sum, [x, y]) => sum + (j < n ? x ** (i + j) : y * x ** i), 0)));
  for (let i = 0; i < n; i++) {
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const k = m[r][i] / m[i][i];
      for (let c = i; c <= n; c++) m[r][c] -= k * m[i][c];
    }
  }
  const c = m.map((row, i) => row[n] / row[i]);
  return (x) => c.reduce((sum, v, i) => sum + v * x ** i, 0);
}
// 0 is a flat guess, .4 a straight line, 1 the settled curve. x runs -1..1 across a 340 x 220 plot
export function lineAt(points, k) {
  const [flat, straight, curve] = [0, 1, 3].map((d) => leastSquares(points, d));
  return (x) => (k < 0.4 ? flat(x) + (straight(x) - flat(x)) * (k / 0.4) : straight(x) + (curve(x) - straight(x)) * ((k - 0.4) / 0.6));
}
export const plotX = (x) => 170 + x * 156;
export const linePath = (line) => `M${Array.from({ length: 41 }, (_, i) => i / 20 - 1).map((x) => `${plotX(x).toFixed(1)} ${line(x).toFixed(1)}`).join('L')}`;
