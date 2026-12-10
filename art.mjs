import { WIDTH, HEIGHT, GROUND, LADDER_HEIGHT, SLEIGH_BOOST_SECONDS, clamp, animalPosition, dropPosition, goblinPosition, ladderReady, ladderX, sleighBoostPosition, sleighPosition, witchPosition, workerPosition } from './game.mjs';

const CREAM = '#fff1ab';
const GOLD = '#ffd26f';
const INK = '#20273b';
const COLORS = ['#ff8a83', '#ffdd7e', '#90eebb', '#9addff', '#dda8fa'];
const SNOW = ['#c2dcdf', '#e9f6ec'];
const BURSTS = new Set(['burst', 'fireworks', 'raid']);
const WITCH_LAUNCH_TIME = .64;
const PARACHUTE_START = .79;
const WITCH_ESCAPE_TIME = 4.35;
const TOOL_COLORS = { whack: '#ffad9a', save: '#ffe197', fix: '#a6ffce' };

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

function polygon(ctx, points, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(Math.round(points[0][0]), Math.round(points[0][1]));
  for (const [x, y] of points.slice(1)) ctx.lineTo(Math.round(x), Math.round(y));
  ctx.closePath();
  ctx.fill();
}

function sprite(ctx, x, y, rows, palette, mirror = false, scale = 1) {
  const width = Math.max(...rows.map((row) => row.length));
  const left = Math.round(x - width * scale / 2);
  const top = Math.round(y - rows.length * scale / 2);
  for (const [dy, row] of rows.entries()) {
    for (const [dx, code] of [...row].entries()) {
      if (palette[code]) rect(ctx, left + (mirror ? width - dx - 1 : dx) * scale, top + dy * scale, scale, scale, palette[code]);
    }
  }
}

const ICONS = {
  whack: {
    rows: ['....DDDDDD....', '...DHHHHHHD...', '..DHLLLLHHHD..', '..DHLLLLHHHD..', '...DHHHHHHD...', '....DDDBDD....', '......DBD.....', '.....DBD......', '....DBD.......', '...DBD........', '..DBD.........', '..DD..........'],
    palette: { D: '#563144', H: '#f88679', L: '#ffbd9c', B: '#ffd49c' },
  },
  save: {
    rows: ['....HHHH......', '...HLLLLH.....', '...HLLLLH.HH..', '...HLLLLHHLLH.', '...HLLLLLLLH..', '...HLLLLLLH...', '...HLLLLLLH...', '...HMMMLLLH...', '....HMMMMH....', '....HHHHHH....', '....CCLCC.....', '....CCCCC.....'],
    palette: { H: '#86604c', L: '#ffe5a0', M: '#edab64', C: '#b86d60' },
  },
  fix: {
    rows: ['........HH.H..', '.......HLLHLH.', '.......HLLLLH.', '.......HLLLLH.', '......HLLLLH..', '.....HLLLHH...', '....HLLLH.....', '...HLLLH......', '..HLLLH.......', '.HLLLH........', '.HLMH.........', '..HH..........'],
    palette: { H: '#356253', L: '#a4f1c2', M: '#72b59c' },
  },
};

const CREW = [
  '....RRRR....', '...RRRRRR...', '..WRRRRRR...', '...PPPPPN...', '...PEPPPN...', '....PPNN....', '..GGGGGGGG..', '.PGGHGGHGP..', '.PGGGGGGGP..', '..HHHHHHHH..', '...BB.BB....', '...BB.BB....', '..KKK.KKK...',
];
const CREW_COLORS = { R: '#eb746f', W: '#fff3b8', P: '#ffd5a4', N: '#a55e55', E: '#2a3040', G: '#6ac6a0', H: '#378272', B: '#4e6481', K: '#28344a' };
const ANIMALS = {
  squirrel: { rows: ['.OO.......O...', 'OOOO.....OO...', 'OLOO....OOO...', '.LOO...OLKO...', '..OOOOOOOOO...', '...OOLLOOOL...', '....OOOOORR...', '....O....O....'], palette: { O: '#cd7e64', L: '#ffc094', K: '#201f32', R: '#f1cea3' } },
  cat: { rows: ['............', 'BB.......B.B', 'BB.......BBW', '.BB.....BKBK', '..BBBBBBBBWB', '...BBWBWBWB.', '...B..B..B..', '..B...B..B..'], palette: { B: '#a98ab2', W: '#e4c5d4', K: '#242838' } },
  bird: { rows: ['.....BBB.....', '....BBBWB.G..', 'B..BBBBKKBGG.', 'BBBBBBBBBB...', '.BBBLBBBB....', '..BBBBBB.....', '....BB.BB....'], palette: { B: '#85b7d8', L: '#eaa39f', W: '#eef6d5', K: '#22253c', G: '#ffcc77' } },
  dog: { rows: ['..........DDD.', 'D........DDWDD', 'DD.......DKWWD', '.DDDDDDDDDDWWW', '..DWWWWDWWDDD.', '..DWWWWWWDD...', '..DD.DD.DD....', '.DD..D..D.....'], palette: { D: '#d18e5b', W: '#ffe0a5', K: '#282d3d' } },
};
const ANIMAL_CALLS = { squirrel: 'Squeak!', cat: 'Meow!', bird: 'Chirp!', dog: 'Woof!' };
const SANTA = [
  '....RRRRR....', '...RRRRRRR...', '..RRRRRRRRR..', '.WRRRRRRRRR..', '..WWWWWWWWW..', '..WPEPPEPWW..', '..WWPPPPWWW..', '...WWWPWWW...', '....WWWWW....', '..RRRRRRRRR..', '..RRRWRRRRR..', '...DDGDDDD...',
];
const SANTA_COLORS = { R: '#ef796e', W: '#ffedcb', P: '#ffbc8c', E: '#282635', D: '#3a293d', G: GOLD };
const ELF = ['.....GGG.....', '....GGGGG....', '...GGGGGGG...', '..GGGGGGGGG..', '...YYYYYYY...', '.PPPEPPEPPP..', '..PPPPPPPP...', '...PPPTPP....', '....PPPP.....', '...GGGGGGG...'];
const ELF_COLORS = { G: '#65d19b', Y: '#fbd77b', P: '#ffc89b', T: '#bc725e', E: '#203047' };
const WITCH = [
  '........HHHH......', '........HH........', '.......HVH........', '......HVVH........', '.....HVVVVH.......',
  '....HVVVVVH.......', '..HHHLLLHHHHH.....', '.HHHHHHHHHHHHH....', '....GGKGGHHD......', '...GGGGGGGGD......',
  '.....GKGGDDD......', '......VDVDDD......', '...G.VVVVVDVD.....', '...GGVVLVVDDVD....', '....VVVVVLDDDDV...',
  '......HVVVVDDDDV..', '.....HHVVVDDDDDDV.', '....DDDHHVDHHHHHH.',
];
const WITCH_COLORS = { H: '#39294f', L: '#f2a0d2', V: '#805ca8', G: '#b6e995', K: '#20253c', D: '#513765' };
const GOBLIN = [
  '....HHHHH....', '..HHHHHHHH...', '.GGGGGGGHH.G.', '.GRGKGKGGRGG.', '..GGGQGGGRG..', '...GGGWGGR...',
  '....GGGGG....', '..VVVVVVVVV..', '.GVVPPPVVVVG.', '.GGVPPPPVGGG.', '..GVVPPPVVG..', '...DDDDD.....',
  '...DD.DD.....', '..DDD.DDD....',
];
const GOBLIN_COLORS = { H: '#4c4963', G: '#a7db74', R: '#5a9d71', K: '#222943', Q: '#e0ec9a', W: '#fff0c3', V: '#754662', P: '#a56a64', D: '#3f3750' };

function star(ctx, x, y, size, lit = true) {
  const colors = lit ? { A: '#a37250', B: GOLD, C: CREAM, D: '#fffbd5' } : { A: '#405568', B: '#68828a', C: '#a4b9b4', D: '#bfcec5' };
  sprite(ctx, x, y, [
    '.....D.....', '.....D.....', '....CDC....', '....CDC....', 'DDCCCCCCCDD', '.BCCDDDCCB.', '..BCCDCBB..', '...BCCCB...', '...CCBCC...', '..CB...BC..', '..A.....A..',
  ], colors, false, size);
}

