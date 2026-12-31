// Karachi, compressed 1:5. Positions come from real coordinates:
//   x = (lon - 67.03) * 20200,  z = -(lat - 24.845) * 22200   (x east, z south)
// so the landmarks sit where they should relative to each other.

export const HALF = 1800;     // terrain half extent
export const LIMIT = 1300;    // drivable half extent
export const SEA = -1.6;      // sea level; the city sits at y = 0

export const NODES = {
  TOWER: [-675, -84, { ring: 11 }], KEA: [-985, 110], KEA2: [-1035, 430],
  PIDC: [-190, -40], METRO: [70, -130], FRE: [80, -5],
  KMC: [-384, -311], CAPRI: [-60, -480], NUMA: [110, -560], EMP: [10, -370],
  TT: [75, 249, { ring: 13 }], DT: [70, 520, { ring: 13 }], SHR: [60, 740], SV0: [40, 925],
  SV1: [420, 985], SV2: [820, 1080], SV3: [1150, 1185],
  BB: [-210, 490], SUNE: [780, 215], FTC: [640, -270], NURS: [890, -395],
  KARSAZ: [1130, -640], EAST: [1285, -770], STAD: [1000, -1040], HSQ: [740, -960],
  GUR: [460, -700], NAZ: [-80, -1000], LY: [-560, -560], NW: [-1010, -640],
  DH1: [760, 610], DH2: [1120, 730], KOR: [1160, 250], KORE: [1290, 60],
};

// [name, a, b, type, mid points, flyover {from, to, ramp, h} in metres along the road]
export const EDGES = [
  ['I.I. Chundrigar Road', 'TOWER', 'PIDC', 'major', [[-430, -62]]],
  ['Dr Ziauddin Road', 'PIDC', 'METRO', 'major', [[-60, -78]]],
  ['M.A. Jinnah Road', 'TOWER', 'KMC', 'major', [[-540, -205]]],
  ['M.A. Jinnah Road', 'KMC', 'CAPRI', 'major', [[-222, -397]]],
  ['M.A. Jinnah Road', 'CAPRI', 'NUMA', 'major', []],
  ['M.A. Jinnah Road Extension', 'NUMA', 'GUR', 'major', [[290, -606]]],
  ['Native Jetty Bridge', 'TOWER', 'KEA', 'major', [[-830, -20]], { from: 48, to: 300, ramp: 72, h: 6 }],
  ['Keamari Road', 'KEA', 'KEA2', 'second', [[-1030, 260]]],
  ['Preedy Street', 'CAPRI', 'EMP', 'second', []],
  ['Garden Road', 'EMP', 'NUMA', 'second', [[34, -470]]],
  ['Abdullah Haroon Road', 'EMP', 'METRO', 'second', [[45, -250]]],
  ['Club Road', 'METRO', 'FRE', 'major', []],
  ['Clifton Bridge', 'FRE', 'TT', 'major', [], { from: 18, to: 218, ramp: 78, h: 6.2 }],
  ['Clifton Road', 'TT', 'DT', 'major', []],
  ['Shahrah-e-Firdousi', 'DT', 'SHR', 'major', []],
  ['Sea View Avenue', 'SHR', 'SV0', 'major', []],
  ['Sea View Road', 'SV0', 'SV1', 'major', [[220, 945]]],
  ['Sea View Road', 'SV1', 'SV2', 'major', [[620, 1030]]],
  ['Sea View Road', 'SV2', 'SV3', 'major', [[990, 1130]]],
  ['Mai Kolachi Bypass', 'TOWER', 'BB', 'major', [[-612, 110], [-430, 340]]],
  ['Khayaban-e-Roomi', 'BB', 'DT', 'major', [[-70, 515]]],
  ['Sunset Boulevard', 'TT', 'SUNE', 'major', [[430, 225]]],
  ['Korangi Road', 'SUNE', 'KOR', 'major', [[970, 260]]],
  ['Korangi Road', 'KOR', 'KORE', 'second', []],
  ['KPT Interchange', 'SUNE', 'FTC', 'major', [], { from: 268, to: 472, ramp: 76, h: 6.2 }],
  ['Shahrah-e-Faisal', 'METRO', 'FTC', 'major', [[340, -215]]],
  ['Shahrah-e-Faisal', 'FTC', 'NURS', 'major', []],
  ['Shahrah-e-Faisal', 'NURS', 'KARSAZ', 'major', [[1020, -500]]],
  ['Shahrah-e-Faisal', 'KARSAZ', 'EAST', 'major', []],
  ['Stadium Road', 'KARSAZ', 'STAD', 'second', [[1090, -850]]],
  ['University Road', 'HSQ', 'STAD', 'major', []],
  ['University Road', 'GUR', 'HSQ', 'major', [[610, -820]]],
  ['Shaheed-e-Millat Road', 'GUR', 'NURS', 'second', [[680, -510]]],
  ['Business Recorder Road', 'CAPRI', 'NAZ', 'second', [[-90, -740]]],
  ['Shahrah-e-Pakistan', 'NAZ', 'HSQ', 'second', [[340, -1080]]],
  ['Mauripur Road', 'KMC', 'LY', 'second', [[-490, -420]]],
  ['Lyari Expressway', 'LY', 'NAZ', 'second', [[-370, -860]]],
  ['Mauripur Road', 'LY', 'NW', 'second', [[-780, -640]]],
  ['Khayaban-e-Shamsheer', 'DT', 'DH1', 'second', [[420, 545]]],
  ['Khayaban-e-Ittehad', 'DH1', 'DH2', 'second', []],
  ['Khayaban-e-Shaheen', 'SUNE', 'DH1', 'second', []],
  ['Khayaban-e-Seher', 'DH1', 'SV2', 'second', [[790, 850]]],
  ['Phase 8 Road', 'DH2', 'SV3', 'second', []],
  ['Phase 7 Road', 'KOR', 'DH2', 'second', []],
];

