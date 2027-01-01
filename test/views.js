// The same camera spots every time, for comparing two versions side by side: await VIEWS() returns small pictures as data URLs.
const C = window.C;
const SPOTS = [['Shahrah-e-Faisal', 0.4, 'noon'], ['I.I. Chundrigar Road', 0.5, 'noon'], ['M.A. Jinnah Road', 0.45, 'sunset'], ['University Road', 0.3, 'noon'], ['Khayaban-e-Shahbaz', 0.4, 'morning'], ['Shahrah-e-Faisal', 0.6, 'night']];
window.VIEWS = async (w = 426) => {
  const out = [], cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = w; cv.height = Math.round((w * innerHeight) / innerWidth); C.quality?.(0); C.g.calm = 1e9;
  for (const [road, u, t] of SPOTS) { TOD(t); RR(road, u); for (const c of C.traffic.cars) c.on = false; C.crowd.people.length = 0; for (let i = 0; i < 24; i++) { for (const c of C.traffic.cars) c.on = false; C.crowd.people.length = 0; F(1, idle); await new Promise((r) => setTimeout(r, 12)); } document.querySelector('#sheet')?.remove(); C.frame(1 / 60); g.drawImage(C.R.domElement, 0, 0, cv.width, cv.height); out.push(cv.toDataURL('image/jpeg', 0.9)); }
  const b = document.createElement('div'); b.id = 'board'; b.style.cssText = 'position:fixed;inset:0;z-index:99999;background:#000;display:grid;grid-template-columns:repeat(3,1fr);gap:2px'; for (const u of out) { const m = new Image(); m.src = u; m.style.cssText = 'width:100%;height:100%;object-fit:contain'; b.append(m); } document.querySelector('#board')?.remove(); document.body.append(b);
  return out;
};