export function paintIcon(canvas, name, muted = false) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const center = canvas.width / 2;
  if (ICONS[name]) sprite(ctx, center, center, ICONS[name].rows, ICONS[name].palette);
  else if (name === 'star') star(ctx, center, center, 1);
  else if (name === 'pause') {
    rect(ctx, 4, 4, 3, 8, CREAM);
    rect(ctx, 9, 4, 3, 8, CREAM);
  } else if (name === 'sound') {
    rect(ctx, 2, 6, 3, 4, CREAM);
    rect(ctx, 5, 5, 2, 6, CREAM);
    rect(ctx, 7, 4, 1, 8, CREAM);
    if (muted) {
      for (let i = 0; i < 5; i++) {
        rect(ctx, 10 + i, 6 + i, 1, 1, '#ff9c89');
        rect(ctx, 14 - i, 6 + i, 1, 1, '#ff9c89');
      }
    } else {
      rect(ctx, 10, 6, 1, 4, CREAM);
      rect(ctx, 12, 4, 1, 8, CREAM);
    }
  }
}

export function toolCursor(tool) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 32;
  const ctx = canvas.getContext('2d');
  const { rows, palette } = ICONS[tool];
  const [hotX, hotY] = { whack: [16, 10], save: [14, 7], fix: [24, 8] }[tool];
  sprite(ctx, 16, 16, rows, palette, false, 2);
  return `url("${canvas.toDataURL()}") ${hotX} ${hotY}, default`;
}

function hillPine(ctx, x, y, size, color, tip) {
  const layers = [[0, .45], [.19, .62], [.36, .81], [.51, 1]];
  for (const [top, bottom] of layers) {
    const reach = bottom * size * .35;
    polygon(ctx, [[x, y + size * top], [x - reach, y + size * bottom], [x + reach, y + size * bottom]], color);
  }
  if (tip) rect(ctx, x - 1, y + 4, 2, 4, tip);
  rect(ctx, x - 1, y + size - 1, 2, 5, color);
}

function cabin(ctx, x, y, size = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  rect(ctx, 4, 26, 49, 28, '#71566a');
  rect(ctx, 46, 27, 7, 27, '#57495e');
  for (let i = 30; i < 54; i += 5) rect(ctx, 4, i, 49, 1, '#57475c');
  rect(ctx, 25, 35, 13, 19, '#483d55');
  rect(ctx, 27, 37, 9, 17, '#805c71');
  rect(ctx, 34, 45, 1, 1, '#e6aa70');
  rect(ctx, 9, 34, 11, 10, '#553e5a');
  rect(ctx, 10, 35, 9, 8, '#ffca7f');
  rect(ctx, 14, 35, 1, 8, '#92637a');
  rect(ctx, 10, 39, 9, 1, '#92637a');
  rect(ctx, 20, -6, 10, 22, '#8b5e76');
  rect(ctx, 20, 0, 10, 2, '#ae7991');
  rect(ctx, 18, -7, 14, 3, '#dcadb0');
  for (let row = 0; row < 13; row++) {
    const spread = row * 2;
    rect(ctx, 28 - spread, 3 + row * 2, spread * 2 + 4, 2, row < 11 ? '#ddeddf' : '#a7c7cb');
  }
  rect(ctx, 2, 27, 55, 3, '#524560');
  rect(ctx, 3, 52, 19, 3, '#a6c9cc');
  rect(ctx, 38, 52, 17, 3, '#a6c9cc');
  ctx.restore();
}

function snowyPass(ctx) {
  polygon(ctx, [[0, 127], [77, 34], [118, 94], [164, 63], [232, 130], [279, 47], [360, 119], [360, 202], [0, 202]], '#739bb5');
  polygon(ctx, [[28, 96], [77, 34], [113, 86], [89, 76], [78, 81], [68, 65]], '#e8f6f3');
  polygon(ctx, [[236, 116], [279, 47], [326, 89], [302, 83], [281, 93], [267, 76]], '#f0f8ee');
  polygon(ctx, [[0, 174], [54, 135], [111, 156], [166, 121], [218, 156], [291, 120], [360, 163], [360, 215], [0, 215]], '#91b6c8');
  for (const [x, height] of [[16, 48], [86, 41], [111, 38], [271, 41], [300, 56], [329, 75], [350, 56]]) {
    hillPine(ctx, x, 188 - height, height, '#3c727e', '#daeaea');
  }
  polygon(ctx, [[0, 180], [74, 175], [122, 188], [238, 187], [319, 171], [360, 175], [360, 244], [0, 244]], '#e8f3f0');
  polygon(ctx, [[0, 225], [58, 200], [126, 202], [210, 220], [280, 204], [333, 202], [360, 212], [360, 244], [0, 244]], '#b3d9df');
  for (let i = 0; i < 28; i++) {
    rect(ctx, (i * 81 + 5) % 358, 210 + (i * 13) % 29, 5 + i % 12, 1, i % 2 ? '#84b8cb' : '#daedf0');
  }
  for (let x = 276; x < 355; x += 16) {
    const y = 196 - Math.floor((x - 276) / 9);
    rect(ctx, x, y - 8, 2, 13, '#678799');
    rect(ctx, x, y, 18, 2, '#8ba9b6');
  }
  cabin(ctx, 23, 124);
}

function villageHouse(ctx, x, y, width, height, wall) {
  rect(ctx, x, y, width, height, wall);
  rect(ctx, x + width - 4, y, 4, height, '#594861');
  for (let step = 0; step < 8; step++) {
    const reach = Math.round((step + 1) * (width / 2 + 4) / 8);
    rect(ctx, x + width / 2 - reach, y - 16 + step * 2, 2 * reach, 2, step < 6 ? '#e8cfc8' : '#c49faa');
  }
  for (let dy = 8; dy < height - 7; dy += 12) for (let dx = 5; dx < width - 6; dx += 10) {
    rect(ctx, x + dx - 1, y + dy - 1, 8, 9, '#5a435a');
    rect(ctx, x + dx, y + dy, 6, 7, '#ffd78c');
    rect(ctx, x + dx + 2, y + dy, 1, 7, '#b77274');
  }
  rect(ctx, x, y + height - 2, width, 2, '#dabdc1');
}

function villageLane(ctx) {
  polygon(ctx, [[0, 143], [43, 107], [102, 132], [156, 112], [226, 147], [285, 105], [360, 145], [360, 205], [0, 205]], '#987586');
  for (let i = 0; i < 15; i++) hillPine(ctx, 4 + i * 25, 164 - (i * 37 % 29), 22 + i * 37 % 29, '#775d76');
  polygon(ctx, [[0, 174], [82, 170], [159, 191], [248, 174], [360, 171], [360, 244], [0, 244]], '#e4c8c4');
  for (const [x, y, width, height, wall] of [
    [5, 152, 28, 31, '#956875'], [79, 140, 29, 48, '#a7676e'], [109, 150, 25, 38, '#977588'],
    [238, 147, 26, 43, '#97677b'], [252, 126, 35, 65, '#aa777e'], [289, 146, 33, 47, '#986575'], [326, 134, 29, 56, '#8a7184'],
  ]) villageHouse(ctx, x, y, width, height, wall);
  polygon(ctx, [[0, 219], [63, 199], [124, 196], [183, 210], [255, 196], [320, 204], [360, 228], [360, 244], [0, 244]], '#bf9faa');
  for (let i = 0; i < 36; i++) rect(ctx, (i * 67) % WIDTH, 205 + (i * 17) % 36, 3 + i % 7, 1, i % 2 ? '#d9babc' : '#aa8899');
  cabin(ctx, 23, 124);
  for (const x of [72, 306]) {
    rect(ctx, x, 166, 2, 39, '#5c5064');
    rect(ctx, x - 4, 166, 10, 8, '#674d64');
    rect(ctx, x - 3, 167, 8, 6, '#ffdb92');
  }
}

