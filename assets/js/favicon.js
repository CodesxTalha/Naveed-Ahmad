/* Animated favicon: the dotted ring pulses bold and thin, squares up, gathers into one small box
   that hops round the corners, then bursts back into the ring. Drawn to a canvas and swapped in
   as the tab icon (Chrome, Edge, Firefox; Safari keeps the static icon). */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const S = 64, N = 12, T = 8;                                   // canvas px, dots, loop seconds
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d');
  if (!g || !cv.toDataURL) return;

  document.querySelectorAll('link[rel="icon"]').forEach(l => l.remove());
  const link = document.createElement('link'); link.rel = 'icon'; link.type = 'image/png';
  document.head.append(link);

  const dark = matchMedia('(prefers-color-scheme: dark)');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const seg = (t, a, b) => ease(clamp((t - a) / (b - a)));

  const C = S / 2, R = S * 0.36, H = S * 0.34;                  // ring radius, half-side of the square
  const ring = (i, spin) => { const a = -Math.PI / 2 + spin + (i * 2 * Math.PI) / N; return [C + R * Math.cos(a), C + R * Math.sin(a)]; };
  const square = i => {                                          // 12 points round a square, 3 per side, starting top-left
    const s = Math.floor(i / 3), k = (i % 3) / 3, L = 2 * H;
    const p = [[-H + L * k, -H], [H, -H + L * k], [H - L * k, H], [-H, H - L * k]][s];
    return [C + p[0], C + p[1]];
  };
  const CORNERS = [[-H, -H], [H, -H], [H, H], [-H, H]].map(([x, y]) => [C + x, C + y]);

  const box = (x, y, r, round) => {                              // a dot that can be anything from a circle to a square
    g.beginPath();
    if (g.roundRect) g.roundRect(x - r, y - r, 2 * r, 2 * r, r * round); else g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };

  function draw(sec) {
    const t = sec % T;
    g.clearRect(0, 0, S, S);
    g.fillStyle = dark.matches ? '#f0f0ee' : '#141414';

    const toSquare = seg(t, 1.6, 2.4) - seg(t, 6.3, 7.1);          // ring -> square -> (back to ring)
    const gather = seg(t, 3.3, 3.9) - seg(t, 6.0, 6.6);            // all dots -> one box -> burst out
    const spin = sec * 0.6;
    const pulse = 0.5 + 0.5 * Math.cos(t * Math.PI * 1.25);         // bold <-> thin while it is a ring
    const r = lerp(lerp(S * 0.045, S * 0.085, pulse), S * 0.058, toSquare);
    const round = lerp(1, 0.25, toSquare);

    // the gathered box hops corner to corner
    const hop = clamp((t - 3.9) / 2.1) * 4, h0 = Math.floor(hop) % 4, hk = ease(hop - Math.floor(hop));
    const [cx, cy] = [lerp(CORNERS[h0][0], CORNERS[(h0 + 1) % 4][0], hk), lerp(CORNERS[h0][1], CORNERS[(h0 + 1) % 4][1], hk)];

    for (let i = 0; i < N; i++) {
      const a = ring(i, spin * (1 - toSquare)), b = square(i);
      let x = lerp(a[0], b[0], toSquare), y = lerp(a[1], b[1], toSquare);
      x = lerp(x, cx, gather); y = lerp(y, cy, gather);
      box(x, y, lerp(r, S * 0.13, gather), lerp(round, 0.28, gather));
    }
    link.href = cv.toDataURL('image/png');
  }

  const t0 = performance.now();
  const tick = () => draw((performance.now() - t0) / 1000);
  tick();
  setInterval(tick, 1000 / 12);                                    // 12 fps is plenty for a tab icon
})();
