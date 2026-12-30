/* ============================================================
   WARDROBE: how characters are drawn, plus clothes and extras.
   ADD AN OUTFIT: one entry in OUTFITS. ADD AN EXTRA: one entry in EXTRAS
   with a slot: 'head', 'face', 'neck', 'back' or 'hand'.
   ============================================================ */
(function () {
  const INK = '#6d5472';
  const art = body => `<g stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round">${body}</g>`;
  const rect = (x, y, w, h, r, fill, extra = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${extra}/>`;
  const circ = (cx, cy, r, fill, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" ${extra}/>`;
  const oval = (cx, cy, rx, ry, fill, extra = '') => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
  const path = (d, fill = 'none', extra = '') => `<path d="${d}" fill="${fill}" ${extra}/>`;
  const dot = (cx, cy, r, fill) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${fill}" stroke="none"/>`;
  const thin = 'style="stroke-width:3"';
  const face = (cx, cy, gap) =>
    dot(cx - gap, cy, 4, INK) + dot(cx + gap, cy, 4, INK) +
    path(`M${cx - 7} ${cy + 9} q7 7 14 0`, 'none', thin) +
    dot(cx - gap - 9, cy + 9, 6, '#f7a8b8') + dot(cx + gap + 9, cy + 9, 6, '#f7a8b8');
  const limb = (x1, y1, x2, y2, color, width) =>
    path(`M${x1} ${y1} L${x2} ${y2}`, 'none', `style="stroke:${INK};stroke-width:${width + 8}"`) +
    path(`M${x1} ${y1} L${x2} ${y2}`, 'none', `style="stroke:${color};stroke-width:${width}"`);
  const star = (x, y, s, fill) =>
    path(`M${x} ${y - s}L${x + s * .3} ${y - s * .3}L${x + s} ${y - s * .2}L${x + s * .45} ${y + s * .3}L${x + s * .6} ${y + s}L${x} ${y + s * .6}L${x - s * .6} ${y + s}L${x - s * .45} ${y + s * .3}L${x - s} ${y - s * .2}L${x - s * .3} ${y - s * .3}Z`, fill, thin);

  /* ---------- Outfits. g = body measurements ---------- */
  const wings = (color) => g =>
    oval(g.cx - g.t - 10, g.neck + 16, 20, 30, color, `transform="rotate(-30 ${g.cx - g.t - 10} ${g.neck + 16})"`) +
    oval(g.cx + g.t + 10, g.neck + 16, 20, 30, color, `transform="rotate(30 ${g.cx + g.t + 10} ${g.neck + 16})"`);
  const cape = color => g =>
    path(`M${g.cx - g.t * .7} ${g.neck + 2}H${g.cx + g.t * .7}L${g.cx + g.t + 22} ${g.foot - 14}Q${g.cx} ${g.foot - 28} ${g.cx - g.t - 22} ${g.foot - 14}Z`, color);
  const buttons = g => dot(g.cx, g.neck + 16, 3, INK) + dot(g.cx, g.neck + 30, 3, INK);

  const OUTFITS = [
    { id: 'party', name: 'Party Dress', dress: true, top: '#f7a8b8', deco: g => dot(g.cx - 9, g.hip - 8, 4, '#fff') + dot(g.cx + 10, g.neck + 20, 4, '#fff') + dot(g.cx + 6, g.hip, 4, '#fff') },
    { id: 'princess', name: 'Princess', gown: true, top: '#cdb8ec', deco: g => path(`M${g.cx - g.t * .7} ${g.neck + 24}H${g.cx + g.t * .7}`, 'none', 'style="stroke:#fbd9a0;stroke-width:7"') + star(g.cx, g.hip + 14, 8, '#fff') },
    { id: 'ballerina', name: 'Ballerina', top: '#fbc4cf', bottom: null, deco: g => path(`M${g.cx - g.t} ${g.hip - 10}H${g.cx + g.t}L${g.cx + g.t + 20} ${g.hip + 10}Q${g.cx} ${g.hip + 24} ${g.cx - g.t - 20} ${g.hip + 10}Z`, '#ffdbe2') },
    { id: 'fairy', name: 'Fairy', dress: true, top: '#b6e4bd', behind: wings('#e2f4ff'), deco: g => star(g.cx, g.neck + 18, 7, '#fbe08a') },
    { id: 'hero', name: 'Superhero', top: '#6fa8e8', bottom: '#4f6fb8', shoes: '#e86a6a', behind: cape('#e86a6a'), deco: g => star(g.cx, g.neck + 22, 12, '#fbe08a') },
    { id: 'pjs', name: 'Pajamas', top: '#a9cdf2', bottom: '#a9cdf2', sleeves: '#a9cdf2', shoes: '#fbc4cf', deco: g => dot(g.cx - 9, g.neck + 14, 3, '#fff') + dot(g.cx + 9, g.neck + 26, 3, '#fff') + dot(g.cx - 4, g.hip - 10, 3, '#fff') },
    { id: 'overalls', name: 'Overalls', top: '#fbe08a', bottom: '#7d9bd0', deco: g => rect(g.cx - g.t * .6, g.neck + 22, g.t * 1.2, g.hip - g.neck - 18, 6, '#7d9bd0') + path(`M${g.cx - g.t * .55} ${g.neck + 24}V${g.neck + 4}M${g.cx + g.t * .55} ${g.neck + 24}V${g.neck + 4}`, 'none', 'style="stroke:#7d9bd0;stroke-width:6"') },
    { id: 'swim', name: 'Swimsuit', top: '#4fc3c9', bottom: null, barefoot: true, deco: g => path(`M${g.cx - g.t} ${g.neck + 22}H${g.cx + g.t}`, 'none', 'style="stroke:#fff;stroke-width:6"') },
    { id: 'rain', name: 'Raincoat', gown: false, dress: true, top: '#fbd04a', sleeves: '#fbd04a', shoes: '#e8a53a', deco: buttons },
    { id: 'winter', name: 'Winter Coat', top: '#e58fa3', bottom: '#7d6f9e', sleeves: '#e58fa3', shoes: '#8a5a44', deco: g => path(`M${g.cx} ${g.neck + 4}V${g.hip - 2}`) + rect(g.cx - g.t * .8, g.neck - 2, g.t * 1.6, 12, 6, '#fff') },
    { id: 'doctor', name: 'Doctor', top: '#fff', bottom: '#8bc7ba', sleeves: '#fff', deco: g => rect(g.cx + 3, g.neck + 16, 14, 14, 3, '#fff', thin) + path(`M${g.cx + 10} ${g.neck + 19}v8M${g.cx + 6} ${g.neck + 23}h8`, 'none', 'style="stroke:#e86a6a;stroke-width:4"') },
    { id: 'chef', name: 'Chef', top: '#fff', bottom: '#8a7f9e', sleeves: '#fff', deco: g => buttons(g) + rect(g.cx - g.t * .8, g.hip - 16, g.t * 1.6, 22, 5, '#f7b9a8') },
    { id: 'builder', name: 'Builder', top: '#f59a4a', bottom: '#6f7aa8', shoes: '#8a5a44', deco: g => path(`M${g.cx - g.t} ${g.neck + 26}H${g.cx + g.t}M${g.cx} ${g.neck + 3}V${g.hip - 2}`, 'none', 'style="stroke:#fbe08a;stroke-width:6"') },
    { id: 'soccer', name: 'Soccer Kit', top: '#7fca7a', bottom: '#fff', shoes: '#4a3a5a', deco: g => circ(g.cx, g.neck + 22, 9, '#fff', thin) + dot(g.cx, g.neck + 22, 3, INK) },
    { id: 'astronaut', name: 'Astronaut', top: '#e8ecf4', bottom: '#e8ecf4', sleeves: '#e8ecf4', shoes: '#a9b4c8', deco: g => rect(g.cx - 12, g.neck + 14, 24, 18, 4, '#a9cdf2', thin) + dot(g.cx - 4, g.neck + 23, 3, '#e86a6a') + dot(g.cx + 5, g.neck + 23, 3, '#7fca7a') }
  ];

  /* ---------- Extras. a = head and body measurements ---------- */
  const top = a => a.hy - a.r;
  const EXTRAS = [
    { id: 'crown', name: 'Crown', slot: 'head', draw: a => path(`M${a.cx - 20} ${top(a) + 8}L${a.cx - 22} ${top(a) - 18}L${a.cx - 9} ${top(a) - 6}L${a.cx} ${top(a) - 22}L${a.cx + 9} ${top(a) - 6}L${a.cx + 22} ${top(a) - 18}L${a.cx + 20} ${top(a) + 8}Z`, '#fbd04a') },
    { id: 'tiara', name: 'Tiara', slot: 'head', draw: a => path(`M${a.cx - 22} ${top(a) + 10}Q${a.cx} ${top(a) - 18} ${a.cx + 22} ${top(a) + 10}Q${a.cx} ${top(a)} ${a.cx - 22} ${top(a) + 10}Z`, '#e2f4ff', thin) + circ(a.cx, top(a) - 1, 5, '#f7a8b8', thin) },
    { id: 'bow', name: 'Hair Bow', slot: 'head', draw: a => path(`M${a.cx + 12} ${top(a) + 6}L${a.cx - 6} ${top(a) - 8}V${top(a) + 20}ZM${a.cx + 12} ${top(a) + 6}L${a.cx + 30} ${top(a) - 8}V${top(a) + 20}Z`, '#f2718f') + circ(a.cx + 12, top(a) + 6, 6, '#f2718f') },
    { id: 'flower', name: 'Flower', slot: 'head', draw: a => [0, 72, 144, 216, 288].map(d => circ(a.cx - a.r + 8 + 9 * Math.cos(d * Math.PI / 180), top(a) + 12 + 9 * Math.sin(d * Math.PI / 180), 7, '#fff', thin)).join('') + dot(a.cx - a.r + 8, top(a) + 12, 6, '#fbd04a') },
    { id: 'catears', name: 'Cat Ears', slot: 'head', draw: a => path(`M${a.cx - a.r} ${top(a) + 18}L${a.cx - a.r + 2} ${top(a) - 14}L${a.cx - 6} ${top(a) + 3}ZM${a.cx + a.r} ${top(a) + 18}L${a.cx + a.r - 2} ${top(a) - 14}L${a.cx + 6} ${top(a) + 3}Z`, '#8a7f9e') },
    { id: 'sunhat', name: 'Sun Hat', slot: 'head', draw: a => oval(a.cx, top(a) + 9, a.r + 17, 10, '#f6e0ae') + path(`M${a.cx - 22} ${top(a) + 9}Q${a.cx - 20} ${top(a) - 18} ${a.cx} ${top(a) - 18}Q${a.cx + 20} ${top(a) - 18} ${a.cx + 22} ${top(a) + 9}Z`, '#f6e0ae') + path(`M${a.cx - 21} ${top(a) + 2}H${a.cx + 21}`, 'none', 'style="stroke:#f7a8b8;stroke-width:8"') },
    { id: 'cap', name: 'Ball Cap', slot: 'head', draw: a => path(`M${a.cx - a.r + 3} ${top(a) + 14}Q${a.cx - a.r} ${top(a) - 14} ${a.cx} ${top(a) - 14}Q${a.cx + a.r} ${top(a) - 14} ${a.cx + a.r - 3} ${top(a) + 14}Z`, '#6fa8e8') + rect(a.cx - 4, top(a) + 8, a.r + 18, 10, 5, '#4f6fb8') },
    { id: 'partyhat', name: 'Party Hat', slot: 'head', draw: a => path(`M${a.cx - 18} ${top(a) + 8}L${a.cx} ${top(a) - 32}L${a.cx + 18} ${top(a) + 8}Z`, '#9fd3c7') + dot(a.cx - 5, top(a) - 6, 4, '#f7a8b8') + dot(a.cx + 6, top(a) + 1, 4, '#fbe08a') + circ(a.cx, top(a) - 34, 7, '#f7a8b8', thin) },
    { id: 'beanie', name: 'Beanie', slot: 'head', draw: a => path(`M${a.cx - a.r + 2} ${top(a) + 16}Q${a.cx - a.r + 2} ${top(a) - 16} ${a.cx} ${top(a) - 16}Q${a.cx + a.r - 2} ${top(a) - 16} ${a.cx + a.r - 2} ${top(a) + 16}Z`, '#f2a591') + rect(a.cx - a.r, top(a) + 10, a.r * 2, 11, 5, '#fff8ef') + circ(a.cx, top(a) - 19, 9, '#fff8ef') },
    { id: 'glasses', name: 'Glasses', slot: 'face', draw: a => circ(a.cx - a.r * .34, a.hy + 4, 10, 'none', thin) + circ(a.cx + a.r * .34, a.hy + 4, 10, 'none', thin) + path(`M${a.cx - 3} ${a.hy + 3}h6`, 'none', thin) },
    { id: 'shades', name: 'Sunglasses', slot: 'face', draw: a => rect(a.cx - a.r * .34 - 11, a.hy - 3, 22, 15, 7, '#4a3a5a', thin) + rect(a.cx + a.r * .34 - 11, a.hy - 3, 22, 15, 7, '#4a3a5a', thin) + path(`M${a.cx - 3} ${a.hy + 1}h6`, 'none', thin) },
    { id: 'necklace', name: 'Necklace', slot: 'neck', draw: a => [-2, -1, 0, 1, 2].map(i => circ(a.cx + i * 7, a.neck + 14 - i * i * 2, 4.5, i ? '#fff' : '#f2718f', 'style="stroke-width:2"')).join('') },
    { id: 'scarf', name: 'Scarf', slot: 'neck', draw: a => rect(a.cx - a.t * .8, a.neck - 2, a.t * 1.6, 13, 6, '#e86a6a') + rect(a.cx + 4, a.neck + 6, 13, 30, 5, '#e86a6a') },
    { id: 'wings', name: 'Wings', slot: 'back', draw: wings('#ffe3f1') },
    { id: 'cape', name: 'Cape', slot: 'back', draw: cape('#9b86bd') },
    { id: 'backpack', name: 'Backpack', slot: 'back', draw: a => rect(a.cx - a.t - 14, a.neck + 6, a.t * 2 + 28, 46, 16, '#8bc7ba') },
    { id: 'wand', name: 'Magic Wand', slot: 'hand', draw: a => path(`M${a.cx + a.t + 9} ${a.hip - 2}l14 -34`, 'none', 'style="stroke-width:7"') + star(a.cx + a.t + 26, a.hip - 44, 14, '#fbe08a') },
    { id: 'balloon', name: 'Balloon', slot: 'hand', draw: a => path(`M${a.cx - a.t - 9} ${a.hip - 8}Q${a.cx - a.t - 30} ${a.neck} ${a.cx - a.t - 22} ${a.hy - 8}`, 'none', thin) + oval(a.cx - a.t - 22, a.hy - 32, 18, 23, '#e86a6a') },
    { id: 'purse', name: 'Purse', slot: 'hand', draw: a => path(`M${a.cx + a.t + 2} ${a.hip + 2}q9 -22 18 0`) + rect(a.cx + a.t - 3, a.hip, 28, 22, 7, '#f2718f') },
    { id: 'bouquet', name: 'Bouquet', slot: 'hand', draw: a => path(`M${a.cx - a.t - 9} ${a.hip - 6}l-10 -20M${a.cx - a.t - 9} ${a.hip - 6}l4 -24`, 'none', thin) + circ(a.cx - a.t - 20, a.hip - 30, 8, '#f7a8b8', thin) + circ(a.cx - a.t - 4, a.hip - 34, 8, '#cdb8ec', thin) }
,
    { id: 'leash', name: 'Dog Leash', slot: 'leash', draw: a => path(`M${a.cx - 19} ${a.hy + a.r - 7}Q${a.cx} ${a.hy + a.r + 6} ${a.cx + 19} ${a.hy + a.r - 7}`, 'none', 'style="stroke:#e86a6a;stroke-width:9"') + circ(a.cx, a.hy + a.r + 3, 6, '#fbd04a', thin) }
  ];

  const byId = list => Object.fromEntries(list.map(x => [x.id, x]));
  const outfitById = byId(OUTFITS);
  const extraById = byId(EXTRAS);
  const SLOTS = ['back', 'neck', 'face', 'head', 'hand', 'leash'];
  const worn = (wear, slot, a) => {
    const x = wear && extraById[wear[slot]];
    return x ? x.draw(a) : '';
  };

  /* ---------- A grown-up or child ---------- */
  function person(o, wear) {
    const { w, h, r, skin, hair, style } = o;
    const cx = w / 2, hy = r + 14, neck = hy + r - 4;
    const hip = neck + (h - neck) * 0.54, foot = h - 10, t = r * 0.8;
    const g = { w, cx, hy, r, neck, hip, foot, t };
    const picked = wear && outfitById[wear.outfit];
    const fit = picked || o;
    const skirt = fit.dress || fit.gown;
    let back = '', front = '';
    if (style === 'long') back = rect(cx - r - 5, hy - 8, 2 * r + 10, r + 34, 20, hair);
    if (style === 'pigtails') back = circ(cx - r - 2, hy + 8, r * 0.4, hair) + circ(cx + r + 2, hy + 8, r * 0.4, hair);
    if (style === 'bun') back = circ(cx, hy - r - 1, r * 0.38, hair);
    if (style !== 'bald') front = path(`M${cx - r} ${hy + 2} C${cx - r - 2} ${hy - r - 12} ${cx + r + 2} ${hy - r - 12} ${cx + r} ${hy + 2} Q${cx + r * 0.3} ${hy - r * 0.2} ${cx + r * 0.1} ${hy - r * 0.65} Q${cx - r * 0.35} ${hy - r * 0.15} ${cx - r} ${hy + 2}Z`, hair);
    else front = path(`M${cx - r} ${hy} q-6 -14 6 -20 M${cx + r} ${hy} q6 -14 -6 -20`, 'none', `style="stroke:${hair};stroke-width:9"`);
    const legColor = skirt ? skin : (fit.bottom || skin);
    const shoe = fit.barefoot ? skin : (fit.shoes || '#9b86bd');
    const legs = limb(cx - t * 0.45, hip - 6, cx - t * 0.45, foot - 4, legColor, 13) +
      limb(cx + t * 0.45, hip - 6, cx + t * 0.45, foot - 4, legColor, 13) +
      oval(cx - t * 0.55, foot, 13, 8, shoe) + oval(cx + t * 0.55, foot, 13, 8, shoe);
    const sleeve = fit.sleeves || skin;
    const arms = limb(cx - t * 0.6, neck + 14, cx - t - 9, hip - 8, sleeve, 10) +
      limb(cx + t * 0.6, neck + 14, cx + t + 9, hip - 8, sleeve, 10) +
      circ(cx - t - 9, hip - 7, 6, skin, thin) + circ(cx + t + 9, hip - 7, 6, skin, thin);
    let body;
    if (fit.gown) body = path(`M${cx - t * 0.7} ${neck}H${cx + t * 0.7}L${cx + t * 0.6} ${neck + 26}L${cx + t + 14} ${foot - 6}H${cx - t - 14}L${cx - t * 0.6} ${neck + 26}Z`, fit.top);
    else if (fit.dress) body = path(`M${cx - t * 0.7} ${neck}H${cx + t * 0.7}L${cx + t + 5} ${hip + 8}H${cx - t - 5}Z`, fit.top);
    else body = rect(cx - t, neck, 2 * t, hip - neck, 14, fit.top);
    const ownGlasses = o.glasses && !(wear && wear.face) ? extraById.glasses.draw(g) : '';
    return art(
      (picked && picked.behind ? picked.behind(g) : '') + worn(wear, 'back', g) +
      back + legs + arms + body + (picked && picked.deco ? picked.deco(g) : '') +
      circ(cx, hy, r, skin) + front + face(cx, hy + 4, r * 0.34) + ownGlasses +
      worn(wear, 'neck', g) + worn(wear, 'face', g) + worn(wear, 'head', g) + worn(wear, 'hand', g));
  }

  // Extras on the baby and puppy, which have their own bodies.
  function dressUp(body, a, wear) {
    return art(worn(wear, 'back', a)) + art(body) +
      art(SLOTS.slice(1).map(s => worn(wear, s, a)).join(''));
  }

  window.WARDROBE = { OUTFITS, EXTRAS, outfitById, extraById, person, dressUp, face };
})();