function townSquare(ctx) {
  for (let x = 0; x < WIDTH; x += 14) {
    const y = 112 - (x * 5) % 37;
    rect(ctx, x, y, 13, 155 - y, '#273a58');
    rect(ctx, x, y, 13, 2, '#3c526e');
  }
  rect(ctx, 0, 158, WIDTH, 86, '#627d90');
  for (let y = 188; y < HEIGHT; y += 8) {
    rect(ctx, 0, y, WIDTH, 1, '#9dbac5');
    for (let x = (y % 16) * 2; x < WIDTH; x += 25) rect(ctx, x, y, 1, 8, '#7895a5');
  }
  for (const [x, y, width, height, wall] of [
    [0, 117, 31, 73, '#57586f'], [79, 126, 38, 63, '#826578'], [243, 131, 32, 59, '#6e657d'], [302, 116, 39, 74, '#7e6878'],
  ]) villageHouse(ctx, x, y, width, height, wall);
  rect(ctx, 272, 76, 29, 115, '#746a80');
  rect(ctx, 295, 76, 6, 115, '#564e69');
  polygon(ctx, [[267, 78], [287, 43], [306, 78]], '#a8b9c6');
  rect(ctx, 274, 76, 25, 4, '#eddbd1');
  rect(ctx, 278, 89, 18, 17, '#554e62');
  rect(ctx, 280, 91, 14, 13, '#ffdf98');
  rect(ctx, 286, 93, 1, 6, '#614f64');
  rect(ctx, 286, 98, 4, 1, '#614f64');
  for (let y = 117; y < 167; y += 14) rect(ctx, 283, y, 7, 10, '#d5a77d');
  for (let row = 0; row < 2; row++) for (let x = 0; x < WIDTH; x += 4) {
    const stretch = (x % 120) / 120;
    const y = 51 + row * 21 + Math.sin(stretch * Math.PI) * 13;
    rect(ctx, x, y, 4, 1, '#786d80');
    if (x % 12 === 0) rect(ctx, x, y + 1, 3, 4, COLORS[(x / 12 + row) % COLORS.length]);
  }
  cabin(ctx, 23, 124);
  for (const x of [86, 323]) {
    rect(ctx, x, 165, 2, 45, '#45556b');
    rect(ctx, x - 5, 165, 12, 9, '#524f67');
    rect(ctx, x - 3, 166, 8, 6, '#ffe4a1');
    rect(ctx, x - 6, 210, 14, 2, '#d5b98e');
  }
}

function makeBackdrop(treeIndex) {
  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d');
  const horizon = ctx.createLinearGradient(0, 0, 0, 202);
  horizon.addColorStop(0, ['#17283f', '#477b9d', '#38294d', '#131d3a'][treeIndex]);
  horizon.addColorStop(.55, ['#36536a', '#90bbcc', '#985d78', '#334568'][treeIndex]);
  horizon.addColorStop(1, ['#627d89', '#d3e9e8', '#df9b8a', '#657b91'][treeIndex]);
  ctx.fillStyle = horizon;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let ribbon = 0; treeIndex === 0 && ribbon < 4; ribbon++) {
    for (let x = 0; x < WIDTH; x += 4) {
      const y = 33 + ribbon * 7 + Math.sin(x * .017 + ribbon * .29) * 11 - x * .05;
      rect(ctx, x, y, 4, 6, ['#80d9be12', '#84dfc422', '#8ae5bf20', '#9ff1cc12'][ribbon]);
    }
  }
  for (let i = 0; i < 55; i++) {
    const x = (i * 151 + 18) % 349 + 5;
    const y = (i * 53 + 11) % 112 + 5;
    rect(ctx, x, y, 1 + Number(i % 11 === 0), 1, i % 3 ? '#b8d5d390' : '#ffebba');
  }
  const moon = treeIndex % 2 ? 82 : 284;
  sprite(ctx, moon, 41, ['..MMMMM..', '.MMMMMMM.', 'MMMMMMMMM', 'MMMMMMMSS', 'MMMMMSSSS', 'MMMMSSSSS', '.MMSSSSS.', '..SSSSS..'], { M: '#fff5c2', S: '#ebd8a1' }, false, 2);
  if (treeIndex !== 0) {
    [null, snowyPass, villageLane, townSquare][treeIndex](ctx);
    return canvas;
  }
  polygon(ctx, [[0, 128], [38, 91], [71, 131], [126, 92], [185, 149], [249, 94], [315, 145], [360, 106], [360, 206], [0, 206]], '#516c84');
  polygon(ctx, [[12, 115], [38, 91], [55, 112], [42, 106], [37, 112], [34, 105]], '#8dabb7');
  polygon(ctx, [[223, 116], [249, 94], [280, 118], [252, 108], [243, 114], [239, 106]], '#96b5bf');
  polygon(ctx, [[0, 153], [56, 135], [94, 151], [169, 130], [220, 158], [295, 133], [360, 150], [360, 223], [0, 222]], '#435d74');
  for (let i = 0; i < 21; i++) {
    const x = i * 18 + (i * 13) % 10;
    const height = 22 + i * 17 % 45;
    hillPine(ctx, x, 193 - height, height, i % 3 ? '#547788' : '#658996');
  }
  polygon(ctx, [[0, 184], [34, 176], [83, 178], [143, 195], [202, 189], [265, 175], [309, 176], [360, 186], [360, 265], [0, 265]], '#9fbdc5');
  polygon(ctx, [[0, 197], [45, 192], [96, 200], [156, 209], [232, 206], [287, 195], [330, 194], [360, 199], [360, 265], [0, 265]], '#c0d8dc');
  hillPine(ctx, 335, 110, 83, '#285c66', '#9fc4bc');
  hillPine(ctx, 317, 145, 54, '#387585', '#b5cfc6');
  cabin(ctx, 23, 124);
  polygon(ctx, [[0, 214], [40, 207], [110, 211], [162, 214], [217, 212], [306, 208], [360, 215], [360, 264], [0, 264]], '#dcebe8');
  polygon(ctx, [[0, 246], [51, 239], [98, 240], [149, 251], [202, 253], [263, 242], [309, 239], [360, 246], [360, 264], [0, 264]], '#b5d1d6');
  for (let i = 0; i < 43; i++) {
    const x = i * 67 % 356;
    const y = 204 + i * 37 % 56;
    rect(ctx, x, y, 2 + i % 6, 1, i % 3 ? '#f2faf0' : '#9cbfc9');
  }
  for (const x of [20, 339]) {
    rect(ctx, x - 1, 181, 2, 31, '#4b5e71');
    rect(ctx, x - 4, 178, 8, 7, '#5b536b');
    rect(ctx, x - 3, 179, 6, 4, CREAM);
    rect(ctx, x - 1, 176, 2, 2, '#5c5970');
    rect(ctx, x - 4, 212, 8, 2, '#abc8cd');
  }
  return canvas;
}

const MAP_PASSES = [
  { sky: '#203b50', ridge: '#466478', ground: '#526f7d', snow: '#8faaae', ice: '#73a1b2', pine: '#315953', roof: '#d1dcd0', light: '#ffd990' },
  { sky: '#38314d', ridge: '#715871', ground: '#726072', snow: '#b799a9', ice: '#9892bb', pine: '#504f62', roof: '#e4c0c6', light: '#ffc391' },
  { sky: '#183f4a', ridge: '#396c72', ground: '#4c7773', snow: '#8cbab4', ice: '#76b8bc', pine: '#245c53', roof: '#bce9cb', light: '#c5f2a6' },
  { sky: '#1e2649', ridge: '#4a557b', ground: '#53648a', snow: '#a2b0cb', ice: '#7c94c3', pine: '#384a6a', roof: '#d6d9e8', light: '#ffdf97' },
];
const MAP_STOPS_Y = [36, 28, 38, 32];

