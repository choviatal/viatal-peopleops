/* People Ops v0.12 (Build 8): the office. One isometric scene behind the whole game.
   It is a view of the simulation: it reads the game state and never writes it. Idle life has its own random generator
   and never draws from S.rs, so the same seed gives the same game with or without the office. */
(function () {
  'use strict';
  var T = window.PO_THREE, E = window.PO, D = window.PO_DATA, U = window.PO_UI;
  var CELL = 0.5, SCALE = 0.82;
  var O = window.PO_OFFICE = { ok: false, failed: false, frames: 0, simMs: 0, cap: 60, actors: [], sig: '', seed: null, shadows: true, el: null, pad: { l: 0, t: 0, r: 0, b: 0 } };
  if (!T || !E || !U) { O.failed = true; return; }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var rnd = mulberry(1);
  function between(a, b) { return a + (b - a) * rnd(); }
  function still() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; } }
  function phone() { try { return window.innerWidth <= 900 || !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches); } catch (e) { return window.innerWidth <= 900; } }
  O.phone = phone;

  /* ---------- the plan: one desk per seat at head office, grouped by department; a glass CEO office; a huddle table; a door ---------- */
  function seatsOf(S) {
    var by = {}, order = [];
    S.order.forEach(function (id) { if (id === 'ceo') return; var q = S.pos[id]; if (!q || E.locOfUnit(S, q.dept) !== 'hq') return; if (!by[q.dept]) { by[q.dept] = []; } by[q.dept].push(q); });
    (D.DEPT_ORDER || []).concat(['it', 'co']).forEach(function (d) { if (by[d]) order.push(d); }); Object.keys(by).forEach(function (d) { if (order.indexOf(d) < 0) order.push(d); });
    return { by: by, order: order };
  }
  function present(S, p) { return !!(p && p.status !== 'gone' && E.working(p) && E.locOf(S, p) === 'hq'); }
  function signature(S) {
    var Z = seatsOf(S), parts = [S.seed, 'office' + ((S.locs && S.locs.hq && S.locs.hq.office) || 0)];
    Z.order.forEach(function (d) { parts.push(d + ':' + Z.by[d].map(function (q) { var p = q.holder ? S.people[q.holder] : null; return q.id + (p ? '=' + p.id + (present(S, p) ? '' : '-') : ''); }).join(',')); });
    return parts.join('|');
  }
  /* v0.13.1: the floor is fixed by the office the company rents, not by how many desks it holds.
     FLOOR[office level] = columns x rows of desk places, each 4 x 4 cells: with the CEO's own room that is exactly the office's capacity (24, 38, 60).
     The places a floor has to spare beyond its capacity hold a cabinet. Past capacity the cabinets go and the rows close up (3 cells deep, then 3 wide):
     the walls do not move, so the room is visibly packed. */
  var FLOOR = [{ c: 6, r: 4 }, { c: 8, r: 5 }, { c: 10, r: 6 }];
  O.floorOf = function (S) { var lv = (S.locs && S.locs.hq && S.locs.hq.office) || 0, F = FLOOR[Math.min(FLOOR.length - 1, lv)], cap = E.officeCap ? E.officeCap(S, 'hq') : 24; return { c: F.c, r: F.r, cap: cap, lv: lv }; };
  /* v0.13.3: while the floor has room, the departments stand apart. The seats still fill column by column, department after department.
     After each department the plan leaves, in this order of choice: the rest of the column (the next one starts a new column), one place, or nothing.
     It takes the most the free places allow, so the gaps close one by one as the office fills. What counts: a name for the department (2), and a gap
     after it (1.5 for the rest of the column, 1 for one place). A department has a name when the place after its last desk is free, or when it holds
     the last place of a column with nothing below it: the name then goes on the strip along the front edge of the floor.
     groups: [{ dept, seats }]; slots: the free places in column order, { c, r, end: the last free place of its column }; clear[c]: nothing stands below that column's last free place. */
  function spread(groups, slots, clear) {
    var m = groups.length, memo = {};
    function go(i, p) {
      var key = i + ':' + p; if (key in memo) return memo[key];
      var e = p + groups[i].seats.length, best = null, edge = false, opts;
      if (e > slots.length) return (memo[key] = null);
      for (var k = p; k < e; k++) if (slots[k].end && clear[slots[k].c]) edge = true;
      var last = slots[e - 1], more = i < m - 1;
      if (last.end) opts = [{ how: 'end', p: e, v: (edge ? 2 : 0) + (more ? 1.5 : 0) }];
      else if (!more) opts = [{ how: 'gap', p: e, v: 2 }];                       /* the place after the last department is free anyway */
      else { var q = e; while (!slots[q].end) q++; opts = [{ how: 'break', p: q + 1, v: 3.5 }, { how: 'gap', p: e + 1, v: 3 }, { how: 'none', p: e, v: edge ? 2 : 0 }]; }
      if (!more) return (memo[key] = { v: opts[0].v, used: e, how: [opts[0].how] });
      opts.forEach(function (o) { var rest = go(i + 1, o.p); if (!rest) return; var v = o.v + rest.v; if (!best || v > best.v || (v === best.v && rest.used < best.used)) best = { v: v, used: rest.used, how: [o.how].concat(rest.how) }; });
      return (memo[key] = best);
    }
    return m ? go(0, 0) : { v: 0, used: 0, how: [] };
  }
  O.spread = spread;
  function plan(S) {
    var Z = seatsOf(S), F = O.floorOf(S), AX = 1, x0 = 2, z0 = 3, areaW = F.c * 4, areaD = Math.max(F.r * 4, 16);   /* a walkway along the back wall, where the door is; otherwise the desks reach the walls */
    var seats = [], co = Z.by.co || []; Z.order.forEach(function (d) { if (d !== 'co') seats = seats.concat(Z.by[d]); });
    var n = seats.length + co.length, normal = F.cap - 1;
    /* how tight the desks stand: as built, rows closed up, rows and columns closed up */
    var modes = [{ mw: 4, md: 4 }, { mw: 4, md: 3 }, { mw: 3, md: 3 }], mode = n <= normal ? 0 : n <= F.c * Math.floor(areaD / 3) ? 1 : 2, M = modes[mode];
    var cols = Math.floor(areaW / M.mw), rows = Math.floor(areaD / M.md), spare = mode === 0 ? Math.max(0, cols * rows - normal) : 0;
    var rx = x0 + areaW + AX + 1, ceo = { x: rx, z: z0 - 1, w: 9, d: 8 }, hud = { x: rx, z: z0 + 7, w: 9, d: Math.max(8, areaD - 7) };
    var gw = rx + 9 + 2, gd = z0 + areaD + 2, blocked = new Uint8Array(gw * gd), chair = new Uint8Array(gw * gd);
    function blk(x, z) { if (x >= 0 && z >= 0 && x < gw && z < gd) blocked[z * gw + x] = 1; }
    for (var i = 0; i < gw; i++) { blk(i, 0); blk(i, gd - 1); } for (var j = 0; j < gd; j++) { blk(0, j); blk(gw - 1, j); }
    /* the places, column by column from the left; the last ones of the last column hold the cabinets; the CEO Office sits at the top of the column beside the CEO's room.
       As built (mode 0) the departments stand apart with their names on the floor (spread, names); over capacity the seats simply fill the places in order. */
    var places = [], used = {}, fixed = {}, fixtures = [], tiles = [], desks = [], labels = [], occ = {};
    for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) places.push({ c: c, r: r });
    for (i = 0; i < spare; i++) { var fp = places[places.length - 1 - i]; used[fp.c + ':' + fp.r] = 1; fixed[fp.c + ':' + fp.r] = 1; fixtures.push({ x: x0 + fp.c * M.mw + 1, z: z0 + fp.r * M.md }); blk(x0 + fp.c * M.mw, z0 + fp.r * M.md); blk(x0 + fp.c * M.mw + 1, z0 + fp.r * M.md); blk(x0 + fp.c * M.mw + 2, z0 + fp.r * M.md); }
    function put(q, pl) {
      used[pl.c + ':' + pl.r] = 1; var ox = x0 + pl.c * M.mw, oz = z0 + pl.r * M.md;
      blk(ox, oz); blk(ox + 1, oz); blk(ox + 2, oz); chair[(oz + 1) * gw + ox + 1] = 1;
      desks.push({ pos: q.id, dept: q.dept, cx: ox + 1, cz: oz, sx: ox + 1, sz: oz + 1, holder: q.holder || null });
      tiles.push({ x: ox, z: oz, w: M.mw, d: M.md, dept: q.dept, c: pl.c, r: pl.r }); occ[pl.c + ':' + pl.r] = q.dept;
    }
    /* v0.13.3: the name of a department, flat on clear floor in front of its desks.
       Seen from the front right, whatever stands in the next column hides the back of a place and whatever stands in the next row hides its front, a cabinet with its plant more than a desk:
       band() is the part of the place (c, r) that stays in view, as a centre line and a depth in metres. */
    function apron(dept, c, r) { occ[c + ':' + r] = dept; tiles.push({ x: x0 + c * M.mw, z: z0 + r * M.md, w: M.mw, d: r >= rows ? 2.2 : M.md, dept: dept, c: c, r: r, apron: true }); }
    function band(c, r) {
      var oz = z0 + r * M.md, k = function (dc, dr) { var key = (c + dc) + ':' + (r + dr); return fixed[key] ? 2 : used[key] ? 1 : 0; }, right = k(1, 0), front = Math.max(k(0, 1), k(1, 1));
      var za = oz + (right === 2 ? 1.0 : right ? 0.7 : -0.9), zb = oz + (r >= rows ? 1.75 : front === 2 ? 1.0 : front ? 2.0 : 3.2);
      return { zc: (za + zb) / 2, room: Math.max(0, zb - za) * CELL, open: r < rows && !front };
    }
    /* where a department's name goes: the candidates are the free place below its last desk in each of its columns, and the strip along the front edge of the floor below
       each column it reaches the end of. The one with the most room in view wins (1.2 m is plenty); then a free place with nothing in front of it, then the front strip,
       then a place hemmed in by desks. On the front strip the colour runs along all of the department's columns and the name sits in the middle of them.
       A department with no such floor, or less than 0.3 m of it, has no name. */
    function names() {
      var by = {}, order = [];
      tiles.forEach(function (t) { if (!by[t.dept]) { by[t.dept] = { low: {} }; order.push(t.dept); } var b = by[t.dept]; b.low[t.c] = Math.max(b.low[t.c] === undefined ? -1 : b.low[t.c], t.r); });
      order.forEach(function (d) {
        var b = by[d], can = [];
        Object.keys(b.low).forEach(function (key) {
          var c = +key, r = b.low[c] + 1; if (r < rows && (occ[c + ':' + r] || used[c + ':' + r])) return;
          var bd = band(c, r); if (bd.room < 0.3) return;
          can.push({ c: c, r: r, bd: bd, rank: Math.min(1.2, bd.room) * 10 + (bd.open ? 2 : r >= rows ? 1 : 0) });
        });
        if (!can.length) return; can.sort(function (a, b2) { return a.c - b2.c; });
        var top = Math.max.apply(null, can.map(function (x) { return x.rank; })), set = can.filter(function (x) { return x.rank === top; }), pick = set[(set.length - 1) >> 1], ca = pick.c, cb = pick.c;
        if (pick.r >= rows) {   /* the front strip: as far left and right as the department holds the last row, without a break */
          while (b.low[ca - 1] === rows - 1) ca--; while (b.low[cb + 1] === rows - 1) cb++;
          for (var c3 = ca; c3 <= cb; c3++) apron(d, c3, pick.r);
        } else apron(d, pick.c, pick.r);
        labels.push({ dept: d, c: pick.c, r: pick.r, x: x0 + ca * M.mw, span: cb - ca + 1, zc: pick.bd.zc, room: pick.bd.room, edge: pick.r >= rows });
      });
    }
    var pinned = 0, extra = [], sol = null, slots = [], groups = [];
    co.forEach(function (q, k) { var pl = { c: cols - 1, r: k }; if (k < rows && !used[pl.c + ':' + pl.r]) { put(q, pl); pinned++; } else { extra.push(q); seats.push(q); } });
    if (mode === 0) {
      Z.order.forEach(function (d) { if (d !== 'co' && Z.by[d].length) groups.push({ dept: d, seats: Z.by[d] }); }); if (extra.length) groups.push({ dept: 'co', seats: extra });
      [1, 0].some(function (gapCo) {   /* a free place below the CEO Office too, while there is room for it */
        var clear = {}; slots = [];
        for (var c2 = 0; c2 < cols; c2++) {
          var col = []; for (var r2 = c2 === cols - 1 && pinned ? pinned + gapCo : 0; r2 < rows && !used[c2 + ':' + r2]; r2++) col.push({ c: c2, r: r2, end: false });
          if (col.length) { col[col.length - 1].end = true; clear[c2] = col[col.length - 1].r === rows - 1; slots = slots.concat(col); }
        }
        sol = spread(groups, slots, clear); return !!sol;
      });
    }
    if (sol) {
      var seated = [], pos = 0, maxC = 0;
      groups.forEach(function (g, gi) {
        var e = pos + g.seats.length, how = sol.how[gi]; g.first = slots[pos]; g.last = slots[e - 1]; g.how = how;
        g.seats.forEach(function (q, k) { seated.push({ q: q, s: slots[pos + k], g: gi }); maxC = Math.max(maxC, slots[pos + k].c); });
        if (how === 'break') { var q2 = e; while (!slots[q2].end) q2++; pos = q2 + 1; } else pos = how === 'gap' ? e + 1 : e;
      });
      /* whole columns to spare, every department in columns of its own: the first spare column stays empty in front of the last column (the CEO Office and the cabinets),
         the others go between the departments, one each, from the left, as far as they go */
      var lone = groups.every(function (g) { return g.first.r === 0; }) && maxC <= cols - 2, spareCols = lone ? cols - 1 - (maxC + 1) : 0;
      function shift(gi) { return Math.min(gi, Math.max(0, spareCols - 1)); }
      if (seated.some(function (a) { return used[(a.s.c + shift(a.g)) + ':' + a.s.r]; })) spareCols = 0;   /* never onto a cabinet */
      seated.forEach(function (a) { put(a.q, { c: a.s.c + shift(a.g), r: a.s.r }); });
      names();
    } else {
      var free = places.filter(function (pl) { return !used[pl.c + ':' + pl.r]; });
      seats.forEach(function (q, k) { if (free[k]) put(q, free[k]); });          /* a seat beyond even the tightest floor gets no desk: the rules do not let it come to that */
    }
    var zones = Z.order.map(function (d) { return { dept: d, seats: Z.by[d] }; });
    /* the CEO office: glass on the ring, a gap for the door on the front; the desk faces the door */
    for (i = 0; i < ceo.w; i++) { blk(ceo.x + i, ceo.z); if (i !== 3 && i !== 4) blk(ceo.x + i, ceo.z + ceo.d - 1); }
    for (j = 0; j < ceo.d; j++) { blk(ceo.x, ceo.z + j); blk(ceo.x + ceo.w - 1, ceo.z + j); }
    blk(ceo.x + 3, ceo.z + 3); blk(ceo.x + 4, ceo.z + 3); blk(ceo.x + 5, ceo.z + 3); chair[(ceo.z + 2) * gw + ceo.x + 4] = 1;
    desks.push({ pos: 'ceo', dept: 'exec', cx: ceo.x + 4, cz: ceo.z + 3, sx: ceo.x + 4, sz: ceo.z + 2, holder: 'ceo', boss: true });
    /* the meeting area: a table and stools where people stop to talk; a second table once the room is long enough for one */
    var tables = [{ x: hud.x + 4, z: hud.z + 3 }]; if (hud.d >= 14) tables.push({ x: hud.x + 4, z: hud.z + hud.d - 5 });
    var spots = [];
    tables.forEach(function (t) { blk(t.x, t.z); blk(t.x, t.z + 1); [[-1, 0], [-1, 1], [1, 0], [1, 1], [0, -1], [0, 2]].forEach(function (o) { spots.push({ x: t.x + o[0], z: t.z + o[1], by: null }); }); });
    return { gw: gw, gd: gd, blocked: blocked, chair: chair, zones: zones, tiles: tiles, labels: labels, occ: occ, mw: M.mw, spareCols: sol ? spareCols : 0, how: sol ? sol.how : null, fixtures: fixtures, tables: tables, desks: desks, ceo: ceo, hud: hud, spots: spots, door: x0 + Math.floor(areaW / 2), mode: mode, floor: F, over: Math.max(0, n + 1 - F.cap) };
  }
  function wx(c) { return (c + 0.5) * CELL; }
  /* a path along the free cells, four ways only, so people walk the aisles and never cross a desk, a chair or the glass */
  function path(P, ax, az, bx, bz) {
    var gw = P.gw, n = gw * P.gd, prev = new Int32Array(n).fill(-1), q = [az * gw + ax], goal = bz * gw + bx, head = 0, dirs = [1, -1, gw, -gw];
    prev[q[0]] = q[0];
    while (head < q.length) {
      var c = q[head++]; if (c === goal) break;
      for (var d = 0; d < 4; d++) {
        var nx = c + dirs[d]; if (nx < 0 || nx >= n || prev[nx] >= 0) continue;
        if ((d < 2) && ((nx / gw) | 0) !== ((c / gw) | 0)) continue;
        if (nx !== goal && (P.blocked[nx] || P.chair[nx])) continue;
        prev[nx] = c; q.push(nx);
      }
    }
    if (prev[goal] < 0) return null;
    var out = [], k = goal; while (k !== prev[k]) { out.push([k % gw, (k / gw) | 0]); k = prev[k]; }
    return out.reverse();
  }
  O.pathOk = function () {   /* for the tests: no step of any walker is on a blocked cell or another person's chair */
    var P = O.plan; return O.actors.every(function (a) { return !a.path || a.path.every(function (c, i) { var k = c[1] * P.gw + c[0]; return !P.blocked[k] && (!P.chair[k] || i === a.path.length - 1); }); });
  };

  /* ---------- the picture ---------- */
  var G = {}, M = {};
  function mat(hex, opt) { var k = hex + (opt ? JSON.stringify(opt) : ''); if (!M[k]) { var o = { color: hex }; if (opt) for (var x in opt) o[x] = opt[x]; M[k] = new T.MeshLambertMaterial(o); } return M[k]; }
  function hexOf(css) { return parseInt(String(css || '#172629').replace('#', ''), 16); }
  function tint(hex, f) { var r = hex >> 16 & 255, g = hex >> 8 & 255, b = hex & 255; return (Math.round(r + (255 - r) * f) << 16) | (Math.round(g + (255 - g) * f) << 8) | Math.round(b + (255 - b) * f); }
  function geo() {
    if (G.torso) return;
    var pts = []; for (var i = 0; i <= 28; i++) { var u = i / 28, r = 0.4 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.85) * (1 - 0.5 * u) * 1.18; pts.push(new T.Vector2(Math.max(0, r), 0.1 + 1.02 * (1 - Math.cos(Math.PI * u)) / 2)); }
    G.torso = new T.LatheGeometry(pts, 22); G.head = new T.SphereGeometry(0.29, 20, 14); G.box = new T.BoxGeometry(1, 1, 1); G.cyl = new T.CylinderGeometry(1, 1, 1, 20); G.plane = new T.PlaneGeometry(1, 1);
  }
  /* v0.13.3: a department's name, drawn once and painted flat on the floor in the department's colour. Two words go on two lines when that lets them be bigger. */
  var LBL = {}, PX = 256, FAM = '"Bai Jamjuree", "IBM Plex Sans Thai", system-ui, sans-serif';   /* PX: picture dots to a metre of floor; letters are half a metre at full size */
  function labelOf(text, color, two) {
    var key = text + '|' + color + '|' + (two ? 2 : 1); if (key in LBL) return LBL[key];
    LBL[key] = null;
    try {
      var words = String(text).split(' '), lines = [String(text)], cv = document.createElement('canvas'), g = cv.getContext('2d'), FS = 128, font = '700 ' + FS + 'px ' + FAM, LH = FS * 1.04;
      if (two && words.length < 2) return null;
      g.font = font;
      if (two) { var bw = 1e9; for (var k = 1; k < words.length; k++) { var a = words.slice(0, k).join(' '), b = words.slice(k).join(' '), wd = Math.max(g.measureText(a).width, g.measureText(b).width); if (wd < bw) { bw = wd; lines = [a, b]; } } }
      var W = Math.ceil(Math.max.apply(null, lines.map(function (l) { return g.measureText(l).width; })) + 24), H = Math.ceil(lines.length * LH + 12);
      cv.width = W; cv.height = H; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = color; g.globalAlpha = 0.92;
      lines.forEach(function (l, i) { g.fillText(l, W / 2, H / 2 + (i - (lines.length - 1) / 2) * LH); });
      var tex = new T.CanvasTexture(cv); tex.colorSpace = 'srgb'; tex.anisotropy = O.renderer ? Math.min(8, O.renderer.capabilities.getMaxAnisotropy()) : 1;
      LBL[key] = { tex: tex, mat: new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false }), w: W / PX, d: H / PX, lines: lines.length };
    } catch (e) { LBL[key] = null; }
    return LBL[key];
  }
  function dropLabels() { for (var k in LBL) if (LBL[k]) { LBL[k].tex.dispose(); LBL[k].mat.dispose(); } LBL = {}; }
  function box(parent, w, h, d, x, y, z, m, shadow) { var b = new T.Mesh(G.box, m); b.scale.set(w, h, d); b.position.set(x, y, z); b.castShadow = shadow !== false; b.receiveShadow = true; parent.add(b); return b; }
  function person(hexTorso, hexHead) {
    var g = new T.Group(), t = new T.Mesh(G.torso, mat(hexTorso)), h = new T.Mesh(G.head, mat(hexHead)); h.position.y = 1.38;
    t.castShadow = h.castShadow = true; g.add(t); g.add(h); g.scale.setScalar(SCALE); return g;
  }
  function build(S) {
    var P = O.plan = plan(S), W = P.gw * CELL, Dp = P.gd * CELL, w = new T.Group();
    if (O.world) O.scene.remove(O.world); O.world = w; O.size = { w: W, d: Dp };
    box(w, W + 0.6, 0.3, Dp + 0.6, W / 2, -0.16, Dp / 2, mat(0xD4DCDB), false);
    box(w, W, 0.02, Dp, W / 2, 0, Dp / 2, mat(0xF1F4F3), false);
    /* the back and the left wall, cut low so nothing hides; the door stands in the back wall */
    var dx = wx(P.door);
    box(w, dx - 0.75, 1.5, 0.16, (dx - 0.75) / 2, 0.75, 0.08, mat(0xF4F6F5)); box(w, W - dx - 0.75, 1.5, 0.16, dx + 0.75 + (W - dx - 0.75) / 2, 0.75, 0.08, mat(0xF4F6F5));
    box(w, 0.16, 1.5, Dp, 0.08, 0.75, Dp / 2, mat(0xF4F6F5));
    box(w, 0.12, 2.3, 0.2, dx - 0.72, 1.15, 0.1, mat(0x172629)); box(w, 0.12, 2.3, 0.2, dx + 0.72, 1.15, 0.1, mat(0x172629)); box(w, 1.56, 0.12, 0.2, dx, 2.3, 0.1, mat(0x172629));
    /* a coloured mat for each department, with a channel of plain floor where it meets another department or open floor (v0.13.3), and its desks */
    var CHX = P.mw >= 4 ? 0.2 : 0.06, CHZ = 0.08;
    P.tiles.forEach(function (t) {
      var other = function (dc, dr) { return P.occ[(t.c + dc) + ':' + (t.r + dr)] !== t.dept; };
      var xa = t.x * CELL - 0.25 + (other(-1, 0) ? CHX : 0), xb = (t.x + t.w) * CELL - 0.25 - (other(1, 0) ? CHX : 0), za = t.z * CELL - 0.25 + (other(0, -1) ? CHZ : 0), zb = (t.z + t.d) * CELL - 0.25 - (other(0, 1) ? CHZ : 0);
      box(w, xb - xa, 0.02, zb - za, (xa + xb) / 2, 0.012, (za + zb) / 2, mat(tint(hexOf(E.unit(S, t.dept).color), 0.74)), false);
    });
    /* the name of each department that has clear floor for it: one line or two, whichever comes out bigger in the room there is; a name that would be too small to read is left out */
    P.labels.forEach(function (L) {
      var u = E.unit(S, L.dept), wide = L.span * P.mw * CELL - 2 * CHX - 0.1, pick = null;
      [labelOf(u.en, u.color, false), labelOf(u.en, u.color, true)].forEach(function (lb) { if (!lb) return; var sc = Math.min(1, wide / lb.w, L.room / lb.d); if (!pick || sc > pick.sc * 1.02) pick = { lb: lb, sc: sc }; });
      L.on = !!pick && pick.sc >= 0.4; if (!L.on) return;
      var m = new T.Mesh(G.plane, pick.lb.mat); m.rotation.x = -Math.PI / 2; m.scale.set(pick.lb.w * pick.sc, pick.lb.d * pick.sc, 1); m.position.set((L.x + L.span * P.mw / 2) * CELL - 0.25, 0.026, L.zc * CELL); m.renderOrder = 2;
      L.wx = m.position.x; L.wz = m.position.z; L.size = +(0.5 * pick.sc).toFixed(2); L.lines = pick.lb.lines; w.add(m);
    });
    P.fixtures.forEach(function (f) { var fx = wx(f.x), fz = wx(f.z); box(w, 1.42, 0.8, 0.5, fx, 0.4, fz, mat(0xC9D1D0)); box(w, 0.3, 0.3, 0.3, fx - 0.4, 0.95, fz, mat(0x8A6A4F)); box(w, 0.42, 0.5, 0.42, fx - 0.4, 1.3, fz, mat(0x5E8C5A)); });
    box(w, P.ceo.w * CELL, 0.02, P.ceo.d * CELL, (P.ceo.x + P.ceo.w / 2) * CELL, 0.012, (P.ceo.z + P.ceo.d / 2) * CELL, mat(0xE1E6E5), false);
    P.desks.forEach(function (d) {
      var x = wx(d.cx), z = wx(d.cz), front = d.boss ? -1 : 1, held = d.holder && S.people[d.holder] && S.people[d.holder].status !== 'gone';
      box(w, d.boss ? 1.7 : 1.42, 0.06, 0.72, x, 0.74, z, mat(d.boss ? 0x172629 : 0xFBFCFB));
      box(w, 0.06, 0.7, 0.6, x - 0.6, 0.36, z, mat(0x879899)); box(w, 0.06, 0.7, 0.6, x + 0.6, 0.36, z, mat(0x879899));
      if (held) { box(w, 0.36, 0.02, 0.26, x, 0.78, z + front * 0.08, mat(0x31464A)); var sc = box(w, 0.36, 0.24, 0.02, x, 0.9, z - front * 0.07, mat(0x31464A)); sc.rotation.x = front * -0.25; }
      /* v0.13.1: no chair is drawn; the cell behind the desk is still kept free for the person who sits there */
    });
    /* the glass of the CEO office */
    var C = P.ceo, glass = mat(0x9FC4D6, { transparent: true, opacity: 0.3, side: T.DoubleSide, depthWrite: false }), gx0 = wx(C.x), gx1 = wx(C.x + C.w - 1), gz0 = wx(C.z), gz1 = wx(C.z + C.d - 1);
    function pane(wd, dp, x, z) { var p = box(w, wd, 2.1, dp, x, 1.05, z, glass, false); p.receiveShadow = false; p.renderOrder = 5; box(w, wd + 0.04, 0.06, dp + 0.04, x, 2.13, z, mat(0x496366), false); }
    pane(gx1 - gx0, 0.05, (gx0 + gx1) / 2, gz0); pane(0.05, gz1 - gz0, gx0, (gz0 + gz1) / 2); pane(0.05, gz1 - gz0, gx1, (gz0 + gz1) / 2);
    var dl = wx(C.x + 3) - 0.25, dr = wx(C.x + 4) + 0.25; pane(dl - gx0, 0.05, (gx0 + dl) / 2, gz1); pane(gx1 - dr, 0.05, (dr + gx1) / 2, gz1);
    /* the meeting area: a rug the size of the room, a table (two in a long room) and stools */
    var H = P.hud;
    box(w, (H.w - 2) * CELL, 0.02, (H.d - 1.4) * CELL, (H.x + H.w / 2) * CELL - 0.25, 0.014, (H.z + H.d / 2) * CELL - 0.1, mat(0xEFE7CF), false);
    P.tables.forEach(function (t) {
      var hx = wx(t.x), hz = (t.z + 1) * CELL;
      var top = new T.Mesh(G.cyl, mat(0xFBFCFB)); top.scale.set(0.62, 0.06, 0.62); top.position.set(hx, 0.74, hz); top.castShadow = true; top.receiveShadow = true; w.add(top);
      var leg = new T.Mesh(G.cyl, mat(0x879899)); leg.scale.set(0.07, 0.72, 0.07); leg.position.set(hx, 0.36, hz); w.add(leg);
    });
    P.spots.forEach(function (s) { var st = new T.Mesh(G.cyl, mat(0xD1BB71)); st.scale.set(0.2, 0.42, 0.2); st.position.set(wx(s.x), 0.21, wx(s.z)); st.castShadow = true; w.add(st); });
    /* the people */
    var old = {}; O.actors.forEach(function (a) { old[a.id] = a; }); O.actors = []; O.pick = [];
    P.desks.forEach(function (d) {
      var p = d.holder ? S.people[d.holder] : null; if (!p || !(d.boss || present(S, p))) return;
      var a = old[p.id] && old[p.id].hx === d.sx && old[p.id].hz === d.sz ? old[p.id] : { id: p.id, hx: d.sx, hz: d.sz, x: wx(d.sx), z: wx(d.sz), st: 'sit', t: between(1500, 26000), lift: 0 };
      if (a.spot) a.spot = null; if (a !== old[p.id] || a.st !== 'sit') { a.st = 'sit'; a.x = wx(d.sx); a.z = wx(d.sz); a.path = null; a.t = between(1500, 26000); }
      a.dept = p.dept; a.boss = !!d.boss; a.pos = d.pos;
      a.g = person(d.boss ? 0x172629 : hexOf(E.unit(S, p.dept).color), d.boss ? 0xD1BB71 : 0xEFE6DA); a.g.userData.pid = p.id; a.g.children.forEach(function (m) { m.userData.pid = p.id; O.pick.push(m); });
      w.add(a.g); O.actors.push(a);
    });
    P.spots.forEach(function (s) { s.by = null; });
    O.links = linksOf(S);
    O.scene.add(w); place(); O.dirty = true;
  }
  /* who works with whom: shared tasks and a good tie make a visit more likely. Read only. */
  function linksOf(S) {
    var L = {};
    function add(a, b, v) { if (!a || !b || a === b) return; var k = a < b ? a + '|' + b : b + '|' + a; L[k] = (L[k] || 0) + v; }
    S.order.forEach(function (id) {
      var q = S.pos[id]; if (!q || !q.holder) return;
      (q.tasks || []).forEach(function (t) {
        if (!t.with) return;
        S.order.forEach(function (id2) { var q2 = S.pos[id2]; if (q2 && q2.holder && id2 !== id && (q2.id === t.with || q2.tpl === t.with || q2.dept === t.with)) add(q.holder, q2.holder, 2); });
      });
    });
    for (var k in (S.ties || {})) if (S.ties[k] > 0) L[k] = (L[k] || 0) + S.ties[k] / 50;
    return L;
  }
  function link(a, b) { return O.links[a < b ? a + '|' + b : b + '|' + a] || 0; }
  function place() { O.actors.forEach(function (a) { a.g.position.set(a.x, (a.st === 'sit' ? -0.1 : 0) + a.lift, a.z); }); }

  /* ---------- idle life: desk, a visit in the team, a visit to another team, the huddle table, and back ---------- */
  function freeNear(P, d, me) {
    var c = [[d.hx + 1, d.hz], [d.hx - 1, d.hz], [d.hx, d.hz + 1], [d.hx + 1, d.hz + 1], [d.hx - 1, d.hz + 1]];
    for (var i = 0; i < c.length; i++) { var k = c[i][1] * P.gw + c[i][0]; if (c[i][0] > 0 && c[i][1] > 0 && c[i][0] < P.gw - 1 && c[i][1] < P.gd - 1 && !P.blocked[k] && !P.chair[k] && !O.actors.some(function (o) { return o !== me && o.tx === c[i][0] && o.tz === c[i][1]; })) return c[i]; }
    return null;
  }
  function choose(a) {
    var P = O.plan, r = rnd(), target = null;
    if (r < 0.34 || (a.boss && r < 0.7)) { a.t = between(7000, 32000); return; }
    if (r < 0.78) {
      var own = r < 0.6, c = O.actors.filter(function (o) { return o !== a && o.st === 'sit' && (o.dept === a.dept) === own; });
      if (c.length) {
        var tot = 0, ws = c.map(function (o) { var v = 1 + link(a.id, o.id); tot += v; return v; }), pick = rnd() * tot, i = 0; while (i < c.length - 1 && (pick -= ws[i]) > 0) i++;
        var cell = freeNear(P, c[i], a); if (cell) target = { x: cell[0], z: cell[1], kind: 'visit' };
      }
    }
    if (!target) { var free = P.spots.filter(function (s) { return !s.by; }); if (free.length) { var s = free[Math.floor(rnd() * free.length)]; s.by = a.id; a.spot = s; target = { x: s.x, z: s.z, kind: 'huddle' }; } }
    if (!target) { a.t = between(5000, 15000); return; }
    var p = path(P, a.hx, a.hz, target.x, target.z);
    if (!p || !p.length) { if (a.spot) { a.spot.by = null; a.spot = null; } a.t = between(5000, 15000); return; }
    a.path = p; a.pi = 0; a.st = 'walk'; a.goal = target.kind; a.tx = target.x; a.tz = target.z; a.ph = 0;
  }
  function stepLife(dt) {
    var P = O.plan; if (!P) return;
    O.actors.forEach(function (a) {
      if (a.st === 'sit') { a.lift = 0; a.t -= dt; if (a.t <= 0) choose(a); return; }
      if (a.st === 'stand') {
        a.t -= dt; a.ph += dt; a.lift = Math.abs(Math.sin(a.ph / 900)) * 0.02;
        if (a.t <= 0) { if (a.spot) { a.spot.by = null; a.spot = null; } var back = path(P, a.tx, a.tz, a.hx, a.hz); a.tx = a.tz = null; if (!back || !back.length) { a.st = 'sit'; a.x = wx(a.hx); a.z = wx(a.hz); a.t = between(8000, 30000); return; } a.path = back; a.pi = 0; a.st = 'walk'; a.goal = 'home'; a.ph = 0; }
        return;
      }
      var left = 1.5 * dt / 1000;   /* metres to walk in this step */
      a.ph += dt; a.lift = Math.abs(Math.sin(a.ph / 140)) * 0.11;
      while (left > 0 && a.pi < a.path.length) {
        var tx = wx(a.path[a.pi][0]), tz = wx(a.path[a.pi][1]), ddx = tx - a.x, ddz = tz - a.z, dist = Math.sqrt(ddx * ddx + ddz * ddz);
        if (dist <= left) { a.x = tx; a.z = tz; left -= dist; a.pi++; } else { a.x += ddx / dist * left; a.z += ddz / dist * left; left = 0; }
      }
      if (a.pi >= a.path.length) { a.path = null; a.lift = 0; if (a.goal === 'home') { a.st = 'sit'; a.t = between(9000, 40000); } else { a.st = 'stand'; a.t = between(4000, 9500); a.ph = 0; } }
    });
    O.simMs += dt;
  }
  O.step = function (ms, n) { for (var i = 0; i < (n || 1); i++) stepLife(ms); place(); O.dirty = true; };

  /* ---------- camera: the whole floor by default; wheel or pinch zooms toward the point; drag pans; Fit returns ---------- */
  var DIR = new T.Vector3(1, 0.9, 1).normalize(), ray = new T.Raycaster(), ground = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function applyCam() {
    var c = O.camera, el = O.el, w = el.clientWidth || 1, h = el.clientHeight || 1, V = O.view, half = V.upp * h / 2;
    c.left = -half * w / h; c.right = half * w / h; c.top = half; c.bottom = -half; c.near = 0.1; c.far = 400;
    c.position.set(V.tx + DIR.x * 80, DIR.y * 80, V.tz + DIR.z * 80); c.lookAt(V.tx, 0, V.tz); c.updateMatrixWorld();
    var right = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 0), up = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 1), p = O.pad;
    c.position.addScaledVector(right, -(p.l - p.r) / 2 * V.upp).addScaledVector(up, (p.t - p.b) / 2 * V.upp);
    c.updateProjectionMatrix(); c.updateMatrixWorld(); O.dirty = true;
  }
  function fitUpp() {
    var c = O.camera, el = O.el, w = el.clientWidth || 1, h = el.clientHeight || 1, p = O.pad, S = O.size;
    c.position.set(DIR.x * 80, DIR.y * 80, DIR.z * 80); c.lookAt(0, 0, 0); c.updateMatrixWorld();
    var right = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 0), up = new T.Vector3().setFromMatrixColumn(c.matrixWorld, 1), xs = [], ys = [];
    [[0, 0, 0], [S.w, 0, 0], [0, 0, S.d], [S.w, 0, S.d], [0, 2.4, 0], [S.w, 2.4, 0], [0, 2.4, S.d]].forEach(function (q) { var v = new T.Vector3(q[0] - S.w / 2, q[1], q[2] - S.d / 2); xs.push(v.dot(right)); ys.push(v.dot(up)); });
    var ex = Math.max.apply(null, xs) - Math.min.apply(null, xs), ey = Math.max.apply(null, ys) - Math.min.apply(null, ys);
    return Math.max(ex / Math.max(120, w - p.l - p.r), ey / Math.max(120, h - p.t - p.b)) * 1.07;
  }
  O.fit = function () { if (!O.ok || !O.size) return; O.view = { tx: O.size.w / 2, tz: O.size.d / 2, upp: fitUpp() }; O.fitted = O.view.upp; applyCam(); };
  O.setPad = function (l, t, r, b) { var p = O.pad; if (p.l === l && p.t === t && p.r === r && p.b === b) return; O.pad = { l: l, t: t, r: r, b: b }; if (O.ok && O.view) { var atFit = Math.abs(O.view.upp - O.fitted) < 1e-9; if (atFit) O.fit(); else applyCam(); } };
  function at(px, py) {
    var r = O.el.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((px - r.left) / r.width * 2 - 1, -((py - r.top) / r.height * 2 - 1)), O.camera);
    return ray.ray.intersectPlane(ground, new T.Vector3());
  }
  function zoomAt(px, py, f) {
    var V = O.view, g0 = at(px, py), lo = O.fitted * 0.22, hi = O.fitted * 1.25; V.upp = Math.max(lo, Math.min(hi, V.upp * f)); applyCam();
    var g1 = at(px, py); if (g0 && g1) { V.tx += g0.x - g1.x; V.tz += g0.z - g1.z; clampView(); applyCam(); }
  }
  function clampView() { var V = O.view, S = O.size; V.tx = Math.max(-2, Math.min(S.w + 2, V.tx)); V.tz = Math.max(-2, Math.min(S.d + 2, V.tz)); }
  var ptr = {}, drag = null;
  function wire(cv) {
    cv.addEventListener('wheel', function (e) { e.preventDefault(); zoomAt(e.clientX, e.clientY, e.deltaY > 0 ? 1.12 : 1 / 1.12); }, { passive: false });
    cv.addEventListener('pointerdown', function (e) { ptr[e.pointerId] = { x: e.clientX, y: e.clientY }; var ids = Object.keys(ptr); drag = { x: e.clientX, y: e.clientY, moved: 0, pinch: ids.length === 2 ? dist2() : 0 }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* fine */ } });
    cv.addEventListener('pointermove', function (e) {
      if (!ptr[e.pointerId] || !drag) return;
      var ids = Object.keys(ptr), prev = ptr[e.pointerId]; ptr[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (ids.length === 2) { var d = dist2(), a = ptr[ids[0]], b = ptr[ids[1]]; if (drag.pinch && d) zoomAt((a.x + b.x) / 2, (a.y + b.y) / 2, drag.pinch / d); drag.pinch = d; drag.moved = 99; return; }
      var g0 = at(prev.x, prev.y), g1 = at(e.clientX, e.clientY); drag.moved += Math.abs(e.clientX - prev.x) + Math.abs(e.clientY - prev.y);
      if (g0 && g1 && drag.moved > 4) { O.view.tx += g0.x - g1.x; O.view.tz += g0.z - g1.z; clampView(); applyCam(); }
    });
    function up(e) {
      var was = drag, had = ptr[e.pointerId]; delete ptr[e.pointerId]; if (!Object.keys(ptr).length) drag = null;
      if (!had || !was || was.moved > 6 || e.type === 'pointercancel') return;
      var r = O.el.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height * 2 - 1)), O.camera);
      var hit = ray.intersectObjects(O.pick || [], false)[0];
      if (hit && hit.object.userData.pid && O.onPerson) O.onPerson(hit.object.userData.pid);
    }
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    /* v0.13.1: the name of the person under the mouse. Touch has no hover, so a phone never shows it. */
    cv.addEventListener('pointermove', function (e) { if (e.pointerType !== 'mouse' || e.buttons) { O.hov = null; tip(null); return; } O.hov = { x: e.clientX, y: e.clientY, fresh: true, at: 0 }; });
    cv.addEventListener('pointerleave', function () { O.hov = null; tip(null); });
  }
  function tip(text, x, y) {
    var el = document.getElementById('office12-tip');
    if (!text) { if (el) el.hidden = true; if (O.el) O.el.style.cursor = ''; return; }
    if (!el) { el = document.createElement('div'); el.id = 'office12-tip'; el.className = 'tip12'; el.setAttribute('role', 'tooltip'); document.body.appendChild(el); }
    el.textContent = text; el.hidden = false; el.style.left = Math.min(window.innerWidth - el.offsetWidth - 8, x + 14) + 'px'; el.style.top = (y + 16) + 'px'; O.el.style.cursor = 'pointer';
  }
  function hoverAt(now) {
    var h = O.hov, r = O.el.getBoundingClientRect(); h.fresh = false; h.at = now;
    ray.setFromCamera(new T.Vector2((h.x - r.left) / r.width * 2 - 1, -((h.y - r.top) / r.height * 2 - 1)), O.camera);
    var hit = ray.intersectObjects(O.pick || [], false)[0], pid = hit && hit.object.userData.pid;
    O.hovPid = pid || null; tip(pid && O.nameOf ? O.nameOf(pid) : null, h.x, h.y);
  }
  function dist2() { var ids = Object.keys(ptr); if (ids.length < 2) return 0; var a = ptr[ids[0]], b = ptr[ids[1]]; return Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)); }

  /* ---------- the canvas: made after sign-in, with the game; taken away on a phone while a page is open ---------- */
  function make() {
    if (O.ok || O.failed || window.PO_OFFICE_OFF) return false;
    try {
      geo();
      var host = document.getElementById('office12'); if (!host) { host = document.createElement('div'); host.id = 'office12'; host.setAttribute('aria-hidden', 'true'); document.body.insertBefore(host, document.body.firstChild); }
      var r = new T.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
      r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); r.setClearColor(0x000000, 0); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      host.appendChild(r.domElement); O.el = r.domElement; O.host = host; O.renderer = r; O.scene = new T.Scene(); O.camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 400);
      O.scene.add(new T.HemisphereLight(0xffffff, 0xC9D3D2, 1.55));
      var sun = new T.DirectionalLight(0xffffff, 1.9); sun.castShadow = true; sun.shadow.mapSize.set(phone() ? 1024 : 2048, phone() ? 1024 : 2048); sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; O.sun = sun; O.scene.add(sun); O.scene.add(sun.target);
      wire(r.domElement); O.ok = true; O.world = null; O.sig = '';
      /* the names are drawn with the game's display font: if it arrives after the first picture, they are drawn again */
      try { if (document.fonts && document.fonts.load) document.fonts.load('700 64px "Bai Jamjuree"').then(function (f) { if (!O.ok || !f || !f.length || !Object.keys(LBL).length) return; dropLabels(); O.sig = ''; if (O.last) O.sync(O.last); }).catch(function () { /* the names keep the font they have */ }); } catch (e2) { /* the names keep the font they have */ }
      return true;
    } catch (e) { O.failed = true; O.err = String(e && e.message || e); document.documentElement.classList.add('no-office12'); return false; }
  }
  function resize() { if (!O.ok) return; var w = O.host.clientWidth || window.innerWidth, h = O.host.clientHeight || window.innerHeight; O.renderer.setSize(w, h, false); O.el.style.width = '100%'; O.el.style.height = '100%'; if (O.view) { var atFit = Math.abs(O.view.upp - O.fitted) < 1e-9; if (atFit) O.fit(); else applyCam(); } }
  window.addEventListener('resize', resize);
  function sunFor() { var S = O.size, s = O.sun, m = Math.max(S.w, S.d) / 2 + 3; s.position.set(S.w / 2 - 9, 22, S.d / 2 + 7); s.target.position.set(S.w / 2, 0, S.d / 2); var c = s.shadow.camera; c.left = -m; c.right = m; c.top = m; c.bottom = -m; c.near = 1; c.far = 70; c.updateProjectionMatrix(); }
  O.sync = function (S) {
    if (!S || !S.order || !S.pos) return;
    if (!O.ok && !make()) return;
    O.last = S;
    if (O.seed !== S.seed) { O.seed = S.seed; rnd = mulberry(((S.seed | 0) ^ 0x0FF1CE) | 0); O.actors = []; }
    var sg = signature(S); if (sg === O.sig && O.world) return;
    var first = !O.world; O.sig = sg; build(S); sunFor(); resize(); if (first || !O.view) O.fit(); else applyCam();
  };
  O.remove = function () {   /* a phone with a page open: no canvas and no loop at all */
    cancelAnimationFrame(O.raf); O.raf = 0; if (!O.ok) return;
    try { O.renderer.dispose(); if (O.renderer.forceContextLoss) O.renderer.forceContextLoss(); } catch (e) { /* gone already */ }
    if (O.host && O.host.parentNode) O.host.parentNode.removeChild(O.host);
    dropLabels(); O.ok = false; O.el = null; O.host = null; O.renderer = null; O.scene = null; O.world = null; O.sig = ''; O.view = null; M = {};
  };
  var last = 0, slow = 0, seen = 0;
  function frame(now) {
    O.raf = requestAnimationFrame(frame);
    if (!O.ok || document.hidden) { last = now; return; }
    var gap = 1000 / O.cap, dt = now - last;
    if (O.cap < 60 && dt < gap - 2) return;
    last = now; if (dt > 250) dt = 250;
    if (!still()) { for (var sp = Math.max(1, Math.min(4, O.speed || 1)); sp > 0; sp--) stepLife(dt); place(); O.dirty = true; }
    if (O.hov && (O.hov.fresh || now - O.hov.at > 250)) hoverAt(now);
    if (!O.dirty) return;
    var t0 = performance.now(); O.renderer.render(O.scene, O.camera); O.dirty = false; O.frames++;
    /* a device that cannot hold 30 frames a second loses the soft shadows, by itself */
    if (O.shadows && !window.PO_OFFICE_KEEP_SHADOWS && O.cap >= 60) { seen++; if (performance.now() - t0 > 30 || dt > 40) slow++; if (seen >= 90) { if (slow > 60) { O.shadows = false; O.renderer.shadowMap.enabled = false; O.sun.castShadow = false; for (var k in M) M[k].needsUpdate = true; } seen = 0; slow = 0; } }
  }
  O.start = function () { if (!O.raf) { last = performance.now(); O.raf = requestAnimationFrame(frame); } };
  O.stop = function () { cancelAnimationFrame(O.raf); O.raf = 0; };
  O.info = function () { var P = O.plan || { desks: [], zones: [] }; return { ok: O.ok, failed: O.failed, canvas: !!document.querySelector('#office12 canvas'), running: !!O.raf, frames: O.frames, cap: O.cap, simMs: Math.round(O.simMs), shadows: O.shadows, desks: P.desks.length, vacant: P.desks.filter(function (d) { return !d.holder; }).length, zones: P.zones.length, floor: P.floor ? P.floor.c + 'x' + P.floor.r : '', grid: P.gw + 'x' + P.gd, mode: P.mode || 0, over: P.over || 0, fixtures: (P.fixtures || []).length, names: (P.labels || []).filter(function (l) { return l.on; }).map(function (l) { return l.dept; }), nameSize: (P.labels || []).filter(function (l) { return l.on; }).map(function (l) { return l.size; }), how: P.how || null, spareCols: P.spareCols || 0, tables: (P.tables || []).length, hover: O.hovPid || null, speed: O.speed || 1, people: O.actors.length, walking: O.actors.filter(function (a) { return a.st === 'walk'; }).length, three: T.REVISION }; };
})();
/* for the tests and the hand-over screenshots: where a person is on the screen */
(function () {
  'use strict';
  var O = window.PO_OFFICE, T = window.PO_THREE; if (!O || !T || O.failed) return;
  O.screenOf = function (pid) {
    var a = O.actors.filter(function (x) { return x.id === pid; })[0]; if (!a || !O.ok) return null;
    var v = new T.Vector3(a.g.position.x, a.g.position.y + 0.75, a.g.position.z).project(O.camera), r = O.el.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height, st: a.st };
  };
  O.nameAt = function (dept) {
    var L = ((O.plan && O.plan.labels) || []).filter(function (l) { return l.dept === dept; })[0]; if (!L || !O.ok || L.wx === undefined) return null;
    var v = new T.Vector3(L.wx, 0.03, L.wz).project(O.camera), r = O.el.getBoundingClientRect();
    return { x: r.left + (v.x + 1) / 2 * r.width, y: r.top + (1 - v.y) / 2 * r.height };
  };
})();
