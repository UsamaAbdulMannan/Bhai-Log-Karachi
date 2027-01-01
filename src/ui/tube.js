// Songs that live on YouTube play in YouTube's own player, on screen, as YouTube asks. Nothing is loaded from there until one is chosen.
const SMALL = () => innerHeight <= 560, HOST = 'https://www.youtube-nocookie.com';
export class Tube {
  /** bad(song, offline): it could not be played. closed(): the player was closed by hand. */
  constructor(el, { bad, closed }) {
    this.el = el; this.box = el.querySelector('div'); this.bad = bad; this.vol = 55; el.querySelector('button').addEventListener('click', () => closed());
    addEventListener('blur', () => setTimeout(() => { if (this.f && document.activeElement === this.f) { this.f.blur(); focus(); } }, 700)); // the keys go back to the game after a click on the player
    addEventListener('message', (e) => { if (!this.f || e.source !== this.f.contentWindow || e.origin !== HOST) return; let d; try { d = JSON.parse(e.data); } catch { return; } if (!this.heard) { this.heard = true; clearInterval(this.hello); this.volume(this.vol); } if (d.event === 'onError') this._fail(false); });
  }
  play(T) { this.stop(); this.T = T; this.alt = false; this.show(); }
  /** On a phone the player would sit on the menu's buttons, so there it waits for the ride to start. */
  show() { if (!this.T || this.f || (SMALL() && !document.body.classList.contains('play'))) return; this._load(this.alt ? this.T.alt : this.T.yt); }
  rest() { if (SMALL()) this._drop(); }
  _load(id) {
    this._drop(); const f = (this.f = document.createElement('iframe')); this.heard = false; f.title = `${this.T.name}, on YouTube`; f.allow = 'autoplay; encrypted-media; picture-in-picture'; f.referrerPolicy = 'strict-origin-when-cross-origin'; f.src = `${HOST}/embed/${id}?autoplay=1&loop=1&playlist=${id}&playsinline=1&rel=0&enablejsapi=1&origin=${encodeURIComponent(location.origin)}`;
    this.box.replaceChildren(f); this.el.hidden = false; document.body.classList.add('tube'); this.hello = setInterval(() => f.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1 }), HOST), 400); this.wait = setTimeout(() => { if (!this.heard) this._fail(true); }, 12000);
  }
  _fail(offline) { if (!offline && !this.alt && this.T.alt) { this.alt = true; this._load(this.T.alt); return; } const T = this.T; this.stop(); this.bad(T, offline); }
  _say(func, args = []) { this.f?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args }), HOST); }
  volume(v) { this.vol = v; this._say(v ? 'unMute' : 'mute'); this._say('setVolume', [v]); }
  _drop() { clearInterval(this.hello); clearTimeout(this.wait); this.f?.remove(); this.f = null; this.el.hidden = true; document.body.classList.remove('tube'); }
  stop() { this._drop(); this.T = null; }
}
