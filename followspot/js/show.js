/* Show-control demos: zones with outside behavior and fixed-light triggers, and cues with GO / BACK. */
(function () {
  /* ---------- zones ---------- */
  (function () {
    const el = S.$('#zCanvas'), C = S.canvas(el), ctx = C.ctx, read = S.$('#zRead');
    const WW = 10, WH = 6.25;
    const A = { x0: .6, x1: 4.5, y0: 1, y1: 5.5 }, B = { x0: 5.5, x1: 9.4, y0: 1, y1: 5.5 };
    const STATIC = { x: 2.5, y: 5.0 };
    const P = [{ x: 2.4, y: 3.2, name: 'Performer 1' }, { x: 7.6, y: 4.2, name: 'Performer 2' }];
    const ML = { x: 2.55, y: .3 }, FL = { x: 7.45, y: .3 };
    let outside = 'fade', trigger = 'detect', drag = -1;
    const m = { level: 1, aim: { x: P[0].x, y: P[0].y }, last: { x: P[0].x, y: P[0].y }, inA: true };
    let fl = 0;
    S.seg(S.$('#zOutside'), function (v) { outside = v; });
    S.seg(S.$('#zTrigger'), function (v) { trigger = v; });

    const inside = function (r, p) { return p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1; };
    const px = function (x, y) { return [x / WW * C.w, y / WH * C.h]; };
    S.pointer(C, {
      down: function (pt) {
        let b = -1, bd = 40;
        P.forEach(function (p, i) { const q = px(p.x, p.y), d = Math.hypot(q[0] - pt.x, q[1] - pt.y); if (d < bd) { bd = d; b = i; } });
        drag = b;
      },
      move: function (pt) { if (drag >= 0) { P[drag].x = S.clamp(pt.x / C.w * WW, .2, WW - .2); P[drag].y = S.clamp(pt.y / C.h * WH, .2, WH - .2); } },
      up: function () { drag = -1; }
    });

    function rect(r, col, a) {
      const p = px(r.x0, r.y0), q = px(r.x1, r.y1);
      ctx.fillStyle = col.replace('A', a); ctx.fillRect(p[0], p[1], q[0] - p[0], q[1] - p[1]);
    }
    function beam(from, to, level, col) {
      if (level < .02) return;
      const a = px(from.x, from.y), b = px(to.x, to.y);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const g = ctx.createLinearGradient(a[0], a[1], b[0], b[1]);
      g.addColorStop(0, 'rgba(' + col + ',' + (.5 * level) + ')'); g.addColorStop(1, 'rgba(' + col + ',' + (.18 * level) + ')');
      ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(a[0] - 4, a[1]); ctx.lineTo(a[0] + 4, a[1]); ctx.lineTo(b[0] + 38, b[1]); ctx.lineTo(b[0] - 38, b[1]); ctx.fill();
      const r = ctx.createRadialGradient(b[0], b[1], 0, b[0], b[1], 52); r.addColorStop(0, 'rgba(' + col + ',' + (.8 * level) + ')'); r.addColorStop(1, 'rgba(' + col + ',0)');
      ctx.fillStyle = r; ctx.beginPath(); ctx.arc(b[0], b[1], 52, 0, 7); ctx.fill(); ctx.restore();
    }

    S.animate(el, function (dt) {
      const p1 = P[0], now = inside(A, p1);
      // moving light logic
      let why;
      if (now) {
        m.last = { x: p1.x, y: p1.y };
        m.aim.x += (p1.x - m.aim.x) * (1 - Math.exp(-dt * 8)); m.aim.y += (p1.y - m.aim.y) * (1 - Math.exp(-dt * 8));
        m.level = 1; why = 'Performer 1 is in Zone A: the light follows them.';
      } else if (outside === 'dark') { m.level = 0; why = 'Performer 1 left Zone A: Dark. The light goes off at once.'; }
      else if (outside === 'fade') { m.level = Math.max(0, m.level - dt / 2); why = 'Performer 1 left Zone A: Fade. The light fades out over 2 s (' + Math.round(m.level * 100) + '%).'; }
      else if (outside === 'hold') { m.level = 1; m.aim.x += (m.last.x - m.aim.x) * (1 - Math.exp(-dt * 8)); m.aim.y += (m.last.y - m.aim.y) * (1 - Math.exp(-dt * 8)); why = 'Performer 1 left Zone A: Hold. The light stays lit on the last spot it had them.'; }
      else { m.level = 1; m.aim.x += (STATIC.x - m.aim.x) * (1 - Math.exp(-dt * 4)); m.aim.y += (STATIC.y - m.aim.y) * (1 - Math.exp(-dt * 4)); why = 'Performer 1 left Zone A: Static. The light goes to its recorded position.'; }

      // fixed light logic
      let on = false, fwhy;
      const inB = P.map(function (p) { return inside(B, p); });
      if (trigger === 'off') { on = false; fwhy = 'Never: always off in this scene.'; }
      else if (trigger === 'always') { on = true; fwhy = 'Always on for the whole scene.'; }
      else if (trigger === 'detect') { on = inB[0] || inB[1]; fwhy = on ? 'ON: the camera sees someone in Zone B. They need not be followed.' : 'OFF: nobody is in Zone B.'; }
      else if (trigger === 'zone') { on = inB[0]; fwhy = on ? 'ON: a followed person (Performer 1) is in Zone B.' : 'OFF: no followed person is in Zone B. Performer 2 is not followed, so they do not count.'; }
      else { on = !now; fwhy = on ? 'ON: Performer 1 is followed but no moving light has them (outside Zone A).' : 'OFF: a moving light has Performer 1.'; }
      fl += ((on ? 1 : 0) - fl) * (1 - Math.exp(-dt * 8));

      // draw
      ctx.fillStyle = '#080a10'; ctx.fillRect(0, 0, C.w, C.h);
      ctx.fillStyle = '#10131d'; ctx.fillRect(8, 8, C.w - 16, C.h - 16);
      rect(A, 'rgba(255,181,71,A)', .09); rect(B, 'rgba(56,214,255,A)', .08 + .22 * fl);
      ctx.lineWidth = 1.5; ctx.setLineDash([6, 5]);
      [[A, '#ffb547', 'Zone A'], [B, '#38d6ff', 'Zone B']].forEach(function (z) {
        const a = px(z[0].x0, z[0].y0), b = px(z[0].x1, z[0].y1);
        ctx.strokeStyle = z[1]; ctx.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
        ctx.fillStyle = z[1]; ctx.font = '700 12px ui-sans-serif, system-ui'; ctx.fillText(z[2], a[0] + 8, a[1] + 18);
      });
      ctx.setLineDash([]);
      if (outside === 'static') { const s = px(STATIC.x, STATIC.y); ctx.strokeStyle = '#ffb547'; ctx.lineWidth = 1.5; ctx.strokeRect(s[0] - 7, s[1] - 7, 14, 14); ctx.fillStyle = '#ffb547'; ctx.font = '11px ui-sans-serif, system-ui'; ctx.fillText('static position', s[0] + 12, s[1] + 4); }
      beam(ML, m.aim, m.level, '255,181,71');
      // light bodies
      const l1 = px(ML.x, ML.y), l2 = px(FL.x, FL.y);
      ctx.fillStyle = '#2a3046'; ctx.beginPath(); ctx.arc(l1[0], l1[1], 9, 0, 7); ctx.fill(); ctx.beginPath(); ctx.rect(l2[0] - 9, l2[1] - 9, 18, 18); ctx.fill();
      ctx.fillStyle = '#ffb547'; ctx.beginPath(); ctx.arc(l1[0], l1[1], 4, 0, 7); ctx.fill();
      ctx.fillStyle = fl > .5 ? '#38d6ff' : '#4a5270'; ctx.fillRect(l2[0] - 4, l2[1] - 4, 8, 8);
      ctx.fillStyle = '#9aa2bb'; ctx.font = '11px ui-sans-serif, system-ui'; ctx.fillText('moving light', l1[0] + 14, l1[1] + 4); ctx.fillText('fixed light', l2[0] + 14, l2[1] + 4);
      // people
      P.forEach(function (p, i) {
        const q = px(p.x, p.y);
        ctx.fillStyle = i === 0 ? '#ffe3b0' : '#e9ecf5'; ctx.beginPath(); ctx.arc(q[0], q[1], 13, 0, 7); ctx.fill();
        ctx.strokeStyle = i === 0 ? '#ffb547' : 'rgba(150,220,150,.7)'; ctx.lineWidth = i === 0 ? 2.5 : 1.2; ctx.strokeRect(q[0] - 20, q[1] - 20, 40, 40);
        ctx.fillStyle = '#cfd4e6'; ctx.font = '600 11px ui-sans-serif, system-ui'; ctx.fillText(p.name + (i === 0 ? ' (followed)' : ''), q[0] - 20, q[1] + 36);
      });
      ctx.fillStyle = '#5d6685'; ctx.font = '11px ui-sans-serif, system-ui'; ctx.fillText('Drag a performer', 16, C.h - 16);
      read.textContent = 'Moving light: ' + why + '\n\nFixed light: ' + fwhy;
    });
  })();

  /* ---------- cues ---------- */
  (function () {
    const el = S.$('#cCanvas'), C = S.canvas(el), ctx = C.ctx;
    const list = S.$('#cList'), next = S.$('#cNext');
    const CUES = [
      { name: 'Preshow', when: 'House doors close', col: [60, 90, 255], lvl: .35, m: ['dark', 'dark'] },
      { name: 'Opening', when: 'Singer steps on the X', col: [255, 170, 80], lvl: .6, m: ['follow', 'dark'] },
      { name: 'Duet', when: 'Second performer enters', col: [255, 120, 160], lvl: .45, m: ['follow', 'follow'] },
      { name: 'Blackout', when: 'Last note ends', col: [0, 0, 0], lvl: 0, m: ['dark', 'dark'] },
      { name: 'Finale', when: 'Bows start', col: [160, 80, 255], lvl: .85, m: ['hold', 'hold'] }
    ];
    let cur = -1;
    const st = { col: [0, 0, 0], lvl: 0, m: [0, 0] };

    function render() {
      list.innerHTML = CUES.map(function (c, i) {
        const live = i === cur, nxt = i === cur + 1;
        return '<li><button data-i="' + i + '" style="all:unset;cursor:pointer;display:grid;grid-template-columns:28px 1fr auto;gap:8px;width:100%;padding:8px 6px;border-bottom:1px solid #1c2133;align-items:baseline;' +
          (live ? 'background:#12351f;border-radius:6px;' : '') + '"><b style="color:' + (live ? '#5ee08a' : '#9aa2bb') + '">' + (i + 1) + '</b><span><b>' + c.name + '</b><br><small style="color:#9aa2bb">Go when: ' + c.when + '</small></span>' +
          (live || nxt ? '<span class="tag ' + (live ? 'ok' : '') + '">' + (live ? 'LIVE' : 'NEXT') + '</span>' : '<span></span>') + '</button></li>';
      }).join('');
      S.$$('button', list).forEach(function (b) { b.addEventListener('click', function () { cur = +b.dataset.i; render(); }); });
      const n = CUES[cur + 1];
      next.innerHTML = n ? '<span style="color:var(--mute);font-size:.8rem;font-weight:600;letter-spacing:.08em">GO WHEN</span><br>' + n.when + '<br><span style="font-size:.9rem;font-weight:500;color:var(--mute)">Cue ' + (cur + 2) + ': ' + n.name + '</span>' : 'End of the running order.';
      S.$('#cGo').disabled = !n; S.$('#cBack').disabled = cur < 0;
    }
    S.$('#cGo').addEventListener('click', function () { if (cur < CUES.length - 1) { cur++; render(); } });
    S.$('#cBack').addEventListener('click', function () { if (cur >= 0) { cur--; render(); } });
    render();

    const ppl = [{ x: .36, ph: 0 }, { x: .66, ph: 2 }];
    function figure(x, y, s, lit) {
      const v = Math.round(40 + 190 * lit);
      ctx.fillStyle = 'rgb(' + v + ',' + v + ',' + Math.round(v * .95) + ')'; ctx.strokeStyle = ctx.fillStyle; ctx.lineCap = 'round';
      ctx.lineWidth = 9 * s; ctx.beginPath(); ctx.moveTo(x - 5 * s, y - 60 * s); ctx.lineTo(x - 6 * s, y); ctx.moveTo(x + 5 * s, y - 60 * s); ctx.lineTo(x + 6 * s, y); ctx.stroke();
      S.rr(ctx, x - 15 * s, y - 112 * s, 30 * s, 56 * s, 12 * s); ctx.fill();
      ctx.beginPath(); ctx.arc(x, y - 128 * s, 13 * s, 0, 7); ctx.fill();
    }

    S.animate(el, function (dt, t) {
      const c = CUES[cur];
      const tgt = c ? c : { col: [0, 0, 0], lvl: 0, m: ['dark', 'dark'] };
      const k = 1 - Math.exp(-dt * 2.6);
      st.col = st.col.map(function (v, i) { return v + (tgt.col[i] - v) * k; });
      st.lvl += (tgt.lvl - st.lvl) * k;
      st.m = st.m.map(function (v, i) { return v + ((tgt.m[i] === 'dark' ? 0 : 1) - v) * k; });
      const w = C.w, h = C.h, floorY = h * .78;
      ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, w, h);
      const wash = 'rgba(' + st.col.map(Math.round).join(',') + ',';
      const g = ctx.createLinearGradient(0, 0, 0, floorY);
      g.addColorStop(0, wash + (.1 * st.lvl) + ')'); g.addColorStop(1, wash + (.65 * st.lvl) + ')');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, floorY);
      ctx.fillStyle = '#0d0f17'; ctx.fillRect(0, floorY, w, h - floorY);
      const fg = ctx.createLinearGradient(0, floorY, 0, h); fg.addColorStop(0, wash + (.45 * st.lvl) + ')'); fg.addColorStop(1, wash + '0)');
      ctx.fillStyle = fg; ctx.fillRect(0, floorY, w, h - floorY);
      ctx.fillStyle = '#1a1d29'; ctx.fillRect(w * .15, 6, w * .7, 6);
      // people drift
      ppl.forEach(function (p, i) { p.ph += dt * .5; p.cx = w * (p.x + .08 * Math.sin(p.ph + i)); });
      // movers
      const cols = ['255,181,71', '56,214,255'];
      [0, 1].forEach(function (i) {
        const lx = w * (i ? .72 : .28), ly = 14;
        const mode = tgt.m[i], lvl = st.m[i];
        let tx, ty = floorY + 18;
        if (mode === 'hold') tx = w * (i ? .56 : .44); else tx = ppl[i].cx;
        if (lvl < .02) return;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const gr = ctx.createLinearGradient(lx, ly, tx, ty); gr.addColorStop(0, 'rgba(' + cols[i] + ',' + (.5 * lvl) + ')'); gr.addColorStop(1, 'rgba(' + cols[i] + ',' + (.14 * lvl) + ')');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(lx - 5, ly); ctx.lineTo(lx + 5, ly); ctx.lineTo(tx + 52, ty); ctx.lineTo(tx - 52, ty); ctx.fill();
        const pg = ctx.createRadialGradient(tx, ty, 0, tx, ty, 60); pg.addColorStop(0, 'rgba(' + cols[i] + ',' + (.6 * lvl) + ')'); pg.addColorStop(1, 'rgba(' + cols[i] + ',0)');
        ctx.fillStyle = pg; ctx.beginPath(); ctx.ellipse(tx, ty, 60, 16, 0, 0, 7); ctx.fill(); ctx.restore();
      });
      ppl.forEach(function (p, i) {
        const near = [0, 1].reduce(function (a, j) {
          const tx = tgt.m[j] === 'hold' ? w * (j ? .56 : .44) : ppl[j].cx;
          return a + st.m[j] * Math.max(0, 1 - Math.abs(tx - p.cx) / 70);
        }, 0);
        figure(p.cx, floorY + 30, Math.min(1.1, h / 250), Math.min(1, st.lvl * .5 + near));
      });
      ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.font = '700 13px ui-sans-serif, system-ui';
      ctx.fillText(c ? 'Cue ' + (cur + 1) + ': ' + c.name : 'No cue live: lights dark', 14, h - 14);
      ctx.font = '12px ui-sans-serif, system-ui'; ctx.fillStyle = 'rgba(255,255,255,.55)';
      if (c) ctx.fillText('Movers: ' + c.m.map(function (m) { return m === 'follow' ? 'follow' : m === 'hold' ? 'hold center' : 'dark'; }).join(' / '), 14, h - 32);
    });
  })();
})();
