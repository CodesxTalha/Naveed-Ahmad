/* Animated favicon: the dotted ring pulses bold and thin, squares up, gathers into one small box
   that hops round the corners, then bursts back into the ring. Drawn to a canvas and swapped in
   as the tab icon (Chrome, Edge, Firefox; Safari keeps the static icon). */
(() => {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const S = 32, N = 12, T = 9;                                   // canvas px (the tab's own size), dots, loop seconds
  const cv = document.createElement('canvas'); cv.width = cv.height = S;
  const g = cv.getContext('2d', { willReadFrequently: true });   // kept on the CPU: no waiting on the GPU, which is busy with the 3D hero
  if (!g || !cv.toDataURL) return;

  const link = document.createElement('link'); link.rel = 'icon'; link.type = 'image/png';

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

    const toSquare = seg(t, 1.6, 2.7) - seg(t, 7.0, 8.2);          // ring -> square -> (back to ring)
    const gather = seg(t, 3.5, 4.4) - seg(t, 6.8, 7.7);            // all dots -> one box -> burst out
    const spin = sec * 0.6;
    const pulse = 0.5 + 0.5 * Math.cos(t * Math.PI * 0.9);         // bold <-> thin while it is a ring
    const r = lerp(lerp(S * 0.045, S * 0.085, pulse), S * 0.058, toSquare);
    const round = lerp(1, 0.25, toSquare);

    // the gathered box hops corner to corner
    const hop = clamp((t - 4.4) / 2.4) * 4, h0 = Math.floor(hop) % 4, hk = ease(hop - Math.floor(hop));
    const [cx, cy] = [lerp(CORNERS[h0][0], CORNERS[(h0 + 1) % 4][0], hk), lerp(CORNERS[h0][1], CORNERS[(h0 + 1) % 4][1], hk)];

    for (let i = 0; i < N; i++) {
      const a = ring(i, spin * (1 - toSquare)), b = square(i);
      let x = lerp(a[0], b[0], toSquare), y = lerp(a[1], b[1], toSquare);
      x = lerp(x, cx, gather); y = lerp(y, cy, gather);
      box(x, y, lerp(r, S * 0.13, gather), lerp(round, 0.28, gather));
    }
    const url = cv.toDataURL('image/png');
    if (url === last) return;
    last = url; link.href = url;
    if (!link.isConnected) { document.querySelectorAll('link[rel="icon"]').forEach(l => l.remove()); document.head.append(link); }
  }
  let last = '';

  // the beat comes from a tiny worker: browsers throttle page timers in background tabs, not worker timers
  // starts once the page has loaded: icon swaps count as loads, and would otherwise hold the load event back
  const start = () => {
    const t0 = performance.now();
    const tick = () => draw((performance.now() - t0) / 1000);
    tick();
    try {
      const w = new Worker(URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 33)'], { type: 'text/javascript' })));
      w.onmessage = tick;
    } catch (e) { setInterval(tick, 33); }
  };
  if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
})();
