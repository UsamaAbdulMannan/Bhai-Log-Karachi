import { clamp } from '../util.js';

export class Input {
  constructor(el, on) {
    this.k = new Set(); this.touch = { l: 0, r: 0, gas: 0, brake: 0, hand: 0 }; this.steerSm = 0; this.look = { yaw: 0, pitch: 0, t: 9, drag: false };
    const act = { KeyM: 'map', KeyV: 'camera', KeyC: 'ride', KeyT: 'time', KeyR: 'recover', KeyN: 'sound', KeyH: 'horn', Escape: 'pause', KeyP: 'pause', Enter: 'enter' }, drive = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
    addEventListener('keydown', (e) => { if (e.ctrlKey || e.metaKey || e.altKey) return; const onBtn = document.activeElement?.tagName === 'BUTTON'; if (drive.includes(e.code) && !(onBtn && e.code === 'Space')) e.preventDefault(); this.k.add(e.code); if (!e.repeat && act[e.code] && !(act[e.code] === 'enter' && onBtn)) on(act[e.code]); });
    addEventListener('keyup', (e) => this.k.delete(e.code)); addEventListener('blur', () => { this.k.clear(); for (const k in this.touch) this.touch[k] = 0; });
    for (const b of document.querySelectorAll('[data-hold]')) { const k = b.dataset.hold, set = (v) => (e) => { e.preventDefault(); this.touch[k] = v; b.classList.toggle('held', !!v); if (v) b.setPointerCapture?.(e.pointerId); }; b.addEventListener('pointerdown', set(1)); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(n, set(0)); b.addEventListener('contextmenu', (e) => e.preventDefault()); }
    let px, py; el.addEventListener('pointerdown', (e) => { this.look.drag = true; px = e.clientX; py = e.clientY; el.setPointerCapture(e.pointerId); }); el.addEventListener('pointermove', (e) => { if (!this.look.drag) return; this.look.yaw -= (e.clientX - px) * 0.0052; this.look.pitch = clamp(this.look.pitch + (e.clientY - py) * 0.0035, -0.32, 0.95); px = e.clientX; py = e.clientY; this.look.t = 0; }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => (this.look.drag = false));
    this.lastPad = [];
    this.pad = () => { const p = [...(navigator.getGamepads?.() ?? [])].find(Boolean); if (!p) return null; const b = (i) => p.buttons[i]?.value ?? 0; [[3, 'camera'], [1, 'recover'], [9, 'pause'], [8, 'map'], [2, 'horn']].forEach(([i, a]) => { const v = b(i) > 0.5; if (v && !this.lastPad[i]) on(a); this.lastPad[i] = v; }); const x = p.axes[0] ?? 0; return { steer: Math.abs(x) > 0.12 ? -x : 0, gas: b(7), brake: b(6), hand: b(0) > 0.5 }; };
  }
  read(dt) {
    const K = (...c) => (c.some((x) => this.k.has(x)) ? 1 : 0), T = this.touch, p = this.pad(); let st = K('KeyA', 'ArrowLeft') - K('KeyD', 'ArrowRight') + T.l - T.r; st = clamp(st, -1, 1); this.steerSm += clamp(st - this.steerSm, -dt * 6, dt * 6);
    const gas = Math.max(K('KeyW', 'ArrowUp'), T.gas, p?.gas ?? 0), br = Math.max(K('KeyS', 'ArrowDown'), T.brake, p?.brake ?? 0); return { steer: p?.steer || this.steerSm, throttle: br > 0.05 ? -br : gas, hand: !!(K('Space') || T.hand || p?.hand) };
  }
}
