/* Hero: a stage seen from the audience. Tap a performer to send the ticked lights to them. */
(function () {
  const el = S.$('#heroCanvas');
  const C = S.canvas(el);
  const ctx = C.ctx;
  const msg = S.$('#heroMsg');
  const COLORS = ['#ffb547', '#38d6ff'];
  let overlay = true, moving = !S.reduce;

  // people live on the floor at (u across -1..1, d depth 0 back .. 1 front)
  const people = [0, 1, 2, 3].map(function (i) {
    return { id: i + 3, u: S.rand(-.8, .8), d: S.rand(.15, .9), tu: 0, td: 0, ph: Math.random() * 6, speed: S.rand(.07, .12), wait: 0, vx: 0, h: 0 };
  });
  people.forEach(newGoal);
  function newGoal(p) { p.tu = S.rand(-.85, .85); p.td = S.rand(.1, .95); p.wait = S.rand(0, 2.5); }

  const lights = [
    { name: 'Light 1', x: .3, sel: true, tu: people[0].u, td: people[0].d, who: 0, finger: null, col: COLORS[0] },
    { name: 'Light 2', x: .7, sel: true, tu: people[2].u, td: people[2].d, who: 2, finger: null, col: COLORS[1] }
  ];
  lights[0].cu = lights[0].tu; lights[0].cd = lights[0].td; lights[1].cu = lights[1].tu; lights[1].cd = lights[1].td;

  // geometry: perspective floor
  function g() {
    const w = C.w, h = C.h;
    return { w: w, h: h, backY: h * .5, frontY: h * .96, backW: w * .52, frontW: w * .98, barY: h * .07 };
  }
  function toScreen(u, d) {
    const G = g();
    const y = S.lerp(G.backY, G.frontY, d);
    const hw = S.lerp(G.backW, G.frontW, d) / 2;
    return { x: G.w / 2 + u * hw, y: y, s: S.lerp(.5, 1, d) * G.h / 330 };
  }
  function fromScreen(x, y) {
    const G = g();
    const d = S.clamp((y - G.backY) / (G.frontY - G.backY), 0, 1);
    const hw = S.lerp(G.backW, G.frontW, d) / 2;
    return { u: S.clamp((x - G.w / 2) / hw, -1, 1), d: d };
  }
  function box(p) {
    const s = toScreen(p.u, p.d);
    const H = 150 * s.s, W = 46 * s.s;
    return { x: s.x - W / 2, y: s.y - H, w: W, h: H, s: s };
  }

  function sendTo(idx) {
    const sel = lights.filter(function (l) { return l.sel; });
    (sel.length ? sel : lights).forEach(function (l) { l.who = idx; l.finger = null; });
    refreshMsg();
  }
  function refreshMsg() {
    const sel = lights.filter(function (l) { return l.sel; });
    msg.innerHTML = 'Next tap sends: <b>' + (sel.length ? sel.map(function (l) { return l.name; }).join(' and ') : 'both lights') + '</b>';
  }
  refreshMsg();
  [['#hl1', 0], ['#hl2', 1]].forEach(function (a) {
    const b = S.$(a[0]);
    b.addEventListener('click', function () {
      lights[a[1]].sel = !lights[a[1]].sel;
      b.classList.toggle('on', lights[a[1]].sel);
      b.setAttribute('aria-pressed', lights[a[1]].sel);
      refreshMsg();
    });
  });
  S.$('#heroOverlay').addEventListener('change', function (e) { overlay = e.target.checked; });
  const mb = S.$('#heroMotion');
  function motionLabel() { mb.textContent = moving ? 'Pause people' : 'Let people walk'; }
  mb.addEventListener('click', function () { moving = !moving; motionLabel(); });
  motionLabel();

  // pointer: tap = follow, drag = point at finger, release = snap to nearest
  let down = null;
  function hit(pt) {
    let best = -1, bz = -1;
    people.forEach(function (p, i) { const b = box(p); if (pt.x > b.x - 8 && pt.x < b.x + b.w + 8 && pt.y > b.y - 6 && pt.y < b.y + b.h + 6 && p.d > bz) { best = i; bz = p.d; } });
    return best;
  }
  function nearest(pt) {
    let best = 0, bd = 1e9;
    people.forEach(function (p, i) { const b = box(p); const d = Math.hypot(pt.x - (b.x + b.w / 2), pt.y - (b.y + b.h / 2)); if (d < bd) { bd = d; best = i; } });
    return best;
  }
  S.pointer(C, {
    down: function (pt) { down = { pt: pt, dragging: false }; },
    move: function (pt) {
      if (!down) return;
      if (!down.dragging && Math.hypot(pt.x - down.pt.x, pt.y - down.pt.y) > 8) down.dragging = true;
      if (down.dragging) {
        const f = fromScreen(pt.x, pt.y);
        const sel = lights.filter(function (l) { return l.sel; });
        (sel.length ? sel : lights).forEach(function (l) { l.finger = f; });
      }
    },
    up: function (pt) {
      if (!down) return;
      if (down.dragging) { sendTo(nearest(pt)); }
      else { const i = hit(pt); sendTo(i >= 0 ? i : nearest(pt)); }
      down = null;
    }
  });

  function stepPeople(dt) {
    people.forEach(function (p) {
      if (!moving) { p.vx = 0; return; }
      if (p.wait > 0) { p.wait -= dt; p.vx = 0; return; }
      const du = p.tu - p.u, dd = p.td - p.d, dist = Math.hypot(du * .8, dd * .5) + 1e-6;
      if (dist < .03) { newGoal(p); return; }
      const k = p.speed * dt / dist;
      p.u += du * k; p.d += dd * k; p.vx = du; p.ph += dt * 7;
    });
  }

  function drawBackdrop(G) {
    const w = G.w, h = G.h;
    ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, w, h);
    // back wall
    const gr = ctx.createLinearGradient(0, 0, 0, G.backY);
    gr.addColorStop(0, '#07080d'); gr.addColorStop(1, '#10121c');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, w, G.backY);
    // curtains
    ctx.fillStyle = '#0c0a12';
    ctx.fillRect(0, 0, w * .09, G.backY); ctx.fillRect(w * .91, 0, w * .09, G.backY);
    // floor
    const fl = ctx.createLinearGradient(0, G.backY, 0, G.frontY);
    fl.addColorStop(0, '#12141d'); fl.addColorStop(1, '#0b0c12');
    ctx.fillStyle = fl;
    ctx.beginPath();
    ctx.moveTo((w - G.backW) / 2, G.backY); ctx.lineTo((w + G.backW) / 2, G.backY);
    ctx.lineTo((w + G.frontW) / 2, G.frontY); ctx.lineTo((w - G.frontW) / 2, G.frontY);
    ctx.closePath(); ctx.fill();
    // floor lines
    ctx.strokeStyle = 'rgba(255,255,255,.05)'; ctx.lineWidth = 1;
    for (let i = 0; i <= 6; i++) {
      const a = toScreen(-1, i / 6), b = toScreen(1, i / 6);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (let i = 0; i <= 8; i++) {
      const a = toScreen(-1 + i / 4, 0), b = toScreen(-1 + i / 4, 1);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    // truss bar
    ctx.fillStyle = '#1a1d29'; ctx.fillRect(w * .12, G.barY - 4, w * .76, 8);
  }

  function lightPos(l, G) { return { x: G.w * l.x, y: G.barY + 6 }; }

  function drawBeams(G, t) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    lights.forEach(function (l) {
      const tgt = toScreen(l.cu, l.cd);
      const lp = lightPos(l, G);
      const rx = 70 * tgt.s, ry = rx * .26;
      const hx = tgt.x, hy = tgt.y;
      // cone to a pool on the floor under the target
      const gr = ctx.createLinearGradient(lp.x, lp.y, hx, hy);
      gr.addColorStop(0, hexA(l.col, .55)); gr.addColorStop(1, hexA(l.col, .13));
      ctx.fillStyle = gr;
      ctx.beginPath();
      ctx.moveTo(lp.x - 5, lp.y); ctx.lineTo(lp.x + 5, lp.y);
      ctx.lineTo(hx + rx, hy); ctx.ellipse(hx, hy, rx, ry, 0, 0, Math.PI, false);
      ctx.closePath(); ctx.fill();
      const pg = ctx.createRadialGradient(hx, hy, 0, hx, hy, rx);
      pg.addColorStop(0, hexA(l.col, .7)); pg.addColorStop(1, hexA(l.col, 0));
      ctx.fillStyle = pg;
      ctx.beginPath(); ctx.ellipse(hx, hy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
    // fixtures
    lights.forEach(function (l) {
      const lp = lightPos(l, G);
      ctx.fillStyle = '#2a2f42'; ctx.beginPath(); ctx.arc(lp.x, lp.y + 6, 9, 0, 7); ctx.fill();
      ctx.fillStyle = l.col; ctx.shadowColor = l.col; ctx.shadowBlur = 14;
      ctx.beginPath(); ctx.arc(lp.x, lp.y + 8, 4, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
    });
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }

  function litBy(p) {
    let v = 0, col = [0, 0, 0];
    lights.forEach(function (l) {
      const dd = Math.hypot((p.u - l.cu) * .9, (p.d - l.cd) * .55);
      const k = Math.max(0, 1 - dd / .22);
      const n = parseInt(l.col.slice(1), 16);
      col[0] += k * (n >> 16); col[1] += k * ((n >> 8) & 255); col[2] += k * (n & 255);
      v += k;
    });
    return { v: Math.min(1, v), col: col };
  }

  function drawPerson(p) {
    const b = box(p), s = b.s.s;
    const lit = litBy(p);
    const base = 38, k = Math.min(1, lit.v);
    const rgb = [0, 1, 2].map(function (i) { return Math.round(base + (Math.min(255, lit.col[i] / Math.max(.001, lit.v)) * .85 - base) * k); });
    const fill = 'rgb(' + rgb.join(',') + ')';
    const cx = b.x + b.w / 2, top = b.y, H = b.h;
    const swing = Math.sin(p.ph) * (p.vx ? 1 : 0) * 8 * s;
    ctx.fillStyle = fill; ctx.strokeStyle = fill; ctx.lineCap = 'round';
    // legs
    ctx.lineWidth = 9 * s;
    ctx.beginPath(); ctx.moveTo(cx - 5 * s, top + H * .56); ctx.lineTo(cx - 6 * s + swing, top + H); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 5 * s, top + H * .56); ctx.lineTo(cx + 6 * s - swing, top + H); ctx.stroke();
    // body
    S.rr(ctx, cx - 15 * s, top + H * .2, 30 * s, H * .4, 12 * s); ctx.fill();
    // arms
    ctx.lineWidth = 7 * s;
    ctx.beginPath(); ctx.moveTo(cx - 14 * s, top + H * .26); ctx.lineTo(cx - 19 * s - swing * .6, top + H * .52); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 14 * s, top + H * .26); ctx.lineTo(cx + 19 * s + swing * .6, top + H * .52); ctx.stroke();
    // head
    ctx.beginPath(); ctx.arc(cx, top + H * .1, 13 * s, 0, 7); ctx.fill();
  }

  function drawOverlay() {
    ctx.font = '600 12px ui-monospace, Menlo, monospace';
    people.forEach(function (p, i) {
      const b = box(p);
      const who = lights.filter(function (l) { return l.who === i && !l.finger; });
      const col = who.length ? who[0].col : 'rgba(150,220,150,.7)';
      ctx.strokeStyle = col; ctx.lineWidth = who.length ? 2 : 1;
      ctx.strokeRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
      const label = '#' + p.id + (who.length ? '  ' + who.map(function (l) { return 'L' + l.name.slice(-1); }).join('+') : '');
      const tw = ctx.measureText(label).width + 8;
      ctx.fillStyle = who.length ? col : 'rgba(40,70,40,.9)';
      ctx.fillRect(b.x - 4, b.y - 22, tw, 18);
      ctx.fillStyle = who.length ? '#111' : '#bfe8bf';
      ctx.fillText(label, b.x, b.y - 9);
    });
  }

  S.animate(el, function (dt, t) {
    const G = g();
    stepPeople(dt);
    lights.forEach(function (l) {
      const tu = l.finger ? l.finger.u : people[l.who].u;
      const td = l.finger ? l.finger.d : people[l.who].d;
      const k = 1 - Math.exp(-dt * 5);   // smoothing
      l.cu += (tu - l.cu) * k; l.cd += (td - l.cd) * k;
    });
    drawBackdrop(G);
    drawBeams(G, t);
    people.slice().sort(function (a, b) { return a.d - b.d; }).forEach(drawPerson);
    if (overlay) drawOverlay();
    // finger marker
    lights.forEach(function (l) {
      if (!l.finger) return;
      const s = toScreen(l.finger.u, l.finger.d);
      ctx.strokeStyle = l.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(s.x, s.y, 12, 0, 7); ctx.stroke();
    });
  });
})();
