// Your own songs. They are kept in this browser's own storage, on this device; nothing here sends them anywhere.
const open = () => new Promise((ok, no) => { const q = indexedDB.open('bhai-log', 1); q.onupgradeneeded = () => q.result.createObjectStore('songs', { keyPath: 'id', autoIncrement: true }); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const run = async (mode, f) => { const db = await open(); return new Promise((ok, no) => { const t = db.transaction('songs', mode), r = f(t.objectStore('songs')); t.oncomplete = () => { db.close(); ok(r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }); };
export const allSongs = () => run('readonly', (s) => s.getAll()), dropSong = (id) => run('readwrite', (s) => s.delete(id));
/** Resolves to the song as the radio wants it. If the browser will not store it, it still plays until the game is closed. */
let loose = -1;
export async function keepSong(file) { const q = { name: file.name.replace(/\.[a-z0-9]{2,5}$/i, '').replace(/_+/g, ' ').trim().slice(0, 60) || 'My song', blob: file }; try { return { ...q, id: await run('readwrite', (s) => s.add(q)) }; } catch { return { ...q, id: loose--, loose: true }; } }

import { ELSEWHERE } from './music.js';
/** The list of songs: pick one, add your own, or turn the music off. */
export class SongList {
  constructor(el, sound, changed) {
    this.el = el; this.sound = sound; this.changed = changed; this.list = el.querySelector('ol'); this.say = el.querySelector('footer'); const pick = el.querySelector('input');
    el.querySelector('.add').addEventListener('click', () => pick.click()); pick.addEventListener('change', () => { this.add([...pick.files]); pick.value = ''; });
    el.addEventListener('click', (e) => { if (e.target === el) this.close(); }); el.querySelector('.done').addEventListener('click', () => this.close()); sound.bad = (q) => { this.say.textContent = `This browser can’t play “${q.name}”. Try an MP3 or M4A.`; };
    allSongs().then((L) => { sound.mine = L; changed(); }).catch(() => { /* private mode: songs last until the game is closed */ });
  }
  async add(files) {
    const L = files.filter((f) => /^audio\//.test(f.type) || /\.(mp3|m4a|aac|ogg|oga|opus|wav|flac|webm)$/i.test(f.name)); if (!L.length) { if (files.length) this.say.textContent = 'Those don’t look like songs. Choose MP3 or M4A files.'; return; }
    let first = null; for (const f of L) { const q = await keepSong(f); this.sound.mine.push(q); first ??= q; } this.sound.pick(this.sound.list.indexOf(first)); this.say.textContent = `${L.length === 1 ? 'Added' : `Added ${L.length} songs`}. Press M while riding to change song.`; this.draw(); this.changed();
  }
  async drop(q) { const S = this.sound, on = S.list[S.track]; S.mine = S.mine.filter((m) => m !== q); if (on === q) S.pick(0); else S.track = S.list.indexOf(on); if (q.id > 0) await dropSong(q.id).catch(() => {}); this.draw(); this.changed(); }
  draw() {
    const S = this.sound, row = (i, name, ur, q) => { const li = document.createElement('li'), b = document.createElement('button'), on = S.track === i; b.className = 'pick'; b.setAttribute('aria-pressed', String(on)); const n = document.createElement('b'); n.textContent = name; b.append(n); if (ur) { const u = document.createElement('span'); u.className = 'ur'; u.lang = 'ur'; u.dir = 'rtl'; u.textContent = ur; b.append(u); } b.addEventListener('click', () => { S.start(); if (S.mode === 'off') S.setMode('all'); S.pick(i); this.draw(); this.changed(); }); li.append(b); if (q) { const x = document.createElement('button'); x.className = 'drop'; x.textContent = 'Remove'; x.setAttribute('aria-label', `Remove ${name}`); x.addEventListener('click', () => this.drop(q)); li.append(x); } return li; };
    const away = ELSEWHERE.map((t) => { const li = document.createElement('li'), l = document.createElement('a'), n = document.createElement('b'), m = document.createElement('small'), u = document.createElement('span'); l.className = 'pick'; l.href = `https://music.youtube.com/watch?v=${t.id}`; l.target = '_blank'; l.rel = 'noopener'; n.textContent = t.name; m.textContent = 'YouTube Music'; u.className = 'ur'; u.lang = 'ur'; u.dir = 'rtl'; u.textContent = t.ur; l.append(n, m, u); l.addEventListener('click', () => { S.pick(-1); this.say.textContent = `“${t.name}” opens in YouTube Music. The game’s own music is off so you can hear it.`; setTimeout(() => { this.draw(); this.changed(); }, 50); }); li.append(l); return li; });
    this.list.replaceChildren(...S.list.map((t, i) => row(i, t.name, t.ur, t.blob ? t : null)), row(-1, 'Music off', ''), ...away);
  }
  open() { this.say.textContent = ''; this.draw(); this.el.hidden = false; this.list.querySelector('[aria-pressed=true]')?.focus(); }
  close() { this.el.hidden = true; }
}
