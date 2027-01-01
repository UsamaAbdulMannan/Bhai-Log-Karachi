// The missions behind Start Game, in the spirit of the old open-world crime games: somebody has a job, there is a scene, a plan, and a catch.
// The next one opens when the one before it is done. Steps are played by story.js; see there for what each kind does.
import * as THREE from 'three'; import { clamp, smooth } from './util.js';

const rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; }, fit = (type, A, B, S = '#b9835c') => ({ type, A: rgb(A), B: rgb(B), S: rgb(S) });
/** Lines are [who, Roman Urdu, Urdu]: 0 is the one with the job, 1 is you. pace: metres a second you need to keep up, on average; kept low, because the trouble should come from people and not from the clock. */
export const MISSIONS = [
  { id: 'nihari', level: 'Easy', lur: 'آسان', title: 'Nihari Express', ur: 'نہاری ایکسپریس', who: 'Nadeem Nihari', wur: 'ندیم نہاری', fit: fit('uncle', '#e6e2d4', '#5a2a1e', '#a8714c'), at: [24.8994, 67.0742], tod: 'morning', wx: 'clear', hard: 0, pace: 4.5, pay: 2000, care: 'Nihari', prop: 'nihari', load: (i) => (i < 4 || i === 5 ? 'me' : i === 4 ? 'them' : null),
    brief: 'Your first day in Karachi. Get the nihari there hot, to the hardest customer in Karachi. Anything you buy on the way is on you.',
    scene: [[0, 'Naya aaya hai Karachi mein? Kaam chahiye?', 'نیا آیا ہے کراچی میں؟ کام چاہیے؟'], [1, 'Jee bhai. Himmat hai, paisay nahi hain.', 'جی بھائی۔ ہمت ہے، پیسے نہیں ہیں۔'], [0, 'Mera delivery boy TikTok banane gaya tha. Teen din ho gaye.', 'میرا ڈیلیوری بوائے ٹک ٹاک بنانے گیا تھا۔ تین دن ہو گئے۔'], [0, 'Tandoor se naan le, aur yeh nihari Mirza sahab ko pohancha. Garam!', 'تندور سے نان لے، اور یہ نہاری مرزا صاحب کو پہنچا۔ گرم!'], [0, 'Aur sun: khadday mein giri, to paisay tujh se kaatunga.', 'اور سن: کھڈے میں گری، تو پیسے تجھ سے کاٹوں گا۔']],
    plan(S, q) { const mirza = S.spot([24.8892, 67.0871]), M = fit('uncle', '#8fa3b0', '#3a4650'); return [
      { go: S.spot([24.9063, 67.0656]), name: 'The tandoor', prop: 'tandoor', text: 'Pick up the naan', cost: [240, 'Twelve naan'], who: fit('shirt', '#b8452c', '#3a3f48'), done: ['Garam naan! Jaldi ja!', 'گرم نان! جلدی جا!'] },
      { go: mirza, name: 'Mirza sahab', prop: 'mirza', text: 'Take the nihari to Mirza sahab. Mind the potholes', who: M, done: ['Nimboo kahan hai?! Nimboo ke baghair nihari?', 'نیموں کہاں ہے؟! نیموں کے بغیر نہاری؟'] },
      { go: S.spot([24.8833, 67.0837]), name: 'The sabzi wala', prop: 'sabzi', text: 'Find lemons for Mirza sahab', cost: [200, 'A dozen lemons'], who: fit('kameez', '#7d8a5c', '#7d8a5c'), done: ['Do sau rupay darjan! Nahi, kam nahi honge.', 'دو سو روپے درجن! نہیں، کم نہیں ہوں گے۔'] },
      { go: mirza, name: 'Mirza sahab', text: 'Back to Mirza sahab with the lemons', cp: true, done: ['Pateela! Woh larkay mera pateela le gaye! Pakro!', 'پتیلا! وہ لڑکے میرا پتیلا لے گئے! پکڑو!'] },
      { chase: true, pace: 0.42, text: 'Two boys have run off with the nihari pot. Ram their bike!', sec: 240, got: 'You have the pot back', cp: true },
      { go: mirza, name: 'Mirza sahab', text: 'Bring the pot back to Mirza sahab', ride: true, cp: true, done: ['Ab to thandi ho gayi! Chal, main khud Nadeem se baat karta hoon!', 'اب تو ٹھنڈی ہو گئی! چل، میں خود ندیم سے بات کرتا ہوں!'] },
      { go: { ...q }, name: 'Nadeem Nihari', text: 'Take Mirza sahab to Nadeem, and do not drop him', drop: true, done: ['Mirza sahab! Andar aaiye, nalli bhi hai!', 'مرزا صاحب! اندر آئیے، نلی بھی ہے!'] }]; },
    end: ['Kal subah chhe baje aa jana. Halwa puri bhi hai.', 'کل صبح چھ بجے آ جانا۔ حلوہ پوری بھی ہے۔'] },
  { id: 'mobile', level: 'Medium', lur: 'درمیانہ', title: 'Mobile Nikaal', ur: 'موبائل نکال', who: 'Shabana Baji', wur: 'شبانہ باجی', fit: fit('lady', '#a8325e', '#3a2a52', '#c99a74'), at: [24.8738, 67.0598], tod: 'sunset', wx: 'clear', hard: 1, pace: 6.4, pay: 6000, prop: 'parlour',
    brief: 'Two men on a CG 125 have a phone that nobody must ever see. Get it back.',
    scene: [[0, 'Do larkay, CG 125 pe. Mera phone cheen ke le gaye!', 'دو لڑکے، سی جی پہ۔ میرا فون چھین کے لے گئے!'], [1, 'Baji, naya phone le lein.', 'باجی، نیا فون لے لیں۔'], [0, 'Us mein poori colony ki dulhanon ki tasveerein hain. Makeup se PEHLE wali!', 'اس میں پوری کالونی کی دلہنوں کی تصویریں ہیں۔ میک اپ سے پہلے والی!'], [1, 'Yeh to qaumi masla hai! Kidhar gaye?', 'یہ تو قومی مسئلہ ہے! کدھر گئے؟'], [0, 'Shahrah-e-Faisal ki taraf. Gira de un ko, aur phone wapas la!', 'شاہراہِ فیصل کی طرف۔ گرا دے ان کو، اور فون واپس لا!']],
    plan(S, q) { return [
      { go: S.spot([24.8602, 67.0545]), name: 'Shahrah-e-Faisal', text: 'Look for the dacoits on Shahrah-e-Faisal', done: ['Woh rahe! Pakro! Pakro!', 'وہ رہے! پکڑو! پکڑو!'] },
      { chase: true, pace: 0.56, text: 'Ram their bike and knock them off it', sec: 220, got: 'They have passed it to the second bike!' },
      { chase: true, pace: 0.64, text: 'The phone is on the other bike. Get them!', sec: 220, got: 'You have the phone', cp: true },
      { lose: 2, text: 'The police think you stole it. Lose them!', cp: true },
      { go: S.spot([24.8603, 67.0256]), name: 'Electronics Market', prop: 'mobile', text: 'Get the phone unlocked in Saddar', cost: [1500, 'Unlocking the phone'], who: fit('shirt', '#3f6fa8', '#23262e'), cp: true, done: ['Lock khul gaya. Bhai... yeh tasveerein! Main andha ho gaya!', 'لاک کھل گیا۔ بھائی... یہ تصویریں! میں اندھا ہو گیا!'] },
      { lose: 1, text: 'He rang 15. Lose them again!' },
      { go: { ...q }, name: 'Shabana Baji', text: 'Take the phone back to Shabana Baji', cp: true, done: ['Kisi ne dekhi to nahi tasveerein?', 'کسی نے دیکھی تو نہیں تصویریں؟'] }]; },
    end: ['Aaj se tera facial free. Zindagi bhar!', 'آج سے تیرا فیشل فری۔ زندگی بھر!'] },
  { id: 'civic', level: 'Hard', lur: 'مشکل', title: 'Seth ki Civic', ur: 'سیٹھ کی سوِک', who: 'Seth Kabaria', wur: 'سیٹھ کباڑیا', fit: fit('uncle', '#d9d2bd', '#15161a', '#c08a62'), at: [24.8492, 67.0052], tod: 'night', wx: 'clear', hard: 2, pace: 8.5, pay: 20000, prop: 'kabari',
    brief: 'Take a Civic, lose the police, win the race to Sea View, and get ten lakh out of Clifton alive.',
    scene: [[0, 'Danny ke larkay aaj raat Sea View tak race laga rahe hain. Inaam: das lakh.', 'ڈینی کے لڑکے آج رات سی ویو تک ریس لگا رہے ہیں۔ انعام: دس لاکھ۔'], [1, 'Aur aap ko driver chahiye.', 'اور آپ کو ڈرائیور چاہیے۔'], [0, 'Driver hai mere paas. Mujhe pagal chahiye.', 'ڈرائیور ہے میرے پاس۔ مجھے پاگل چاہیے۔'], [1, 'Gaari kahan hai?', 'گاڑی کہاں ہے؟'], [0, 'Gaari? Sarak pe itni saari khari hain. Ek Civic utha le.', 'گاڑی؟ سڑک پہ اتنی ساری کھڑی ہیں۔ ایک سوِک اٹھا لے۔'], [0, 'Police ko ghuma, race jeet, aur paisay seedha mere paas.', 'پولیس کو گھما، ریس جیت، اور پیسے سیدھا میرے پاس۔']],
    plan(S) { const boss = fit('uncle', '#d9d2bd', '#15161a', '#c08a62'); return [
      { take: 'civic', text: 'Get off, and take a Civic from the street' },
      { go: S.spot([24.8362, 67.0346]), name: 'The starting line', prop: 'start', text: 'Lose the police, then reach Teen Talwar', needs: 'civic', clean: true, sec: 0, cost: [5000, 'Race entry fee'], who: fit('shirt', '#15161a', '#2d3e66'), done: ['Entry fee paanch hazaar. Line pe aa ja, pagal!', 'انٹری فیس پانچ ہزار۔ لائن پہ آ جا، پاگل!'] },
      { race: S.spot([24.8, 67.036]), name: 'Sea View', text: 'Be first to Sea View', hard: 1.5, cp: true },
      { chase: true, pace: 0.56, text: 'Danny’s men have snatched the prize money. Ram them!', sec: 160, got: 'Half the money! The rest is on the other bike', cp: true },
      { chase: true, pace: 0.62, text: 'Get the other half. Ram the second bike!', sec: 160, got: 'All ten lakh', cp: true },
      { lose: 3, text: 'Every police mobile in Clifton is after you. Lose them!', cp: true },
      { go: S.spot([24.8245, 67.0262]), name: 'Seth Kabaria', prop: 'karahi', text: 'Get the money to Seth at Boat Basin', who: boss, cp: true, needs: 'civic', done: ['Das lakh! Gin ke dikha!', 'دس لاکھ! گن کے دکھا!'] }]; },
    end: ['Civic tu rakh le. Saintalees qistein baqi hain!', 'سوِک تو رکھ لے۔ سینتالیس قسطیں باقی ہیں!'] },
];