function miniHouse(ctx, x, floor, width, height, wall, palette, pass) {
  const left = x - Math.floor(width / 2);
  rect(ctx, left, floor - height, width, height, wall);
  rect(ctx, left + width - 3, floor - height, 3, height, '#372f45');
  for (let row = 0; row < 7; row++) {
    const reach = Math.round((width / 2 + 2) * (row + 1) / 7);
    rect(ctx, x - reach, floor - height - 8 + row, reach * 2 + 1, 1, palette.roof);
  }
  for (let window = 4; window < width - 3; window += 6) {
    rect(ctx, left + window, floor - height + 3 + (pass % 2), 3, 4, palette.light);
  }
  rect(ctx, x - 1, floor - 6, 3, 6, '#4a374a');
}

function mapLandmark(ctx, index, x, y, palette, pass) {
  const floor = y - 3;
  if (index === 0) {
    hillPine(ctx, x - 12, floor - 18, 17, palette.pine, palette.roof);
    hillPine(ctx, x + 13, floor - 13, 13, palette.pine, palette.roof);
    miniHouse(ctx, x + 1, floor, 14, 9, '#856375', palette, pass);
    rect(ctx, x + 5, floor - 18, 3, 5, '#a67476');
    for (let puff = 0; puff <= pass; puff++) rect(ctx, x + 5 + puff * 2, floor - 20 - puff * 2, 2, 1, palette.snow);
  } else if (index === 1) {
    polygon(ctx, [[x - 17, floor], [x - 7, floor - 21], [x + 3, floor - 1], [x + 11, floor - 14], [x + 18, floor]], palette.ice);
    polygon(ctx, [[x - 12, floor - 10], [x - 7, floor - 21], [x - 1, floor - 9], [x - 7, floor - 13], [x - 9, floor - 10]], palette.roof);
    polygon(ctx, [[x + 6, floor - 6], [x + 11, floor - 14], [x + 15, floor - 6], [x + 11, floor - 9]], palette.snow);
    hillPine(ctx, x - 4, floor - 12, 12, palette.pine, palette.roof);
    for (let drift = 0; drift <= pass; drift++) rect(ctx, x + 4 + drift * 3, floor - 1, 2, 1, palette.roof);
  } else if (index === 2) {
    miniHouse(ctx, x - 11, floor - 1, 9, 10, '#996675', palette, pass);
    miniHouse(ctx, x, floor, 12, 14, '#986e84', palette, pass);
    miniHouse(ctx, x + 11, floor, 9, 9, '#846683', palette, pass);
    for (let lantern = 0; lantern <= pass; lantern++) rect(ctx, x - 16 + lantern * 10, floor - 3, 2, 2, palette.light);
  } else {
    miniHouse(ctx, x - 11, floor, 10, 11, '#6e6680', palette, pass);
    miniHouse(ctx, x + 11, floor, 10, 12, '#8c6c81', palette, pass);
    rect(ctx, x - 4, floor - 20, 9, 19, '#6e6884');
    polygon(ctx, [[x - 6, floor - 20], [x, floor - 27], [x + 6, floor - 20]], palette.roof);
    rect(ctx, x - 2, floor - 17, 5, 5, palette.light);
    rect(ctx, x, floor - 16, 1, 3, '#67506a');
    rect(ctx, x + 1, floor - 14, 1, 1, '#67506a');
    for (let flag = 0; flag < 4; flag++) rect(ctx, x - 14 + flag * 8, floor - 21 + (flag % 2) * 2, 2, 2, COLORS[(flag + pass) % COLORS.length]);
  }
}

export function drawProgressMap(canvas, current, completed) {
  const ctx = canvas.getContext('2d');
  const { width, height } = canvas;
  const passWidth = width / MAP_PASSES.length;
  const tileWidth = passWidth / MAP_STOPS_Y.length;
  const stops = [];
  for (const [pass, palette] of MAP_PASSES.entries()) {
    const left = Math.round(pass * passWidth);
    const right = Math.round(left + passWidth);
    rect(ctx, left, 0, right - left, height, palette.sky);
    for (let x = left; x < right; x += 4) {
      const ridge = Math.round(23 + Math.sin(x * .09) * 4);
      const w = Math.min(4, right - x);
      rect(ctx, x, ridge, w, height - ridge, palette.ridge);
      rect(ctx, x, ridge + 9, w, height - ridge - 9, palette.ground);
      if (pass === 2) rect(ctx, x, 6 + Math.round(Math.sin(x * .06) * 3), w, 2, '#60a899');
    }
    for (let x = left + 7; x < right; x += 13) {
      rect(ctx, x, 4 + (x * 23 + pass * 7) % 15, 1, 1, palette.snow);
      rect(ctx, x - 2, 42 + x % 5, 4, 1, palette.snow);
    }
    for (const [index, y] of MAP_STOPS_Y.entries()) {
      const x = Math.round(left + (index + .5) * tileWidth);
      stops.push({ x, y });
      mapLandmark(ctx, index, x, y, palette, pass);
    }
  }

  const route = [{ x: 3, y: 40 }, ...stops, { x: width - 3, y: 39 }];
  for (let segment = 0; segment < route.length - 1; segment++) {
    const from = route[segment];
    const to = route[segment + 1];
    const color = segment <= current || completed === stops.length ? '#edca88' : '#b29b9b';
    for (let x = from.x; x <= to.x; x += 4) {
      const t = (x - from.x) / (to.x - from.x);
      const y = from.y + (to.y - from.y) * t + Math.sin(t * Math.PI) * (segment % 2 ? 5 : 3);
      rect(ctx, x - 1, y - 1, 4, 3, '#354252');
      rect(ctx, x, y, 2, 2, color);
    }
  }
  for (const [index, { x, y }] of stops.entries()) {
    rect(ctx, x - 4, y - 4, 9, 9, '#293345');
    rect(ctx, x - 2, y - 2, 5, 5, index < completed ? '#a9d8b0' : '#c4acaa');
    if (index === current) {
      rect(ctx, x - 7, y - 7, 15, 15, '#332937');
      rect(ctx, x - 6, y - 6, 13, 13, '#ffdf55');
      rect(ctx, x - 5, y - 5, 11, 1, '#fff3a1');
    }
  }
}

function branches(ctx, x, y, reach, height, tone, snow) {
  ctx.fillStyle = '#1f524c';
  for (let dy = 0; dy < height; dy += 2) {
    const width = Math.max(2, Math.round((dy / height) * reach));
    rect(ctx, x - width, y + dy, width * 2 + 1, 2, '#18463f');
    rect(ctx, x - width + 2, y + dy, width * 2 - 2, 2, tone);
    const lightWidth = Math.max(1, Math.floor(width * .64));
    rect(ctx, x - width + 2, y + dy, lightWidth, 2, '#3d9674');
    if (dy > height * .63) rect(ctx, x + width - 6, y + dy, 4, 2, '#286754');
  }
  for (let segment = 0; segment < 8; segment++) {
    const dy = Math.round(height * .43 + segment * height * .07);
    const spread = Math.round(dy / height * reach);
    rect(ctx, x - spread + 1, y + dy, 5 + segment % 4, 2, SNOW[snow ? 1 : 0]);
    rect(ctx, x + spread - 5, y + dy + 2, 6, 2, SNOW[snow ? 1 : 0]);
  }
  for (let i = 0; i < 12; i++) {
    const py = Math.round(y + 11 + i * 13 % (height - 14));
    const available = Math.max(1, Math.floor((py - y) / height * reach) - 5);
    const px = x + ((i * 39) % (available * 2)) - available;
    rect(ctx, px, py, 2 + i % 5, 1, i % 3 ? '#6eb79b' : '#c5e4d6');
  }
}

