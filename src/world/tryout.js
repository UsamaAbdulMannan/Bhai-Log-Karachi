// What happens when you try something in a shop before paying for it.
const TASTE = ['Fresh and hot. One bite is free.', 'Full of flavour, worth the price.', 'Good masala, not too much oil.', 'Tastes like home.'], SIP = ['Ice cold. One sip is free.', 'Just right, not too sweet.', 'Fresh today.'];
/** Item: how you hold it, what you notice, and extras (glow, a sound, a warning that it is not much good). */
const LOOK = {
  'Steel torch': ['look', 'Strong white beam, it lights the whole back wall.'], 'Cheap torch': ['look', 'Weak, yellow, and it flickers. You get what you pay for.'], 'Tool kit': ['look', 'Solid steel spanners, nothing rattles.'], Padlock: ['look', 'Heavy brass, and the key turns smoothly.'],
  Smartphone: ['look', 'Bright screen, loud ringtone, box sealed.', { glow: 1, ring: true }], 'Used phone': ['look', 'It rings, but the screen is dim and cracked.', { glow: 0.25, ring: true }], Charger: ['look', 'Fits your phone and starts charging at once.'], 'Phone cover': ['look', 'Snug fit, and it covers the corners.'],
  'Urdu digest': ['look', 'You read the first page. Now you want to know who did it.'], 'Map of Karachi': ['look', 'Every lane from Keamari to Gulshan is on it.'], 'Register and pen': ['look', 'Smooth pages, and the pen writes first time.'], 'Cricket magazine': ['look', 'A big poster in the middle. Nice.'],
  'Engine oil': ['look', 'Sealed cap, right grade for a bike.'], 'Chain lube': ['look', 'One spray and the chain goes quiet.'], 'Hair cream': ['look', 'Smells of coconut, not sticky.'], 'Hand fan': ['look', 'Good strong breeze on full speed.', { whir: true }], 'UPS battery': ['look', 'The meter shows a full charge.'], 'LED bulb': ['look', 'Lights up at once, clean white light.', { glow: 1.6 }],
  'Puncture repair kit': ['look', 'Patches, glue and a pump valve, all there.'], 'New tyre tube': ['look', 'Holds air, no leaks in the water bucket.'], Gajra: ['look', 'Fresh motia, you can smell it from here.'], 'Rose bouquet': ['look', 'Picked this morning, still wet.'], 'Phool patti': ['look', 'Soft petals, no stems.'],
  'Wrist watch': ['look', 'Keeps good time, and the strap fits.', { tick: true }], 'Watch battery': ['look', 'Tested in the shop: a full 1.5 volts.'], 'Tea set': ['look', 'No chips, and it rings when you tap it.'], 'Water cooler': ['look', 'No leaks, and the tap closes tight.'], Karahi: ['look', 'Thick iron, sits flat on the stove.'],
  'Head massage': ['idle', 'Two minutes free. Your shoulders drop already.'],
};
const SKIP = /^(Mobile load|Air and polish|Passport photos|Framed family photo)/;
/** What trying this item looks like, or null if there is nothing to try. */
export function trialOf(q, kind) {
  const [en, , , hp, eg, colour, shape, does = {}] = q; if (SKIP.test(en)) return null; const n = [...en].reduce((a, c) => a + c.charCodeAt(0), 0);
  if (does.wear) return { clip: 'idle', dist: 2.35, high: 1.2, say: 'Good fit. Drag to see it from the side.' }; if (does.hat) return { clip: 'idle', dist: 1.3, high: 1.6, hat: does.hat, say: 'Snug on the ears, and the visor is clear.' }; if (does.paint) return { clip: 'idle', street: true, say: 'A test coat. Drag to look around it.' };
  if (does.look?.shoe) return { clip: 'walk', dist: 1.9, high: 0.62, say: does.shoes > 1.1 ? 'Light and springy. You will run faster.' : 'Comfortable, and a little quicker than your old pair.' }; if (does.look) return { clip: 'idle', dist: 1.15, high: 1.6, snip: true, say: 'That is how it will look. Drag to check the sides.', keep: 'Keep it', drop: 'Change it back' };
  if (does.torch) return { clip: 'beam', dist: 2.6, torch: does.torch, say: LOOK[en]?.[1] ?? '' }; if (kind === 'pharmacy') return { clip: 'look', dist: 1.7, high: 1.42, hold: [colour, shape], say: `Sealed pack, expires 2028. ${hp ? `Gives ${hp} health.` : ''}` };
  const L = LOOK[en]; if (L) return { clip: L[0], dist: 1.75, high: 1.42, hold: L[0] === 'idle' ? null : [colour, shape, L[2]?.glow], say: L[1], ...L[2], glow: undefined }; if (hp || eg) return { clip: shape === 'plate' ? 'eat' : 'sip', dist: 1.7, high: 1.36, hold: [colour, shape], say: (shape === 'plate' || shape === 'box' ? TASTE : SIP)[n % (shape === 'plate' || shape === 'box' ? 4 : 3)] };
  return { clip: 'look', dist: 1.75, high: 1.42, hold: [colour, shape], say: 'Feels well made.' };
}
