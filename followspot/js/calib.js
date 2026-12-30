/* Calibration demos: (1) four floor marks -> homography grid, (2) simulated automatic light calibration. */
(function () {
  /* ---------- 1. camera marks ---------- */
  (function () {
    const el = S.$('#mCanvas'), C = S.canvas(el), ctx = C.ctx, read = S.$('#mRead');
    const STAGE = [[0, 0], [8, 0], [8, 5], [0, 5]];            // meters: x across, y deep
    const TRUE = [[.10, .87], [.90, .87], [.70, .30], [.30, .30]]; // where those marks really are in the picture (fractions)
    const NAMES = ['front left', 'front right', 'back right', 'back left'];
    let clicks, H, Hinv, hover = null, shaky = false, msg = '';

    function px(f) { return [f[0] * C.w, f[1] * C.h]; }
    function truePx() { return TRUE.map(px); }
    function reset() { clicks = []; H = Hinv = null; msg = ''; }
    reset();
    S.$('#mReset').addEventListener('click', reset);
    S.$('#mShaky').addEventListener('change', function (e) { shaky = e.target.checked; reset(); });

    S.pointer(C, {
      down: function (pt) {
        if (clicks.length >= 4) return;
        const tgt = px(TRUE[clicks.length]);
        if (Math.hypot(pt.x - tgt[0], pt.y - tgt[1]) > 46) { msg = 'That is not mark ' + (clicks.length + 1) + '. Tap the pulsing ring.'; return; }
        msg = '';
        const j = shaky ? 15 : 0;
        clicks.push([pt.x + S.rand(-j, j), pt.y + S.rand(-j, j)]);
        if (clicks.length === 4) {
          H = S.homography(STAGE, clicks);
          Hinv = S.homography(clicks, STAGE);
        }
      },
      move: function (pt) { hover = pt; },
      leave: function () { hover = null; }
    });

    function groundTruth() { return { inv: S.homography(truePx(), STAGE), fwd: S.homography(STAGE, truePx()) }; }

    function drawScene() {
      const w = C.w, h = C.h, T = truePx();
      ctx.fillStyle = '#0a0c12'; ctx.fillRect(0, 0, w, h);
      const wall = ctx.createLinearGradient(0, 0, 0, T[2][1]); wall.addColorStop(0, '#171a26'); wall.addColorStop(1, '#232838');
      ctx.fillStyle = wall; ctx.fillRect(0, 0, w, T[2][1]);
      ctx.fillStyle = '#1b1f2e'; ctx.fillRect(w * .06, h * .06, w * .13, T[2][1] - h * .06 - 4);   // a flat
      ctx.fillRect(w * .81, h * .06, w * .13, T[2][1] - h * .06 - 4);
      const fl = ctx.createLinearGradient(0, T[2][1], 0, h); fl.addColorStop(0, '#2c2820'); fl.addColorStop(1, '#3a3428');
      ctx.fillStyle = fl; ctx.beginPath(); ctx.moveTo(0, T[3][1]); ctx.lineTo(T[3][0] - 18, T[3][1]); ctx.lineTo(T[0][0] - 60, h); ctx.lineTo(0, h); ctx.fill();
      ctx.beginPath(); ctx.moveTo(w, T[2][1]); ctx.lineTo(T[2][0] + 18, T[2][1]); ctx.lineTo(T[1][0] + 60, h); ctx.lineTo(w, h); ctx.fill();
      ctx.fillStyle = fl; ctx.beginPath();
      ctx.moveTo(T[3][0] - 18, T[3][1]); ctx.lineTo(T[2][0] + 18, T[2][1]); ctx.lineTo(T[1][0] + 60, h); ctx.lineTo(T[0][0] - 60, h); ctx.fill();
      // stage floor
      ctx.fillStyle = '#4a4232'; ctx.beginPath();
      ctx.moveTo(T[0][0], T[0][1]); ctx.lineTo(T[1][0], T[1][1]); ctx.lineTo(T[2][0], T[2][1]); ctx.lineTo(T[3][0], T[3][1]); ctx.fill();
      // tape X marks
      ctx.strokeStyle = '#f2e24a'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      T.forEach(function (p) {
        const r = 9;
        ctx.beginPath(); ctx.moveTo(p[0] - r, p[1] - r * .55); ctx.lineTo(p[0] + r, p[1] + r * .55); ctx.moveTo(p[0] - r, p[1] + r * .55); ctx.lineTo(p[0] + r, p[1] - r * .55); ctx.stroke();
      });
      // a performer standing at stage (4, 2.5)
      const g = groundTruth(), f = g.fwd(4, 2.5);
      ctx.fillStyle = '#c9ced9'; ctx.strokeStyle = '#c9ced9'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(f[0], f[1]); ctx.lineTo(f[0], f[1] - 38); ctx.stroke();
      ctx.beginPath(); ctx.arc(f[0], f[1] - 52, 9, 0, 7); ctx.fill();
      return g;
    }

    S.animate(el, function (dt, t) {
      const g = drawScene();
      // next mark ring
      if (clicks.length < 4) {
        const p = px(TRUE[clicks.length]), r = 20 + 4 * Math.sin(t * 5);
        ctx.strokeStyle = '#ffb547'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, 7); ctx.stroke();
      }
      clicks.forEach(function (c, i) {
        ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(c[0], c[1], 6, 0, 7); ctx.stroke();
        ctx.fillStyle = '#ff4fd8'; ctx.font = '700 12px ui-sans-serif, system-ui'; ctx.fillText(String(i + 1), c[0] + 10, c[1] - 8);
      });
      let status;
      if (H) {
        // 1 m grid
        ctx.strokeStyle = 'rgba(56,214,255,.9)'; ctx.lineWidth = 1.4;
        for (let x = 0; x <= 8; x++) { ctx.beginPath(); for (let y = 0; y <= 5; y += .25) { const p = H(x, y); if (y === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); } ctx.stroke(); }
        for (let y = 0; y <= 5; y++) { ctx.beginPath(); for (let x = 0; x <= 8; x += .25) { const p = H(x, y); if (x === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); } ctx.stroke(); }
        // how far is the grid from the real floor? (mean over a lattice, in meters)
        let sum = 0, n = 0;
        for (let x = 0; x <= 8; x += 1) for (let y = 0; y <= 5; y += 1) { const p = H(x, y), q = g.inv(p[0], p[1]); sum += Math.hypot(q[0] - x, q[1] - y); n++; }
        const err = sum / n;
        const f = g.fwd(4, 2.5), calc = Hinv(f[0], f[1]);
        status = 'Calibrated with 4 marks.\nGrid is off the real floor by ' + (err * 100).toFixed(0) + ' cm on average.\n' +
                 'Performer really at (4.00, 2.50) m.\nSoftware says (' + calc[0].toFixed(2) + ', ' + calc[1].toFixed(2) + ') m.';
        if (hover) {
          const m = Hinv(hover.x, hover.y);
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hover.x - 8, hover.y); ctx.lineTo(hover.x + 8, hover.y); ctx.moveTo(hover.x, hover.y - 8); ctx.lineTo(hover.x, hover.y + 8); ctx.stroke();
          ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(hover.x + 10, hover.y + 6, 108, 20);
          ctx.fillStyle = '#9fe8ff'; ctx.font = '12px ui-monospace, Menlo, monospace';
          ctx.fillText('x ' + m[0].toFixed(2) + '  y ' + m[1].toFixed(2) + ' m', hover.x + 15, hover.y + 20);
        }
      } else {
        status = msg || ('Mark ' + (clicks.length + 1) + ' of 4: ' + NAMES[clicks.length] + ', stage (' + STAGE[clicks.length].join(', ') + ') m.\nTap it on the picture.');
      }
      read.textContent = status;
    });
  })();

  /* ---------- 2. automatic light calibration (simulation) ---------- */
  (function () {
    const el = S.$('#aCanvas'), C = S.canvas(el), ctx = C.ctx;
    const read = S.$('#aRead'), logEl = S.$('#aLog'), startBtn = S.$('#aStart');
    const W = 8, H = 5, R = Math.PI / 180;
    const TRUE = { x: 3.1, y: 3.6, z: 5.0, a0: 25, t0: 8 };
    let spread = 'medium';
    S.seg(S.$('#aSpread'), function (v) { spread = v; });

    // beam model (same idea as the real calibration): azimuth = pan + a0, angle from straight down = tilt + t0
    function hit(m, P, T) {
      const a = (P + m.a0) * R, th = (T + m.t0) * R, c = Math.cos(th);
      if (c < .05) return [m.x + 1e3 * Math.cos(a), m.y + 1e3 * Math.sin(a)];
      const r = m.z * Math.tan(th);
      return [m.x + r * Math.cos(a), m.y + r * Math.sin(a)];
    }
    function aimFor(m, x, y) {
      const az = Math.atan2(y - m.y, x - m.x) / R, th = Math.atan2(Math.hypot(x - m.x, y - m.y), m.z) / R;
      return [az - m.a0, th - m.t0];
    }
    const mid = aimFor(TRUE, 4, 2.5);

    let run = null, est = null, spots = [], logs = [], resultText = '';
    function log(s, cls) {
      logs.unshift([s, cls || '']); logs.length = Math.min(logs.length, 7);
      logEl.innerHTML = logs.map(function (l) { return '<li class="' + l[1] + '">' + l[0] + '</li>'; }).join('');
    }
    function plan() {
      const sp = { small: [22, 6], medium: [42, 10], wide: [70, 14] }[spread];
      const out = [];
      const ps = [-1, -.5, 0, .5, 1], ts = [-1, 0, 1];
      ps.forEach(function (p, i) { ts.forEach(function (t, j) {
        if (out.length < 15 && true) out.push([mid[0] + p * sp[0] + S.rand(-4, 4), mid[1] + t * sp[1] + S.rand(-1.2, 1.2)]);
      }); });
      // shuffle a little so it doesn't sweep in order
      out.sort(function () { return Math.random() - .5; });
      return out;
    }
    function fit(pts) {
      function cost(q) {
        let s = 0;
        pts.forEach(function (p) { const h = hit({ x: q[0], y: q[1], z: Math.max(.5, q[2]), a0: q[3], t0: q[4] }, p.P, p.T); s += (h[0] - p.x) * (h[0] - p.x) + (h[1] - p.y) * (h[1] - p.y); });
        return s;
      }
      let best = null, bc = 1e18;
      [0, 90, 180, 270].forEach(function (a0) { [3.5, 6].forEach(function (z) {
        const q = S.nelderMead(cost, [4, 2.5, z, a0, 0], [1, 1, 1, 20, 6], 260), c = cost(q);
        if (c < bc) { bc = c; best = q; }
      }); });
      best = S.nelderMead(cost, best, [.3, .3, .3, 4, 2], 200);
      return { x: best[0], y: best[1], z: Math.max(.5, best[2]), a0: best[3], t0: best[4] };
    }
    function angErr(m, pts) {
      let s = 0;
      pts.forEach(function (p) { const a = aimFor(m, p.x, p.y); s += Math.hypot(a[0] - p.P, a[1] - p.T); });
      return s / pts.length;
    }

    function start() {
      if (run && !run.done) { run = null; startBtn.textContent = 'Auto-calibrate'; log('Cancelled.', 'info'); return; }
      logs = []; logEl.innerHTML = ''; spots = []; est = null; resultText = '';
      run = { aims: plan(), i: 0, phase: 'move', t: 0, from: mid.slice(), cur: mid.slice(), beam: true, flashes: 0, done: false, ignored: 0, held: null };
      startBtn.textContent = 'Cancel';
      log('Light is aimed near the middle of the marked floor.', 'info');
    }
    startBtn.addEventListener('click', start);

    function finish() {
      const m = est;
      // held-out check: aim at 3 spots using the fit, see where the true light lands
      const targets = [[2, 1.4], [6, 3.6], [4.6, 2]], held = [];
      let miss = 0;
      targets.forEach(function (tg) { const a = aimFor(m, tg[0], tg[1]); const h = hit(TRUE, a[0], a[1]); held.push({ tg: tg, got: h }); miss += Math.hypot(h[0] - tg[0], h[1] - tg[1]); });
      miss /= 3;
      run.held = held; run.done = true; startBtn.textContent = 'Run it again';
      resultText = 'Light solved at (' + m.x.toFixed(2) + ', ' + m.y.toFixed(2) + ') m, ' + m.z.toFixed(2) + ' m up.\n' +
        'Real (hidden): (' + TRUE.x + ', ' + TRUE.y + ') m, ' + TRUE.z + ' m up.\n' +
        'Mean aim error: ' + angErr(m, spots).toFixed(2) + '°.\n' +
        'Held-out check (3 spots): miss ' + (miss * 100).toFixed(0) + ' cm on average.';
      log('Done. Light position and orientation solved.', 'ok');
    }

    function toPx(x, y) { return [x / W * C.w, (1 - y / H) * C.h]; }

    S.animate(el, function (dt, t) {
      // ----- sim step -----
      if (run && !run.done) {
        run.t += dt;
        const aim = run.aims[run.i];
        if (run.phase === 'move') {
          const k = S.clamp(run.t / .75, 0, 1), e = k * k * (3 - 2 * k);
          run.cur = [S.lerp(run.from[0], aim[0], e), S.lerp(run.from[1], aim[1], e)];
          if (k >= 1) { run.phase = 'flash'; run.t = 0; }
        } else if (run.phase === 'flash') {
          run.beam = Math.floor(run.t / .16) % 2 === 1 ? false : true;   // off, on, off, on
          if (run.t > .64) {
            run.beam = true;
            const h = hit(TRUE, aim[0], aim[1]);
            const nx = h[0] + S.rand(-.04, .04), ny = h[1] + S.rand(-.04, .04);
            const inside = nx > .3 && nx < W - .3 && ny > .3 && ny < H - .3;
            if (inside) {
              spots.push({ P: aim[0], T: aim[1], x: nx, y: ny });
              log('Aim ' + (run.i + 1) + ': beam on/off, spot at (' + nx.toFixed(2) + ', ' + ny.toFixed(2) + ') m', '');
              if (spots.length >= 5) est = fit(spots);
            } else { run.ignored++; log('Aim ' + (run.i + 1) + ': spot outside the marked area, ignored', 'bad'); }
            run.from = aim.slice(); run.i++; run.phase = 'move'; run.t = 0;
            if (run.i >= run.aims.length) finish();
          }
        }
      }
      // ----- draw -----
      const w = C.w, h = C.h;
      ctx.fillStyle = '#04050a'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#0b0d15'; ctx.fillRect(10, 10, w - 20, h - 20);
      ctx.strokeStyle = 'rgba(56,214,255,.22)'; ctx.lineWidth = 1;
      for (let x = 0; x <= W; x++) { const p = toPx(x, 0), q = toPx(x, H); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
      for (let y = 0; y <= H; y++) { const p = toPx(0, y), q = toPx(W, y); ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke(); }
      ctx.fillStyle = '#f2e24a'; [[.4, .4], [W - .4, .4], [W - .4, H - .4], [.4, H - .4]].forEach(function (m) { const p = toPx(m[0], m[1]); ctx.fillRect(p[0] - 4, p[1] - 4, 8, 8); });
      ctx.fillStyle = '#5d6685'; ctx.font = '11px ui-sans-serif, system-ui'; ctx.fillText('Floor seen by the calibrated camera (tape marks in yellow)', 18, h - 18);

      // spots found
      spots.forEach(function (s) {
        const p = toPx(s.x, s.y); ctx.strokeStyle = '#ff4fd8'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(p[0] - 6, p[1] - 6); ctx.lineTo(p[0] + 6, p[1] + 6); ctx.moveTo(p[0] - 6, p[1] + 6); ctx.lineTo(p[0] + 6, p[1] - 6); ctx.stroke();
      });
      // current beam spot
      if (run) {
        const aim = run.done ? null : run.cur;
        if (aim) {
          const hp = hit(TRUE, aim[0], aim[1]), p = toPx(hp[0], hp[1]);
          if (run.beam && hp[0] > -1 && hp[0] < W + 1 && hp[1] > -1 && hp[1] < H + 1) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const g = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], 34); g.addColorStop(0, 'rgba(255,240,200,.95)'); g.addColorStop(1, 'rgba(255,181,71,0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p[0], p[1], 34, 0, 7); ctx.fill(); ctx.restore();
          }
          ctx.fillStyle = '#cfd4e6'; ctx.font = '600 12px ui-sans-serif, system-ui';
          ctx.fillText(run.phase === 'move' ? 'moving, waiting for the picture to settle' : 'beam off / on: finding the spot', 18, 28);
        }
        if (run.held) run.held.forEach(function (hd) {
          const a = toPx(hd.tg[0], hd.tg[1]), b = toPx(hd.got[0], hd.got[1]);
          ctx.strokeStyle = '#5ee08a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(a[0], a[1], 8, 0, 7); ctx.stroke();
          ctx.fillStyle = '#5ee08a'; ctx.beginPath(); ctx.arc(b[0], b[1], 3, 0, 7); ctx.fill();
        });
      }
      // light estimate
      if (est) {
        const p = toPx(est.x, est.y);
        ctx.strokeStyle = '#ffb547'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p[0], p[1], 10 + 2 * Math.sin(t * 4), 0, 7); ctx.stroke();
        ctx.fillStyle = '#ffb547'; ctx.fillText('light (estimate)', p[0] + 14, p[1] + 4);
        if (run && run.done) {
          const q = toPx(TRUE.x, TRUE.y);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(q[0], q[1], 3, 0, 7); ctx.fill(); ctx.fillText('true', q[0] + 8, q[1] - 6);
        }
      }
      if (run && run.done) read.textContent = resultText;
      else if (run) read.textContent = 'Spots found: ' + spots.length + ' of ' + run.aims.length + (est ? '\nEstimate so far: (' + est.x.toFixed(2) + ', ' + est.y.toFixed(2) + ') m, ' + est.z.toFixed(2) + ' m up' : '\nNeeds 5 spots before it can solve.');
      else read.textContent = 'Press Auto-calibrate. The light starts aimed near the middle of the floor.';
    });
  })();
})();