function light(ctx, slot, t, mode = 'ready') {
  const { x, y, kind, color } = slot;
  if (mode === 'empty') {
    rect(ctx, x - 2, y - 2, 5, 5, '#234f4d');
    rect(ctx, x - 1, y - 1, 3, 3, '#82ad9e');
    rect(ctx, x, y, 1, 1, '#437e71');
    return;
  }
  const broken = mode === 'broken';
  const hue = broken ? '#8e8f9e' : COLORS[color];
  if (kind === 'bauble') {
    sprite(ctx, x, y, ['...MM...', '..YYYY..', '.YLLYYD.', 'YYLLYYDD', 'YYYLYYDD', '.YYYYDD.', '..DDDD..'], { M: '#e8d287', Y: hue, L: broken ? '#c5bcc8' : '#fff6ce', D: '#4e6270' });
  } else {
    rect(ctx, x - 1, y - 4, 3, 2, '#39495b');
    rect(ctx, x - 3, y - 2, 7, 4, hue);
    rect(ctx, x - 2, y - 3, 5, 6, hue);
    rect(ctx, x - 1, y - 2, 2, 3, broken ? '#cebcc1' : '#fffbe2');
  }
  if (broken) {
    rect(ctx, x, y - 2, 1, 2, INK);
    rect(ctx, x - 1, y, 1, 2, INK);
  } else if (t > 0) {
    ctx.globalAlpha = Math.min(.65, t);
    rect(ctx, x - 4, y - 4, 9, 9, hue);
    ctx.globalAlpha = 1;
    rect(ctx, x - 1, y - 1, 2, 2, CREAM);
  }
}

function tree(ctx, game, preview, pulse, time, reduced) {
  const setup = game.phase === 'raising' ? clamp(game.age / 1.75, .12, 1) : 1;
  const fall = game.phase === 'felled' ? (reduced ? 1 : clamp(game.age / .85, 0, 1) ** 2) : 0;
  ctx.save();
  ctx.translate(180, 219);
  ctx.rotate((setup - 1) * .77 + game.felledSide * fall * 1.53);
  if (setup < 1) ctx.scale(.90 + setup * .10, .76 + setup * .24);
  ctx.translate(-180, -219);
  rect(ctx, 173, 187, 14, 37, '#72525a');
  rect(ctx, 177, 190, 3, 31, '#a57b67');
  rect(ctx, 163, 218, 34, 8, '#52727a');
  rect(ctx, 166, 218, 28, 2, '#74949b');
  const width = game.tree.width;
  branches(ctx, 180, 97, width + 9, 111, game.tree.tone, game.treeIndex === 1);
  branches(ctx, 180, 68, width * .93, 111, game.tree.tone, game.treeIndex === 1);
  branches(ctx, 180, 45, width * .71, 102, game.tree.tone, game.treeIndex === 1);
  branches(ctx, 180, 29, width * .48, 87, game.tree.tone, game.treeIndex === 1);

  const garlands = [[95, .48], [134, .76], [169, .97], [193, 1.02]];
  for (const [y, fraction] of garlands) {
    const span = Math.round(width * fraction);
    for (let dx = -span; dx <= span; dx += 2) {
      const py = y + Math.round((1 - (dx / span) ** 2) * 10);
      rect(ctx, 180 + dx, py, 2, 1, '#125647');
      if (dx % 8 === 0) rect(ctx, 180 + dx, py + 1, 1, 2, '#78bba0');
    }
  }
  for (const slot of game.slots) {
    if (preview || slot.state === 'ready') light(ctx, slot, pulse);
    else if (slot.state !== 'falling') light(ctx, slot, 0, slot.state);
    if (game.playable && slot.state === 'broken') repairMarker(ctx, slot, game.repair, time, reduced);
  }
  for (let chop = 0; chop < game.chops; chop++) {
    rect(ctx, 174 + chop * 2, 210 + chop * 3, 8, 2, '#34283e');
    rect(ctx, 176 + chop * 2, 209 + chop * 3, 5, 1, '#edbc83');
  }

  const level = preview ? 4 : Math.floor(4 * game.ready / game.slots.length);
  ctx.save();
  ctx.translate(180, 27);
  ctx.scale(.78 + level * .29, .78 + level * .29);
  star(ctx, 0, 0, 1, level > 0);
  ctx.restore();
  if (level === 4) {
    spark(ctx, 161, 17, GOLD);
    spark(ctx, 200, 22, CREAM);
  }
  ctx.restore();
}

function ladder(ctx, side, shift = 0, short = false, nicked = false) {
  const height = short ? 32 : LADDER_HEIGHT;
  for (let i = 0; i < height; i += 4) {
    const x = ladderX(side, i) + shift;
    const y = GROUND - i - 2;
    rect(ctx, x - 6, y, 3, 4, '#a37152');
    rect(ctx, x + 6, y, 3, 4, '#8e5e52');
    if (i % 8 === 0) {
      rect(ctx, x - 6, y, 15, 2, '#ddaa74');
      rect(ctx, x - 6, y + 2, 15, 1, '#a57158');
    }
  }
  if (short) {
    const end = ladderX(side, height) + shift;
    rect(ctx, end - 7, GROUND - height - 3, 3, 4, '#e1a673');
    rect(ctx, end + 6, GROUND - height - 1, 2, 3, '#e1a673');
  } else if (nicked) {
    const x = ladderX(side, 48) + shift;
    rect(ctx, x - 7, GROUND - 50, 16, 2, '#ffb181');
    rect(ctx, x - 3, GROUND - 50, 2, 2, '#866055');
  }
}

function spark(ctx, x, y, color) {
  rect(ctx, x, y - 2, 1, 5, color);
  rect(ctx, x - 2, y, 5, 1, color);
}

function bracket(ctx, x, y, radius, color, arm = 4) {
  for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
    rect(ctx, x + dx * radius - (dx > 0 ? arm - 1 : 0), y + dy * radius, arm, 1, color);
    rect(ctx, x + dx * radius, y + dy * radius - (dy > 0 ? arm - 1 : 0), 1, arm, color);
  }
}

function toolMarker(ctx, x, y, radius, tool, time, reduced, focused = false) {
  const color = focused ? '#fff8ea' : TOOL_COLORS[tool];
  const beat = !reduced && Math.floor(time * 3) % 2 === 1;
  if (tool === 'fix' && (beat || reduced)) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(Math.PI / 4);
    bracket(ctx, 0, 0, Math.round(radius * .75), color);
    ctx.restore();
  } else if (tool === 'save') {
    const pulse = reduced ? 0 : (1 - Math.cos(time * 6.3)) / 2;
    bracket(ctx, x, y, radius + Math.round(6 * pulse), color, 5);
  } else {
    bracket(ctx, x, y, radius - (tool === 'whack' && beat ? 2 : 0), color, tool === 'whack' ? 5 : 4);
  }
}

function repairMarker(ctx, slot, repair, time, reduced) {
  const { x, y, repairDone, repairLeft } = slot;
  toolMarker(ctx, x, y, 9, 'fix', time, reduced);
  if (repair.steps === 1) return;
  const width = repair.steps * 6 + 3;
  const left = x - width / 2;
  rect(ctx, left, y + 12, width, repairLeft > 0 ? 12 : 7, INK);
  for (let step = 0; step < repair.steps; step++) {
    const color = step < repairDone ? TOOL_COLORS.fix : step === repairDone && repairLeft > 0 ? GOLD : '#53727a';
    rect(ctx, left + 2 + step * 6, y + 14, 4, 3, color);
  }
  if (repairLeft > 0) {
    rect(ctx, left + 2, y + 20, width - 4, 2, '#53727a');
    rect(ctx, left + 2, y + 20, Math.ceil((width - 4) * repairLeft / repair.seconds), 2, GOLD);
  }
}

function speechBubble(ctx, { label, x, y, urgent, offsetX = 0 }) {
  ctx.save();
  ctx.font = '700 10px Silkscreen, monospace';
  const width = Math.ceil(ctx.measureText(label).width) + 10;
  // Portrait phones crop the outer edges of the scene.
  const left = Math.round(clamp(x + offsetX - width / 2, 37, WIDTH - 37 - width));
  const below = y < 39;
  const top = Math.round(below ? y + 18 : y - 36);
  const tail = Math.round(clamp(x, left + 4, left + width - 5));
  const paper = urgent ? '#ffdfaf' : '#fff3d6';
  rect(ctx, left + 2, top, width - 4, 16, INK);
  rect(ctx, left, top + 2, width, 12, INK);
  ctx.save();
  ctx.translate(tail, top + (below ? 2 : 14));
  if (below) ctx.scale(1, -1);
  rect(ctx, -3, 0, 7, 4, INK);
  rect(ctx, -1, 4, 3, 2, INK);
  rect(ctx, -2, 0, 5, 3, paper);
  rect(ctx, 0, 3, 1, 1, paper);
  ctx.restore();
  rect(ctx, left + 2, top + 1, width - 4, 14, paper);
  rect(ctx, left + 1, top + 3, width - 2, 10, paper);
  ctx.fillStyle = urgent ? '#7b302e' : INK;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, left + width / 2, top + 8);
  ctx.restore();
}

