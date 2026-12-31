// What happens when you try something in a shop before paying for it.
const TASTE = ['Fresh and hot. One bite is free.', 'Full of flavour, worth the price.', 'Good masala, not too much oil.', 'Tastes like home.'], SIP = ['Ice cold. One sip is free.', 'Just right, not too sweet.', 'Fresh today.'];
/** Item: how you hold it, what you notice, and extras (glow, a sound, a warning that it is not much good). */
const LOOK = {
  'Steel torch': ['aim', 'Strong white beam, it lights the whole back wall.'], 'Cheap torch': ['aim', 'Weak, yellow, and it flickers. You get what you pay for.'], 'Tool kit': ['aim', 'Solid steel spanners, nothing rattles.'], Padlock: ['aim', 'Heavy brass, and the key turns smoothly.'],
  Smartphone: ['aim', 'Bright screen, loud ringtone, box sealed.', { glow: 1, ring: true }], 'Used phone': ['aim', 'It rings, but the screen is dim and cracked.', { glow: 0.25, ring: true }], Charger: ['aim', 'Fits your phone and starts charging at once.'], 'Phone cover': ['aim', 'Snug fit, and it covers the corners.'],
  'Urdu digest': ['aim', 'You read the first page. Now you want to know who did it.'], 'Map of Karachi': ['aim', 'Every lane from Keamari to Gulshan is on it.'], 'Register and pen': ['aim', 'Smooth pages, and the pen writes first time.'], 'Cricket magazine': ['aim', 'A big poster in the middle. Nice.'],
  'Engine oil': ['aim', 'Sealed cap, right grade for a bike.'], 'Chain lube': ['aim', 'One spray and the chain goes quiet.'], 'Hair cream': ['aim', 'Smells of coconut, not sticky.'], 'Hand fan': ['aim', 'Good strong breeze on full speed.', { whir: true }], 'UPS battery': ['aim', 'The meter shows a full charge.'], 'LED bulb': ['aim', 'Lights up at once, clean white light.', { glow: 1.6 }],
  'Puncture repair kit': ['aim', 'Patches, glue and a pump valve, all there.'], 'New tyre tube': ['aim', 'Holds air, no leaks in the water bucket.'], Gajra: ['aim', 'Fresh motia, you can smell it from here.'], 'Rose bouquet': ['aim', 'Picked this morning, still wet.'], 'Phool patti': ['aim', 'Soft petals, no stems.'],
  'Wrist watch': ['aim', 'Keeps good time, and the strap fits.', { tick: true }], 'Watch battery': ['aim', 'Tested in the shop: a full 1.5 volts.'], 'Tea set': ['aim', 'No chips, and it rings when you tap it.'], 'Water cooler': ['aim', 'No leaks, and the tap closes tight.'], Karahi: ['aim', 'Thick iron, sits flat on the stove.'],
  'Head massage': ['idle', 'Two minutes free. Your shoulders drop already.'],
};
const SKIP = /^(Mobile load|Air and polish|Passport photos|Framed family photo)/;
/** What trying this item looks like, or null if there is nothing to try. */
export function trialOf(q, kind) {
  const [en, , , hp, eg, colour, shape, does = {}] = q; if (SKIP.test(en)) return null; const n = [...en].reduce((a, c) => a + c.charCodeAt(0), 0);
  if (does.wear) return { clip: 'idle', dist: 2.35, high: 1.2, say: 'Good fit. Drag to see it from the side.' }; if (does.hat) return { clip: 'idle', dist: 1.3, high: 1.6, hat: does.hat, say: 'Snug on the ears, and the visor is clear.' }; if (does.paint) return { clip: 'idle', street: true, say: 'A test coat. Drag to look around it.' };
  if (does.look?.shoe) return { clip: 'walk', dist: 1.9, high: 0.62, say: does.shoes > 1.1 ? 'Light and springy. You will run faster.' : 'Comfortable, and a little quicker than your old pair.' }; if (does.look) return { clip: 'idle', dist: 1.15, high: 1.6, snip: true, say: 'That is how it will look. Drag to check the sides.', keep: 'Keep it', drop: 'Change it back' };
  if (does.torch) return { clip: 'aim', dist: 2.6, torch: does.torch, say: LOOK[en]?.[1] ?? '' }; if (kind === 'pharmacy') return { clip: 'aim', dist: 1.7, high: 1.42, hold: [colour, shape], say: `Sealed pack, expires 2028. ${hp ? `Gives ${hp} health.` : ''}` };
  const L = LOOK[en]; if (L) return { clip: L[0], dist: 1.75, high: 1.42, hold: L[0] === 'idle' ? null : [colour, shape, L[2]?.glow], say: L[1], ...L[2], glow: undefined }; if (hp || eg) return { clip: 'smoke', dist: 1.8, high: 1.42, hold: [colour, shape], say: (shape === 'plate' || shape === 'box' ? TASTE : SIP)[n % (shape === 'plate' || shape === 'box' ? 4 : 3)] };
  return { clip: 'aim', dist: 1.75, high: 1.42, hold: [colour, shape], say: 'Feels well made.' };
}