export const RAIL = [[-600, 28], [-420, 24], [-180, 58], [76, 118], [330, -40], [690, -150], [960, -300], [1210, -520], [1780, -900]];

export const LAND = [
  // mainland
  [[-2600, -2600], [2600, -2600], [2600, 1700], [1800, 1470], [1350, 1345], [1000, 1236], [600, 1125], [250, 1052], [60, 1024],
    [-60, 1012], [-220, 985], [-330, 900], [-370, 760], [-345, 640], [-420, 545], [-560, 420], [-700, 230], [-752, 60], [-765, -20], [-765, -120],
    [-900, -260], [-1100, -330], [-1400, -300], [-2600, -420]],
  // Keamari
  [[-890, -30], [-850, 60], [-868, 260], [-915, 520], [-980, 600], [-1090, 610], [-1180, 480], [-1180, 200], [-1090, 30], [-985, -45]],
  // Manora
  [[-980, 900], [-900, 960], [-930, 1050], [-1060, 1090], [-1260, 1050], [-1500, 960], [-1520, 930], [-1200, 960]],
];

// x, z, street angle, style, block [w, d], street width, density
export const DISTRICTS = [
  [-560, -250, -0.47, 'old', [74, 46], 7, 0.97],
  [-560, -760, -0.6, 'low', [66, 40], 6, 0.97],
  [-1000, -560, -0.1, 'low', [66, 40], 6, 0.9],
  [-1000, -1000, -0.1, 'low', [70, 42], 6, 0.85],
  [-140, -290, -0.47, 'old', [80, 50], 7.5, 0.97],
  [-420, -60, -0.09, 'office', [96, 58], 8, 0.9],
  [280, -330, -0.33, 'apt', [90, 54], 8, 0.88],
  [-60, 380, 0, 'apt', [92, 54], 8, 0.88],
  [-160, 700, 0, 'apt', [92, 54], 8, 0.9],
  [280, 380, 0, 'house', [92, 58], 8, 0.95],
  [280, 100, -0.28, 'apt', [92, 56], 8, 0.85],
  [420, 720, 0.13, 'house', [96, 60], 8, 0.95],
  [560, 420, 0, 'house', [92, 58], 8, 0.95],
  [1000, 480, 0.02, 'house', [92, 58], 8, 0.95],
  [620, 900, 0.24, 'house', [92, 60], 8, 0.95],
  [1020, 960, 0.28, 'house', [92, 60], 8, 0.95],
  [470, 0, -0.32, 'low', [80, 46], 7, 0.9],
  [1000, 40, 0.1, 'low', [80, 46], 7, 0.92],
  [560, -430, -0.32, 'apt', [88, 54], 8, 0.92],
  [860, -640, -0.7, 'apt', [88, 56], 8, 0.9],
  [1250, -340, -0.6, 'low', [84, 50], 7, 0.9],
  [1230, -1000, -0.5, 'apt', [92, 56], 8, 0.88],
  [620, -1150, -0.2, 'apt', [92, 56], 8, 0.9],
  [200, -900, -0.1, 'low', [80, 46], 7, 0.94],
  [-200, -640, -0.05, 'old', [80, 48], 7, 0.95],
  [-200, -1150, -0.05, 'low', [84, 48], 7, 0.94],
];