function present(ctx, x, y, color = 1, size = 1) {
  const paper = COLORS[color];
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.scale(size, size);
  rect(ctx, -6, -3, 12, 9, '#4d5670');
  rect(ctx, -5, -3, 10, 8, paper);
  rect(ctx, -6, -4, 12, 3, paper);
  rect(ctx, -1, -4, 2, 9, '#ffffd4');
  rect(ctx, -5, 0, 10, 1, '#fff4aa');
  rect(ctx, -3, -6, 3, 2, CREAM);
  rect(ctx, 1, -6, 3, 2, CREAM);
  ctx.restore();
}

function drawAnimal(ctx, kind, x, y, side, scale = 2) {
  const art = ANIMALS[kind];
  sprite(ctx, x, y, art.rows, art.palette, side > 0, scale);
}

function drawCrew(ctx, x, y, side, danger = false) {
  sprite(ctx, x, y, CREW, danger ? { ...CREW_COLORS, R: '#ff8e83' } : CREW_COLORS, side < 0, 2);
}

function drawSleigh(ctx, { x, y }) {
  sprite(ctx, x - 6, y - 4, SANTA, SANTA_COLORS);
  rect(ctx, x - 17, y, 24, 5, '#e67074');
  rect(ctx, x - 19, y + 5, 27, 2, GOLD);
  rect(ctx, x - 14, y + 4, 2, 3, GOLD);
  rect(ctx, x + 3, y + 4, 2, 3, GOLD);
  rect(ctx, x + 5, y - 1, 13, 1, '#f5c67d');
  drawAnimal(ctx, 'dog', x + 21, y - 2, -1, 1);
  rect(ctx, x + 24, y - 10, 1, 4, '#f1bf90');
  rect(ctx, x + 23, y - 11, 3, 1, '#f1bf90');
}

function drawWitch(ctx, { x, y }) {
  rect(ctx, x - 19, y + 11, 46, 3, '#865964');
  rect(ctx, x - 21, y + 11, 43, 1, '#edb880');
  rect(ctx, x + 18, y + 8, 14, 8, '#d6916d');
  rect(ctx, x + 21, y + 7, 13, 2, '#f2c181');
  rect(ctx, x + 20, y + 10, 17, 2, '#ffd48b');
  rect(ctx, x + 21, y + 14, 12, 2, '#ba785f');
  sprite(ctx, x, y - 3, WITCH, WITCH_COLORS, false, 1.5);
}

function flybyMeter(ctx, x, y, done, total, tool) {
  const width = total * 6 + 5;
  const left = clamp(x - width / 2, 37, WIDTH - 37 - width);
  const top = Math.max(3, Math.round(y));
  rect(ctx, left, top, width, 8, INK);
  for (let index = 0; index < total; index++) {
    const leftDot = left + 3 + index * 6;
    rect(ctx, leftDot, top + 2, 4, 4, TOOL_COLORS[tool]);
    if (index >= done) rect(ctx, leftDot + 1, top + 3, 2, 2, INK);
  }
}

function drawGoblin(ctx, goblin, { x, y }, time, reduced) {
  sprite(ctx, x, y, GOBLIN, GOBLIN_COLORS, goblin.side > 0, 1.75);
  const swing = goblin.age >= goblin.travel ? clamp(1 - (goblin.nextChop - goblin.age) / .43, 0, 1) : 0;
  const axeX = x - goblin.side * (11 + swing * 9);
  const axeY = y - 7 + swing * 8;
  for (let i = 0; i < 7; i++) rect(ctx, axeX + goblin.side * i, axeY + i, 2, 2, '#ac7864');
  rect(ctx, axeX - 4, axeY - 4, 8, 7, '#354350');
  rect(ctx, axeX - 3, axeY - 4, 5, 5, '#b9cacc');
  toolMarker(ctx, x, y, 16, 'whack', time, reduced);
}

function drawDrop(ctx, drop, time, reduced, selected, bonus) {
  const { x, y } = dropPosition(drop);
  if (drop.kind === 'decoration') {
    light(ctx, { ...drop.slot, x, y }, 0);
    toolMarker(ctx, x, y, 9, 'save', time, reduced);
  } else if (drop.kind === 'present') {
    present(ctx, x, y, drop.color, 1.5);
    toolMarker(ctx, x, y, 12, bonus && selected === 'whack' ? 'whack' : 'save', time, reduced);
  } else if (drop.kind === 'bomb') {
    sprite(ctx, x, y, ['......SF..', '.....SS...', '....LL....', '..DDLLDD..', '.DDHHDDDD.', 'DDHHDDDDDD', 'DDDHDDDDDD', '.DDDDDDDD.', '..DDDDDD..'], { S: '#ffe499', F: '#ff9666', L: '#b0837c', D: '#442f51', H: '#8e769d' }, false, 2);
    spark(ctx, x + 6, y - 10, GOLD);
    toolMarker(ctx, x, y, 15, selected === 'save' ? 'save' : 'whack', time, reduced);
  }
}

function burstEffect(ctx, effect, reduced) {
  const fireworks = effect.type === 'fireworks';
  const radius = effect.radius
    ? effect.radius * (reduced ? .55 : .16 + .84 * clamp(effect.age / .52, 0, 1))
    : reduced ? 12 : 4 + effect.age * (fireworks ? 40 : 30);
  const { x, y } = effect;
  ctx.globalAlpha = clamp(1 - effect.age / .9, 0, 1);
  if (!fireworks) {
    rect(ctx, x - radius * .62, y - radius * .43, Math.ceil(radius * 1.24), Math.ceil(radius * .86), '#b99fb7');
    rect(ctx, x - radius * .38, y - radius * .6, Math.ceil(radius * .78), Math.ceil(radius * 1.15), '#f0bbc0');
  }
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    const reach = radius * (i % 2 ? 1 : .72);
    const color = fireworks ? COLORS[i % COLORS.length] : i % 3 ? '#ffaf83' : CREAM;
    spark(ctx, x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, color);
  }
  ctx.globalAlpha = 1;
}

function witchLaunch(ctx, effect, reduced) {
  burstEffect(ctx, { ...effect, x: effect.x + 13, y: effect.y + 11 }, reduced);
  if (reduced) return;
  const progress = effect.age / WITCH_LAUNCH_TIME;
  const y = effect.y - (effect.y + 26) * (.6 * progress + .4 * progress ** 2);
  sprite(ctx, effect.x - 11 * progress, y, WITCH, WITCH_COLORS, false, 1.5);
}

let parachuteArt;

function makeParachute() {
  const canvas = document.createElement('canvas');
  canvas.width = 24;
  canvas.height = 34;
  const ctx = canvas.getContext('2d');
  ctx.translate(12, 5);
  sprite(ctx, 0, 0, [
    '.....RRRRRRRRR.....', '...RRRPPPPPPPRRR...', '..RRPPPPPPPPPPPRR..', '.RRLPPPLLLPPPLPRRR.',
    'RRRLLPPLLLPPLLPRRRR', 'RRRRRRRRRRRRRRRRRRR', 'C...C....C....C...C',
  ], { R: '#865ba1', P: '#c593ba', L: '#ffcaaf', C: CREAM });
  polygon(ctx, [[-9, 3], [-8, 3], [-2, 12], [-3, 12]], CREAM);
  polygon(ctx, [[9, 3], [8, 3], [2, 12], [3, 12]], CREAM);
  sprite(ctx, 0, 18, WITCH, WITCH_COLORS);
  return canvas;
}

