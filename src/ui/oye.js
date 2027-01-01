// اوئے: two long vowels and nothing between them. "O" (او) held steady, one quick step, "ay" (ئے) held steady and cut off short.
// There must be no slide through a "y" and no fading off at the end, or it turns into "oh yeah".
const VOWELS = { // four resonances of the mouth for each vowel: a man's, in Hz
  o: [450, 860, 2450, 3350], e: [430, 2180, 2780, 3500],
}, WIDE = [70, 95, 140, 190], LOUD = { o: [1, 0.62, 0.12, 0.06], e: [1, 0.66, 0.42, 0.2] };
/** Plays it into `out` at time `t`. Returns how long it lasts. */
export function oye(c, out, { woman = false, vol = 1, t = c.currentTime, high = 1 } = {}) {
  const O = 0.15 + Math.random() * 0.03, step = 0.028, E = 0.17 + Math.random() * 0.03, L = O + step + E, f0 = (woman ? 250 : 150) * high, k = woman ? 1.17 : 1, src = c.createGain(), g = c.createGain();
  for (const d of [-6, 5]) { const o = c.createOscillator(); o.type = 'sawtooth'; o.detune.value = d; const f = o.frequency; f.setValueAtTime(f0 * 1.12, t); f.linearRampToValueAtTime(f0 * 1.3, t + O * 0.9); f.linearRampToValueAtTime(f0 * 1.62, t + O + step + 0.03); f.linearRampToValueAtTime(f0 * 1.46, t + L); o.connect(src); o.start(t); o.stop(t + L + 0.03); }
  src.gain.value = 0.5; VOWELS.o.forEach((a, i) => { const e = VOWELS.e[i], b = c.createBiquadFilter(), h = c.createGain(), at = t + O; b.type = 'bandpass'; b.frequency.setValueAtTime(a * k, t); b.frequency.setValueAtTime(a * k, at); b.frequency.linearRampToValueAtTime(e * k, at + step); b.Q.setValueAtTime(a / WIDE[i], t); b.Q.setValueAtTime(a / WIDE[i], at); b.Q.linearRampToValueAtTime(e / WIDE[i], at + step); h.gain.setValueAtTime(LOUD.o[i], t); h.gain.setValueAtTime(LOUD.o[i], at); h.gain.linearRampToValueAtTime(LOUD.e[i], at + step); src.connect(b).connect(h).connect(g); });
  const G = g.gain; G.setValueAtTime(0, t); G.linearRampToValueAtTime(vol, t + 0.018); G.setValueAtTime(vol, t + O - 0.02); G.linearRampToValueAtTime(vol * 0.42, t + O + step * 0.5); /* the little catch between the two */ G.linearRampToValueAtTime(vol * 1.1, t + O + step + 0.022); G.setValueAtTime(vol * 1.1, t + L - 0.035); G.linearRampToValueAtTime(0, t + L); g.connect(out); return L;
}