// Landmarks: key, centre, facing yaw (direction its front looks), clear radius.
export const LANDMARKS = {
  mazar: { name: 'Mazar-e-Quaid', ur: 'مزارِ قائد', pos: [250, -745], yaw: 0.28, r: 100, park: true },
  empress: { name: 'Empress Market', ur: 'ایمپریس مارکیٹ', pos: [84, -396], yaw: -1.35, r: 54 },
  kmc: { name: 'KMC Building', ur: 'کے ایم سی', pos: [-250, -452], yaw: 0.48, r: 50 },
  hbl: { name: 'Habib Bank Plaza', ur: 'حبیب بینک پلازہ', pos: [-430, -112], yaw: 0, r: 32 },
  frere: { name: 'Frere Hall', ur: 'فریئر ہال', pos: [160, -62], yaw: -1.5, r: 54, park: true },
  tower: { name: 'Merewether Tower', ur: 'میری ویدر ٹاور', pos: [-675, -84], yaw: 0.4, r: 14 },
  teen: { name: 'Teen Talwar', ur: 'تین تلوار', pos: [75, 249], yaw: 0, r: 14 },
  doT: { name: 'Do Talwar', ur: 'دو تلوار', pos: [70, 520], yaw: 0, r: 14 },
  mohatta: { name: 'Mohatta Palace', ur: 'موہٹہ پیلس', pos: [146, 655], yaw: -1.52, r: 46, park: true },
  shrine: { name: 'Abdullah Shah Ghazi Shrine', ur: 'عبداللہ شاہ غازی', pos: [-32, 712], yaw: 1.5, r: 46 },
  icon: { name: 'Icon Tower', ur: 'آئیکون ٹاور', pos: [-36, 836], yaw: 1.5, r: 42 },
  dolmen: { name: 'Clifton Twin Towers', ur: 'کلفٹن', pos: [-120, 925], yaw: 0.1, r: 52 },
  bagh: { name: 'Bagh Ibne Qasim', ur: 'باغ ابنِ قاسم', pos: [168, 836], yaw: 0, r: 74, park: true },
  tooba: { name: 'Masjid-e-Tooba', ur: 'مسجدِ طوبیٰ', pos: [872, 140], yaw: 0.3, r: 66, park: true },
  stadium: { name: 'National Stadium', ur: 'نیشنل اسٹیڈیم', pos: [905, -880], yaw: 0, r: 88 },
};

// Open ground between a landmark and the road, so you can see it as you arrive: [key, x, z, half width].
export const VIEWS = [
  ['mazar', 290, -606, 86], ['mazar', 128, -640, 60], ['empress', 10, -370, 46], ['kmc', -222, -397, 44], ['frere', 78, -50, 46], ['mohatta', 62, 655, 42],
  ['shrine', 62, 712, 40], ['icon', 50, 836, 36], ['tooba', 772, 185, 46], ['stadium', 870, -1000, 66], ['hbl', -430, -62, 26], ['bagh', 50, 836, 62], ['bagh', 210, 945, 66], ['dolmen', -60, 1000, 60],
];

// The rally: node or [x, z] on a road, landmark name and a line about it.
export const CHECKPOINTS = [
  { at: [60, 720], name: 'Clifton', ur: 'کلفٹن', note: 'The shrine of Abdullah Shah Ghazi, an 8th-century Sufi saint, stands on its hill above the sea.' },
  { at: [70, 474], name: 'Do Talwar', ur: 'دو تلوار', note: 'Two swords. Every Clifton direction begins with “from Do Talwar…”' },
  { at: [75, 292], name: 'Teen Talwar', ur: 'تین تلوار', note: 'Three marble swords for Unity, Faith and Discipline.' },
  { at: [78, -40], name: 'Frere Hall', ur: 'فریئر ہال', note: 'A Venetian-Gothic hall from 1865. Sadequain painted its ceiling.' },
  { at: [20, -335], name: 'Empress Market', ur: 'ایمپریس مارکیٹ', note: 'Saddar’s clock tower. Spices, dry fruit, and no parking since 1889.' },
  { at: [-222, -397], name: 'KMC Building', ur: 'کے ایم سی بلڈنگ', note: 'The old city hall and its clock tower, opened in 1932.' },
  { at: [-645, -112], name: 'Merewether Tower', ur: 'میری ویدر ٹاور', note: 'Known simply as “Tower” to every bus conductor in the city.' },
  { at: [-430, -62], name: 'I.I. Chundrigar Road', ur: 'آئی آئی چندریگر روڈ', note: 'Pakistan’s Wall Street. Habib Bank Plaza was the tallest building in the country for decades.' },
  { at: [290, -606], name: 'Mazar-e-Quaid', ur: 'مزارِ قائد', note: 'The white marble resting place of Muhammad Ali Jinnah.' },
  { at: [870, -1000], name: 'National Stadium', ur: 'نیشنل اسٹیڈیم', note: 'Home of Pakistan cricket since 1955.' },
  { at: [772, 190], name: 'Masjid-e-Tooba', ur: 'مسجدِ طوبیٰ', note: 'One huge dome and not a single pillar holding it up.' },
  { at: [330, 966], name: 'Sea View', ur: 'سی ویو', note: 'Back at the beach. Time for chai and a camel ride.' },
];
export const START = { at: [250, 952], toward: 'SV0' };

export const MAP_LABELS = [
  ['Arabian Sea', 'بحیرۂ عرب', 420, 1215], ['Karachi Harbour', '', -1130, -190], ['Keamari', 'کیماڑی', -1030, 540],
  ['Lyari', 'لیاری', -640, -800], ['Saddar', 'صدر', -110, -250], ['Clifton', 'کلفٹن', -170, 610], ['DHA', 'ڈیفنس', 520, 700],
  ['PECHS', '', 640, -400], ['Gulshan', 'گلشن', 420, -1180], ['Korangi', 'کورنگی', 1130, 110], ['Nazimabad', 'ناظم آباد', -240, -1130],
];
