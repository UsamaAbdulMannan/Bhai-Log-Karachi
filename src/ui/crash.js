// What a car makes of a knock: a heavy body thumps, sheet metal folds and plastic cracks. Nothing in it rings like a bar.
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** One crash as samples. `f` is its force, 0 a bump to 1 head-on; `r` a random source. */
export function crashWave(sr, f, r = Math.random) {
  const N = Math.round(sr * (0.32 + 1.15 * f)), d = new Float32Array(N), noise = () => r() * 2 - 1;
  // the weight of it: a low knock that dies at once, and the hollow of the cabin answering
  { let ph = 0, lp = 0; const k = 1 - Math.exp((-2 * Math.PI * (170 + 160 * f)) / sr), T = 0.045 + 0.06 * f; for (let i = 0; i < N; i++) { const t = i / sr; ph += (2 * Math.PI * (46 + 62 * Math.exp(-t / 0.035))) / sr; lp += (noise() - lp) * k; d[i] += Math.exp(-t / T) * Math.min(1, t * 900) * (0.8 * Math.sin(ph) + 2.2 * lp) * (1 + 0.7 * f); } }
  for (const [hz, a, T] of [[118, 0.3, 0.05], [187, 0.24, 0.038], [291, 0.15, 0.026]]) { const w = (2 * Math.PI * hz * (0.94 + r() * 0.12)) / sr, p = r() * 6; for (let i = 0, n = Math.min(N, sr * T * 7); i < n; i++) d[i] += a * Math.sin(w * i + p) * Math.exp(-i / sr / T); }
  // a short burst of noise round one pitch, far too damped to sing
  const burst = (at, hz, q, len, a) => { a *= Math.min(1.5, Math.sqrt(420 / hz)); const w = (2 * Math.PI * hz) / sr, al = Math.sin(w) / (2 * q), b0 = al / (1 + al), a1 = (-2 * Math.cos(w)) / (1 + al), a2 = (1 - al) / (1 + al); let x1 = 0, x2 = 0, y1 = 0, y2 = 0; const s = Math.round(at * sr), n = Math.min(N - s, Math.round(len * sr * 6)); for (let i = 0; i < n; i++) { const x = noise(), y = b0 * (x - x2) - a1 * y1 - a2 * y2; x2 = x1; x1 = x; y2 = y1; y1 = y; const t = i / sr; d[s + i] += a * y * Math.min(1, t * 1400) * Math.exp(-t / len); } };
  // panels folding: many small collapses, thick at first and thinning out
  for (let i = 0, n = Math.round(5 + 46 * f); i < n; i++) { const at = -Math.log(1 - r() * 0.985) * (0.03 + 0.11 * f); if (at < N / sr - 0.02) burst(at, 210 + 900 * r() ** 1.9, 0.8, 0.008 + 0.024 * r(), (0.9 + 1.5 * r()) * Math.exp(-at / (0.06 + 0.24 * f)) * (0.45 + 0.75 * f)); }
  // bumpers and trim
  for (let i = 0, n = Math.round(2 + 9 * f); i < n; i++) { const at = 0.004 + r() * (0.05 + 0.3 * f); burst(at, 1500 + 1900 * r(), 0.9, 0.0025 + 0.004 * r(), (0.4 + 0.6 * r()) * (0.3 + 0.4 * f)); }
  // glass, only when it is bad
  if (f > 0.5) for (let i = 0, n = Math.round(70 * (f - 0.4)); i < n; i++) { const at = 0.05 + -Math.log(1 - r() * 0.97) * 0.22; if (at < N / sr - 0.05) burst(at, 3600 + 4200 * r(), 3.2, 0.005 + 0.014 * r(), (0.25 + 0.5 * r()) * (f - 0.35) * 0.9 * Math.exp(-at / 0.5)); }
  // and a short scrape as they come apart
  if (f > 0.25) { let a = 0, b = 0, g = 0; const k1 = 1 - Math.exp((-2 * Math.PI * 1300) / sr), k2 = 1 - Math.exp((-2 * Math.PI * 420) / sr); for (let i = Math.round(0.07 * sr); i < N; i++) { const t = i / sr; a += (noise() - a) * k1; b += (a - b) * k2; if (i % 190 === 0) g = 0.3 + r(); d[i] += (a - b) * g * 0.5 * f * Math.exp(-(t - 0.07) / (0.1 + 0.26 * f)); } }
  let pk = 0; for (let i = 0; i < N; i++) { d[i] = Math.tanh(d[i] * (0.9 + 0.5 * f)); pk = Math.max(pk, Math.abs(d[i])); } const fade = Math.round(sr * 0.03); for (let i = 0; i < N; i++) d[i] = (d[i] / pk) * clamp((N - i) / fade, 0, 1); return d;
}