const $ = (s) => document.querySelector(s), put = (root, sel, t) => { root.querySelector(sel).textContent = t; };
/** A scene between two people, or a slow turn round you when it is all over. Owns the camera while it lasts. */
export class Scene {
  constructor(E) { this.E = E; this.el = $('#scene'); this.el.addEventListener('click', (e) => { e.target.closest('.skip') ? this.stop() : this.next(); }); }
  /** p: the person with the job; W: you, standing in front of them. */
  talk(M, p, W, done) {
    Object.assign(this, { M, p, W, done, i: -1, t: 0, kind: 'talk', on: true }); const e = this.el; e.hidden = false; document.body.classList.add('scene'); put(e, '.title .ur', M.ur); put(e, '.title strong', M.title); put(e, '.title em', `Mission ${MISSIONS.indexOf(M) + 1}, ${M.level.toLowerCase()}`); e.classList.add('titled'); this.say(null);
  }
  /** Round and round you. */
  round(W) { Object.assign(this, { W, kind: 'round', t: 0, on: true, a: Math.random() * 6 }); this.el.hidden = true; document.body.classList.add('scene'); }
  say(L) { const e = this.el.querySelector('.line'), { M, p, W } = this; e.classList.toggle('show', !!L); p.say = !!L && L[0] === 0; W.pose = L && L[0] === 1 ? 'talk' : 'idle'; if (!L) return; put(e, 'b', L[0] ? 'You' : M.who); put(e, '.en', L[1]); put(e, '.ur', L[2]); this.long = 1.5 + L[1].length * 0.055; }
  next() { if (this.kind !== 'talk' || !this.on || (this.i < 0 && this.t < 0.5)) return; this.el.classList.remove('titled'); this.i++; this.t = 0; const L = this.M.scene[this.i]; if (!L) { this.stop(); return; } this.say(L); this.E.click(); }
  stop() { if (!this.on) return; this.on = false; if (this.kind === 'talk') { this.p.say = false; this.W.pose = undefined; this.el.hidden = true; const d = this.done; this.done = null; d?.(); } }
  end() { this.on = false; this.done = null; if (this.W) this.W.pose = undefined; this.el.hidden = true; document.body.classList.remove('scene'); }
  tick(dt) { this.t += dt; if (this.kind === 'talk' && this.on && this.t > (this.i < 0 ? 3.4 : this.long)) this.next(); }
  camera(cam) {
    const { W, p, t } = this; if (this.kind === 'round') { const a = this.a + t * 0.16, d = 5.4 + Math.min(1, t * 0.5), up = 1.9; let r = d; for (let k = 1; k <= 10; k++) { const q = (d * k) / 10; if (this.E.blocked(W.x + Math.sin(a) * q, W.y + up, W.z + Math.cos(a) * q)) { r = Math.max(2.2, q - 0.8); break; } } cam.position.set(W.x + Math.sin(a) * r, W.y + up, W.z + Math.cos(a) * r); cam.lookAt(W.x, W.y + 0.9, W.z); cam.fov = 46; cam.updateProjectionMatrix(); return; }
    const f = p.yaw, s = Math.sin(f), c = Math.cos(f); // the one with the job faces the road, where there is room for a camera
    if (this.i < 0) { const u = smooth(0, 3.4, t), d = 15 - 9.5 * u, h = 7.2 - 5.2 * u; cam.position.set(p.x + Math.sin(f + 0.34 - 0.2 * u) * d, p.y + h, p.z + Math.cos(f + 0.34 - 0.2 * u) * d); cam.lookAt(p.x + s * 0.6, p.y + 1.35, p.z + c * 0.6); cam.fov = 42; }
    else { const you = this.M.scene[Math.min(this.i, this.M.scene.length - 1)][0] === 1, A = you ? W : p, B = you ? p : W, dx = B.x - A.x, dz = B.z - A.z, l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l, side = you ? 0.52 : -0.52, k = clamp(t * 0.05, 0, 0.25), d = l + 0.55 - k, tall = A === p && p.woman ? 1.42 : 1.56; cam.position.set(A.x + ux * d + uz * side, A.y + tall + 0.1, A.z + uz * d - ux * side); cam.lookAt(A.x + uz * 0.08, A.y + tall - 0.09, A.z - ux * 0.08); cam.fov = 33; }
    cam.updateProjectionMatrix();
  }
}
/** The list behind Start Game. `open` missions are the ones up to and including the first not yet done. */
export class Board {
  constructor(E) { this.E = E; this.el = $('#missions'); this.list = this.el.querySelector('ol'); this.el.addEventListener('click', (e) => { if (e.target === this.el || e.target.closest('.done')) this.close(); }); }
  get done() { return clamp(this.E.store.get('missions', 0), 0, MISSIONS.length); }
  get shown() { return !this.el.hidden; }
  open() {
    const n = this.done; this.list.replaceChildren(...MISSIONS.map((M, i) => { const li = document.createElement('li'), b = document.createElement('button'), shut = i > n, past = i < n, mk = (tag, cls, t) => { const e = document.createElement(tag); if (cls) e.className = cls; e.textContent = t; b.append(e); return e; }; b.className = `card ${M.level.toLowerCase()}${shut ? ' shut' : past ? ' past' : ' next'}`; b.disabled = shut; mk('i', '', String(i + 1)); mk('em', '', M.level); const u = mk('span', 'ur', M.ur); u.lang = 'ur'; u.dir = 'rtl'; mk('strong', '', M.title); mk('p', '', M.brief); mk('small', '', `Rs ${M.pay.toLocaleString('en')}`); mk('b', '', shut ? `Locked. Clear mission ${i} first` : past ? 'Cleared. Play again' : 'Play'); b.addEventListener('click', () => this.E.start(i)); li.append(b); return li; }));
    put(this.el, 'header span', n === MISSIONS.length ? 'All three cleared' : `${n} of ${MISSIONS.length} cleared`); this.el.hidden = false; this.list.querySelector('.next, .past')?.focus();
  }
  close() { this.el.hidden = true; }
}
/** Mission passed, or not. */
export class Result {
  constructor(E) { this.E = E; this.el = $('#result'); }
  show(pass, M, { pay = 0, why = '', bonus = 0, last = false, next = null, retry, list, free, cp = false }) {
    const e = this.el; e.className = pass ? 'pass' : 'fail'; put(e, '.ur', pass ? 'مشن مکمل!' : 'مشن ناکام!'); put(e, 'strong', pass ? 'Mission passed!' : 'Mission failed!'); put(e, '.cash', pass ? `Rs ${pay.toLocaleString('en')}` : why); put(e, '.izzat', pass ? `Izzat +${bonus}` : ''); const q = e.querySelector('blockquote'); q.hidden = !pass; if (pass) { put(q, '.en', `${M.who}: “${M.end[0]}”`); put(q, '.ur2', M.end[1]); } put(e, '.news', pass ? (last ? 'You have cleared every mission. Karachi is yours!' : next ? `Mission ${next.n} is open: ${next.title}, ${next.level.toLowerCase()}` : '') : cp ? 'You start again from the last checkpoint.' : '');
    const nav = e.querySelector('nav'), B = pass ? [[next ? 'Next mission' : 'Missions', next ? next.go : list], ['Free ride', free], ...(next ? [['Missions', list]] : [])] : [['Try again', retry], ['Missions', list], ['Free ride', free]]; nav.replaceChildren(...B.map(([t, f], i) => { const b = document.createElement('button'); b.textContent = t; if (!i) b.className = 'main'; b.addEventListener('click', f); return b; })); this.first = B[0][1]; e.hidden = false; this.at = performance.now();
  }
  get shown() { return !this.el.hidden; }
  hide() { this.el.hidden = true; }
}
