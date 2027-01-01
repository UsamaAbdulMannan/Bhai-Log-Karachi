/** Famous places announce themselves in the corner: once when one is near, and again when you have reached it. */
const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.6A2.6 2.6 0 1 1 12 6.4a2.6 2.6 0 0 1 0 5.2Z"/></svg>', TICK = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12.6 4.6 4.7L19.4 7" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const NEAR = 85, HERE = 17, AGAIN = 320;
export class Nearby {
  /** list: { name, ur, road, x, z, r }, where r is how far the building itself reaches. */
  constructor(el, list) { this.el = el; this.list = list.map((p) => ({ ...p, st: 0 })); this.up = 0; this.rest = 0; }
  _gap(p, W) { return Math.hypot(p.x - W.x, p.z - W.z) - p.r; }
  _say(p, here, W, yaw) {
    const a = Math.atan2(p.x - W.x, p.z - W.z) - yaw, t = Math.atan2(Math.sin(a), Math.cos(a)), side = Math.abs(t) < 0.38 ? 'Straight ahead' : Math.abs(t) > 2.5 ? 'Behind you' : t > 0 ? 'On your left' : 'On your right';
    const [i, d] = this.el.children; i.innerHTML = here ? TICK : PIN; d.children[0].textContent = here ? `You’ve reached ${p.name}` : `${p.name} is near`; d.children[1].textContent = here ? p.road ?? '' : side; d.children[2].textContent = here ? p.ur ?? '' : '';
    this.el.classList.toggle('here', here); this.el.classList.add('show'); this.up = here ? 4.5 : 4; this.rest = here ? 1.2 : 2.6; this.now = p; p.st = here ? 2 : 1;
  }
  /** Called a few times a second with the player's position and heading. */
  update(dt, W, yaw, on = true) {
    if (this.up > 0 && ((this.up -= dt) <= 0 || this._gap(this.now, W) > NEAR + 30)) { this.el.classList.remove('show'); this.now = null; this.up = 0; } if (this.rest > 0) this.rest -= dt; if (!on) return;
    let here = null, near = null, hd = HERE, nd = NEAR; for (const p of this.list) { const d = this._gap(p, W); if (d > AGAIN) { p.st = 0; continue; } if (p.st < 2 && d < hd) { hd = d; here = p; } else if (!p.st && d < nd) { const a = Math.atan2(p.x - W.x, p.z - W.z) - yaw; if (Math.cos(a) > 0.1) { nd = d; near = p; } } }
    if (here && (this.now === here || this.rest <= 0)) this._say(here, true, W, yaw); else if (near && this.rest <= 0 && this.up <= 0) this._say(near, false, W, yaw);
  }
}
