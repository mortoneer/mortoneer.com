/* Identity-guard demo: two people in identical costumes cross, the tracker swaps their IDs. */
(function () {
  const el = S.$('#xCanvas');
  const C = S.canvas(el), ctx = C.ctx;
  const read = S.$('#xRead');
  const WW = 10, WH = 6.25, T = 10, HOLD = 2.2;
  let t = 0, playing = !S.reduce, guardOn = true;
  let fid, glow, pre, enc, fixedFlag, events, startPerson;

  function pos(k, tt) {
    const s = S.clamp(tt / T, 0, 1), w = .35 * Math.sin(s * Math.PI * 2);
    return k === 0 ? { x: 1.5 + 7 * s, y: 1.2 + 3.8 * s + w } : { x: 1.5 + 7 * s, y: 5.0 - 3.8 * s - w };
  }
  // after the crossing the tracker has swapped the two IDs
  function idOf(k, tt) { const sw = tt / T >= .5; return (k === 0) !== sw ? 3 : 7; }
  function personOfId(id, tt) { return idOf(0, tt) === id ? 0 : 1; }

  function reset() {
    t = 0; fid = 3; pre = null; enc = false; fixedFlag = false; startPerson = 0;
    events = ['Following #3 (left performer).'];
    const p = pos(0, 0); glow = { x: p.x, y: p.y };
  }
  reset();

  function dist(tt) { const a = pos(0, tt), b = pos(1, tt); return Math.hypot(a.x - b.x, a.y - b.y); }
  function vel(k, tt) { const a = pos(k, tt - .1), b = pos(k, tt); return { x: (b.x - a.x) / .1, y: (b.y - a.y) / .1 }; }

  function guardStep() {
    const d = dist(t);
    if (!enc) {
      if (d >= 1.3) { const k = personOfId(fid, t); pre = { t: t, p: pos(k, t), v: vel(k, t) }; }
      else enc = true;
    } else if (d > 1.7 && !fixedFlag && t / T > .5) {
      fixedFlag = true;
      if (!guardOn || !pre) return;
      const dt = t - pre.t, pred = { x: pre.p.x + pre.v.x * dt, y: pre.p.y + pre.v.y * dt };
      let best = fid, bd = 1e9;
      [3, 7].forEach(function (id) {
        const q = pos(personOfId(id, t), t), dd = Math.hypot(q.x - pred.x, q.y - pred.y);
        if (dd < bd) { bd = dd; best = id; }
      });
      if (best !== fid) { events.push('swap fixed: was #' + fid + ', now #' + best); fid = best; }
      else events.push('Guard checked: #' + fid + ' still fits.');
    }
  }

  S.$('#xGuard').addEventListener('change', function (e) { guardOn = e.target.checked; reset(); });
  const pb = S.$('#xPlay');
  function lab() { pb.textContent = playing ? 'Pause' : 'Play'; }
  pb.addEventListener('click', function () { playing = !playing; lab(); });
  lab();
  S.$('#xRestart').addEventListener('click', function () { reset(); playing = true; lab(); });

  function toPx(p) { return { x: p.x / WW * C.w, y: p.y / WH * C.h }; }
  S.pointer(C, {
    down: function (pt) {
      let best = -1, bd = 1e9;
      [0, 1].forEach(function (k) { const q = toPx(pos(k, t)); const d = Math.hypot(q.x - pt.x, q.y - pt.y); if (d < bd) { bd = d; best = k; } });
      if (bd < 50) { fid = idOf(best, t); startPerson = best; fixedFlag = true; events.push('You tapped #' + fid + '. Following ' + (best === 0 ? 'the left-start' : 'the right-start') + ' performer.'); }
    }
  });

  function drawStage() {
    ctx.fillStyle = '#080a10'; ctx.fillRect(0, 0, C.w, C.h);
    const g = ctx.createLinearGradient(0, 0, 0, C.h); g.addColorStop(0, '#141826'); g.addColorStop(1, '#0d1019');
    ctx.fillStyle = g; ctx.fillRect(8, 8, C.w - 16, C.h - 16);
    ctx.strokeStyle = 'rgba(56,214,255,.14)'; ctx.lineWidth = 1;
    for (let x = 1; x < WW; x++) { const px = x / WW * C.w; ctx.beginPath(); ctx.moveTo(px, 8); ctx.lineTo(px, C.h - 8); ctx.stroke(); }
    for (let y = 1; y < WH; y++) { const py = y / WH * C.h; ctx.beginPath(); ctx.moveTo(8, py); ctx.lineTo(C.w - 8, py); ctx.stroke(); }
    ctx.strokeStyle = '#2b3350'; ctx.strokeRect(8, 8, C.w - 16, C.h - 16);
    ctx.fillStyle = '#5d6685'; ctx.font = '11px ui-sans-serif, system-ui'; ctx.fillText('Stage, seen from above. Grid: 1 m', 16, C.h - 16);
  }

  S.animate(el, function (dt) {
    if (playing) {
      const was = t;
      t = Math.min(T + HOLD, t + dt);
      if (was < T * .5 && t >= T * .5) events.push('Tracker swapped the IDs: #3 and #7 trade people.');
      if (t < T + .01) guardStep();
      if (t >= T + HOLD) reset();
    }
    const tt = Math.min(t, T);
    drawStage();
    // trails
    [0, 1].forEach(function (k) {
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; ctx.beginPath();
      for (let u = 0; u <= tt; u += .2) { const p = toPx(pos(k, u)); if (u === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y); }
      ctx.stroke();
    });
    // guard prediction
    if (guardOn && pre && enc && tt / T < .9 && !events.some(function (e) { return e.indexOf('You tapped') === 0; })) {
      const a = toPx(pre.p), dt2 = tt - pre.t;
      const b = toPx({ x: pre.p.x + pre.v.x * dt2, y: pre.p.y + pre.v.y * dt2 });
      ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,181,71,.8)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,181,71,.9)'; ctx.font = '11px ui-sans-serif, system-ui';
      ctx.textAlign = 'right'; ctx.fillText('where the followed person should be', b.x - 8, b.y - 10); ctx.textAlign = 'left';
    }
    // light
    const fp = toPx(pos(personOfId(fid, tt), tt));
    const k = 1 - Math.exp(-dt * 6);
    glow.x += (fp.x - glow.x) * k; glow.y += (fp.y - glow.y) * k;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const rg = ctx.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, 70);
    rg.addColorStop(0, 'rgba(255,181,71,.65)'); rg.addColorStop(1, 'rgba(255,181,71,0)');
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(glow.x, glow.y, 70, 0, 7); ctx.fill(); ctx.restore();
    // people and boxes
    [0, 1].forEach(function (k2) {
      const p = toPx(pos(k2, tt)), id = idOf(k2, tt), followed = id === fid;
      ctx.fillStyle = '#e9ecf5'; ctx.beginPath(); ctx.arc(p.x, p.y, 13, 0, 7); ctx.fill();
      ctx.strokeStyle = followed ? '#ffb547' : 'rgba(150,220,150,.75)'; ctx.lineWidth = followed ? 2.5 : 1.2;
      ctx.strokeRect(p.x - 20, p.y - 20, 40, 40);
      ctx.font = '600 12px ui-monospace, Menlo, monospace';
      const label = '#' + id + (followed ? ' L1' : '');
      const tw = ctx.measureText(label).width + 8;
      ctx.fillStyle = followed ? '#ffb547' : 'rgba(40,70,40,.95)'; ctx.fillRect(p.x - 20, p.y - 38, tw, 17);
      ctx.fillStyle = followed ? '#1a1200' : '#bfe8bf'; ctx.fillText(label, p.x - 16, p.y - 25);
    });
    // readout
    const right = personOfId(fid, tt) === startPerson;
    const state = right ? 'Light is on the right person.' : 'Light is on the WRONG person.';
    read.textContent = state + '\n' + events.slice(-4).join('\n');
    read.style.color = right ? '#9bf0b4' : '#ff9a9d';
  });
})();