function parachute(ctx, effect, reduced) {
  parachuteArt ??= makeParachute();
  const progress = (effect.age - PARACHUTE_START) / (WITCH_ESCAPE_TIME - PARACHUTE_START);
  const side = effect.x < WIDTH / 2 ? -1 : 1;
  const startX = WIDTH / 2 + side * clamp(Math.abs(effect.x - WIDTH / 2), 66, 108);
  const x = reduced ? startX : startX + side * progress * 16 + Math.sin(progress * 6) * 5;
  const y = reduced ? 71 : 21 + 114 * progress;
  const size = reduced ? .58 : .93 - progress * .74;
  const width = Math.round(parachuteArt.width * size);
  const height = Math.round(parachuteArt.height * size);
  ctx.save();
  ctx.globalAlpha = clamp((1 - progress) / .22, 0, 1);
  ctx.drawImage(parachuteArt, Math.round(x - width / 2), Math.round(y - 5 * size), width, height);
  ctx.restore();
}

function santaBoost(ctx, effect, reduced) {
  if (reduced) {
    burstEffect(ctx, { ...effect, type: 'fireworks' }, true);
    return;
  }
  const progress = effect.age / SLEIGH_BOOST_SECONDS;
  const { x, y } = sleighBoostPosition(effect, effect.age);
  ctx.save();
  ctx.translate(Math.round(x), Math.round(y));
  ctx.rotate(-.34);
  rect(ctx, -23, 1, 6, 6, '#7691a0');
  const flame = Math.round(19 + 19 * progress);
  rect(ctx, -22 - flame, 3, flame, 6, '#ec8e69');
  rect(ctx, -17 - Math.round(flame * .7), 4, Math.round(flame * .7), 3, GOLD);
  rect(ctx, -27, 4, 10, 1, CREAM);
  for (let i = 0; i < 5; i++) spark(ctx, -26 - i * 6, 9 + (i % 3 - 1) * 4, i % 2 ? '#eca391' : GOLD);
  drawSleigh(ctx, { x: 0, y: 0 });
  ctx.restore();
}

function effectDuration(type) {
  if (type === 'witch-escape') return WITCH_ESCAPE_TIME;
  if (type === 'santa-boost') return SLEIGH_BOOST_SECONDS;
  return BURSTS.has(type) ? .9 : .5;
}

const FINALE_CAST = [
  ['witch', 89, 141], ['bird', 264, 130], ['elf', 290, 164], ['santa', 76, 181], ['goblin', 274, 203],
  ['crew', 116, 215], ['elf', 150, 224], ['goblin', 188, 228], ['crew', 229, 224],
  ['cat', 57, 222], ['squirrel', 93, 232], ['dog', 301, 227],
];
const DEFEAT_CAST = [
  ['witch', 101, 143], ['goblin', 258, 148], ['bird', 294, 127], ['goblin', 251, 204],
  ['squirrel', 154, 222], ['cat', 193, 228], ['dog', 291, 225],
];
const FINALE_SPRITES = {
  witch: [WITCH, WITCH_COLORS, 1.55], santa: [SANTA, SANTA_COLORS, 2], elf: [ELF, ELF_COLORS, 1.7],
  goblin: [GOBLIN, GOBLIN_COLORS, 1.6],
};

function danceCast(ctx, cast, time, reduced) {
  for (const [index, [kind, left, ground]] of cast.entries()) {
    const beat = reduced ? 0 : time * 6.3 + index * 1.17;
    const x = left + Math.sin(beat * .5) * (reduced ? 0 : 5);
    const y = ground - Math.max(0, Math.sin(beat)) * 9;
    const facing = Math.cos(beat * .5) < 0 ? -1 : 1;
    const art = FINALE_SPRITES[kind];
    if (art) sprite(ctx, x, y, art[0], art[1], facing < 0, art[2]);
    else if (kind === 'crew') drawCrew(ctx, x, y, facing);
    else drawAnimal(ctx, kind, x, y, facing, 1.6);
  }
}

function drawFinale(ctx, time, reduced) {
  danceCast(ctx, FINALE_CAST, time, reduced);
  for (let index = 0; index < 28; index++) {
    const x = 42 + index * 83 % 273;
    const y = 58 + (index * 37 + (reduced ? 0 : time * (8 + index % 9))) % 168;
    const color = COLORS[index % COLORS.length];
    if (index % 4 === 0) spark(ctx, x, y, color);
    else rect(ctx, x, y, 2, 2, color);
  }
}

function drawDefeat(ctx, time, reduced) {
  danceCast(ctx, DEFEAT_CAST, time, reduced);
  rect(ctx, 39, 232, 84, 3, '#7d869a');
  drawCrew(ctx, 51, 219, 1);
  sprite(ctx, 80, 213, SANTA, SANTA_COLORS, false, 2);
  drawCrew(ctx, 109, 219, -1);
  for (const [index, [x, y]] of [[50, 214], [81, 212], [109, 214]].entries()) {
    rect(ctx, x - 1, y + 4, 4, 1, '#59465c');
    rect(ctx, x + 4, y + (reduced ? 0 : (time * 10 + index * 2) % 6), 2, 2, '#abdef4');
  }
}

function drawAttractCue(ctx, cue, time, reduced) {
  if (cue.lamp) {
    const { x, y } = cue.lamp;
    const glow = reduced ? .65 : .52 + Math.sin(time * 8) * .38;
    ctx.save();
    ctx.globalAlpha = glow;
    rect(ctx, x - 3, y - 3, 7, 7, CREAM);
    spark(ctx, x - 10, y - 6, GOLD);
    spark(ctx, x + 11, y + 3, '#a6ffce');
    ctx.restore();
  }
  if (cue.pointer) {
    const { x, y, tool } = cue.pointer;
    const { rows, palette } = ICONS[tool];
    sprite(ctx, x, y, rows, palette, false, 1.5);
  }
}

export class Scene {
  constructor(canvas) {
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.backgrounds = new Map();
    this.effects = [];
    this.time = 0;
  }

  effect(event) {
    if (event.x !== undefined && event.y !== undefined) this.effects.push({ ...event, age: 0 });
    if (event.type === 'raising' || event.type === 'start' || event.type === 'bonus-start') this.effects = [];
  }

