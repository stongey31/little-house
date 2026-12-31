(function () {
  const C = window.CATALOG;
  const SAVE_KEY = 'little-house-v1';
  const TIMES = ['day', 'sunset', 'night'];
  const LAYERS = { wall: 0, rug: 1, object: 2 };
  const $ = id => document.getElementById(id);

  const itemById = Object.fromEntries(C.items.map(i => [i.id, i]));
  const surfaceById = Object.fromEntries(C.surfaces.map(s => [s.id, s]));
  const layerOf = piece => LAYERS[itemById[piece.item].layer || 'object'];
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const W = window.WARDROBE;
  const wait = ms => new Promise(done => setTimeout(done, ms));

  let state = load();
  let selected = null;   // uid of the item with the action bar
  let category = 'room';
  let lastPerson = null;  // who gets the clothes when a tile is tapped
  const history = [];     // earlier room layouts, for Undo
  let scale = 1;
  let drag = null;       // the one finger or mouse currently dragging
  let playMode = false;  // when true, furniture is locked and only people/pets move
  let nextUid = Date.now();

  /* ---------- Saving ---------- */
  function freshRoom(def) {
    return {
      wall: def.wall,
      floor: def.floor,
      time: 'day',
      items: def.items.map(({ inside, ...p }, i) => {
        const piece = { uid: `${def.id}-${i}`, flip: false, on: false, ...p };
        if (inside !== undefined) piece.in = `${def.id}-${inside}`;
        return piece;
      })
    };
  }

  function load() {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { /* start fresh */ }
    const rooms = {};
    C.rooms.forEach(def => {
      const room = saved && saved.rooms && saved.rooms[def.id];
      if (!room || !Array.isArray(room.items)) { rooms[def.id] = freshRoom(def); return; }
      rooms[def.id] = {
        wall: surfaceById[room.wall] ? room.wall : def.wall,
        floor: surfaceById[room.floor] ? room.floor : def.floor,
        time: TIMES.includes(room.time) ? room.time : 'day',
        // Skip anything that has since been removed from the catalog.
        items: room.items.filter(p => p && itemById[p.item])
      };
    });
    const current = saved && rooms[saved.current] ? saved.current : C.rooms[0].id;
    return { current, rooms };
  }

  function save() {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); }
    catch (e) { console.warn('Could not save', e); }
  }

  /* ---------- Sounds (made in the browser, no files) ---------- */
  const SOUND_KEY = 'little-house-sound';
  let soundOn = true;
  try { soundOn = localStorage.getItem(SOUND_KEY) !== 'off'; } catch (e) { /* keep on */ }
  let audio = null;
  // Each note: [pitch, start, length, slide-to pitch]
  const SOUNDS = {
    pop: [[420, 0, .09, 700]],
    beep: [[880, 0, .08], [1180, .1, .1]],
    boing: [[180, 0, .28, 560]],
    squeak: [[900, 0, .1, 1500], [1500, .1, .1, 900]],
    meow: [[700, 0, .18, 950], [950, .18, .25, 520]],
    woof: [[240, 0, .12, 130], [260, .2, .14, 130]],
    chime: [[784, 0, .5], [622, .35, .6]],
    ding: [[1318, 0, .7]],
    bell: [[1047, 0, .18], [1319, .14, .18], [1047, .28, .18], [1319, .42, .45]],
    sparkle: [[1047, 0, .12], [1319, .08, .12], [1568, .16, .12], [2093, .24, .25]],
    tune: [[523, 0, .2], [659, .2, .2], [784, .4, .2], [659, .6, .2], [880, .8, .2], [784, 1, .4]],
    piano: [[262, 0, .3], [330, .18, .3], [392, .36, .3], [523, .54, .6]],
    drum: [[150, 0, .14, 50], [150, .2, .14, 50], [190, .4, .2, 60]],
    train: [[370, 0, .3], [466, 0, .3], [370, .4, .6], [466, .4, .6]],
    water: [[500, 0, .1, 900], [640, .09, .1, 1100], [450, .2, .1, 850], [700, .3, .1, 1200]],
    splash: [[320, 0, .12, 820], [560, .07, .14, 240], [420, .16, .16, 980]],
    flush: [[700, 0, .9, 90], [420, .1, .8, 70]],
    lift: [[130, 0, 1, 260]],
    honk: [[392, 0, .14], [494, 0, .14], [392, .22, .18], [494, .22, .18]]
  };

  function ensureAudio() {
    if (navigator.audioSession) {
      try { navigator.audioSession.type = 'playback'; } catch (e) { /* older browser */ }
    }
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audio) audio = new Ctx();
    return audio;
  }

  function unlockAudio() {
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    try {
      const buf = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.connect(ctx.destination);
      src.start(0);
    } catch (e) { /* ignore */ }
  }
  window.addEventListener('pointerdown', unlockAudio, { capture: true, passive: true });
  window.addEventListener('touchstart', unlockAudio, { capture: true, passive: true });

  function play(name) {
    if (!soundOn || !SOUNDS[name]) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const schedule = () => {
      const base = ctx.currentTime;
      SOUNDS[name].forEach(([pitch, start, length, slide]) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const t = base + start;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(pitch, t);
        if (slide) osc.frequency.exponentialRampToValueAtTime(slide, t + length);
        gain.gain.setValueAtTime(.0001, t);
        gain.gain.exponentialRampToValueAtTime(.22, t + .02);
        gain.gain.exponentialRampToValueAtTime(.0001, t + length);
        osc.connect(gain).connect(ctx.destination);
        osc.start(t);
        osc.stop(t + length + .05);
      });
    };
    if (ctx.state === 'suspended') {
      ctx.resume().then(schedule).catch(() => {});
    } else {
      schedule();
    }
  }

  /* ---------- Undo ---------- */
  function remember() {
    history.push(JSON.stringify(state.rooms));
    if (history.length > 40) history.shift();
    $('undoBtn').disabled = false;
  }

  let toastTimer = null;
  function toast(text) {
    $('toast').textContent = text;
    $('toast').hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { $('toast').hidden = true; }, 2600);
  }

  const room = () => state.rooms[state.current];
  const findPiece = uid => room().items.find(p => p.uid === uid);
  const elFor = uid => $('items').querySelector(`[data-uid="${uid}"]`);

  /* ---------- Drawing ---------- */
  function artFor(item, wear) {
    if (item.draw) return `<svg viewBox="0 0 ${item.w} ${item.h}">${item.draw(wear)}</svg>`;
    return item.src
      ? `<img src="${item.src}" alt="" draggable="false">`
      : `<svg viewBox="0 0 ${item.w} ${item.h}">${item.svg}</svg>`;
  }

  const patternDef = (s, id) =>
    `<pattern id="${id}" width="${s.tile[0]}" height="${s.tile[1]}" patternUnits="userSpaceOnUse">` +
    `<rect width="${s.tile[0]}" height="${s.tile[1]}" fill="${s.color}"/>${s.pattern}</pattern>`;

  const roomDef = () => C.rooms.find(r => r.id === state.current);

  // Hills and a picket fence stand in for the baseboard outdoors.
  function scenery() {
    const { width: W, floorY: F } = C;
    if (roomDef().scenery === 'forest') {
      const pines = [40, 125, 220, 340, 460, 585, 700, 815, 930].map((x, i) => {
        const h = 155 + (i % 3) * 32;
        const c = i % 2 ? '#7fbc87' : '#96ce96';
        return `<rect x="${x - 8}" y="${F - 36}" width="16" height="44" fill="#a87c5b" stroke="#6d5472" stroke-width="3"/>` +
          `<path d="M${x} ${F - h}L${x - 46} ${F - h + 74}H${x + 46}Z" fill="${c}" stroke="#6d5472" stroke-width="4" stroke-linejoin="round"/>` +
          `<path d="M${x} ${F - h + 34}L${x - 58} ${F - h + 120}H${x + 58}Z" fill="${c}" stroke="#6d5472" stroke-width="4" stroke-linejoin="round"/>`;
      }).join('');
      return `<path d="M0 ${F}V${F - 120}Q240 ${F - 200} 500 ${F - 110}Q780 ${F - 190} ${W} ${F - 110}V${F}Z" fill="#b4deb0"/>${pines}` +
        `<rect y="${F - 10}" width="${W}" height="14" fill="#90c888"/>`;
    }
    let pickets = '';
    for (let x = 14; x < W; x += 62) pickets += `<path d="M${x} ${F + 8}V${F - 70}l17 -18l17 18V${F + 8}Z"/>`;
    return `<path d="M0 ${F}V${F - 110}Q180 ${F - 210} 400 ${F - 90}Q640 ${F - 220} ${W} ${F - 100}V${F}Z" fill="#bfe5b4"/>` +
      `<g fill="#fff8ef" stroke="#6d5472" stroke-width="4" stroke-linejoin="round">` +
      `<rect x="-10" y="${F - 52}" width="${W + 20}" height="14"/>${pickets}</g>`;
  }

  function renderBackdrop() {
    const { width: W, height: H, floorY: F } = C;
    $('backdrop').innerHTML =
      `<defs>${patternDef(surfaceById[room().wall], 'pat-wall')}${patternDef(surfaceById[room().floor], 'pat-floor')}</defs>` +
      `<rect width="${W}" height="${F}" fill="url(#pat-wall)"/>` +
      `<rect y="${F}" width="${W}" height="${H - F}" fill="url(#pat-floor)"/>` +
      (roomDef().outdoor ? scenery()
        : `<rect y="${F - 16}" width="${W}" height="18" fill="#fff8ef" stroke="#6d5472" stroke-width="4"/>`);
  }

  /* ---------- Inside things ---------- */
  const holderOf = piece => piece.in ? findPiece(piece.in) : null;
  const kidsOf = piece => room().items.filter(p => p.in === piece.uid);
  const isShut = holder => !!itemById[holder.item].container.needsOpen && !holder.on;

  // Things shrink to fit whatever they are in.
  function sizeOf(piece) {
    const item = itemById[piece.item];
    const holder = holderOf(piece);
    let s = 1;
    if (holder) {
      const c = itemById[holder.item].container;
      const [, , bw, bh] = c.box;
      if (c.sleep) s = Math.min(0.88, (bw * 1.05) / item.h, bh / item.w);
      else s = Math.min(1, bw / item.w, bh / item.h);
    }
    return { w: item.w * s, h: item.h * s };
  }

  // Keep something inside the box of the thing holding it.
  function tuck(piece, holder) {
    const h = itemById[holder.item];
    const c = h.container;
    const [bx, by, bw, bh] = c.box;
    const left = holder.x - h.w / 2 + bx;
    const top = holder.y - h.h / 2 + by;
    piece.in = holder.uid;
    const size = sizeOf(piece);
    if (c.sleep) {
      piece.x = Math.round(left + bw * 0.48);
      piece.y = Math.round(top + bh * 0.56);
      return;
    }
    piece.x = Math.round(clamp(piece.x, left + size.w / 2, left + bw - size.w / 2));
    piece.y = Math.round(c.free ? clamp(piece.y, top + size.h / 2, top + bh - size.h / 2) : top + bh - size.h / 2);
  }

  // After a drop: did it land in something?
  function settle(piece, at) {
    delete piece.in;
    const item = itemById[piece.item];
    if (item.container) return;
    const points = [at, piece];
    const holder = [...room().items].reverse().find(h => {
      const hi = itemById[h.item];
      if (h === piece || !hi.container || !hi.container.accepts(item)) return false;
      return points.some(p => p && Math.abs(p.x - h.x) < hi.w / 2 && p.y > h.y - hi.h / 2 - 50 && p.y < h.y + hi.h / 2);
    });
    if (!holder) return;
    if (isShut(holder)) holder.on = true;
    tuck(piece, holder);
    play('pop');
  }

  /* ---------- Leashes ---------- */
  const walkersNear = (pet, reach) => room().items
    .filter(p => itemById[p.item].look && !p.in && Math.hypot(p.x - pet.x, p.y - pet.y) < reach)
    .sort((a, b) => Math.hypot(a.x - pet.x, a.y - pet.y) - Math.hypot(b.x - pet.x, b.y - pet.y));
  const leashed = p => !!(p.wear && p.wear.leash);

  function hold(pet, reach) {
    const who = walkersNear(pet, reach)[0];
    if (who && !pet.in) pet.walker = who.uid; else delete pet.walker;
  }

  function drawLeashes() {
    $('leashes').innerHTML = room().items.filter(p => leashed(p) && !p.in).map(pet => {
      const petSize = sizeOf(pet);
      const x = pet.x + (pet.flip ? 1 : -1) * 0.14 * petSize.w;
      const y = pet.y + 0.2 * petSize.h;
      const walker = pet.walker && findPiece(pet.walker);
      let hx = x + 55, hy = pet.y + petSize.h / 2 - 6;
      if (walker && !walker.in) {
        const o = itemById[walker.item].look;
        const neck = 2 * o.r + 10;
        hx = walker.x + (x > walker.x ? 1 : -1) * (o.r * 0.8 + 9);
        hy = walker.y - o.h / 2 + neck + (o.h - neck) * 0.54 - 7;
      }
      const d = `M${x} ${y}Q${(x + hx) / 2} ${Math.max(y, hy) + 45} ${hx} ${hy}`;
      return `<g fill="none" stroke-linecap="round"><path d="${d}" stroke="#6d5472" stroke-width="11"/><path d="${d}" stroke="#e86a6a" stroke-width="5"/><circle cx="${hx}" cy="${hy}" r="9" stroke="#6d5472" stroke-width="5"/></g>`;
    }).join('');
  }

  function place(el, piece) {
    const { w, h } = sizeOf(piece);
    el.style.width = `${w}px`;
    el.style.height = `${h}px`;
    el.style.left = `${piece.x - w / 2}px`;
    el.style.top = `${piece.y - h / 2}px`;
  }

  const isTappable = item => !!(item.tap || item.behavior === 'lamp' || item.behavior === 'window');
  const isMovable = item => !playMode || item.behavior === 'person';

  function makeEl(piece, front) {
    const item = itemById[piece.item];
    const el = document.createElement('div');
    el.className = front ? 'item front' : 'item';
    el.dataset.uid = piece.uid;
    el.innerHTML = front ? `<svg viewBox="0 0 ${item.w} ${item.h}">${item.container.front}</svg>` : artFor(item, piece.wear);
    el.classList.toggle('on', !!piece.on);
    el.classList.toggle('flip', !!piece.flip);
    el.classList.toggle('selected', !front && !playMode && piece.uid === selected);
    const holder = !front && holderOf(piece);
    const sleeping = !!(holder && itemById[holder.item].container && itemById[holder.item].container.sleep);
    el.classList.toggle('sleeping', sleeping);
    el.classList.toggle('face-right', sleeping && !!holder.flip);
    el.classList.toggle('lit', item.behavior === 'lamp' && !!piece.on);
    el.classList.toggle('locked', !front && !isMovable(item));
    el.classList.toggle('tappable', !front && isTappable(item));
    if (item.behavior === 'window') el.classList.add(`sky-${room().time}`);
    place(el, piece);
    return el;
  }

  function renderItems() {
    const host = $('items');
    host.innerHTML = '';
    room().items.forEach(p => { if (p.in && !(findPiece(p.in) && itemById[findPiece(p.in).item].container)) delete p.in; });
    // Stable sort: layers first, then the order inside the saved list.
    room().items.filter(p => !p.in).sort((a, b) => layerOf(a) - layerOf(b)).forEach(piece => {
      const container = itemById[piece.item].container;
      host.appendChild(makeEl(piece));
      if (!container || isShut(piece)) return;
      const kids = kidsOf(piece);
      kids.forEach(k => host.appendChild(makeEl(k)));
      if (kids.length && container.front) host.appendChild(makeEl(piece, true));
    });
    drawLeashes();
    renderLight();
  }

  // Evening tint from the window, plus a warm dim with a pool of light at each lit lamp.
  function renderLight() {
    $('tint').className = room().time;
    const lit = room().items.filter(p => p.on && itemById[p.item].behavior === 'lamp');
    if (!lit.length) { $('dim').innerHTML = ''; return; }
    const spots = lit.map(p => {
      const item = itemById[p.item];
      const [gx, gy] = item.glow || [item.w / 2, item.h / 2];
      return { x: p.x - item.w / 2 + (p.flip ? item.w - gx : gx), y: p.y - item.h / 2 + gy };
    });
    const each = fn => spots.map(fn).join('');
    $('dim').innerHTML =
      '<defs>' +
      '<radialGradient id="hole"><stop offset="0" stop-color="#000"/><stop offset=".45" stop-color="#000" stop-opacity=".8"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>' +
      '<radialGradient id="warm"><stop offset="0" stop-color="#ffd978" stop-opacity=".5"/><stop offset="1" stop-color="#ffd978" stop-opacity="0"/></radialGradient>' +
      '<mask id="lampMask" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="640"><rect width="1000" height="640" fill="#fff"/>' +
      each(s => `<circle cx="${s.x}" cy="${s.y}" r="250" fill="url(#hole)"/>`) +
      '</mask></defs>' +
      '<rect width="1000" height="640" fill="#4a2448" opacity=".45" mask="url(#lampMask)"/>' +
      each(s => `<circle cx="${s.x}" cy="${s.y}" r="190" fill="url(#warm)"/>`);
  }

  function render() {
    renderBackdrop();
    renderElevator();
    renderDoor();
    renderItems();
    renderTabs();
    positionBar();
  }

  // Room buttons for the current story, plus one to switch story.
  function renderTabs() {
    const story = roomDef().story;
    if (typeof story !== 'number') {
      $('roomTabs').innerHTML = `<button class="btn on" data-room="${state.current}">${roomDef().name}</button>`;
      return;
    }
    $('roomTabs').innerHTML =
      `<button class="btn story" data-story="${story === 1 ? 2 : 1}">${story === 1 ? 'Up \u25b2' : 'Down \u25bc'}</button>` +
      C.rooms.filter(r => r.story === story).map(r =>
        `<button class="btn ${r.id === state.current ? 'on' : ''}" data-room="${r.id}">${r.name}</button>`).join('');
  }

  function goTo(id) {
    state.current = id;
    selected = null;
    lastPerson = null;
    save();
    render();
    renderShelf(false);
  }

  /* ---------- Elevator ---------- */
  function renderElevator() {
    const def = roomDef();
    const host = $('elevator');
    const button = $('liftBtn');
    host.hidden = button.hidden = !def.elevator;
    if (!def.elevator) return;
    const { x, w, h, bottom } = C.elevator;
    host.style.cssText = `left:${x - w / 2}px;top:${bottom - h}px;width:${w}px;height:${h}px`;
    host.innerHTML =
      `<svg viewBox="0 0 180 300"><defs><clipPath id="shaft"><rect x="20" y="60" width="140" height="232"/></clipPath></defs>` +
      `<g stroke="#6d5472" stroke-width="5" stroke-linejoin="round">` +
      `<rect x="3" y="3" width="174" height="297" rx="16" fill="#cdb8ec"/>` +
      `<rect x="62" y="12" width="56" height="38" rx="10" fill="#fff8ef"/>` +
      `<rect x="20" y="60" width="140" height="232" fill="#fbe3c4"/>` +
      `<path d="M20 232H160" fill="none"/>` +
      `<g clip-path="url(#shaft)"><rect class="door left" x="20" y="60" width="70" height="232" fill="#c9d0de"/>` +
      `<rect class="door right" x="90" y="60" width="70" height="232" fill="#c9d0de"/></g></g>` +
      `<text x="90" y="42" text-anchor="middle" font-size="32" font-weight="800" fill="#6d5472">${def.story}</text></svg>`;
    button.style.left = `${x - w / 2 - 70}px`;
    button.style.top = `${bottom - 190}px`;
    button.innerHTML = `<i>${def.story === 1 ? '\u25b2' : '\u25bc'}</i>`;
    button.setAttribute('aria-label', def.story === 1 ? 'Ride the elevator up' : 'Ride the elevator down');
  }

  // Whoever is standing at the doors goes along.
  function riders() {
    const { x, w } = C.elevator;
    return standingAt(x, w / 2 + 20);
  }

  // People and pets at a doorway, plus any pet on a leash they are holding.
  function standingAt(x, reach) {
    const there = room().items.filter(p => {
      const item = itemById[p.item];
      return item.behavior === 'person' && !p.in && Math.abs(p.x - x) < reach && p.y + item.h / 2 > 300;
    });
    const pets = room().items.filter(p => !there.includes(p) && leashed(p) && there.some(w => w.uid === p.walker));
    return there.concat(pets);
  }

  // Move pieces to another room, side by side around x. Returns them with new ids.
  function moveTo(going, toId, x, bottom) {
    const ids = new Map(going.map(p => [p.uid, `p${nextUid++}`]));
    room().items = room().items.filter(p => !going.includes(p));
    going.forEach((p, i) => {
      p.uid = ids.get(p.uid);
      if (p.walker) p.walker = ids.get(p.walker);
      delete p.in;
      p.x = Math.round(clamp(x - (going.length - 1) * 35 + i * 70, 50, C.width - 50));
      p.y = Math.round(bottom - itemById[p.item].h / 2);
      state.rooms[toId].items.push(p);
    });
    return going;
  }

  /* ---------- Front door and map ---------- */
  function renderDoor() {
    const door = roomDef().door;
    const host = $('door');
    host.hidden = $('doorBtn').hidden = !door;
    if (!door) return;
    const bottom = C.elevator.bottom;
    host.classList.remove('open');
    host.style.cssText = `left:${door.x - 70}px;top:${bottom - 270}px;width:140px;height:270px`;
    host.innerHTML = door.gate
      ? `<svg viewBox="0 0 140 270"><g stroke="#6d5472" stroke-width="5" stroke-linejoin="round"><path d="M4 270V80Q70 -10 136 80V270H116V90Q70 30 24 90V270Z" fill="#d9a77c"/>` +
        `<g class="leaf"><path d="M24 150H116V250H24Z M24 175H116 M24 225H116" fill="#f2cfa5"/></g></g></svg>`
      : `<svg viewBox="0 0 140 270"><g stroke="#6d5472" stroke-width="5" stroke-linejoin="round"><rect x="3" y="3" width="134" height="267" rx="14" fill="#fff8ef"/>` +
        `<rect x="16" y="16" width="108" height="254" fill="#bfe3fb"/>` +
        `<g class="leaf"><rect x="16" y="16" width="108" height="254" fill="#f2a591"/><rect x="34" y="120" width="72" height="56" rx="8" fill="#f7b9a8"/><rect x="34" y="192" width="72" height="56" rx="8" fill="#f7b9a8"/><circle cx="104" cy="184" r="8" fill="#fbd04a"/></g></g></svg>`;
    $('doorBtn').style.left = `${door.x - 37}px`;
    $('doorBtn').style.top = `${bottom - 235}px`;
  }

  const PLACES = [
    { id: 'living', name: 'Our House', art: '<path d="M30 70L100 20L170 70Z" fill="#f28b8b"/><rect x="45" y="70" width="110" height="72" fill="#fbe3c4"/><rect x="86" y="96" width="28" height="46" fill="#9b86bd"/><rect x="56" y="86" width="22" height="22" fill="#bfe3fb"/><rect x="122" y="86" width="22" height="22" fill="#bfe3fb"/>' },
    { id: 'park', name: 'Park', art: '<ellipse cx="120" cy="128" rx="56" ry="15" fill="#8fd0f5"/><rect x="50" y="80" width="16" height="62" fill="#b9845c"/><circle cx="58" cy="62" r="38" fill="#9fd8a8"/><circle cx="148" cy="38" r="19" fill="#fbe08a"/>' },
    { id: 'petshop', name: 'Pet Shop', art: '<rect x="35" y="50" width="130" height="92" fill="#cdb8ec"/><path d="M28 50H172L164 74H36Z" fill="#9fd3c7"/><rect x="50" y="90" width="44" height="34" fill="#e2f4ff"/><rect x="112" y="88" width="34" height="54" fill="#f2a591"/><g fill="#fff8ef"><ellipse cx="100" cy="34" rx="12" ry="10"/><circle cx="85" cy="20" r="6"/><circle cx="100" cy="13" r="6"/><circle cx="115" cy="20" r="6"/></g>' },
    { id: 'grocery', name: 'Grocery Store', art: '<rect x="28" y="52" width="144" height="90" fill="#fff8ef"/><path d="M20 52H180L170 78H30Z" fill="#7fca7a"/><path d="M48 52H80L76 78H44Z M112 52H144L140 78H108Z" fill="#f7a8b8"/><rect x="46" y="94" width="48" height="34" fill="#e2f4ff"/><rect x="116" y="90" width="36" height="52" fill="#a9cdf2"/><circle cx="62" cy="32" r="12" fill="#e86a6a"/><circle cx="100" cy="28" r="12" fill="#fbe08a"/><circle cx="138" cy="32" r="12" fill="#7fca7a"/>' },
    { id: 'camp', name: 'Camp', art: '<rect x="18" y="106" width="164" height="36" fill="#9fd8a8"/><path d="M24 114L50 56L76 114Z" fill="#7fca7a"/><path d="M36 96L50 42L64 96Z" fill="#96ce96"/><rect x="92" y="76" width="76" height="52" rx="6" fill="#d9a77c"/><path d="M84 80L130 42L176 80Z" fill="#b9845c"/><rect x="120" y="96" width="22" height="32" fill="#8a5a44"/><path d="M72 132Q66 112 80 116Q80 102 90 108Q98 118 88 132Z" fill="#f59a4a"/>' },
    { id: 'school', name: 'School', art: '<rect x="30" y="64" width="140" height="78" fill="#fbe08a"/><path d="M22 64L100 28L178 64Z" fill="#f28b8b"/><rect x="82" y="94" width="36" height="48" fill="#a9cdf2"/><rect x="44" y="84" width="26" height="26" fill="#e2f4ff"/><rect x="130" y="84" width="26" height="26" fill="#e2f4ff"/><circle cx="100" cy="48" r="11" fill="#fff8ef"/><path d="M100 42V48L105 51" fill="none"/>' },
    { id: 'pool', name: 'Pool', art: '<ellipse cx="100" cy="116" rx="82" ry="26" fill="#cfd3dd"/><ellipse cx="100" cy="116" rx="70" ry="18" fill="#6fc3f2"/><path d="M28 106Q28 52 70 46V102Z" fill="#b8c0d0"/><path d="M40 50Q54 78 52 110" fill="none" stroke="#8fd0f5" stroke-width="10"/><path d="M168 104V38" stroke="#6d5472" stroke-width="5"/><path d="M168 42Q132 48 122 108" fill="none" stroke="#f7a8b8" stroke-width="12"/>' }
  ];
  let travellers = [];
  let toldAboutDoor = false;

  const CARS = [
    { id: 'pink', name: 'Pink Car', svg: '<g stroke="#6d5472" stroke-width="5" stroke-linejoin="round"><path d="M22 68 L36 32 Q42 22 56 22 H122 Q138 22 146 34 L162 60 H182 Q196 60 196 76 V92 H14 V76 Q14 68 22 68Z" fill="#f7a8b8"/><rect x="44" y="34" width="44" height="28" rx="6" fill="#e2f4ff"/><rect x="98" y="34" width="42" height="28" rx="6" fill="#e2f4ff"/><circle cx="54" cy="94" r="18" fill="#5a435c"/><circle cx="54" cy="94" r="7" fill="#fff8ef"/><circle cx="150" cy="94" r="18" fill="#5a435c"/><circle cx="150" cy="94" r="7" fill="#fff8ef"/><circle cx="188" cy="74" r="6" fill="#fbe08a"/></g>' },
    { id: 'van', name: 'Family Van', svg: '<g stroke="#6d5472" stroke-width="5" stroke-linejoin="round"><rect x="16" y="20" width="176" height="74" rx="18" fill="#8fd0f5"/><rect x="30" y="32" width="38" height="30" rx="6" fill="#fff8ef"/><rect x="78" y="32" width="38" height="30" rx="6" fill="#fff8ef"/><rect x="128" y="32" width="48" height="30" rx="6" fill="#e2f4ff"/><path d="M16 74 H192" stroke="#fff" stroke-width="7"/><circle cx="56" cy="96" r="18" fill="#5a435c"/><circle cx="56" cy="96" r="7" fill="#fff8ef"/><circle cx="152" cy="96" r="18" fill="#5a435c"/><circle cx="152" cy="96" r="7" fill="#fff8ef"/><circle cx="186" cy="76" r="6" fill="#fbe08a"/></g>' },
    { id: 'bus', name: 'School Bus', svg: '<g stroke="#6d5472" stroke-width="5" stroke-linejoin="round"><rect x="12" y="22" width="184" height="72" rx="14" fill="#fbe08a"/><rect x="24" y="34" width="30" height="26" rx="5" fill="#e2f4ff"/><rect x="62" y="34" width="30" height="26" rx="5" fill="#e2f4ff"/><rect x="100" y="34" width="30" height="26" rx="5" fill="#e2f4ff"/><rect x="138" y="34" width="44" height="26" rx="5" fill="#e2f4ff"/><path d="M12 72 H196" stroke="#f59a4a" stroke-width="6"/><circle cx="54" cy="96" r="18" fill="#5a435c"/><circle cx="54" cy="96" r="7" fill="#fff8ef"/><circle cx="154" cy="96" r="18" fill="#5a435c"/><circle cx="154" cy="96" r="7" fill="#fff8ef"/></g>' },
    { id: 'camper', name: 'Camper', svg: '<g stroke="#6d5472" stroke-width="5" stroke-linejoin="round"><path d="M16 94 V40 Q16 20 38 20 H136 L160 54 H182 Q196 54 196 72 V94Z" fill="#b6e4bd"/><rect x="32" y="36" width="38" height="26" rx="6" fill="#e2f4ff"/><rect x="82" y="36" width="32" height="26" rx="6" fill="#e2f4ff"/><rect x="128" y="38" width="28" height="24" rx="6" fill="#e2f4ff"/><path d="M16 74 H196" stroke="#f7a8b8" stroke-width="7"/><circle cx="56" cy="96" r="18" fill="#5a435c"/><circle cx="56" cy="96" r="7" fill="#fff8ef"/><circle cx="154" cy="96" r="18" fill="#5a435c"/><circle cx="154" cy="96" r="7" fill="#fff8ef"/></g>' },
    { id: 'fire', name: 'Fire Truck', svg: '<g stroke="#6d5472" stroke-width="5" stroke-linejoin="round"><rect x="16" y="30" width="126" height="64" rx="10" fill="#f27171"/><rect x="136" y="26" width="58" height="68" rx="12" fill="#f27171"/><rect x="148" y="38" width="36" height="26" rx="5" fill="#e2f4ff"/><rect x="26" y="16" width="104" height="14" rx="5" fill="#fff8ef"/><path d="M48 16 V30 M74 16 V30 M100 16 V30" stroke="#6d5472" stroke-width="4"/><rect x="154" y="14" width="18" height="12" rx="5" fill="#6fc3f2"/><path d="M16 72 H194" stroke="#fff8ef" stroke-width="6"/><circle cx="56" cy="96" r="18" fill="#5a435c"/><circle cx="56" cy="96" r="7" fill="#fff8ef"/><circle cx="156" cy="96" r="18" fill="#5a435c"/><circle cx="156" cy="96" r="7" fill="#fff8ef"/></g>' }
  ];
  const CAR_KEY = 'little-house-car';
  let chosenCar = 'pink';
  try { const savedCar = localStorage.getItem(CAR_KEY); if (CARS.some(c => c.id === savedCar)) chosenCar = savedCar; } catch (e) { /* keep pink */ }

  function renderCars() {
    $('cars').innerHTML = CARS.map(c =>
      `<button class="car-pick ${c.id === chosenCar ? 'on' : ''}" data-car="${c.id}"><svg viewBox="0 0 210 120">${c.svg}</svg><span>${c.name}</span></button>`).join('');
  }
  $('cars').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    chosenCar = b.dataset.car;
    try { localStorage.setItem(CAR_KEY, chosenCar); } catch (e) { /* ignore */ }
    play('honk');
    renderCars();
  });

  function openMap(going) {
    travellers = going;
    select(null);
    renderCars();
    const here = roomDef().story;
    $('places').innerHTML = PLACES.map(p => {
      const story = C.rooms.find(r => r.id === p.id).story;
      const current = story === here || (typeof here === 'number' && typeof story === 'number');
      return `<button class="place ${current ? 'here' : ''}" data-place="${p.id}"><svg viewBox="0 0 200 150"><g stroke="#6d5472" stroke-width="4" stroke-linejoin="round">${p.art}</g></svg>` +
        `<span>${p.name}</span><small>${current ? 'You are here' : ''}</small></button>`;
    }).join('');
    $('map').hidden = false;
  }

  function closeMap() {
    $('map').hidden = true;
    $('door').classList.remove('open');
    travellers = [];
  }

  async function driveTo(placeName) {
    const car = CARS.find(c => c.id === chosenCar) || CARS[0];
    $('driveTitle').textContent = `Off to ${placeName}!`;
    $('driveCar').innerHTML = `<svg viewBox="0 0 210 120">${car.svg}</svg>`;
    $('drive').hidden = false;
    void $('driveCar').offsetWidth;
    play('honk');
    await wait(1550);
    $('drive').hidden = true;
  }

  $('doorBtn').addEventListener('click', async () => {
    if (drag || document.body.classList.contains('riding')) return;
    const x = roomDef().door.x;
    const going = standingAt(x, 95);
    play('chime');
    $('door').classList.add('open');
    document.body.classList.add('riding');
    await wait(550);
    document.body.classList.remove('riding');
    openMap(going);
  });
  $('mapBtn').addEventListener('click', () => { play('pop'); openMap([]); });
  $('mapClose').addEventListener('click', closeMap);
  $('places').addEventListener('click', async e => {
    const b = e.target.closest('button');
    if (!b) return;
    const to = C.rooms.find(r => r.id === b.dataset.place);
    const placeInfo = PLACES.find(p => p.id === to.id);
    const going = travellers;
    closeMap();
    if (b.classList.contains('here')) return;
    if (going.length) {
      remember();
      moveTo(going, to.id, to.door.x - 40, C.elevator.bottom + 45);
    }
    document.body.classList.add('riding');
    await driveTo(placeInfo ? placeInfo.name : to.name);
    document.body.classList.remove('riding');
    play('chime');
    goTo(to.id);
    if (!going.length && !toldAboutDoor) { toast('To bring someone, stand them by the door and tap the round house button.'); toldAboutDoor = true; }
  });

  async function ride() {
    if (drag || document.body.classList.contains('riding')) return;
    document.body.classList.add('riding');
    select(null);
    $('liftBtn').classList.add('pressed');
    play('ding');
    $('elevator').classList.add('open');
    await wait(700);
    const going = riders();
    going.forEach(p => elFor(p.uid).classList.add('boarding'));
    await wait(450);
    $('elevator').classList.remove('open');
    await wait(650);
    play('lift');
    await wait(700);

    const from = roomDef();
    const to = C.rooms.find(r => r.elevator && r.story !== from.story);
    if (going.length) remember();
    moveTo(going, to.id, C.elevator.x - 30, C.elevator.bottom + 30);
    goTo(to.id);
    going.forEach(p => elFor(p.uid).classList.add('boarding'));
    await wait(350);
    play('ding');
    $('elevator').classList.add('open');
    await wait(550);
    going.forEach(p => elFor(p.uid).classList.replace('boarding', 'leaving'));
    await wait(700);
    $('elevator').classList.remove('open');
    document.body.classList.remove('riding');
    $('liftBtn').classList.remove('pressed');
    if (!going.length) toast('Put someone in front of the elevator doors to take them along.');
  }
  $('liftBtn').addEventListener('click', ride);

  /* ---------- Sizing ---------- */
  function fit() {
    const stage = $('stage');
    const style = getComputedStyle(stage);
    const frameBorder = 8; // 4px border on each side
    const availW = stage.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight) - frameBorder;
    const availH = stage.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom) - frameBorder;
    scale = Math.max(0.1, Math.min(availW / C.width, availH / C.height));
    $('roomFrame').style.width = `${C.width * scale + frameBorder}px`;
    $('roomFrame').style.height = `${C.height * scale + frameBorder}px`;
    $('room').style.transform = `scale(${scale})`;
    positionBar();
  }

  function toRoom(clientX, clientY) {
    const r = $('room').getBoundingClientRect();
    return { x: (clientX - r.left) / scale, y: (clientY - r.top) / scale };
  }

  function overRoom(clientX, clientY) {
    const r = $('roomFrame').getBoundingClientRect();
    return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
  }

  /* ---------- Action bar ---------- */
  function positionBar() {
    const bar = $('itemBar');
    const el = selected && elFor(selected);
    if (!el || playMode || document.body.classList.contains('photo')) { bar.hidden = true; return; }
    bar.hidden = false;
    const r = el.getBoundingClientRect();
    const b = bar.getBoundingClientRect();
    let top = r.top - b.height - 10;
    if (top < 6) top = Math.min(r.bottom + 10, innerHeight - b.height - 6);
    bar.style.left = `${clamp(r.left + r.width / 2 - b.width / 2, 6, innerWidth - b.width - 6)}px`;
    bar.style.top = `${top}px`;
  }

  function select(uid) {
    selected = uid;
    $('items').querySelectorAll('.item').forEach(el =>
      el.classList.toggle('selected', el.dataset.uid === uid));
    positionBar();
  }

  // Swap with the nearest overlapping neighbour in the same layer, so one tap visibly does something.
  function restack(uid, direction) {
    const list = room().items;
    const i = list.findIndex(p => p.uid === uid);
    const a = list[i];
    const ai = itemById[a.item];
    const overlaps = b => {
      const bi = itemById[b.item];
      return Math.abs(a.x - b.x) < (ai.w + bi.w) / 2 && Math.abs(a.y - b.y) < (ai.h + bi.h) / 2;
    };
    for (let j = i + direction; j >= 0 && j < list.length; j += direction) {
      if (layerOf(list[j]) === layerOf(a) && overlaps(list[j])) {
        list.splice(i, 1);
        list.splice(j, 0, a);
        return;
      }
    }
  }

  $('itemBar').addEventListener('click', e => {
    const button = e.target.closest('button');
    const piece = selected && findPiece(selected);
    if (!button || !piece) return;
    const act = button.dataset.act;
    remember();
    if (act === 'flip') piece.flip = !piece.flip;
    if (act === 'front') restack(piece.uid, 1);
    if (act === 'back') restack(piece.uid, -1);
    if (act === 'delete') {
      kidsOf(piece).forEach(k => delete k.in);
      room().items = room().items.filter(p => p !== piece);
      selected = null;
    }
    save();
    renderItems();
    positionBar();
  });

  /* ---------- Items: add and interact ---------- */
  function addItem(id, x, y) {
    const item = itemById[id];
    remember();
    const piece = {
      uid: `p${nextUid++}`,
      item: id,
      x: Math.round(clamp(x, 0, C.width)),
      y: Math.round(clamp(y, 0, C.height)),
      flip: false,
      on: false
    };
    room().items.push(piece);
    settle(piece);
    selected = piece.uid;
    if (item.behavior === 'person') lastPerson = piece.uid;
    play('pop');
    save();
    renderItems();
    positionBar();
  }

  // A tap (not a drag) in the tray drops the item in a sensible spot.
  function addAtHome(id) {
    const item = itemById[id];
    const jitter = () => Math.random() * 120 - 60;
    const y = item.layer === 'wall' ? 190 : item.layer === 'rug' ? 550 : C.floorY + 50 - item.h / 2;
    addItem(id, C.width / 2 + jitter(), y);
  }

  // A tapped character hops and sends up a heart.
  function cheer(uid) {
    const el = elFor(uid);
    el.querySelectorAll('.heart').forEach(h => h.remove());
    el.classList.remove('hop');
    void el.offsetWidth; // restart the animation on a second tap
    el.classList.add('hop');
    el.insertAdjacentHTML('beforeend',
      '<span class="heart"><svg viewBox="0 0 40 36"><path d="M20 33C-6 17 6-4 20 10C34-4 46 17 20 33Z"/></svg></span>');
    el.lastElementChild.addEventListener('animationend', e => e.currentTarget.remove());
  }

  // Floating hearts, notes, stars or bubbles.
  function burst(el, symbol) {
    const bubble = symbol === 'bubble';
    for (let i = 0; i < 5; i++) {
      const bit = document.createElement('span');
      bit.className = bubble ? 'fx bubble' : 'fx';
      if (!bubble) bit.textContent = symbol;
      bit.style.left = `${10 + Math.random() * 70}%`;
      bit.style.animationDelay = `${i * .14}s`;
      bit.addEventListener('animationend', () => bit.remove());
      el.appendChild(bit);
    }
  }

  function interact(piece) {
    const item = itemById[piece.item];
    if (item.behavior === 'person') { lastPerson = piece.uid; play('pop'); cheer(piece.uid); return; }
    const tap = item.tap;
    if (item.behavior === 'lamp') { piece.on = !piece.on; play('pop'); }
    else if (item.behavior === 'window') { room().time = TIMES[(TIMES.indexOf(room().time) + 1) % TIMES.length]; play('chime'); }
    else if (!tap) return;
    else {
      play(tap.sound);
      if (tap.mode === 'toggle') piece.on = !piece.on;
    }
    if (!tap || tap.mode === 'toggle') { save(); renderItems(); }
    if (!tap) return;
    const el = elFor(piece.uid);
    if (tap.move) {
      el.classList.remove(tap.move);
      void el.offsetWidth; // restart the animation on a second tap
      el.classList.add(tap.move);
    }
    if (tap.fx) burst(el, tap.fx);
    if (tap.mode === 'once') {
      el.classList.add('on');
      clearTimeout(el.onTimer);
      el.onTimer = setTimeout(() => el.classList.remove('on'), 1600);
    }
  }

  /* ---------- Clothes ---------- */
  const isClothing = key => key.startsWith('outfit:') || key.startsWith('extra:');

  // The character drawn on top at a screen point.
  function personAt(clientX, clientY) {
    return [...$('items').querySelectorAll('.item')].reverse().map(el => findPiece(el.dataset.uid)).find((p, i, all) => {
      if (itemById[p.item].behavior !== 'person') return false;
      const r = elFor(p.uid).getBoundingClientRect();
      return clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom;
    });
  }

  function dress(key, piece) {
    const [kind, id] = key.split(':');
    let who = piece || findPiece(lastPerson) || room().items.find(p => itemById[p.item].behavior === 'person');
    if (id === 'leash') {
      if (!who || who.item !== 'puppy') who = piece ? null : room().items.find(p => p.item === 'puppy');
      if (!who) { toast('The leash is for the puppy.'); return; }
    }
    if (!who) { toast('Add a person first, then pick their clothes.'); return; }
    if (kind === 'outfit' && itemById[who.item].noOutfit) {
      toast(`The ${itemById[who.item].name.toLowerCase()} can wear hats and extras, not outfits.`);
      return;
    }
    remember();
    const wear = { ...who.wear };
    if (kind === 'outfit') {
      if (id === 'none') delete wear.outfit; else wear.outfit = id;
    } else if (id === 'none') {
      ['head', 'face', 'neck', 'back', 'hand', 'leash'].forEach(slot => delete wear[slot]);
    } else {
      const slot = W.extraById[id].slot;
      if (wear[slot] === id) delete wear[slot]; else wear[slot] = id; // tap again to take it off
    }
    who.wear = wear;
    lastPerson = who.uid;
    if (leashed(who)) { if (!who.walker) hold(who, 2000); } else delete who.walker;
    save();
    renderItems();
    play('sparkle');
    burst(elFor(who.uid), '\u2605');
    positionBar();
  }

  function applySurface(id) {
    remember();
    room()[surfaceById[id].kind] = id;
    play('pop');
    save();
    renderBackdrop();
    renderShelf(true);
  }

  /* ---------- Drag and drop (Pointer Events: mouse, finger and pencil) ---------- */
  $('room').addEventListener('pointerdown', e => {
    if (drag || e.button > 0) return;
    if (e.target.closest('#liftBtn, #doorBtn')) return;
    const el = e.target.closest('.item');
    if (!el) { select(null); return; }
    e.preventDefault();
    const piece = findPiece(el.dataset.uid);
    const item = itemById[piece.item];
    if (playMode && !isMovable(item) && !isTappable(item)) return;
    const p = toRoom(e.clientX, e.clientY);
    drag = {
      type: 'item', id: e.pointerId, piece, el, moved: false,
      locked: !isMovable(item),
      sx: e.clientX, sy: e.clientY, dx: piece.x - p.x, dy: piece.y - p.y
    };
  });

  $('shelf').addEventListener('pointerdown', e => {
    if (drag || e.button > 0) return;
    const tile = e.target.closest('.tile');
    if (!tile) return;
    drag = {
      type: 'tile', id: e.pointerId, key: tile.dataset.id, moved: false,
      sx: e.clientX, sy: e.clientY, mouse: e.pointerType === 'mouse', ghost: null
    };
  });

  function makeGhost(key) {
    const ghost = document.createElement('div');
    ghost.id = 'ghost';
    const s = surfaceById[key];
    if (isClothing(key)) {
      ghost.innerHTML = clothingArt(key);
      ghost.style.width = '110px';
      ghost.style.height = '130px';
    } else if (s) {
      ghost.innerHTML = `<svg viewBox="0 0 96 70"><defs>${patternDef(s, 'pat-ghost')}</defs><rect width="96" height="70" rx="14" fill="url(#pat-ghost)" stroke="#6d5472" stroke-width="4"/></svg>`;
      ghost.style.width = '96px';
      ghost.style.height = '70px';
    } else {
      const item = itemById[key];
      ghost.innerHTML = artFor(item);
      ghost.style.width = `${item.w * scale}px`;
      ghost.style.height = `${item.h * scale}px`;
      if (item.behavior === 'window') ghost.className = 'sky-day';
    }
    document.body.appendChild(ghost);
    return ghost;
  }

  const moveGhost = (ghost, x, y) => {
    ghost.style.left = `${x - ghost.offsetWidth / 2}px`;
    ghost.style.top = `${y - ghost.offsetHeight / 2}px`;
  };

  window.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.sx;
    const dy = e.clientY - drag.sy;
    if (!drag.moved) {
      if (Math.hypot(dx, dy) < 10) return;
      // In Play Mode, locked furniture won't drag — taps still trigger interactive items.
      if (drag.type === 'item' && drag.locked) return;
      // On touch, a sideways swipe in the tray scrolls it; only an upward pull picks an item up.
      if (drag.type === 'tile' && !drag.mouse && Math.abs(dx) > Math.abs(dy)) { drag = null; return; }
      drag.moved = true;
      if (drag.type === 'item') {
        remember();
        select(null);
        const piece = drag.piece;
        delete piece.in; // lifted out, back to full size
        place(drag.el, piece);
        drag.el.classList.add('lifted');
        drag.from = { x: piece.x, y: piece.y };
        drag.along = room().items.filter(p => p.in === piece.uid || (p.walker === piece.uid && !p.in))
          .map(p => ({ p, x: p.x, y: p.y }));
      } else {
        drag.ghost = makeGhost(drag.key);
      }
    }
    if (drag.type === 'item') {
      const p = toRoom(e.clientX, e.clientY);
      drag.piece.x = Math.round(clamp(p.x + drag.dx, 0, C.width));
      drag.piece.y = Math.round(clamp(p.y + drag.dy, 0, C.height));
      $('items').querySelectorAll(`[data-uid="${drag.piece.uid}"]`).forEach(el => place(el, drag.piece));
      drag.along.forEach(({ p, x, y }) => {
        p.x = Math.round(x + drag.piece.x - drag.from.x);
        p.y = Math.round(y + drag.piece.y - drag.from.y);
        const el = elFor(p.uid);
        if (el) place(el, p);
      });
      drawLeashes();
      if (drag.piece.on) renderLight();
    } else {
      moveGhost(drag.ghost, e.clientX, e.clientY);
    }
  });

  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag;
    drag = null;
    if (d.ghost) d.ghost.remove();

    if (d.type === 'item') {
      if (d.moved) {
        // A dropped item comes to the front of its layer.
        const list = room().items;
        list.splice(list.indexOf(d.piece), 1);
        list.push(d.piece);
        settle(d.piece, cancelled ? null : toRoom(e.clientX, e.clientY));
        if (leashed(d.piece)) hold(d.piece, 260);
        if (itemById[d.piece.item].look) list.filter(p => leashed(p) && !p.walker && !p.in).forEach(p => hold(p, 200));
        save();
        renderItems();
      } else if (!cancelled) {
        if (!playMode) select(d.piece.uid);
        interact(d.piece);
        positionBar();
      }
      return;
    }

    if (cancelled) return;
    if (isClothing(d.key)) {
      if (!d.moved) dress(d.key);
      else {
        const who = personAt(e.clientX, e.clientY);
        if (who) dress(d.key, who);
        else if (overRoom(e.clientX, e.clientY)) toast('Drop the clothes right on a person.');
      }
    } else if (surfaceById[d.key]) {
      if (!d.moved || overRoom(e.clientX, e.clientY)) applySurface(d.key);
    } else if (!d.moved) {
      addAtHome(d.key);
    } else if (overRoom(e.clientX, e.clientY)) {
      const p = toRoom(e.clientX, e.clientY);
      addItem(d.key, p.x, p.y);
    }
  }

  window.addEventListener('pointerup', e => endDrag(e, false));
  window.addEventListener('pointercancel', e => endDrag(e, true));
  document.addEventListener('contextmenu', e => e.preventDefault());
  document.addEventListener('dragstart', e => e.preventDefault());

  // Keyboard users (and screen readers) can activate tray items too.
  $('shelf').addEventListener('click', e => {
    const tile = e.target.closest('.tile');
    if (!tile || e.detail !== 0) return;
    if (isClothing(tile.dataset.id)) dress(tile.dataset.id);
    else if (surfaceById[tile.dataset.id]) applySurface(tile.dataset.id);
    else addAtHome(tile.dataset.id);
  });

  /* ---------- Tray ---------- */
  // Mouse wheel scrolls the sideways tray on a laptop.
  $('shelf').addEventListener('wheel', e => {
    if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
    $('shelf').scrollLeft += e.deltaY;
    e.preventDefault();
  }, { passive: false });

  // Pictures for the clothes tiles, shown on a plain mannequin.
  const MANNEQUIN = { w: 100, h: 180, r: 26, skin: '#eee4dc', hair: '#cbbfd0', style: 'short', top: '#d9d0e0', bottom: '#b9aec4' };
  function clothingArt(key) {
    const [kind, id] = key.split(':');
    if (id === 'leash') return '<svg viewBox="0 0 96 70"><g fill="none" stroke="#e86a6a" stroke-width="7" stroke-linecap="round"><path d="M20 50Q40 72 62 30"/><circle cx="68" cy="22" r="11"/><ellipse cx="18" cy="40" rx="11" ry="14"/></g></svg>';
    if (id === 'none') return '<svg viewBox="0 0 96 70"><g fill="none" stroke="#6d5472" stroke-width="6" stroke-linecap="round"><circle cx="48" cy="35" r="24"/><path d="M31 52L65 18"/></g></svg>';
    if (kind === 'outfit') return `<svg viewBox="-12 0 124 180">${W.person(MANNEQUIN, { outfit: id })}</svg>`;
    const slot = W.extraById[id].slot;
    const box = slot === 'head' || slot === 'face' ? '0 -24 100 100' : slot === 'neck' ? '10 20 80 80' : '-30 0 160 180';
    return `<svg viewBox="${box}">${W.person(MANNEQUIN, { [slot]: id })}</svg>`;
  }

  function itemsFor(cat) {
    const all = C.items.filter(i => i.category !== 'people');
    if (cat === 'room') {
      const starters = new Set(roomDef().items.map(p => p.item));
      return all.filter(i => i.home === state.current || starters.has(i.id));
    }
    const list = cat === 'interactive'
      ? all.filter(i => i.category === 'interactive' || i.tap)
      : C.items.filter(i => i.category === cat);
    // This room's own things come first.
    return list.sort((a, b) => (b.home === state.current) - (a.home === state.current));
  }

  function renderShelf(keepScroll) {
    const shelf = $('shelf');
    const left = shelf.scrollLeft;
    const tile = (id, name, art, extra = '') =>
      `<button class="tile ${extra}" data-id="${id}">${art}<span>${name}</span></button>`;
    const clothes = (kind, list, none) =>
      [{ id: 'none', name: none }, ...list].map(c => tile(`${kind}:${c.id}`, c.name, clothingArt(`${kind}:${c.id}`))).join('');

    if (category === 'surfaces') {
      shelf.innerHTML = C.surfaces.filter(s => !s.outdoor === !roomDef().outdoor).map(s => tile(s.id, s.name,
        `<svg viewBox="0 0 96 70"><defs>${patternDef(s, 'sw-' + s.id)}</defs><rect x="2" y="2" width="92" height="66" rx="12" fill="url(#sw-${s.id})" stroke="#6d5472" stroke-width="3"/></svg>`,
        room()[s.kind] === s.id ? 'on' : '')).join('');
    } else if (category === 'outfits') shelf.innerHTML = clothes('outfit', W.OUTFITS, 'Own Clothes');
    else if (category === 'extras') shelf.innerHTML = clothes('extra', W.EXTRAS, 'Take Off');
    else shelf.innerHTML = itemsFor(category).map(i =>
      tile(i.id, i.name, artFor(i), i.behavior === 'window' ? 'sky-day' : '')).join('');

    shelf.scrollLeft = keepScroll ? left : 0;
    document.querySelectorAll('#catTabs button').forEach(b =>
      b.classList.toggle('on', b.dataset.cat === category));
    updateArrows();
  }

  function updateArrows() {
    const shelf = $('shelf');
    $('prevShelf').disabled = shelf.scrollLeft <= 2;
    $('nextShelf').disabled = shelf.scrollLeft >= shelf.scrollWidth - shelf.clientWidth - 2;
  }
  const page = direction => $('shelf').scrollBy({ left: direction * Math.max(112, $('shelf').clientWidth - 112), behavior: 'smooth' });
  $('prevShelf').addEventListener('click', () => page(-1));
  $('nextShelf').addEventListener('click', () => page(1));
  $('shelf').addEventListener('scroll', updateArrows);
  window.addEventListener('resize', updateArrows);

  $('catTabs').innerHTML = C.categories.map(c =>
    `<button class="btn" role="tab" data-cat="${c.id}">${c.name}</button>`).join('');
  $('catTabs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    category = b.dataset.cat;
    renderShelf();
  });

  /* ---------- Rooms, reset, photo mode ---------- */
  $('roomTabs').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    play('pop');
    goTo(b.dataset.room || C.rooms.find(r => r.story === Number(b.dataset.story)).id);
  });

  $('undoBtn').addEventListener('click', () => {
    if (!history.length) return;
    state.rooms = JSON.parse(history.pop());
    $('undoBtn').disabled = !history.length;
    selected = null;
    play('pop');
    save();
    render();
    renderShelf(true);
  });

  const soundLabel = () => {
    $('soundBtn').textContent = soundOn ? 'Sound' : 'Muted';
    $('soundBtn').classList.toggle('on', soundOn);
  };
  $('soundBtn').addEventListener('click', () => {
    soundOn = !soundOn;
    try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch (e) { /* not saved */ }
    soundLabel();
    if (soundOn) { unlockAudio(); play('beep'); }
  });

  function setPlayMode(on) {
    playMode = on;
    select(null);
    document.body.classList.toggle('play', on);
    $('playBtn').textContent = on ? 'Build' : 'Play';
    play('pop');
    renderItems();
    fit();
  }
  $('playBtn').addEventListener('click', () => setPlayMode(!playMode));

  $('resetBtn').addEventListener('click', () => {
    select(null);
    const name = C.rooms.find(r => r.id === state.current).name;
    $('confirmText').textContent = `Start the ${name} over?`;
    $('confirm').hidden = false;
  });
  $('confirmNo').addEventListener('click', () => { $('confirm').hidden = true; });
  $('confirmYes').addEventListener('click', () => {
    remember();
    state.rooms[state.current] = freshRoom(C.rooms.find(r => r.id === state.current));
    $('confirm').hidden = true;
    save();
    render();
    renderShelf(true);
  });

  function setPhoto(on) {
    select(null);
    document.body.classList.toggle('photo', on);
    $('exitPhoto').hidden = !on;
    fit();
  }
  $('photoBtn').addEventListener('click', () => setPhoto(true));
  $('exitPhoto').addEventListener('click', () => setPhoto(false));
  window.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    closeMap();
    $('confirm').hidden = true;
    if (document.body.classList.contains('photo')) setPhoto(false);
    else select(null);
  });

  /* ---------- Start ---------- */
  soundLabel();
  $('undoBtn').disabled = true;
  render();
  renderShelf();
  new ResizeObserver(fit).observe($('stage'));
  window.addEventListener('resize', fit);
  fit();

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    navigator.serviceWorker.register('sw.js').catch(e => console.warn('Offline mode unavailable', e));
  }
})();
