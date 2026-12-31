/* ============================================================
   CATALOG: every room, wallpaper, floor and item lives here.

   ADD AN ITEM: add one entry to CATALOG.items
     id       unique name (never rename one that's already been placed)
     name     shown in the tray
     category 'people' | 'furniture' | 'decor' | 'rugs' | 'interactive'
     home     optional room id; that room lists the item first in the tray
     w, h     size in room units (the room is 1000 x 640)
     svg      drawing inside a viewBox of 0 0 w h
     src      OR a picture file instead of svg, e.g. 'assets/cat.png'
     layer    'wall' (hangs behind furniture), 'rug' (lies under things),
              or leave out for a normal object
     behavior 'lamp', 'window' or 'person' (optional)
     glow     for lamps: [x, y] of the light inside the w x h box

   ADD A ROOM: add one entry to CATALOG.rooms (a tab appears by itself).
   outdoor: true gives it a fence and its own sky and ground choices.
   After adding picture files, also list them in sw.js so they work offline.
   ============================================================ */
(function () {
  const INK = '#6d5472';

  // Shared outline style for every drawing.
  const art = body =>
    `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
  const rect = (x, y, w, h, r, fill, extra = '') =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
  const circ = (cx, cy, r, fill, extra = '') =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
  const oval = (cx, cy, rx, ry, fill, extra = '') =>
    `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
  const path = (d, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const star = (x, y, s, fill) =>
    path(`M${x} ${y - s}L${x + s * .3} ${y - s * .3}L${x + s} ${y - s * .2}L${x + s * .45} ${y + s * .3}L${x + s * .6} ${y + s}L${x} ${y + s * .6}L${x - s * .6} ${y + s}L${x - s * .45} ${y + s * .3}L${x - s} ${y - s * .2}L${x - s * .3} ${y - s * .3}Z`, fill, 'style="stroke-width:3"');
  const dot = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="none"/>`;
  const face = (cx, cy, gap) =>
    dot(cx - gap, cy, 4, INK) + dot(cx + gap, cy, 4, INK) +
    path(`M${cx - 7} ${cy + 9} q7 7 14 0`, 'none', 'stroke-width="3"') +
    dot(cx - gap - 9, cy + 9, 6, '#f7a8b8') + dot(cx + gap + 9, cy + 9, 6, '#f7a8b8');

  /* ---------- Walls and floors: a base color plus a repeating tile ---------- */
  const surface = (id, name, kind, color, tile, pattern) =>
    ({ id, name, kind, color, tile, pattern });

  const outside = s => ({ ...s, outdoor: true });

  const surfaces = [
    surface('wall-blush', 'Blush Dots', 'wall', '#fbe0e4', [60, 60],
      dot(15, 15, 6, '#fff5f6') + dot(45, 45, 6, '#fff5f6')),
    surface('wall-mint', 'Mint Stripes', 'wall', '#d8f0e3', [50, 50],
      '<rect width="22" height="50" fill="#c6e8d6"/>'),
    surface('wall-sky', 'Cloudy', 'wall', '#d6eafb', [150, 110],
      '<g fill="#fff"><circle cx="40" cy="45" r="16"/><circle cx="60" cy="38" r="20"/><circle cx="80" cy="46" r="15"/><rect x="40" y="45" width="40" height="16"/></g>'),
    surface('wall-butter', 'Butter Hearts', 'wall', '#fdefc4', [70, 70],
      path('M35 45 C20 34 24 22 35 30 C46 22 50 34 35 45Z', '#fbd9a0')),
    surface('wall-lilac', 'Starry Lilac', 'wall', '#e6dcf7', [80, 80],
      path('M40 25 L44 36 L55 40 L44 44 L40 55 L36 44 L25 40 L36 36Z', '#fff')),

    surface('floor-wood', 'Honey Wood', 'floor', '#e9bd8b', [200, 80],
      '<path d="M0 0H200M0 40H200M60 0V40M160 40V80" stroke="#d29f6c" stroke-width="3" fill="none"/>'),
    surface('floor-white', 'Cream Planks', 'floor', '#f3e6d3', [200, 80],
      '<path d="M0 0H200M0 40H200M110 0V40M30 40V80" stroke="#dccab0" stroke-width="3" fill="none"/>'),
    surface('floor-checker', 'Peach Checks', 'floor', '#fde6d8', [90, 90],
      '<path d="M0 0H45V45H0ZM45 45H90V90H45Z" fill="#f8c9b0"/>'),
    surface('floor-carpet', 'Lavender Carpet', 'floor', '#cfc0ea', [30, 30],
      dot(8, 8, 3, '#bfaee0') + dot(23, 23, 3, '#dfd3f4')),
    surface('wall-tile', 'Aqua Tiles', 'wall', '#cfeef0', [60, 60],
      '<path d="M0 0H60M0 0V60" stroke="#fff" stroke-width="5" fill="none"/>'),
    surface('floor-tile', 'Bath Tiles', 'floor', '#fff8ef', [60, 60],
      '<path d="M30 0L60 30L30 60L0 30Z" fill="#cfe4f7"/>'),

    // Outdoor skies and ground
    outside(surface('sky-blue', 'Blue Sky', 'wall', '#bfe3fb', [260, 180],
      '<g fill="#fff"><circle cx="60" cy="60" r="18"/><circle cx="84" cy="50" r="24"/><circle cx="110" cy="62" r="17"/><rect x="60" y="60" width="50" height="19"/></g>')),
    outside(surface('sky-peach', 'Peach Sky', 'wall', '#ffdcc4', [200, 140],
      '<g fill="#fff0e4"><circle cx="60" cy="60" r="18"/><circle cx="84" cy="52" r="22"/><circle cx="106" cy="62" r="16"/><rect x="60" y="60" width="46" height="18"/></g>')),
    outside(surface('ground-grass', 'Grass', 'floor', '#a9dc9c', [60, 50],
      path('M12 30 l4 -10 l4 10 M40 12 l4 -10 l4 10', 'none', 'stroke="#86c47b" stroke-width="3"'))),
    outside(surface('ground-sand', 'Sand', 'floor', '#f6e0ae', [50, 50],
      dot(10, 12, 3, '#e6c98c') + dot(34, 36, 3, '#e6c98c'))),
    outside(surface('ground-stones', 'Stone Path', 'floor', '#cfd3dd', [120, 80],
      '<path d="M0 0H120M0 40H120M60 0V40M20 40V80M100 40V80" stroke="#aeb4c4" stroke-width="5" fill="none"/>'))
  ];

  /* ---------- Characters (drawing and clothes live in wardrobe.js) ---------- */
  const W = window.WARDROBE;
  const character = (id, name, o) => ({ id, name, category: 'people', behavior: 'person', w: o.w, h: o.h,
    look: o, draw: wear => W.person(o, wear) });
  // Baby and puppy keep their own bodies; they can wear extras but not outfits.
  const little = (id, name, w, h, anchor, body) => ({ id, name, category: 'people', behavior: 'person', w, h,
    noOutfit: true, draw: wear => W.dressUp(body, anchor, wear) });
  const anchor = (w, cx, hy, r) => ({ w, cx, hy, r, neck: hy + r - 4, hip: hy + r + 26, t: r * 0.8, foot: hy + r + 40 });

  const people = [
    character('mom', 'Mom', { w: 100, h: 220, r: 32, skin: '#f6cfae', hair: '#8a5a44', style: 'long', top: '#9fd3c7', bottom: '#7d8fc4' }),
    character('dad', 'Dad', { w: 100, h: 230, r: 32, skin: '#c98e68', hair: '#4a3a3a', style: 'short', top: '#a9cdf2', bottom: '#6f7aa8' }),
    character('girl', 'Girl', { w: 90, h: 165, r: 31, skin: '#f8d7bb', hair: '#e2a857', style: 'pigtails', top: '#f7a8b8', dress: true }),
    character('boy', 'Boy', { w: 90, h: 165, r: 31, skin: '#a86f4d', hair: '#3d2f30', style: 'short', top: '#fbd9a0', bottom: '#8bc7ba' }),
    character('grandma', 'Grandma', { w: 100, h: 205, r: 31, skin: '#f6cfae', hair: '#d9d4e2', style: 'bun', top: '#cdb8ec', dress: true, glasses: true }),
    character('grandpa', 'Grandpa', { w: 100, h: 215, r: 31, skin: '#a86f4d', hair: '#d9d4e2', style: 'bald', top: '#f2a591', bottom: '#8a7f9e', glasses: true }),
    character('sister', 'Big Sister', { w: 96, h: 205, r: 31, skin: '#c98e68', hair: '#3d2a24', style: 'ponytail', top: '#cdb8ec', bottom: '#6f7aa8' }),
    character('brother', 'Big Brother', { w: 96, h: 210, r: 31, skin: '#f6cfae', hair: '#b8623e', style: 'short', top: '#8bc79a', bottom: '#6f7aa8' }),
    character('friend', 'Friend', { w: 90, h: 165, r: 31, skin: '#8d5538', hair: '#2e2226', style: 'puffs', top: '#fbe08a', dress: true }),
    character('classmate', 'Classmate', { w: 90, h: 165, r: 31, skin: '#e6b896', hair: '#5a3a2e', style: 'curly', top: '#f2a591', bottom: '#7d8fc4' }),
    character('teacher', 'Teacher', { w: 100, h: 220, r: 32, skin: '#f6cfae', hair: '#b57e4a', style: 'bun', top: '#9fd3c7', dress: true, glasses: true }),
    character('toddler', 'Toddler', { w: 80, h: 132, r: 28, skin: '#f8d7bb', hair: '#6d4c3d', style: 'curly', top: '#a9cdf2', bottom: '#7d9bd0' }),
    little('baby', 'Baby', 80, 100, anchor(80, 40, 33, 27),
      oval(40, 72, 24, 24, '#fbe08a') + circ(17, 70, 8, '#f8d7bb') + circ(63, 70, 8, '#f8d7bb') +
      oval(26, 92, 11, 7, '#fbe08a') + oval(54, 92, 11, 7, '#fbe08a') +
      circ(40, 33, 27, '#f8d7bb') + path('M40 8 q12 -6 8 8', 'none') + face(40, 33, 10)),
    little('puppy', 'Puppy', 110, 100, anchor(110, 40, 40, 28),
      path('M88 68 Q108 60 102 40', 'none', 'style="stroke-width:10"') +
      oval(66, 70, 32, 22, '#e9bd8b') + rect(46, 74, 14, 22, 7, '#e9bd8b') + rect(76, 74, 14, 22, 7, '#e9bd8b') +
      circ(40, 40, 28, '#f2cfa5') +
      oval(14, 36, 10, 22, '#b9845c') + oval(66, 36, 10, 22, '#b9845c') + face(40, 38, 10)),
    little('kitten', 'Kitten', 100, 95, anchor(100, 38, 38, 25),
      path('M78 68 Q98 52 88 32', 'none', 'style="stroke-width:9"') +
      oval(60, 68, 26, 20, '#fbd9a0') + rect(42, 72, 12, 20, 6, '#fbd9a0') + rect(66, 72, 12, 20, 6, '#fbd9a0') +
      path('M18 30 L20 8 L34 22 M44 22 L56 8 L58 30', '#fbd9a0') +
      circ(38, 38, 25, '#fbe3c4') + face(38, 38, 9)),
    little('hamster', 'Hamster', 80, 72, anchor(80, 40, 34, 24),
      circ(22, 18, 9, '#f2cfa5') + circ(58, 18, 9, '#f2cfa5') +
      oval(40, 42, 30, 24, '#e9bd8b') + oval(40, 50, 18, 14, '#fff8ef') + face(40, 34, 10)),
    little('frog', 'Frog', 90, 72, anchor(90, 45, 36, 24),
      circ(28, 18, 11, '#7fca7a') + circ(62, 18, 11, '#7fca7a') +
      oval(22, 62, 14, 7, '#7fca7a') + oval(68, 62, 14, 7, '#7fca7a') +
      oval(45, 42, 32, 22, '#96d88e') + face(45, 36, 12)),
    little('bird', 'Birdie', 80, 78, anchor(80, 36, 32, 20),
      path('M58 50 L74 44 L70 58Z', '#6fc3f2') +
      oval(42, 46, 22, 18, '#8fd0f5') + oval(48, 48, 12, 9, '#6fc3f2') +
      circ(36, 30, 18, '#8fd0f5') + path('M18 32 L6 36 L18 40Z', '#fbe08a') + dot(30, 28, 4, INK) +
      path('M34 62 V72 M46 62 V72', 'none', 'style="stroke:#f59a4a;stroke-width:5"')),
    little('turtle', 'Turtle', 110, 75, anchor(110, 30, 34, 20),
      oval(48, 64, 11, 8, '#9fd8a8') + oval(92, 64, 11, 8, '#9fd8a8') + path('M100 52 L109 60 L96 62Z', '#9fd8a8') +
      path('M36 60 Q38 14 72 14 Q106 14 106 60Z', '#7fb77a') + path('M56 24 L68 40 L86 36 M68 40 L66 60 M86 36 L92 60', 'none', 'style="stroke-width:3"') +
      circ(30, 36, 22, '#b6e4bd') + face(30, 32, 8))
  ];

  /* ---------- Items ---------- */
  const items = [
    ...people,

    // Furniture
    { id: 'bed', name: 'Bed', category: 'furniture', w: 300, h: 180, svg: art(
      rect(12, 20, 50, 140, 22, '#d9a77c') +
      rect(250, 70, 38, 90, 16, '#d9a77c') +
      rect(30, 95, 240, 55, 18, '#fff8ef') +
      rect(58, 72, 70, 36, 17, '#fff') +
      path('M120 95 H262 Q275 95 275 110 V145 H120 Q100 120 120 95Z', '#f7a8b8') +
      dot(160, 118, 7, '#fff') + dot(205, 130, 7, '#fff') + dot(245, 112, 7, '#fff') +
      rect(30, 150, 18, 22, 6, '#b9845c') + rect(252, 150, 18, 22, 6, '#b9845c')) },
    { id: 'nightstand', name: 'Night Table', category: 'furniture', w: 100, h: 110, svg: art(
      rect(20, 85, 12, 20, 5, '#b9845c') + rect(68, 85, 12, 20, 5, '#b9845c') +
      rect(10, 15, 80, 75, 12, '#f2cfa5') +
      rect(20, 27, 60, 24, 7, '#fbe3c4') + rect(20, 57, 60, 24, 7, '#fbe3c4') +
      circ(50, 39, 5, '#f7a8b8') + circ(50, 69, 5, '#f7a8b8')) },
    { id: 'dresser', name: 'Dresser', category: 'furniture', w: 170, h: 160, svg: art(
      rect(22, 135, 16, 20, 6, '#8fbfae') + rect(132, 135, 16, 20, 6, '#8fbfae') +
      rect(10, 15, 150, 125, 16, '#b8e0d2') +
      rect(22, 28, 126, 30, 8, '#dbf2ea') + rect(22, 64, 126, 30, 8, '#dbf2ea') +
      rect(22, 100, 126, 30, 8, '#dbf2ea') +
      circ(85, 43, 6, '#fbd9a0') + circ(85, 79, 6, '#fbd9a0') + circ(85, 115, 6, '#fbd9a0')) },
    { id: 'wardrobe', name: 'Wardrobe', category: 'furniture', w: 170, h: 280, svg: art(
      rect(24, 255, 18, 20, 6, '#9b86bd') + rect(128, 255, 18, 20, 6, '#9b86bd') +
      rect(14, 30, 142, 230, 16, '#cdb8ec') +
      path('M14 40 Q85 -10 156 40', '#cdb8ec') +
      rect(26, 50, 56, 196, 10, '#e4d6f8') + rect(88, 50, 56, 196, 10, '#e4d6f8') +
      circ(72, 150, 6, '#fbd9a0') + circ(98, 150, 6, '#fbd9a0')) },
    { id: 'sofa', name: 'Sofa', category: 'furniture', w: 300, h: 160, svg: art(
      rect(40, 135, 18, 20, 6, '#b9845c') + rect(242, 135, 18, 20, 6, '#b9845c') +
      rect(35, 18, 230, 90, 30, '#9fd3c7') +
      rect(10, 60, 55, 80, 26, '#8bc7ba') + rect(235, 60, 55, 80, 26, '#8bc7ba') +
      rect(55, 90, 95, 50, 14, '#b5e0d6') + rect(150, 90, 95, 50, 14, '#b5e0d6') +
      rect(72, 58, 50, 40, 12, '#fbd9a0', 'transform="rotate(-10 97 78)"') +
      rect(182, 58, 50, 40, 12, '#f7a8b8', 'transform="rotate(10 207 78)"')) },
    { id: 'armchair', name: 'Armchair', category: 'furniture', w: 160, h: 160, svg: art(
      rect(30, 135, 16, 20, 6, '#b9845c') + rect(114, 135, 16, 20, 6, '#b9845c') +
      rect(28, 15, 104, 100, 40, '#f7b9a8') +
      rect(10, 70, 40, 70, 20, '#f2a591') + rect(110, 70, 40, 70, 20, '#f2a591') +
      rect(40, 95, 80, 45, 14, '#fbd0c4')) },
    { id: 'coffee-table', name: 'Coffee Table', category: 'furniture', w: 200, h: 90, svg: art(
      rect(35, 30, 16, 55, 7, '#b9845c') + rect(149, 30, 16, 55, 7, '#b9845c') +
      rect(10, 18, 180, 28, 14, '#e9bd8b')) },
    { id: 'bookshelf', name: 'Bookshelf', category: 'furniture', w: 160, h: 240, svg: art(
      rect(10, 10, 140, 220, 14, '#f2cfa5') +
      rect(22, 22, 116, 58, 6, '#c99a70') + rect(22, 90, 116, 58, 6, '#c99a70') +
      rect(22, 158, 116, 58, 6, '#c99a70') +
      rect(30, 34, 18, 46, 4, '#f7a8b8') + rect(50, 28, 18, 52, 4, '#9fd3c7') +
      rect(70, 40, 18, 40, 4, '#fbd9a0') + circ(116, 62, 18, '#cdb8ec') +
      rect(72, 100, 18, 48, 4, '#cdb8ec') + rect(92, 108, 18, 40, 4, '#a9cdf2') +
      rect(112, 98, 18, 50, 4, '#f7a8b8') + rect(32, 122, 30, 26, 8, '#fbe3c4') +
      rect(32, 180, 44, 36, 8, '#a9cdf2') + rect(84, 180, 44, 36, 8, '#f7b9a8')) },
    { id: 'chair', name: 'Little Chair', category: 'furniture', w: 90, h: 150, svg: art(
      rect(16, 90, 12, 55, 5, '#e58fa3') + rect(62, 90, 12, 55, 5, '#e58fa3') +
      rect(14, 10, 62, 70, 24, '#f7a8b8') + rect(10, 76, 70, 24, 10, '#fbc4cf') +
      path('M45 55 C30 44 34 32 45 40 C56 32 60 44 45 55Z', '#fff', 'stroke-width="3"')) },

    // Decor
    { id: 'plant', name: 'Potted Plant', category: 'decor', w: 90, h: 120, svg: art(
      oval(28, 48, 14, 28, '#9fd8a8', 'transform="rotate(-35 28 48)"') +
      oval(62, 48, 14, 28, '#9fd8a8', 'transform="rotate(35 62 48)"') +
      oval(45, 40, 15, 32, '#b6e4bd') +
      path('M20 70 H70 L62 112 Q60 115 56 115 H34 Q30 115 28 112Z', '#f2a591') +
      rect(16, 64, 58, 14, 7, '#f7b9a8')) },
    { id: 'tall-plant', name: 'Leafy Tree', category: 'decor', w: 130, h: 220, svg: art(
      path('M65 165 V90', 'none', 'stroke-width="9"') +
      circ(40, 80, 30, '#9fd8a8') + circ(90, 82, 30, '#9fd8a8') + circ(65, 45, 38, '#b6e4bd') +
      path('M32 155 H98 L88 212 H42Z', '#a9cdf2') + rect(27, 148, 76, 18, 9, '#c3ddf8')) },
    { id: 'teddy', name: 'Teddy', category: 'decor', w: 90, h: 110, svg: art(
      circ(24, 22, 14, '#d9a77c') + circ(66, 22, 14, '#d9a77c') +
      oval(45, 80, 28, 25, '#d9a77c') + oval(45, 84, 15, 13, '#f2cfa5') +
      circ(20, 98, 12, '#d9a77c') + circ(70, 98, 12, '#d9a77c') +
      circ(45, 40, 28, '#e3b48a') + face(45, 36, 11)) },
    { id: 'bunny', name: 'Bunny', category: 'decor', w: 80, h: 120, svg: art(
      oval(27, 30, 11, 27, '#fff') + oval(53, 30, 11, 27, '#fff') +
      oval(40, 92, 25, 23, '#fff') + circ(40, 62, 26, '#fff') + face(40, 58, 10)) },
    { id: 'kitty', name: 'Sleepy Kitty', category: 'decor', w: 120, h: 80, svg: art(
      oval(68, 52, 42, 23, '#fbd9a0') +
      path('M105 55 Q118 35 100 28', 'none', 'stroke-width="9"') +
      path('M16 34 L18 8 L34 22 M46 22 L60 8 L62 34', '#fbd9a0') +
      circ(39, 45, 27, '#fbd9a0') +
      path('M25 42 q6 6 12 0 M43 42 q6 6 12 0 M34 55 q5 5 10 0', 'none', 'stroke-width="3"') +
      dot(21, 54, 5, '#f7a8b8') + dot(58, 54, 5, '#f7a8b8')) },
    { id: 'vase', name: 'Flower Vase', category: 'decor', w: 70, h: 110, svg: art(
      path('M35 65 V30 M35 65 L18 35 M35 65 L53 38') +
      circ(35, 22, 13, '#f7a8b8') + circ(17, 32, 11, '#fbd9a0') + circ(54, 34, 11, '#cdb8ec') +
      dot(35, 22, 4, '#fff') + dot(17, 32, 4, '#fff') + dot(54, 34, 4, '#fff') +
      path('M22 60 H48 Q60 85 48 105 H22 Q10 85 22 60Z', '#a9cdf2')) },
    { id: 'books', name: 'Book Stack', category: 'decor', w: 90, h: 65, svg: art(
      rect(8, 42, 74, 18, 5, '#9fd3c7') + rect(16, 25, 66, 17, 5, '#f7a8b8') +
      rect(11, 9, 60, 16, 5, '#fbd9a0')) },
    { id: 'cushion', name: 'Star Cushion', category: 'decor', w: 90, h: 85, svg: art(
      path('M45 6 L57 30 L84 34 L64 52 L70 78 L45 65 L20 78 L26 52 L6 34 L33 30Z', '#fbe08a') +
      face(45, 40, 9)) },
    { id: 'picture-hills', name: 'Sunny Picture', category: 'decor', layer: 'wall', w: 130, h: 100, svg: art(
      rect(6, 6, 118, 88, 10, '#d9a77c') + rect(18, 18, 94, 64, 4, '#d6eafb') +
      circ(90, 36, 11, '#fbd9a0') +
      path('M18 82 Q45 40 70 70 Q90 50 112 68 V82Z', '#9fd8a8')) },
    { id: 'picture-heart', name: 'Heart Frame', category: 'decor', layer: 'wall', w: 90, h: 100, svg: art(
      rect(6, 6, 78, 88, 14, '#cdb8ec') + rect(18, 18, 54, 64, 8, '#fff8ef') +
      path('M45 68 C20 52 26 30 45 42 C64 30 70 52 45 68Z', '#f7a8b8')) },
    { id: 'clock', name: 'Clock', category: 'decor', layer: 'wall', w: 90, h: 90, svg: art(
      circ(45, 45, 39, '#9fd3c7') + circ(45, 45, 28, '#fff8ef') +
      path('M45 45 V26 M45 45 L60 52') + dot(45, 45, 4, INK)) },
    { id: 'bunting', name: 'Party Flags', category: 'decor', layer: 'wall', w: 320, h: 80, svg: art(
      path('M8 10 Q160 45 312 10') +
      path('M35 17 L65 22 L47 55Z', '#f7a8b8') + path('M90 25 L122 28 L104 62Z', '#fbd9a0') +
      path('M145 28 L177 28 L161 66Z', '#9fd3c7') + path('M198 28 L230 25 L216 62Z', '#a9cdf2') +
      path('M255 22 L285 17 L273 55Z', '#cdb8ec')) },

    // Rugs
    { id: 'rug-round', name: 'Round Rug', category: 'rugs', layer: 'rug', w: 300, h: 100, svg: art(
      oval(150, 50, 143, 43, '#f7b9a8') + oval(150, 50, 105, 30, '#fde0d6') +
      oval(150, 50, 62, 17, '#f7b9a8')) },
    { id: 'rug-rainbow', name: 'Rainbow Rug', category: 'rugs', layer: 'rug', w: 280, h: 120, svg: art(
      path('M8 112 Q8 8 140 8 Q272 8 272 112Z', '#f7a8b8') +
      path('M45 112 Q45 35 140 35 Q235 35 235 112Z', '#fbe08a') +
      path('M82 112 Q82 62 140 62 Q198 62 198 112Z', '#a9cdf2') +
      path('M115 112 Q115 87 140 87 Q165 87 165 112Z', '#fff8ef')) },
    { id: 'rug-stripe', name: 'Stripy Rug', category: 'rugs', layer: 'rug', w: 320, h: 100, svg: art(
      path('M55 12 H265 L312 88 H8Z', '#b8e0d2') +
      path('M42 33 H278 L291 54 H29Z', '#fff8ef') +
      path('M22 66 H298 L305 77 H15Z', '#fbd9a0')) },
    { id: 'rug-cloud', name: 'Cloud Rug', category: 'rugs', layer: 'rug', w: 280, h: 100, svg: art(
      path('M50 85 C5 90 5 45 50 48 C55 12 115 8 130 35 C160 5 225 15 225 48 C278 42 280 92 230 85 C200 100 80 100 50 85Z', '#fff') +
      face(140, 52, 16)) },

    // Interactive
    { id: 'floor-lamp', name: 'Floor Lamp', category: 'interactive', behavior: 'lamp', glow: [50, 50],
      w: 100, h: 240, svg: art(
      oval(50, 226, 30, 9, '#b9845c') + rect(45, 75, 10, 148, 5, '#d9a77c') +
      path('M28 15 H72 L92 80 H8Z', '#fbe08a', 'class="shade"') +
      face(50, 45, 11)) },
    { id: 'table-lamp', name: 'Mushroom Lamp', category: 'interactive', behavior: 'lamp', glow: [45, 35],
      w: 90, h: 100, svg: art(
      rect(31, 48, 28, 46, 12, '#fff8ef') +
      path('M6 55 Q6 8 45 8 Q84 8 84 55Z', '#f7a8b8', 'class="shade"') +
      dot(28, 30, 7, '#fff') + dot(56, 22, 6, '#fff') + dot(66, 42, 6, '#fff') +
      face(45, 70, 7)) },
    // The window's sky is recolored by CSS classes sky-day / sky-sunset / sky-night.
    { id: 'window', name: 'Window', category: 'interactive', behavior: 'window', layer: 'wall',
      w: 200, h: 200, svg: art(
      rect(10, 10, 180, 170, 22, '#fff8ef') +
      rect(26, 26, 148, 138, 10, '#bfe3fb', 'class="sky"') +
      `<g class="w-day">${circ(62, 62, 19, '#fbe08a')}<path d="M112 92 q-4-22 20-18 q14-22 30 0 q16 2 8 18z" fill="#fff"/></g>` +
      `<g class="w-sunset">${circ(100, 122, 30, '#ffd07a')}<path d="M26 130 Q70 100 110 135 Q145 110 174 128 V164 H26Z" fill="#c98bb4"/></g>` +
      `<g class="w-night">${path('M70 44 A26 26 0 1 0 90 90 A32 32 0 0 1 70 44Z', '#fdf3bd')}` +
        dot(125, 52, 4, '#fff') + dot(152, 88, 3, '#fff') + dot(118, 115, 3, '#fff') +
        dot(50, 130, 4, '#fff') + dot(145, 140, 3, '#fff') + '</g>' +
      path('M100 26 V164 M26 96 H174') +
      rect(2, 172, 196, 20, 9, '#f2cfa5')) },

    // Kitchen
    { id: 'fridge', name: 'Fridge', category: 'furniture', home: 'kitchen', w: 140, h: 270, svg: art(
      rect(10, 10, 120, 248, 20, '#b8e0d2') + path('M10 98 H130') +
      rect(104, 42, 10, 40, 5, '#fff8ef') + rect(104, 116, 10, 56, 5, '#fff8ef') +
      rect(28, 120, 36, 30, 4, '#fff') + dot(46, 120, 6, '#f7a8b8') +
      rect(24, 256, 18, 10, 4, '#8fbfae') + rect(98, 256, 18, 10, 4, '#8fbfae')) },
    { id: 'stove', name: 'Stove', category: 'furniture', home: 'kitchen', w: 140, h: 170, svg: art(
      oval(45, 32, 24, 8, '#8a7f9e') + oval(98, 32, 24, 8, '#8a7f9e') +
      rect(10, 34, 120, 130, 14, '#f7b9a8') +
      circ(38, 54, 6, '#fff8ef') + circ(70, 54, 6, '#fff8ef') + circ(102, 54, 6, '#fff8ef') +
      rect(26, 74, 88, 70, 10, '#fff8ef') + rect(38, 92, 64, 40, 8, '#8a7f9e') + path('M46 84 H94')) },
    { id: 'kitchen-sink', name: 'Kitchen Sink', category: 'furniture', home: 'kitchen', w: 200, h: 180, svg: art(
      path('M100 58 V24 Q100 10 122 16 V30', 'none', 'style="stroke-width:10"') +
      rect(14, 72, 172, 100, 10, '#a9cdf2') + rect(6, 56, 188, 22, 9, '#fff8ef') +
      rect(28, 92, 66, 66, 8, '#c3ddf8') + rect(106, 92, 66, 66, 8, '#c3ddf8') +
      circ(82, 124, 5, '#fff8ef') + circ(118, 124, 5, '#fff8ef')) },
    { id: 'table', name: 'Kitchen Table', category: 'furniture', home: 'kitchen', w: 240, h: 130, svg: art(
      rect(36, 30, 16, 94, 7, '#b9845c') + rect(188, 30, 16, 94, 7, '#b9845c') +
      rect(8, 16, 224, 26, 12, '#e9bd8b') + path('M70 42 H170 L158 72 H82Z', '#f7a8b8')) },
    { id: 'high-chair', name: 'High Chair', category: 'furniture', home: 'kitchen', w: 100, h: 170, svg: art(
      path('M32 92 L18 162 M68 92 L82 162 M26 132 H74', 'none', 'style="stroke-width:9"') +
      rect(24, 10, 52, 70, 22, '#fbd9a0') + rect(12, 72, 76, 22, 10, '#fff8ef')) },
    { id: 'cake', name: 'Cake', category: 'decor', home: 'kitchen', w: 90, h: 90, svg: art(
      rect(40, 8, 10, 24, 4, '#a9cdf2') + dot(45, 6, 6, '#ffd07a') +
      rect(14, 30, 62, 46, 12, '#fbe3c4') + path('M14 44 q10 14 20 0 q11 14 21 0 q10 14 21 0 V40 Q76 30 64 30 H26 Q14 30 14 40Z', '#f7a8b8') +
      rect(6, 76, 78, 10, 5, '#fff8ef')) },
    { id: 'fruit', name: 'Fruit Bowl', category: 'decor', home: 'kitchen', w: 110, h: 75, svg: art(
      circ(36, 32, 18, '#f2a591') + circ(74, 32, 18, '#b6e4bd') + circ(55, 22, 18, '#fbe08a') +
      path('M10 38 H100 Q96 70 55 70 Q14 70 10 38Z', '#cdb8ec')) },
    { id: 'teapot', name: 'Teapot', category: 'decor', home: 'kitchen', w: 100, h: 80, svg: art(
      path('M22 46 L6 24', 'none', 'style="stroke-width:11"') + path('M74 34 Q98 32 92 52 Q88 64 72 60') +
      oval(48, 50, 30, 24, '#a9cdf2') + rect(30, 20, 36, 12, 6, '#c3ddf8') + circ(48, 14, 6, '#f7a8b8')) },

    // Bathroom
    { id: 'bathtub', name: 'Bathtub', category: 'furniture', home: 'bathroom', w: 290, h: 160, svg: art(
      rect(48, 128, 20, 26, 8, '#fbd9a0') + rect(222, 128, 20, 26, 8, '#fbd9a0') +
      circ(62, 54, 22, '#fff') + circ(98, 44, 28, '#fff') + circ(140, 52, 24, '#fff') + circ(180, 46, 27, '#fff') + circ(222, 55, 21, '#fff') +
      path('M18 62 H272 Q270 140 222 140 H68 Q20 140 18 62Z', '#fff8ef') +
      rect(8, 56, 274, 20, 10, '#f7a8b8')) },
    { id: 'toilet', name: 'Toilet', category: 'furniture', home: 'bathroom', w: 100, h: 140, svg: art(
      rect(18, 10, 64, 62, 14, '#fff') + rect(30, 24, 18, 8, 4, '#a9cdf2') +
      path('M12 72 H88 Q86 108 64 112 L70 132 H30 L36 112 Q14 108 12 72Z', '#fff') +
      rect(8, 64, 84, 16, 8, '#c3ddf8')) },
    { id: 'bath-sink', name: 'Bath Sink', category: 'furniture', home: 'bathroom', w: 130, h: 150, svg: art(
      path('M65 46 V26 H80', 'none', 'style="stroke-width:10"') +
      path('M50 80 H80 L76 140 H54Z', '#fff8ef') + path('M10 44 H120 Q116 90 65 90 Q14 90 10 44Z', '#fff') +
      rect(40, 134, 50, 12, 6, '#fff8ef')) },
    { id: 'mirror', name: 'Mirror', category: 'decor', layer: 'wall', home: 'bathroom', w: 110, h: 140, svg: art(
      oval(55, 70, 48, 62, '#f2cfa5') + oval(55, 70, 36, 50, '#e2f4ff') +
      path('M36 56 Q42 36 58 32', 'none', 'style="stroke:#fff"')) },
    { id: 'towel', name: 'Towel Rail', category: 'decor', layer: 'wall', home: 'bathroom', w: 140, h: 110, svg: art(
      rect(8, 14, 124, 12, 6, '#d9a77c') + rect(30, 16, 76, 84, 10, '#a9cdf2') +
      path('M30 72 H106 M30 84 H106', 'none', 'style="stroke:#fff"')) },
    { id: 'duck', name: 'Rubber Duck', category: 'decor', home: 'bathroom', w: 80, h: 70, svg: art(
      path('M10 40 Q10 66 42 66 Q74 66 72 34 Q58 46 46 40Z', '#fbe08a') +
      circ(34, 26, 20, '#fbe08a') + path('M16 26 L4 32 L18 36Z', '#f2a591') + dot(30, 22, 4, INK)) },
    { id: 'bath-mat', name: 'Bath Mat', category: 'rugs', layer: 'rug', home: 'bathroom', w: 220, h: 80, svg: art(
      rect(8, 8, 204, 64, 30, '#c3ddf8') + rect(30, 24, 160, 32, 16, '#fff8ef')) },

    // Nursery
    { id: 'crib', name: 'Crib', category: 'furniture', home: 'nursery', w: 220, h: 170, svg: art(
      rect(20, 100, 180, 34, 10, '#fff') +
      path('M38 40 V130 M66 40 V130 M94 40 V130 M122 40 V130 M150 40 V130 M178 40 V130', 'none', 'style="stroke-width:8"') +
      rect(14, 32, 192, 16, 8, '#f2cfa5') + rect(14, 126, 192, 18, 8, '#f2cfa5') +
      rect(8, 20, 20, 146, 9, '#d9a77c') + rect(192, 20, 20, 146, 9, '#d9a77c')) },
    { id: 'rocking-horse', name: 'Rocking Horse', category: 'furniture', home: 'nursery', w: 170, h: 150, svg: art(
      path('M10 118 Q85 160 160 118', 'none', 'style="stroke-width:11"') +
      path('M58 90 L44 132 M112 90 L126 132', 'none', 'style="stroke-width:11"') +
      path('M38 66 Q18 70 16 100', 'none', 'style="stroke-width:11"') +
      oval(86, 80, 52, 26, '#f2cfa5') + path('M108 70 L122 24 Q150 14 162 46 L142 56 L134 80Z', '#f2cfa5') +
      path('M120 26 L124 8 L138 22', '#f2cfa5') + path('M118 30 Q100 50 108 70', 'none', 'style="stroke:#f7a8b8;stroke-width:12"') +
      rect(66, 52, 40, 18, 8, '#f7a8b8') + dot(142, 34, 4, INK)) },
    { id: 'blocks', name: 'Blocks', category: 'decor', home: 'nursery', w: 110, h: 100, svg: art(
      rect(8, 52, 44, 42, 6, '#f7a8b8') + rect(56, 52, 44, 42, 6, '#a9cdf2') + rect(32, 8, 44, 42, 6, '#fbe08a') +
      circ(54, 29, 9, '#fff') + path('M30 63 L40 84 H20Z', '#fff') + rect(69, 64, 18, 18, 3, '#fff')) },
    { id: 'mobile', name: 'Star Mobile', category: 'decor', layer: 'wall', home: 'nursery', w: 180, h: 130, svg: art(
      path('M90 0 V20 M20 24 H160 M32 24 V70 M90 24 V94 M148 24 V62') +
      path('M32 62 l7 14 l15 2 l-11 11 l3 15 l-14 -7 l-14 7 l3 -15 l-11 -11 l15 -2Z', '#fbe08a') +
      path('M96 90 A20 20 0 1 0 104 122 A24 24 0 0 1 96 90Z', '#cdb8ec') +
      circ(148, 78, 17, '#f7a8b8')) },

    // Outdoors
    { id: 'sun', name: 'Sun & Moon', category: 'interactive', behavior: 'window', layer: 'wall', home: 'garden', w: 130, h: 130,
      svg: art(
      `<g class="w-day">${path('M65 6 V22 M65 108 V124 M6 65 H22 M108 65 H124 M23 23 L34 34 M96 96 L107 107 M107 23 L96 34 M34 96 L23 107')}${circ(65, 65, 34, '#fbe08a')}${face(65, 60, 11)}</g>` +
      `<g class="w-sunset">${circ(65, 65, 40, '#ffb36b')}${face(65, 60, 12)}</g>` +
      `<g class="w-night">${path('M78 18 A48 48 0 1 0 114 90 A40 40 0 0 1 78 18Z', '#fdf3bd')}${path('M32 66 q7 6 14 0 M42 88 q7 5 14 -2', 'none', 'style="stroke-width:3"')}</g>`) },
    { id: 'tree', name: 'Apple Tree', category: 'decor', home: 'garden', w: 200, h: 300, svg: art(
      rect(84, 150, 32, 142, 12, '#b9845c') +
      circ(56, 130, 48, '#9fd8a8') + circ(146, 128, 48, '#9fd8a8') + circ(100, 74, 64, '#b6e4bd') +
      circ(72, 80, 11, '#f28b8b') + circ(132, 66, 11, '#f28b8b') + circ(52, 140, 11, '#f28b8b') + circ(142, 136, 11, '#f28b8b')) },
    { id: 'swing', name: 'Swing', category: 'furniture', home: 'garden', w: 200, h: 250, svg: art(
      path('M34 22 L10 242 M34 22 L58 242 M166 22 L142 242 M166 22 L190 242', 'none', 'style="stroke-width:11"') +
      rect(20, 12, 160, 18, 9, '#f2a591') + path('M78 30 V170 M122 30 V170') +
      rect(68, 168, 64, 16, 7, '#fbd9a0')) },
    { id: 'slide', name: 'Slide', category: 'furniture', home: 'garden', w: 230, h: 190, svg: art(
      path('M28 40 V180 M72 40 V180 M28 70 H72 M28 100 H72 M28 130 H72 M28 160 H72', 'none', 'style="stroke-width:9"') +
      path('M66 36 Q110 40 140 108 Q165 160 222 160 V182 Q150 186 118 120 Q96 70 66 64Z', '#a9cdf2') +
      rect(20, 30, 60, 16, 7, '#f7a8b8')) },
    { id: 'bench', name: 'Bench', category: 'furniture', home: 'garden', w: 220, h: 120, svg: art(
      rect(30, 40, 14, 74, 6, '#8fbfae') + rect(176, 40, 14, 74, 6, '#8fbfae') +
      rect(14, 12, 192, 22, 9, '#e9bd8b') + rect(14, 40, 192, 20, 9, '#e9bd8b') + rect(8, 70, 204, 20, 9, '#f2cfa5')) },
    { id: 'flowers', name: 'Flower Patch', category: 'decor', home: 'garden', w: 140, h: 90, svg: art(
      path('M28 82 V42 M70 82 V26 M112 82 V44') +
      circ(28, 36, 16, '#f7a8b8') + circ(70, 22, 17, '#cdb8ec') + circ(112, 38, 16, '#fbd9a0') +
      dot(28, 36, 5, '#fff') + dot(70, 22, 5, '#fff') + dot(112, 38, 5, '#fff') +
      oval(70, 78, 62, 10, '#9fd8a8')) },
    { id: 'doghouse', name: 'Dog House', category: 'furniture', home: 'garden', w: 160, h: 150, svg: art(
      rect(24, 60, 112, 82, 8, '#f2cfa5') + path('M8 70 L80 10 L152 70Z', '#f28b8b') +
      path('M56 142 V108 Q56 82 80 82 Q104 82 104 108 V142Z', '#8a7f9e')) },
    { id: 'picnic', name: 'Picnic Blanket', category: 'rugs', layer: 'rug', home: 'garden', w: 300, h: 100, svg: art(
      path('M50 12 H250 L292 90 H8Z', '#fff8ef') +
      path('M100 12 L80 90 H120 L132 12Z M168 12 L180 90 H220 L200 12Z', '#f7a8b8') +
      path('M31 47 H269 L281 68 H19Z', '#fbc4cf')) },

    // Playroom
    { id: 'toy-chest', name: 'Toy Chest', category: 'furniture', home: 'playroom', w: 180, h: 130,
      tap: { mode: 'toggle', sound: 'boing' }, svg: art(
      rect(12, 56, 156, 66, 10, '#f2a591') + path('M90 56 V122') +
      `<g class="when-off">${path('M10 58 Q12 26 90 26 Q168 26 170 58Z', '#f7b9a8')}</g>` +
      `<g class="when-on">${path('M14 56 L30 6 H150 L166 56', '#f7b9a8')}${circ(54, 46, 18, '#e3b48a')}${circ(96, 40, 22, '#a9cdf2')}${path('M122 56 L132 16 L152 56Z', '#fbe08a')}</g>` +
      circ(90, 82, 8, '#fbd9a0')) },
    { id: 'jack', name: 'Jack in Box', category: 'decor', home: 'playroom', w: 100, h: 160,
      tap: { mode: 'once', sound: 'boing', fx: '★' }, svg: art(
      `<g class="when-on">${path('M50 96 l-16 -12 32 -10 -32 -10 16 -8', 'none')}${circ(50, 40, 22, '#f8d7bb')}${face(50, 36, 8)}${path('M32 24 L50 0 L68 24Z', '#e86a6a')}</g>` +
      rect(16, 92, 68, 62, 8, '#9fd3c7') + star(50, 123, 16, '#fbe08a') +
      `<g class="when-off">${rect(12, 80, 76, 16, 6, '#8bc7ba')}</g>`) },
    { id: 'ball', name: 'Bouncy Ball', category: 'decor', home: 'playroom', w: 80, h: 80,
      tap: { mode: 'once', sound: 'boing', move: 'bounce' }, svg: art(
      circ(40, 40, 34, '#e86a6a') + path('M10 26 Q40 46 70 26 M10 56 Q40 36 70 56', 'none', 'style="stroke:#fff;stroke-width:8"')) },
    { id: 'train', name: 'Toy Train', category: 'decor', home: 'playroom', w: 210, h: 100,
      tap: { mode: 'once', sound: 'train', fx: '●', move: 'chug' }, svg: art(
      rect(8, 36, 62, 40, 6, '#a9cdf2') + rect(78, 36, 50, 40, 6, '#fbe08a') +
      rect(136, 14, 42, 62, 8, '#e86a6a') + rect(172, 42, 32, 34, 12, '#e86a6a') + rect(182, 20, 14, 24, 3, '#8a7f9e') +
      rect(146, 26, 22, 18, 4, '#e2f4ff') +
      circ(24, 80, 14, '#8a7f9e') + circ(56, 80, 14, '#8a7f9e') + circ(102, 80, 14, '#8a7f9e') + circ(152, 80, 14, '#8a7f9e') + circ(188, 80, 14, '#8a7f9e')) },
    { id: 'drum', name: 'Drum', category: 'decor', home: 'playroom', w: 110, h: 100,
      tap: { mode: 'once', sound: 'drum', fx: '♪', move: 'wiggle' }, svg: art(
      rect(14, 30, 82, 62, 12, '#e86a6a') + path('M16 34 L34 88 L55 34 L76 88 L94 34', 'none', 'style="stroke:#fbe08a"') +
      oval(55, 30, 43, 14, '#fff8ef') + path('M20 6 L48 28 M90 6 L62 28', 'none', 'style="stroke-width:8"')) },
    { id: 'xylophone', name: 'Xylophone', category: 'decor', home: 'playroom', w: 170, h: 90,
      tap: { mode: 'once', sound: 'tune', fx: '♪', move: 'wiggle' }, svg: art(
      rect(8, 28, 154, 10, 5, '#d9a77c') + rect(8, 62, 154, 10, 5, '#d9a77c') +
      rect(14, 10, 22, 76, 6, '#e86a6a') + rect(44, 14, 22, 68, 6, '#f59a4a') + rect(74, 18, 22, 60, 6, '#fbe08a') +
      rect(104, 22, 22, 52, 6, '#7fca7a') + rect(134, 26, 22, 44, 6, '#6fa8e8')) },
    { id: 'robot', name: 'Robot', category: 'decor', home: 'playroom', w: 90, h: 140,
      tap: { mode: 'toggle', sound: 'beep', move: 'wiggle' }, svg: art(
      path('M45 22 V8', 'none') + circ(45, 8, 6, '#e86a6a') + rect(16, 20, 58, 44, 10, '#c9d0de') +
      circ(32, 40, 8, '#8a7f9e') + circ(58, 40, 8, '#8a7f9e') + `<g class="when-on">${dot(32, 40, 6, '#7ff0e0')}${dot(58, 40, 6, '#7ff0e0')}</g>` +
      rect(20, 68, 50, 46, 8, '#a9b4c8') + rect(32, 80, 26, 16, 4, '#fbe08a') +
      rect(4, 72, 12, 36, 6, '#c9d0de') + rect(74, 72, 12, 36, 6, '#c9d0de') +
      rect(26, 114, 14, 22, 5, '#8a7f9e') + rect(50, 114, 14, 22, 5, '#8a7f9e')) },
    { id: 'tent', name: 'Play Tent', category: 'furniture', home: 'playroom', w: 230, h: 210, svg: art(
      path('M100 30 L84 4 M130 30 L146 4', 'none') + path('M115 16 L220 200 H10Z', '#fbc4cf') +
      path('M115 60 L164 200 H66Z', '#9b86bd') + path('M115 60 L86 200 H66Z M115 60 L144 200 H164Z', '#f7a8b8') +
      star(115, 46, 10, '#fbe08a')) },
    { id: 'easel', name: 'Paint Easel', category: 'furniture', home: 'playroom', w: 140, h: 200,
      tap: { mode: 'toggle', sound: 'sparkle' }, svg: art(
      path('M40 20 L14 194 M100 20 L126 194 M70 20 V150', 'none', 'style="stroke-width:9"') +
      rect(16, 26, 108, 100, 6, '#fff') + rect(10, 124, 120, 12, 5, '#d9a77c') +
      `<g class="when-on">${path('M24 96 Q70 14 116 96', 'none', 'style="stroke:#e86a6a;stroke-width:9"')}${path('M36 100 Q70 40 104 100', 'none', 'style="stroke:#fbd04a;stroke-width:9"')}${path('M50 104 Q70 68 90 104', 'none', 'style="stroke:#6fa8e8;stroke-width:9"')}</g>` +
      `<g class="when-off">${circ(50, 62, 16, '#fbe08a')}${path('M62 108 q14 -40 42 -12', 'none', 'style="stroke:#7fca7a;stroke-width:8"')}</g>`) },

    // Closet
    { id: 'clothes-rail', name: 'Clothes Rail', category: 'furniture', home: 'closet', w: 280, h: 250, svg: art(
      path('M20 20 V240 M260 20 V240 M12 26 H268 M6 242 H40 M240 242 H274', 'none', 'style="stroke-width:9"') +
      [['#f7a8b8', 40], ['#cdb8ec', 82], ['#fbe08a', 124], ['#9fd3c7', 166], ['#a9cdf2', 208]].map(([col, x]) =>
        path(`M${x + 16} 26 V44`, 'none') + path(`M${x + 6} 46 H${x + 26} L${x + 38} 68 L${x + 30} 74 L${x + 36} 150 H${x - 4} L${x + 2} 74 L${x - 6} 68Z`, col)).join('')) },
    { id: 'shoe-shelf', name: 'Shoe Shelf', category: 'furniture', home: 'closet', w: 180, h: 150, svg: art(
      rect(10, 10, 160, 132, 10, '#f2cfa5') + path('M10 74 H170') +
      [['#e86a6a', 26], ['#6fa8e8', 74], ['#fbd04a', 122]].map(([col, x]) =>
        path(`M${x} 70 V50 Q${x} 42 ${x + 10} 46 L${x + 34} 58 V70Z`, col)).join('') +
      [['#9b86bd', 26], ['#7fca7a', 74], ['#f7a8b8', 122]].map(([col, x]) =>
        path(`M${x} 134 V114 Q${x} 106 ${x + 10} 110 L${x + 34} 122 V134Z`, col)).join('')) },
    { id: 'long-mirror', name: 'Big Mirror', category: 'furniture', home: 'closet', w: 130, h: 260,
      tap: { mode: 'once', sound: 'sparkle', fx: '★' }, svg: art(
      path('M28 220 L14 254 M102 220 L116 254', 'none', 'style="stroke-width:9"') +
      rect(14, 8, 102, 222, 48, '#fbd9a0') + rect(28, 22, 74, 194, 36, '#e2f4ff') +
      path('M42 90 Q46 52 70 40', 'none', 'style="stroke:#fff;stroke-width:8"')) },
    { id: 'hat-stand', name: 'Hat Stand', category: 'furniture', home: 'closet', w: 130, h: 230, svg: art(
      path('M65 30 V214 M30 220 H100 M65 90 L28 66 M65 120 L104 96', 'none', 'style="stroke-width:10"') +
      oval(65, 34, 40, 10, '#f6e0ae') + path('M44 34 Q46 6 65 6 Q84 6 86 34Z', '#f6e0ae') +
      path('M8 68 Q10 40 28 40 Q46 40 48 68Z', '#6fa8e8') + path('M86 98 L104 58 L122 98Z', '#9fd3c7')) },
    { id: 'stool', name: 'Pouf', category: 'furniture', home: 'closet', w: 120, h: 80, svg: art(
      rect(10, 18, 100, 54, 26, '#f7a8b8') + path('M14 40 Q60 54 106 40', 'none') + dot(60, 32, 6, '#fff')) },

    // Tap-to-play, any room
    { id: 'tv', name: 'TV', category: 'interactive', home: 'living', w: 220, h: 170,
      tap: { mode: 'toggle', sound: 'beep' }, svg: art(
      path('M60 148 L48 166 M160 148 L172 166', 'none', 'style="stroke-width:9"') +
      rect(8, 10, 204, 140, 16, '#8a7f9e') + rect(22, 24, 176, 112, 8, '#4a3a5a') +
      `<g class="when-on">${rect(22, 24, 176, 112, 8, '#bfe3fb')}${path('M24 134 Q70 70 120 118 Q160 80 196 120 V134Z', '#9fd8a8')}${circ(64, 58, 16, '#fbe08a')}${face(140, 76, 12)}</g>`) },
    { id: 'radio', name: 'Music Box', category: 'interactive', w: 130, h: 100,
      tap: { mode: 'once', sound: 'tune', fx: '♪', move: 'wiggle' }, svg: art(
      path('M30 26 L96 4', 'none') + rect(10, 24, 110, 70, 16, '#f2a591') + circ(42, 59, 22, '#fff8ef') +
      dot(34, 52, 3, INK) + dot(50, 52, 3, INK) + dot(42, 62, 3, INK) + circ(90, 46, 9, '#fbe08a') + circ(90, 74, 9, '#9fd3c7')) },
    { id: 'piano', name: 'Piano', category: 'interactive', home: 'playroom', w: 200, h: 160,
      tap: { mode: 'once', sound: 'piano', fx: '♫', move: 'wiggle' }, svg: art(
      rect(12, 12, 176, 96, 14, '#9b86bd') + rect(6, 92, 188, 32, 8, '#fff') +
      path('M30 92V124M54 92V124M78 92V124M102 92V124M126 92V124M150 92V124M174 92V124', 'none', 'style="stroke-width:3"') +
      [24, 48, 96, 120, 144].map(x => rect(x, 94, 12, 16, 2, INK)).join('') +
      rect(22, 124, 14, 30, 5, '#7d6a9e') + rect(164, 124, 14, 30, 5, '#7d6a9e') + star(100, 50, 18, '#fbe08a')) },
    { id: 'fireplace', name: 'Fireplace', category: 'interactive', home: 'living', behavior: 'lamp', glow: [100, 120],
      w: 200, h: 180, svg: art(
      rect(16, 34, 168, 140, 8, '#f2a591') + rect(4, 18, 192, 24, 9, '#fff8ef') +
      path('M52 174 V106 Q52 74 100 74 Q148 74 148 106 V174Z', '#4a3a5a') +
      rect(62, 156, 76, 14, 7, '#b9845c') +
      `<g class="when-on">${path('M70 156 Q60 118 86 126 Q84 96 104 88 Q108 118 124 112 Q146 130 130 156Z', '#f59a4a')}${path('M86 156 Q80 134 98 126 Q104 144 116 138 Q124 150 112 156Z', '#fbe08a')}</g>`) },
    { id: 'fish-tank', name: 'Fish Tank', category: 'interactive', w: 170, h: 130,
      tap: { mode: 'toggle', sound: 'water' }, svg: art(
      rect(10, 20, 150, 100, 14, '#bfe3fb') + path('M28 120 q-8 -30 6 -48 M144 120 q10 -24 -2 -40', 'none', 'style="stroke:#7fca7a;stroke-width:8"') +
      `<g class="swim">${oval(70, 62, 18, 11, '#f59a4a')}${path('M50 62 L36 50 V74Z', '#f59a4a')}${dot(79, 59, 3, INK)}</g>` +
      `<g class="swim back">${oval(108, 92, 15, 9, '#f2718f')}${path('M124 92 L136 82 V102Z', '#f2718f')}${dot(101, 89, 3, INK)}</g>` +
      `<g class="when-on">${circ(96, 48, 6, '#fff')}${circ(106, 34, 4, '#fff')}${circ(46, 36, 5, '#fff')}</g>` +
      rect(4, 10, 162, 14, 7, '#9b86bd')) },
    { id: 'disco', name: 'Disco Ball', category: 'interactive', layer: 'wall', home: 'playroom', w: 100, h: 120,
      tap: { mode: 'toggle', sound: 'sparkle' }, svg: art(
      path('M50 0 V28', 'none') + circ(50, 68, 40, '#cfd6e6') +
      path('M12 56 H88 M12 80 H88 M50 28 V108 M30 34 Q18 68 30 102 M70 34 Q82 68 70 102', 'none', 'style="stroke-width:3"') +
      `<g class="when-on sparkle">${star(10, 20, 10, '#fbe08a')}${star(92, 28, 9, '#f7a8b8')}${star(8, 104, 8, '#9fd3c7')}${star(92, 108, 11, '#cdb8ec')}</g>`) },
    { id: 'bubble-machine', name: 'Bubbles', category: 'interactive', w: 100, h: 90,
      tap: { mode: 'once', sound: 'water', fx: 'bubble' }, svg: art(
      rect(14, 34, 72, 50, 14, '#a9cdf2') + circ(50, 59, 14, '#fff') + rect(36, 18, 28, 18, 7, '#f7a8b8') + circ(76, 20, 10, '#e2f4ff') + circ(24, 16, 7, '#e2f4ff')) },
    { id: 'sprinkler', name: 'Sprinkler', category: 'interactive', home: 'garden', w: 140, h: 100,
      tap: { mode: 'toggle', sound: 'water' }, svg: art(
      `<g class="when-on spray">${path('M70 74 Q30 0 8 60 M70 74 Q52 -6 36 44 M70 74 Q88 -6 104 44 M70 74 Q110 0 132 60', 'none', 'style="stroke:#6fc3f2;stroke-width:6;stroke-dasharray:6 12"')}</g>` +
      rect(58, 70, 24, 18, 6, '#7fca7a') + rect(40, 84, 60, 12, 6, '#8fbfae')) },

    // Pets, park and pet shop
    { id: 'turtle-tank', name: 'Turtle Tank', category: 'furniture', home: 'petshop', w: 220, h: 140, svg: art(
      rect(10, 20, 200, 110, 12, '#d6f0fb') + path('M160 122 Q150 80 170 60 M170 122 Q184 96 178 80', 'none', 'style="stroke:#7fca7a;stroke-width:8"') +
      rect(10, 112, 200, 20, 8, '#e9bd8b') + rect(4, 12, 212, 14, 7, '#8fbfae')) },
    { id: 'pond', name: 'Pond', category: 'rugs', layer: 'rug', home: 'park', w: 300, h: 110, svg: art(
      oval(150, 58, 142, 46, '#cfd3dd') + oval(150, 56, 124, 36, '#8fd0f5') +
      path('M70 50 q14 -8 28 0 M190 66 q14 -8 28 0', 'none', 'style="stroke:#fff"')) },
    { id: 'fountain', name: 'Fountain', category: 'interactive', home: 'park', w: 170, h: 180,
      tap: { mode: 'toggle', sound: 'water' }, svg: art(
      `<g class="when-on spray">${path('M85 56 Q50 0 36 108 M85 56 Q120 0 134 108 M85 56 V10', 'none', 'style="stroke:#6fc3f2;stroke-width:7;stroke-dasharray:6 12"')}</g>` +
      rect(74, 62, 22, 68, 8, '#cfd3dd') + oval(85, 64, 34, 10, '#8fd0f5') +
      path('M10 122 H160 Q154 172 85 172 Q16 172 10 122Z', '#e8ecf4') + oval(85, 122, 75, 16, '#8fd0f5')) },
    { id: 'kite', name: 'Kite', category: 'decor', layer: 'wall', home: 'park', w: 120, h: 170,
      tap: { mode: 'once', sound: 'sparkle', move: 'wiggle' }, svg: art(
      path('M60 108 q24 18 0 32 q-22 14 4 26', 'none') + path('M60 6 L108 52 L60 108 L12 52Z', '#f7a8b8') +
      path('M60 6 V108 M12 52 H108') + circ(66, 138, 7, '#fbe08a') + circ(52, 156, 7, '#a9cdf2')) },
    { id: 'ice-cream', name: 'Ice Cream Cart', category: 'furniture', home: 'park', w: 170, h: 210,
      tap: { mode: 'once', sound: 'chime', fx: '\u2665' }, svg: art(
      path('M40 108 V50 M140 108 V50', 'none') + path('M14 56 Q85 -14 156 56Z', '#f7a8b8') + path('M62 56 Q85 -6 108 56Z', '#fff8ef') +
      rect(18, 106, 140, 66, 12, '#a9cdf2') + path('M66 120 L84 156 L102 120Z', '#e9bd8b') + circ(84, 116, 17, '#fbc4cf') +
      circ(48, 180, 22, '#8a7f9e') + circ(132, 180, 22, '#8a7f9e') + dot(48, 180, 6, '#fff') + dot(132, 180, 6, '#fff')) },
    { id: 'counter', name: 'Shop Counter', category: 'furniture', home: 'petshop', w: 220, h: 150,
      tap: { mode: 'once', sound: 'ding', fx: '\u2605' }, svg: art(
      rect(130, 14, 60, 36, 7, '#9b86bd') + rect(140, 22, 40, 14, 3, '#e2f4ff') +
      rect(14, 60, 192, 84, 10, '#f2cfa5') + rect(6, 46, 208, 20, 9, '#d9a77c') +
      oval(80, 104, 16, 14, '#fff8ef') + circ(64, 86, 7, '#fff8ef') + circ(80, 80, 7, '#fff8ef') + circ(96, 86, 7, '#fff8ef')) },
    { id: 'bird-cage', name: 'Bird Cage', category: 'interactive', home: 'petshop', w: 110, h: 190,
      tap: { mode: 'once', sound: 'squeak', fx: '\u266a', move: 'wiggle' }, svg: art(
      path('M55 4 V18', 'none') + path('M14 90 Q14 18 55 18 Q96 18 96 90 V160 H14Z', '#fff8ef') +
      oval(55, 110, 20, 18, '#fbe08a') + circ(55, 88, 14, '#fbe08a') + dot(50, 85, 3, INK) + dot(61, 85, 3, INK) + path('M50 92 L56 100 L62 92Z', '#f59a4a') +
      path('M34 26 V160 M76 26 V160 M55 20 V70 M26 132 H84', 'none', 'style="stroke-width:3"') + rect(8, 158, 94, 20, 8, '#cdb8ec')) },
    { id: 'pet-bed', name: 'Pet Bed', category: 'furniture', home: 'petshop', w: 160, h: 80, svg: art(
      oval(80, 46, 72, 30, '#a9cdf2') + oval(80, 40, 52, 18, '#fff8ef')) },
    { id: 'pet-food', name: 'Pet Food', category: 'decor', home: 'petshop', w: 90, h: 110, svg: art(
      path('M18 16 H72 L80 104 H10Z', '#f2a591') + rect(22, 42, 46, 36, 8, '#fff8ef') +
      path('M32 60 q13 -14 26 0 q-13 14 -26 0 M58 60 l8 -7 v14Z', 'none', 'style="stroke-width:3"')) },

    // Grocery Store
    { id: 'grocery-shelf', name: 'Shelf', category: 'furniture', home: 'grocery', w: 220, h: 250, svg: art(
      rect(10, 10, 200, 232, 12, '#fff8ef') +
      rect(20, 22, 180, 62, 6, '#e8f4ec') + rect(20, 96, 180, 62, 6, '#e8f4ec') + rect(20, 170, 180, 62, 6, '#e8f4ec') +
      rect(32, 34, 30, 46, 4, '#a9cdf2') + rect(70, 40, 26, 40, 4, '#fbe08a') + rect(104, 30, 32, 50, 4, '#f7a8b8') + rect(144, 38, 42, 42, 6, '#f2a591') +
      rect(30, 108, 36, 46, 6, '#cdb8ec') + circ(94, 134, 20, '#7fca7a') + rect(126, 110, 30, 44, 5, '#fbd04a') + rect(162, 118, 28, 36, 5, '#a9cdf2') +
      rect(34, 188, 44, 40, 6, '#f7b9a8') + rect(90, 184, 38, 44, 6, '#9fd3c7') + rect(140, 192, 46, 36, 8, '#fbe3c4')) },
    { id: 'produce-stand', name: 'Produce', category: 'furniture', home: 'grocery', w: 220, h: 170, svg: art(
      rect(14, 116, 192, 46, 8, '#d9a77c') + rect(8, 102, 204, 18, 8, '#e9bd8b') +
      path('M18 102 L28 46 H192 L202 102Z', '#f2cfa5') +
      circ(54, 70, 16, '#e86a6a') + circ(82, 74, 16, '#e86a6a') + circ(68, 52, 15, '#e86a6a') +
      circ(120, 72, 16, '#f59a4a') + circ(148, 74, 16, '#fbe08a') + circ(134, 52, 15, '#7fca7a') +
      circ(176, 70, 15, '#cdb8ec') + circ(162, 92, 14, '#7fca7a')) },
    { id: 'checkout', name: 'Checkout', category: 'furniture', home: 'grocery', w: 220, h: 150,
      tap: { mode: 'once', sound: 'ding', fx: '\u2605' }, svg: art(
      rect(134, 16, 62, 38, 7, '#8bc7ba') + rect(144, 24, 42, 14, 3, '#e2f4ff') +
      rect(12, 62, 196, 80, 10, '#a9cdf2') + rect(6, 48, 208, 18, 8, '#4a3a5a') +
      rect(24, 84, 96, 36, 8, '#fff8ef') + path('M40 102 H104', 'none', 'style="stroke:#f7a8b8;stroke-width:6"')) },
    { id: 'shopping-cart', name: 'Cart', category: 'furniture', home: 'grocery', w: 170, h: 150, svg: art(
      path('M14 24 H34 L48 98 H144 L158 46 H40', 'none', 'style="stroke-width:8"') +
      path('M44 46 H156 L144 98 H50Z', '#e8ecf4') +
      path('M68 46 L66 98 M96 46 L94 98 M124 46 L120 98 M46 72 H150', 'none', 'style="stroke-width:3"') +
      path('M48 98 L44 118 H138', 'none', 'style="stroke-width:8"') +
      circ(54, 130, 14, '#8a7f9e') + circ(128, 130, 14, '#8a7f9e') +
      rect(4, 16, 20, 14, 6, '#f7a8b8')) },
    { id: 'cooler', name: 'Freezer', category: 'furniture', home: 'grocery', w: 190, h: 140,
      tap: { mode: 'toggle', sound: 'pop' }, svg: art(
      rect(10, 46, 170, 86, 12, '#cfeef0') + rect(6, 36, 178, 16, 8, '#9fd3c7') +
      `<g class="when-off">${rect(18, 56, 154, 66, 8, '#e2f4ff')}</g>` +
      `<g class="when-on">${rect(18, 56, 154, 66, 8, '#bfe3fb')}${rect(32, 74, 34, 40, 6, '#f7a8b8')}${rect(78, 72, 34, 42, 6, '#fbe08a')}${rect(124, 76, 34, 38, 6, '#cdb8ec')}</g>`) },
    { id: 'milk', name: 'Milk', category: 'decor', home: 'grocery', w: 70, h: 95, svg: art(
      rect(14, 28, 42, 60, 6, '#fff8ef') + path('M14 28 L35 8 L56 28Z', '#a9cdf2') +
      rect(14, 48, 42, 22, 0, '#a9cdf2')) },
    { id: 'bread', name: 'Bread', category: 'decor', home: 'grocery', w: 95, h: 65, svg: art(
      path('M10 56 Q8 16 48 16 Q88 16 86 56Z', '#e9bd8b') +
      path('M30 24 Q34 36 28 48 M48 20 Q52 34 46 48 M66 24 Q70 36 64 48', 'none', 'style="stroke:#c99a70;stroke-width:4"')) },
    { id: 'apple', name: 'Apple', category: 'decor', home: 'grocery', w: 65, h: 70, svg: art(
      path('M32 20 Q34 6 42 8', 'none') + path('M34 16 Q48 6 52 18 Q42 24 34 16Z', '#7fca7a') +
      circ(26, 44, 18, '#e86a6a') + circ(40, 44, 18, '#e86a6a') + circ(33, 46, 17, '#e86a6a')) },
    { id: 'carrot', name: 'Carrots', category: 'decor', home: 'grocery', w: 75, h: 85, svg: art(
      path('M36 26 Q22 4 32 10 Q38 4 44 10 Q52 4 38 26Z', '#7fca7a') +
      path('M24 28 H52 L38 78Z', '#f59a4a')) },
    { id: 'shop-bag', name: 'Paper Bag', category: 'decor', home: 'grocery', w: 85, h: 100, svg: art(
      path('M28 28 Q42 2 56 28', 'none') + rect(14, 28, 57, 66, 6, '#e9bd8b') +
      path('M28 52 H57', 'none', 'style="stroke:#f7a8b8;stroke-width:6"')) },

    // Camp
    { id: 'log-cabin', name: 'Log Cabin', category: 'furniture', home: 'camp', w: 300, h: 260, svg: art(
      rect(22, 108, 256, 142, 8, '#c99a70') +
      [130, 152, 174, 196, 218, 240].map(y => path(`M22 ${y} H278`, 'none', 'style="stroke:#9c6f4a;stroke-width:3"')).join('') +
      path('M4 114 L150 12 L296 114Z', '#9c6f4a') +
      rect(112, 148, 76, 102, 8, '#5a435c') +
      rect(46, 148, 44, 42, 6, '#fbe08a') + rect(210, 148, 44, 42, 6, '#fbe08a') +
      path('M68 148 V190 M46 169 H90 M232 148 V190 M210 169 H254', 'none', 'style="stroke-width:3"')) },
    { id: 'camp-tent', name: 'Camp Tent', category: 'furniture', home: 'camp', w: 230, h: 185, svg: art(
      path('M115 12 L218 175 H12Z', '#f59a4a') +
      path('M115 12 L168 175 H62Z', '#fbd9a0') +
      path('M115 62 L152 175 H78Z', '#5a435c')) },
    { id: 'campfire', name: 'Campfire', category: 'interactive', home: 'camp', behavior: 'lamp', glow: [70, 62], w: 140, h: 115, svg: art(
      rect(14, 80, 112, 22, 10, '#9c6f4a', 'transform="rotate(8 70 91)"') +
      rect(14, 80, 112, 22, 10, '#b9845c', 'transform="rotate(-8 70 91)"') +
      `<g class="when-on flicker">${path('M36 86 Q28 42 54 52 Q52 18 72 10 Q84 36 96 32 Q118 52 102 86Z', '#f59a4a')}${path('M52 86 Q48 58 68 50 Q78 66 88 58 Q96 74 86 86Z', '#fbe08a')}</g>` +
      `<g class="when-off">${circ(52, 86, 10, '#cfd3dd')}${circ(88, 86, 10, '#cfd3dd')}</g>`) },
    { id: 'pine-tree', name: 'Pine Tree', category: 'decor', home: 'camp', w: 160, h: 270, svg: art(
      rect(64, 198, 32, 64, 8, '#9c6f4a') +
      path('M80 96 L12 206 H148Z', '#7fca7a') +
      path('M80 48 L22 152 H138Z', '#8fd68a') +
      path('M80 12 L34 102 H126Z', '#a3e29e')) },
    { id: 'lantern', name: 'Lantern', category: 'interactive', home: 'camp', behavior: 'lamp', glow: [45, 55], w: 90, h: 110, svg: art(
      path('M28 24 Q45 2 62 24', 'none') +
      rect(18, 28, 54, 62, 12, '#fbe08a', 'class="shade"') +
      rect(12, 20, 66, 14, 7, '#e86a6a') + rect(12, 84, 66, 16, 7, '#e86a6a')) },
    { id: 'log-bench', name: 'Log Bench', category: 'furniture', home: 'camp', w: 200, h: 95, svg: art(
      rect(26, 56, 26, 32, 6, '#9c6f4a') + rect(148, 56, 26, 32, 6, '#9c6f4a') +
      rect(10, 26, 180, 42, 20, '#c99a70') + oval(28, 47, 14, 19, '#f2cfa5')) },
    { id: 'smores', name: 'S\'mores', category: 'decor', home: 'camp', w: 110, h: 85,
      tap: { mode: 'once', sound: 'sparkle', fx: '\u2665', move: 'wiggle' }, svg: art(
      path('M8 74 L92 14', 'none', 'style="stroke:#9c6f4a;stroke-width:8"') +
      rect(52, 14, 34, 28, 10, '#fff8ef', 'transform="rotate(-38 69 28)"')) },
    { id: 'sleeping-bag', name: 'Sleep Bag', category: 'rugs', layer: 'rug', home: 'camp', w: 210, h: 80, svg: art(
      rect(8, 12, 194, 56, 24, '#9fd3c7') + rect(14, 18, 52, 44, 18, '#fff8ef') +
      path('M68 12 V68', 'none', 'style="stroke:#6d5472;stroke-width:4"')) },

    // School
    { id: 'chalkboard', name: 'Chalkboard', category: 'interactive', layer: 'wall', home: 'school', w: 300, h: 175,
      tap: { mode: 'toggle', sound: 'sparkle' }, svg: art(
      rect(8, 8, 284, 150, 12, '#d9a77c') + rect(22, 22, 256, 122, 6, '#4c7c66') +
      `<g class="when-off" fill="#fff8ef" stroke="none" font-size="38" font-weight="800"><text x="48" y="88">A B C</text><text x="176" y="114">1 2 3</text></g>` +
      `<g class="when-on">${star(74, 78, 22, '#fbe08a')}${circ(150, 82, 22, '#f7a8b8')}${path('M206 106 L232 56 L258 106Z', '#a9cdf2')}</g>` +
      rect(4, 154, 292, 16, 6, '#c99a70')) },
    { id: 'school-desk', name: 'School Desk', category: 'furniture', home: 'school', w: 150, h: 130, svg: art(
      path('M24 62 V120 M126 62 V120', 'none', 'style="stroke-width:9"') +
      rect(10, 42, 130, 26, 8, '#f2cfa5') + rect(18, 66, 114, 22, 6, '#a9cdf2')) },
    { id: 'teacher-desk', name: 'Big Desk', category: 'furniture', home: 'school', w: 230, h: 140, svg: art(
      rect(14, 42, 202, 90, 10, '#e9bd8b') + rect(6, 30, 218, 18, 8, '#d9a77c') +
      rect(28, 56, 60, 26, 5, '#fbe3c4') + rect(28, 90, 60, 26, 5, '#fbe3c4') +
      circ(166, 20, 13, '#e86a6a') + path('M166 8 Q172 2 178 8', 'none', 'style="stroke:#7fca7a;stroke-width:4"')) },
    { id: 'cubbies', name: 'Cubbies', category: 'furniture', home: 'school', w: 210, h: 190, svg: art(
      rect(10, 10, 190, 170, 12, '#f2cfa5') +
      rect(22, 22, 80, 70, 6, '#d9a77c') + rect(108, 22, 80, 70, 6, '#d9a77c') +
      rect(22, 100, 80, 70, 6, '#d9a77c') + rect(108, 100, 80, 70, 6, '#d9a77c')) },
    { id: 'globe', name: 'Globe', category: 'decor', home: 'school', w: 95, h: 115,
      tap: { mode: 'once', sound: 'sparkle', move: 'wiggle' }, svg: art(
      path('M48 86 V104 M24 106 H72', 'none', 'style="stroke-width:8"') +
      path('M20 48 Q48 92 76 48', 'none', 'style="stroke-width:6"') +
      circ(48, 46, 32, '#8fd0f5') + path('M32 34 Q46 28 54 44 Q42 54 30 48Z', '#7fca7a') + path('M58 56 Q68 54 70 64 Q60 68 56 60Z', '#7fca7a')) },
    { id: 'abc-poster', name: 'ABC Poster', category: 'decor', layer: 'wall', home: 'school', w: 120, h: 145, svg: art(
      rect(6, 6, 108, 133, 10, '#fff8ef') +
      rect(18, 22, 24, 24, 4, '#f7a8b8') + rect(48, 22, 24, 24, 4, '#fbe08a') + rect(78, 22, 24, 24, 4, '#a9cdf2') +
      rect(18, 56, 24, 24, 4, '#9fd3c7') + rect(48, 56, 24, 24, 4, '#cdb8ec') + rect(78, 56, 24, 24, 4, '#f2a591') +
      path('M20 100 H100 M20 116 H84', 'none', 'style="stroke-width:5"')) },
    { id: 'school-bell', name: 'School Bell', category: 'interactive', layer: 'wall', home: 'school', w: 85, h: 90,
      tap: { mode: 'once', sound: 'bell', fx: '\u266a', move: 'wiggle' }, svg: art(
      path('M14 68 H71 L62 28 Q62 12 42 12 Q22 12 22 28Z', '#fbe08a') +
      circ(42, 74, 10, '#f59a4a')) },
    { id: 'lunchbox', name: 'Lunchbox', category: 'decor', home: 'school', w: 95, h: 80, svg: art(
      path('M32 24 Q48 6 64 24', 'none') + rect(10, 24, 75, 48, 12, '#f7a8b8') +
      rect(34, 40, 26, 12, 4, '#fff8ef')) },

    // Community Pool
    { id: 'big-pool', name: 'Big Pool', category: 'rugs', layer: 'rug', home: 'pool', w: 540, h: 175, svg: art(
      rect(6, 14, 528, 152, 68, '#e8ecf4') +
      rect(24, 30, 492, 120, 56, '#6fc3f2') +
      path('M76 74 q30 -10 60 0 t60 0 M290 108 q30 -10 60 0 t60 0 M140 124 q24 -8 48 0', 'none', 'style="stroke:#fff;stroke-width:4"')) },
    { id: 'waterfall', name: 'Waterfall', category: 'interactive', home: 'pool', w: 230, h: 250,
      tap: { mode: 'toggle', sound: 'splash', fx: 'bubble' }, svg: art(
      path('M16 238 Q12 86 64 52 Q115 16 176 48 Q220 76 218 238Z', '#b8c0d0') +
      path('M68 58 Q114 48 160 60 V222 Q114 238 68 222Z', '#78caf5') +
      `<g class="when-on">${path('M88 64 V216 M114 60 V220 M140 66 V214', 'none', 'class="flow" style="stroke:#fff;stroke-width:7;stroke-dasharray:14 14"')}</g>` +
      `<g class="when-on">${circ(72, 224, 14, '#fff')}${circ(112, 232, 18, '#fff')}${circ(156, 224, 15, '#fff')}</g>` +
      circ(46, 86, 22, '#9fd8a8') + circ(188, 92, 24, '#9fd8a8') +
      oval(114, 226, 86, 18, '#a7e2ff')) },
    { id: 'waterslide', name: 'Waterslide', category: 'interactive', home: 'pool', w: 280, h: 260,
      tap: { mode: 'once', sound: 'splash', fx: 'bubble' }, svg: art(
      path('M226 42 V246 M260 42 V246 M226 80 H260 M226 116 H260 M226 152 H260 M226 188 H260 M226 220 H260', 'none', 'style="stroke-width:9"') +
      path('M226 40 Q154 42 124 126 Q98 206 16 210 V242 Q122 242 154 146 Q178 78 226 76Z', '#f7a8b8') +
      path('M216 54 Q162 58 136 136 Q112 214 28 224', 'none', 'class="flow" style="stroke:#8fd0f5;stroke-width:12;stroke-dasharray:18 14"') +
      rect(210, 28, 60, 20, 8, '#fbe08a')) },
    { id: 'pool-float', name: 'Flamingo', category: 'decor', home: 'pool', w: 120, h: 110,
      tap: { mode: 'once', sound: 'squeak', move: 'bounce' }, svg: art(
      oval(60, 72, 50, 26, '#f7a8b8') + oval(60, 72, 24, 11, '#8fd0f5') +
      path('M26 68 Q12 36 28 18 Q40 10 46 22 Q40 30 34 28 Q26 42 40 62', '#f7a8b8') +
      path('M44 18 L56 22 L44 26Z', '#4a3a5a') + dot(34, 19, 3, INK)) },
    { id: 'beach-ball', name: 'Beach Ball', category: 'decor', home: 'pool', w: 80, h: 80,
      tap: { mode: 'once', sound: 'boing', move: 'bounce' }, svg: art(
      circ(40, 40, 34, '#fff8ef') +
      path('M40 6 A34 34 0 0 1 72 52 L40 40Z', '#e86a6a') +
      path('M40 74 A34 34 0 0 1 8 28 L40 40Z', '#6fa8e8') +
      path('M40 6 A34 34 0 0 0 8 28 L40 40Z', '#fbe08a') +
      circ(40, 40, 8, '#fff')) },
    { id: 'umbrella', name: 'Umbrella', category: 'furniture', home: 'pool', w: 190, h: 240, svg: art(
      path('M95 82 V226', 'none', 'style="stroke-width:9"') + oval(95, 226, 32, 9, '#cfd3dd') +
      path('M10 92 Q95 8 180 92Z', '#f7a8b8') +
      path('M52 92 Q95 16 138 92Z', '#fff8ef') +
      path('M82 92 Q95 22 108 92Z', '#6fc3f2')) },
    { id: 'lounger', name: 'Lounger', category: 'furniture', home: 'pool', w: 200, h: 100, svg: art(
      path('M36 70 L28 92 M164 70 L172 92', 'none', 'style="stroke-width:8"') +
      path('M14 28 L66 64 H188 V76 H58 L8 38Z', '#fff8ef') +
      rect(64, 52, 118, 16, 8, '#a9cdf2')) },
    { id: 'diving-board', name: 'Dive Board', category: 'furniture', home: 'pool', w: 165, h: 90,
      tap: { mode: 'once', sound: 'boing', move: 'wiggle' }, svg: art(
      rect(112, 44, 42, 38, 6, '#cfd3dd') + rect(10, 32, 146, 18, 7, '#a9cdf2')) },
    { id: 'beach-towel', name: 'Beach Towel', category: 'rugs', layer: 'rug', home: 'pool', w: 180, h: 70, svg: art(
      rect(8, 10, 164, 50, 10, '#fbe08a') +
      rect(34, 10, 26, 50, 0, '#fff8ef') + rect(88, 10, 26, 50, 0, '#f7a8b8') + rect(142, 10, 26, 50, 0, '#fff8ef')) }
  ];


  // Extra behaviour for things that were already here. 'add' is drawn on top.
  const play = {
    fridge: { tap: { mode: 'toggle', sound: 'pop' }, add: `<g class="when-on">${rect(20, 106, 100, 144, 6, '#e2f4ff')}${path('M20 154 H120 M20 202 H120')}${circ(44, 136, 14, '#e86a6a')}${rect(70, 122, 22, 30, 4, '#fff')}${path('M34 200 L62 172 L76 200Z', '#fbe08a')}${circ(96, 186, 13, '#7fca7a')}${rect(36, 214, 66, 30, 8, '#f7a8b8')}${path('M120 106 L136 118 V240 L120 250Z', '#b8e0d2')}</g>` },
    stove: { tap: { mode: 'toggle', sound: 'pop' }, add: `<g class="when-on">${rect(28, 4, 38, 28, 6, '#c9d0de')}${path('M38 -6 q-8 -10 0 -18 M56 -6 q8 -10 0 -18', 'none', 'style="stroke:#fff"')}${rect(38, 92, 64, 40, 8, '#ffb36b')}</g>` },
    'kitchen-sink': { tap: { mode: 'toggle', sound: 'water' }, add: `<g class="when-on">${path('M122 34 V56', 'none', 'style="stroke:#6fc3f2;stroke-width:9"')}${circ(108, 54, 6, '#fff')}${circ(136, 52, 8, '#fff')}</g>` },
    'bath-sink': { tap: { mode: 'toggle', sound: 'water' }, add: `<g class="when-on">${path('M80 30 V44', 'none', 'style="stroke:#6fc3f2;stroke-width:9"')}${circ(60, 42, 7, '#fff')}${circ(96, 42, 6, '#fff')}</g>` },
    bathtub: { tap: { mode: 'once', sound: 'water', fx: 'bubble' } },
    toilet: { tap: { mode: 'once', sound: 'flush', move: 'wiggle' } },
    duck: { tap: { mode: 'once', sound: 'squeak', fx: '\u266a', move: 'bounce' } },
    teddy: { tap: { mode: 'once', sound: 'squeak', fx: '\u2665', move: 'bounce' } },
    bunny: { tap: { mode: 'once', sound: 'squeak', fx: '\u2665', move: 'bounce' } },
    kitty: { tap: { mode: 'once', sound: 'meow', fx: '\u2665', move: 'wiggle' } },
    clock: { tap: { mode: 'once', sound: 'chime', fx: '\u266a', move: 'wiggle' } },
    mobile: { tap: { mode: 'once', sound: 'tune', fx: '\u2605', move: 'wiggle' } },
    cake: { tap: { mode: 'once', sound: 'sparkle', fx: '\u2605', move: 'bounce' } },
    flowers: { tap: { mode: 'once', sound: 'sparkle', fx: '\u2665', move: 'wiggle' } },
    'rocking-horse': { tap: { mode: 'once', sound: 'boing', move: 'wiggle' } },
    doghouse: { tap: { mode: 'once', sound: 'woof', fx: '\u2665', move: 'wiggle' } },
    swing: { tap: { mode: 'once', sound: 'boing', move: 'wiggle' } }
  };
  // Things you can put other things inside.
  // box: [x, y, w, h] where they sit. front: drawn over them. needsOpen: hidden while shut.
  const small = (i, w, h) => !i.layer && !i.container && i.w <= w && i.h <= h;
  const isPet = i => ['puppy', 'turtle', 'kitten', 'hamster', 'frog', 'bird'].includes(i.id);
  const inside = {
    bed: { box: [56, 28, 200, 122], sleep: true, accepts: i => i.behavior === 'person',
      front: art(path('M120 95 H262 Q275 95 275 110 V145 H120 Q100 120 120 95Z', '#f7a8b8') +
        dot(160, 118, 7, '#fff') + dot(205, 130, 7, '#fff') + dot(245, 112, 7, '#fff')) },
    'sleeping-bag': { box: [18, 8, 174, 64], sleep: true, accepts: i => i.behavior === 'person',
      front: art(rect(66, 12, 136, 56, 20, '#9fd3c7') + path('M68 12 V68', 'none', 'style="stroke:#6d5472;stroke-width:4"')) },
    'toy-chest': { box: [22, 4, 136, 94], needsOpen: true, accepts: i => small(i, 230, 160),
      front: art(rect(12, 56, 156, 66, 10, '#f2a591') + path('M90 56 V122') + circ(90, 82, 8, '#fbd9a0')) },
    fridge: { box: [24, 108, 92, 140], needsOpen: true, free: true, accepts: i => i.behavior !== 'person' && small(i, 120, 110) },
    bathtub: { box: [40, -90, 210, 200], accepts: i => i.behavior === 'person' || i.id === 'duck',
      front: art(path('M18 62 H272 Q270 140 222 140 H68 Q20 140 18 62Z', '#fff8ef') + rect(8, 56, 274, 20, 10, '#f7a8b8')) },
    crib: { box: [28, -30, 164, 160], accepts: i => i.id === 'baby' || isPet(i) || small(i, 130, 130),
      front: art(path('M38 40 V130 M66 40 V130 M94 40 V130 M122 40 V130 M150 40 V130 M178 40 V130', 'none', 'style="stroke-width:8"') +
        rect(14, 32, 192, 16, 8, '#f2cfa5') + rect(14, 126, 192, 18, 8, '#f2cfa5') + rect(8, 20, 20, 146, 9, '#d9a77c') + rect(192, 20, 20, 146, 9, '#d9a77c')) },
    doghouse: { box: [50, 78, 60, 64], accepts: isPet },
    'pet-bed': { box: [30, -40, 100, 100], accepts: i => isPet(i) || i.id === 'kitty' || i.id === 'bunny' },
    'turtle-tank': { box: [26, 32, 130, 90], accepts: i => i.id === 'turtle' || i.id === 'duck',
      front: `<rect x="14" y="44" width="192" height="68" fill="#6fc3f2" opacity=".28"/>` +
        art(path('M14 44 q24 -8 48 0 t48 0 t48 0 t48 0', 'none', 'style="stroke:#fff"') + rect(10, 112, 200, 20, 8, '#e9bd8b')) },
    pond: { box: [40, -40, 220, 118], accepts: i => i.id === 'duck' || isPet(i),
      front: art(path('M38 60 Q150 84 262 60 Q240 92 150 92 Q60 92 38 60Z', '#8fd0f5')) },
    'shopping-cart': { box: [44, -20, 104, 118], accepts: i => i.id === 'baby' || isPet(i) || small(i, 120, 120),
      front: art(path('M44 46 H156 L144 98 H50Z', '#e8ecf4', 'fill-opacity=".55"') +
        path('M68 46 L66 98 M96 46 L94 98 M124 46 L120 98 M46 72 H150', 'none', 'style="stroke-width:3"')) },
    cooler: { box: [22, 34, 146, 92], needsOpen: true, accepts: i => i.behavior !== 'person' && small(i, 110, 110),
      front: art(rect(18, 86, 154, 46, 8, '#cfeef0')) },
    'log-cabin': { box: [108, 126, 84, 126], accepts: i => i.behavior === 'person' || small(i, 110, 120) },
    'camp-tent': { box: [68, 40, 94, 138], accepts: i => i.behavior === 'person' || small(i, 110, 120) },
    'big-pool': { box: [32, -80, 476, 222], accepts: i => i.behavior === 'person' || i.id === 'duck' || i.id === 'frog' || i.id === 'pool-float' || i.id === 'beach-ball',
      front: `<rect x="24" y="92" width="492" height="58" rx="34" fill="#6fc3f2" opacity=".42"/>` +
        art(path('M48 92 q32 -10 64 0 t64 0 t64 0 t64 0 t64 0 t64 0 t64 0', 'none', 'style="stroke:#fff;stroke-width:4"')) },
    cubbies: { box: [22, 22, 166, 148], free: true, accepts: i => i.behavior !== 'person' && small(i, 120, 120) }
  };
  items.forEach(item => { if (inside[item.id]) item.container = inside[item.id]; });

  items.forEach(item => {
    const extra = play[item.id];
    if (!extra) return;
    item.tap = extra.tap;
    if (extra.add) item.svg += art(extra.add);
  });

  const categories = [
    { id: 'room', name: 'This Room' },
    { id: 'interactive', name: 'Tap Me' },
    { id: 'people', name: 'People & Pets' },
    { id: 'outfits', name: 'Clothes' },
    { id: 'extras', name: 'Hats & Extras' },
    { id: 'furniture', name: 'Furniture' },
    { id: 'decor', name: 'Decor' },
    { id: 'rugs', name: 'Rugs' },
    { id: 'surfaces', name: 'Walls & Floors' }
  ];

  // x, y are the CENTER of the item. The floor starts at y = 430.
  const rooms = [
    { id: 'bedroom', name: 'Bedroom', story: 2, wall: 'wall-blush', floor: 'floor-wood', items: [
      { item: 'window', x: 500, y: 200 },
      { item: 'picture-heart', x: 210, y: 180 },
      { item: 'rug-round', x: 520, y: 560 },
      { item: 'bed', x: 210, y: 430 },
      { item: 'nightstand', x: 415, y: 450 },
      { item: 'table-lamp', x: 415, y: 360 },
      { item: 'wardrobe', x: 870, y: 345 },
      { item: 'teddy', x: 620, y: 535 },
      { item: 'girl', x: 700, y: 470 }
    ] },
    { id: 'living', name: 'Living Room', story: 1, elevator: true, door: { x: 650 }, wall: 'wall-mint', floor: 'floor-white', items: [
      { item: 'window', x: 200, y: 190 },
      { item: 'picture-hills', x: 440, y: 160 },
      { item: 'rug-stripe', x: 400, y: 560 },
      { item: 'sofa', x: 400, y: 420 },
      { item: 'floor-lamp', x: 50, y: 365 },
      { item: 'coffee-table', x: 400, y: 540 },
      { item: 'vase', x: 400, y: 475 },
      { item: 'dad', x: 170, y: 425 },
      { item: 'puppy', x: 280, y: 540 }
    ] },
    { id: 'kitchen', name: 'Kitchen', story: 1, wall: 'wall-butter', floor: 'floor-checker', items: [
      { item: 'window', x: 430, y: 180 },
      { item: 'fridge', x: 105, y: 345 },
      { item: 'kitchen-sink', x: 430, y: 390 },
      { item: 'stove', x: 260, y: 395 },
      { item: 'table', x: 720, y: 500 },
      { item: 'cake', x: 720, y: 420 },
      { item: 'high-chair', x: 900, y: 475 },
      { item: 'mom', x: 540, y: 450 }
    ] },
    { id: 'bathroom', name: 'Bathroom', story: 1, wall: 'wall-tile', floor: 'floor-tile', items: [
      { item: 'mirror', x: 180, y: 200 },
      { item: 'towel', x: 470, y: 230 },
      { item: 'bath-mat', x: 640, y: 570 },
      { item: 'bath-sink', x: 180, y: 405 },
      { item: 'toilet', x: 350, y: 410 },
      { item: 'bathtub', x: 700, y: 450 },
      { item: 'duck', x: 790, y: 415 },
      { item: 'boy', x: 450, y: 480 }
    ] },
    { id: 'nursery', name: 'Nursery', story: 2, wall: 'wall-lilac', floor: 'floor-carpet', items: [
      { item: 'window', x: 500, y: 190 },
      { item: 'mobile', x: 210, y: 170 },
      { item: 'rug-cloud', x: 500, y: 560 },
      { item: 'crib', x: 210, y: 420 },
      { item: 'dresser', x: 870, y: 400 },
      { item: 'rocking-horse', x: 680, y: 450 },
      { item: 'blocks', x: 400, y: 530 },
      { item: 'grandma', x: 390, y: 390 },
      { item: 'baby', x: 520, y: 520 }
    ] },
    { id: 'garden', name: 'Backyard', story: 1, outdoor: true, wall: 'sky-blue', floor: 'ground-grass', items: [
      { item: 'sun', x: 500, y: 100 },
      { item: 'picnic', x: 520, y: 570 },
      { item: 'tree', x: 120, y: 320 },
      { item: 'swing', x: 800, y: 345 },
      { item: 'slide', x: 400, y: 400 },
      { item: 'flowers', x: 935, y: 570 },
      { item: 'girl', x: 800, y: 420 },
      { item: 'puppy', x: 620, y: 520 }
    ] },
    { id: 'playroom', name: 'Playroom', story: 2, elevator: true, wall: 'wall-sky', floor: 'floor-carpet', items: [
      { item: 'disco', x: 500, y: 60 },
      { item: 'bunting', x: 250, y: 90 },
      { item: 'tent', x: 140, y: 385 },
      { item: 'easel', x: 340, y: 385 },
      { item: 'piano', x: 570, y: 390 },
      { item: 'toy-chest', x: 720, y: 510 },
      { item: 'train', x: 420, y: 560 },
      { item: 'jack', x: 190, y: 530 },
      { item: 'ball', x: 570, y: 555 },
      { item: 'boy', x: 460, y: 440 }
    ] },
    { id: 'closet', name: 'Closet', story: 2, wall: 'wall-lilac', floor: 'floor-white', items: [
      { item: 'clothes-rail', x: 180, y: 345 },
      { item: 'long-mirror', x: 420, y: 350 },
      { item: 'shoe-shelf', x: 870, y: 405 },
      { item: 'hat-stand', x: 700, y: 365 },
      { item: 'stool', x: 340, y: 540 },
      { item: 'girl', x: 540, y: 470 }
    ] },
    { id: 'park', name: 'Park', story: 'park', outdoor: true, door: { x: 905, gate: true }, wall: 'sky-blue', floor: 'ground-grass', items: [
      { item: 'sun', x: 480, y: 90 },
      { item: 'kite', x: 660, y: 130 },
      { item: 'pond', x: 360, y: 560 },
      { item: 'duck', x: 330, y: 545, inside: 2 },
      { item: 'tree', x: 100, y: 320 },
      { item: 'ice-cream', x: 290, y: 370 },
      { item: 'fountain', x: 520, y: 400 },
      { item: 'bench', x: 700, y: 450 }
    ] },
    { id: 'petshop', name: 'Pet Shop', story: 'pets', door: { x: 905 }, wall: 'wall-mint', floor: 'floor-checker', items: [
      { item: 'counter', x: 130, y: 420 },
      { item: 'turtle-tank', x: 390, y: 400 },
      { item: 'turtle', x: 380, y: 420, inside: 1 },
      { item: 'fish-tank', x: 620, y: 390 },
      { item: 'bird-cage', x: 260, y: 200 },
      { item: 'pet-food', x: 720, y: 450 },
      { item: 'pet-bed', x: 560, y: 540 },
      { item: 'kitty', x: 560, y: 520, inside: 6 },
      { item: 'bunny', x: 330, y: 530 }
    ] },
    { id: 'grocery', name: 'Grocery Store', story: 'grocery', door: { x: 905 }, wall: 'wall-sky', floor: 'floor-white', items: [
      { item: 'grocery-shelf', x: 130, y: 345 },
      { item: 'produce-stand', x: 375, y: 385 },
      { item: 'cooler', x: 615, y: 405 },
      { item: 'checkout', x: 720, y: 520 },
      { item: 'shopping-cart', x: 260, y: 530 },
      { item: 'milk', x: 255, y: 500, inside: 4 },
      { item: 'apple', x: 300, y: 505, inside: 4 },
      { item: 'bread', x: 460, y: 540 },
      { item: 'carrot', x: 550, y: 545 }
    ] },
    { id: 'camp', name: 'Camp', story: 'camp', outdoor: true, scenery: 'forest', door: { x: 905, gate: true }, wall: 'sky-blue', floor: 'ground-grass', items: [
      { item: 'sun', x: 470, y: 85 },
      { item: 'pine-tree', x: 85, y: 305 },
      { item: 'log-cabin', x: 310, y: 345 },
      { item: 'camp-tent', x: 650, y: 385 },
      { item: 'campfire', x: 455, y: 535 },
      { item: 'log-bench', x: 215, y: 545 },
      { item: 'sleeping-bag', x: 685, y: 560 },
      { item: 'lantern', x: 215, y: 465 },
      { item: 'smores', x: 545, y: 500 }
    ] },
    { id: 'school', name: 'School', story: 'school', door: { x: 905 }, wall: 'wall-butter', floor: 'floor-wood', items: [
      { item: 'chalkboard', x: 450, y: 175 },
      { item: 'abc-poster', x: 145, y: 180 },
      { item: 'school-bell', x: 715, y: 145 },
      { item: 'cubbies', x: 130, y: 375 },
      { item: 'teacher-desk', x: 450, y: 405 },
      { item: 'globe', x: 365, y: 325 },
      { item: 'school-desk', x: 270, y: 535 },
      { item: 'school-desk', x: 470, y: 535 },
      { item: 'school-desk', x: 670, y: 535 },
      { item: 'lunchbox', x: 670, y: 470 }
    ] },
    { id: 'pool', name: 'Pool', story: 'pool', outdoor: true, door: { x: 905, gate: true }, wall: 'sky-blue', floor: 'ground-stones', items: [
      { item: 'sun', x: 470, y: 80 },
      { item: 'waterfall', x: 180, y: 345 },
      { item: 'waterslide', x: 690, y: 345 },
      { item: 'big-pool', x: 430, y: 525 },
      { item: 'pool-float', x: 330, y: 515, inside: 3 },
      { item: 'beach-ball', x: 510, y: 520, inside: 3 },
      { item: 'umbrella', x: 85, y: 465 },
      { item: 'lounger', x: 760, y: 570 },
      { item: 'beach-towel', x: 170, y: 580 }
    ] }
  ];

  // Where the elevator doors are, in rooms marked elevator: true.
  const elevator = { x: 880, w: 180, h: 300, bottom: 440 };

  window.CATALOG = { elevator, width: 1000, height: 640, floorY: 430, categories, surfaces, items, rooms };
})();