  draw(game, dt, reduced, target, selected = 'whack', cue) {
    this.time += dt;
    for (const effect of this.effects) effect.age += dt;
    this.effects = this.effects.filter((effect) => effect.age < effectDuration(effect.type));
    const { ctx } = this;
    if (!this.backgrounds.has(game.treeIndex)) this.backgrounds.set(game.treeIndex, makeBackdrop(game.treeIndex));
    ctx.drawImage(this.backgrounds.get(game.treeIndex), 0, 0);
    const preview = game.phase === 'menu';
    const dancing = game.phase === 'celebration';
    const finale = game.phase === 'victory';
    const defeated = game.phase === 'timeout' || game.phase === 'felled';
    const pulse = finale ? (reduced ? .28 : .28 + Math.sin(game.age * 3) * .16)
      : dancing && !reduced && game.age < 2.4 ? Math.max(0, Math.sin(game.age * Math.PI / .6)) * .55 : 0;
    const speeches = [];

    for (let i = 0; i < 7; i++) {
      const y = (i * 5 + (reduced ? 0 : this.time * 6)) % 34;
      rect(ctx, 47 + Math.sin(i + y / 9) * y * .38, 109 - y, 2 + (i % 3), 2, '#c1c8d06d');
    }
    if (!reduced) for (let i = 0; i < (game.treeIndex === 1 ? 51 : 27); i++) {
      const x = (i * 107 + this.time * (3 + i % 5)) % WIDTH;
      const y = (i * 53 + this.time * (5 + i % 8)) % 228;
      rect(ctx, x, y, 1 + Number(i % 13 === 0), 1, i % 3 ? '#e8f4e0a3' : '#e8f4e069');
    }
    for (const effect of this.effects) {
      if (effect.type === 'witch-escape' && effect.age >= PARACHUTE_START) parachute(ctx, effect, reduced);
    }
    rect(ctx, 118, 220, 123, 9, '#a8c7cd');
    rect(ctx, 133, 226, 96, 5, '#b7d2d5');
    tree(ctx, game, preview, pulse, this.time, reduced);
    const giftOffsets = [0, -13, 13, -26, 26, -39, 39];
    for (let i = 0; i < game.gifts; i++) {
      const row = Math.floor(i / giftOffsets.length);
      present(ctx, 180 + giftOffsets[i % giftOffsets.length] + (row % 2) * 5, 219 - row * 10, i % COLORS.length);
    }

    if (finale) {
      for (let index = 0; index < 5; index++) present(ctx, 159 + index * 11, 206, index);
      drawFinale(ctx, game.age, reduced);
    } else if (defeated) {
      drawDefeat(ctx, game.age, reduced);
    } else if (preview) {
      ladder(ctx, -1);
      ladder(ctx, 1);
      drawCrew(ctx, 130, 143, -1);
      drawCrew(ctx, 231, 155, 1);
      present(ctx, 162, 220, 0);
      present(ctx, 176, 224, 2);
      present(ctx, 191, 221, 3);
      drawAnimal(ctx, 'squirrel', 103, 217, -1);
    } else if (game.phase === 'raising') {
      for (const side of [-1, 1]) drawCrew(ctx, 180 + side * (14 + game.age * 20), GROUND - 12, side);
    } else if (dancing) {
      for (let i = 0; i < 6; i++) {
        const hop = reduced ? 0 : Math.max(0, Math.sin(game.age * 9 + i * 1.13)) * 9;
        const x = 92 + 36 * i;
        if (i === 1 || i === 4) drawCrew(ctx, x, 215 - hop, i < 3 ? 1 : -1);
        else drawAnimal(ctx, ['squirrel', 'bird', 'cat', 'dog'][i % 4], x, 222 - hop, i < 3 ? 1 : -1);
        if (!reduced && hop > 6) spark(ctx, x + 6, 205 - hop, COLORS[i % COLORS.length]);
      }
    } else if (!game.inBonus) {
      for (const worker of game.workers) {
        const pos = workerPosition(worker);
        const chasing = game.animals.find((animal) => animal.kind === 'dog' && animal.target === worker);
        if (chasing && !worker.risk && worker.away === 0 && pos.y > GROUND - 27) {
          const progress = clamp(chasing.age / chasing.life, 0, 1);
          pos.x -= worker.side * Math.max(0, progress - .35) * 38;
          pos.y -= Math.abs(Math.sin(chasing.age * 19)) * 4 * progress;
        }
        if (ladderReady(worker) || worker.risk || worker.away > 0) {
          const shift = worker.risk && !reduced ? Math.sin(worker.risk.age * 48) * 3 : 0;
          const short = worker.away > 0 || Boolean(worker.risk?.broken);
          ladder(ctx, worker.side, shift, short, worker.ladderHits > 0);
        }
        if (worker.elapsed > -.2) drawCrew(ctx, pos.x, pos.y, worker.side, Boolean(worker.risk));
        if (worker.risk) {
          toolMarker(ctx, pos.x, pos.y, 16, 'save', this.time, reduced);
          if (game.playable && worker.risk.speaks && worker.risk.age < worker.risk.wobble) {
            speeches.push({ label: 'Help!', ...pos, urgent: true });
          }
        } else if (game.playable && worker.warningUntil > game.age) {
          speeches.push({ label: 'Stop it!', ...pos, urgent: true });
        } else if ((game.playable || game.phase === 'finishing') && worker.reply?.until > game.age) {
          speeches.push({ label: worker.reply.line, ...pos });
        }
      }
    }

    for (const animal of game.animals) {
      const pos = animalPosition(animal);
      drawAnimal(ctx, animal.kind, pos.x, pos.y, animal.side);
      toolMarker(ctx, pos.x, pos.y, 16, 'whack', this.time, reduced);
      const easy = game.difficulty === 'easy';
      const callAge = easy ? animal.age : animal.age - animal.life * .26;
      if (game.playable && animal.speaks && callAge >= 0 && callAge < (easy ? 2.45 : 1.55)) {
        speeches.unshift({ label: ANIMAL_CALLS[animal.kind], ...pos });
      }
    }
    if (game.flight) {
      const sleigh = sleighPosition(game.flight);
      const pos = { x: sleigh.x - 6, y: sleigh.y - 4 };
      drawSleigh(ctx, sleigh);
      if (game.playable && game.flight.assists < game.flybySteps && sleigh.x >= 12 && sleigh.x <= WIDTH - 12) {
        const tool = selected === 'fix' ? 'fix' : 'save';
        toolMarker(ctx, pos.x, pos.y, 15, tool, this.time, reduced);
        flybyMeter(ctx, pos.x, pos.y - 21, game.flight.assists, game.flybySteps, tool);
      }
      if (game.playable && game.flight.speaks && game.flight.age >= 1 && game.flight.age < 2.7) {
        speechBubble(ctx, { label: 'Ho Ho Ho!', ...pos });
      }
    }
    if (game.witch) {
      const pos = witchPosition(game.witch);
      drawWitch(ctx, pos);
      if (game.playable && pos.x >= 12 && pos.x <= WIDTH - 12) {
        toolMarker(ctx, pos.x, pos.y - 3, 17, 'whack', this.time, reduced);
        flybyMeter(ctx, pos.x, pos.y - 26, game.witch.hits, game.flybySteps, 'whack');
      }
      if (game.playable && game.witch.speaks && game.witch.age >= 1.05 && game.witch.age < 2.7) {
        speechBubble(ctx, { label: 'Hee hee hee!', x: pos.x, y: pos.y - 9 });
      }
    }
    if (game.popup) {
      const { x, y, kind, age, line, speaks } = game.popup;
      sprite(ctx, x, y, kind === 'santa' ? SANTA : ELF, kind === 'santa' ? SANTA_COLORS : ELF_COLORS, false, 2);
      toolMarker(ctx, x, y, 15, 'save', this.time, reduced);
      if (game.playable && speaks && age < 2.85) speechBubble(ctx, { label: line, x, y });
    }
    for (const drop of game.drops) drawDrop(ctx, drop, this.time, reduced, selected, game.phase === 'bonus');
    for (const goblin of game.raid?.goblins ?? []) {
      const pos = goblinPosition(goblin);
      drawGoblin(ctx, goblin, pos, this.time, reduced);
      if (game.playable && goblin.age < goblin.speech.until) {
        speeches.unshift({ label: goblin.speech.line, ...pos, offsetX: goblin.side * 32 });
      }
    }

    for (const effect of this.effects) {
      if (effect.type === 'witch-escape') {
        if (effect.age < WITCH_LAUNCH_TIME) witchLaunch(ctx, effect, reduced);
        continue;
      } else if (effect.type === 'santa-boost') {
        santaBoost(ctx, effect, reduced);
        continue;
      } else if (BURSTS.has(effect.type)) {
        burstEffect(ctx, effect, reduced);
        continue;
      }
      const reach = reduced ? 5 : 3 + effect.age * 25;
      const color = effect.type === 'invalid' ? '#b5c6c9' : effect.type === 'fix' ? '#9ef3bd' : GOLD;
      ctx.globalAlpha = clamp(1 - effect.age * 2, 0, 1);
      if (effect.animal && !reduced) drawAnimal(ctx, effect.animal, effect.x + effect.side * effect.age * 104, effect.y - Math.sin(effect.age * Math.PI * 2) * 16, -effect.side);
      for (const [dx, dy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) spark(ctx, effect.x + dx * reach, effect.y + dy * reach, color);
      ctx.globalAlpha = 1;
    }
    if (target) toolMarker(ctx, target.x, target.y, 19, selected, this.time, reduced, true);
    for (const speech of speeches) speechBubble(ctx, speech);
    if (cue) drawAttractCue(ctx, cue, this.time, reduced);
  }
}
