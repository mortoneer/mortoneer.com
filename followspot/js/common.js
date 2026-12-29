/* Shared helpers for the demos. Plain script (no modules) so the site works when opened from disk. */
window.S = (function () {
  const reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /** Wrap a <canvas>: keeps its pixel size in step with its CSS size. Returns {el, ctx, w, h}. */
  function canvas(el) {
    const o = { el, ctx: el.getContext('2d'), w: 0, h: 0 };
    function resize() {
      const r = el.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      o.w = r.width; o.h = r.height;
      el.width = Math.max(1, Math.round(r.width * dpr));
      el.height = Math.max(1, Math.round(r.height * dpr));
      o.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (o.onresize) o.onresize();
    }
    new ResizeObserver(resize).observe(el);
    resize();
    return o;
  }

  /** Call fn(dt, t) every frame, but only while `el` is on screen. */
  function animate(el, fn) {
    let vis = false, last = 0, raf = 0, t = 0;
    function frame(now) {
      raf = 0;
      if (!vis) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now; t += dt;
      fn(dt, t);
      raf = requestAnimationFrame(frame);
    }
    new IntersectionObserver(function (es) {
      vis = es[0].isIntersecting;
      if (vis && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    }).observe(el);
  }

  /** Pointer events on a canvas, with positions in CSS pixels relative to it. */
  function pointer(c, h) {
    const el = c.el || c;
    el.style.touchAction = 'none';
    function pos(e) { const r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    el.addEventListener('pointerdown', function (e) {
      el.setPointerCapture(e.pointerId);
      if (h.down) h.down(pos(e), e);
    });
    el.addEventListener('pointermove', function (e) { if (h.move) h.move(pos(e), e); });
    el.addEventListener('pointerup', function (e) { if (h.up) h.up(pos(e), e); });
    el.addEventListener('pointercancel', function (e) { if (h.up) h.up(pos(e), e); });
    el.addEventListener('pointerleave', function (e) { if (h.leave) h.leave(pos(e), e); });
  }

  /** Segmented control: buttons with data-v inside `root`. Calls cb(value). */
  function seg(root, cb, initial) {
    const btns = [].slice.call(root.querySelectorAll('button'));
    function set(v, silent) {
      btns.forEach(function (b) {
        const on = b.dataset.v === String(v);
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on);
      });
      if (!silent) cb(v);
    }
    btns.forEach(function (b) { b.addEventListener('click', function () { set(b.dataset.v); }); });
    set(initial !== undefined ? initial : (btns.find(function (b) { return b.classList.contains('on'); }) || btns[0]).dataset.v, true);
    return set;
  }

  const clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  const lerp = function (a, b, t) { return a + (b - a) * t; };
  const rand = function (a, b) { return a + Math.random() * (b - a); };
  const $ = function (s, r) { return (r || document).querySelector(s); };
  const $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };

  /** 4-point homography (DLT) from src[i] -> dst[i]; returns a function (x, y) -> [X, Y]. */
  function homography(src, dst) {
    const A = [], b = [];
    for (let i = 0; i < 4; i++) {
      const x = src[i][0], y = src[i][1], X = dst[i][0], Y = dst[i][1];
      A.push([x, y, 1, 0, 0, 0, -x * X, -y * X]); b.push(X);
      A.push([0, 0, 0, x, y, 1, -x * Y, -y * Y]); b.push(Y);
    }
    const h = solve(A, b);
    if (!h) return null;
    return function (x, y) {
      const w = h[6] * x + h[7] * y + 1;
      return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w];
    };
  }
  /** Gaussian elimination with partial pivoting. Returns null if singular. */
  function solve(A, b) {
    const n = b.length;
    const M = A.map(function (r, i) { return r.concat([b[i]]); });
    for (let c = 0; c < n; c++) {
      let p = c;
      for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-12) return null;
      const t = M[c]; M[c] = M[p]; M[p] = t;
      for (let r = c + 1; r < n; r++) {
        const f = M[r][c] / M[c][c];
        for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k];
      }
    }
    const x = new Array(n);
    for (let r = n - 1; r >= 0; r--) {
      let s = M[r][n];
      for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k];
      x[r] = s / M[r][r];
    }
    return x;
  }

  /** Nelder-Mead minimiser (small, for the calibration demo). */
  function nelderMead(f, x0, step, iters) {
    const n = x0.length;
    let pts = [x0.slice()];
    for (let i = 0; i < n; i++) { const p = x0.slice(); p[i] += step[i]; pts.push(p); }
    let vals = pts.map(f);
    for (let it = 0; it < iters; it++) {
      const idx = vals.map(function (_, i) { return i; }).sort(function (a, b) { return vals[a] - vals[b]; });
      pts = idx.map(function (i) { return pts[i]; }); vals = idx.map(function (i) { return vals[i]; });
      const c = new Array(n).fill(0);
      for (let i = 0; i < n; i++) for (let k = 0; k < n; k++) c[k] += pts[i][k] / n;
      const mk = function (t) { return c.map(function (v, k) { return v + t * (pts[n][k] - v); }); };
      const xr = mk(-1), fr = f(xr);
      if (fr < vals[0]) {
        const xe = mk(-2), fe = f(xe);
        if (fe < fr) { pts[n] = xe; vals[n] = fe; } else { pts[n] = xr; vals[n] = fr; }
      } else if (fr < vals[n - 1]) { pts[n] = xr; vals[n] = fr; }
      else {
        const xc = mk(fr < vals[n] ? -0.5 : 0.5), fc = f(xc);
        if (fc < Math.min(fr, vals[n])) { pts[n] = xc; vals[n] = fc; }
        else for (let i = 1; i <= n; i++) { pts[i] = pts[0].map(function (v, k) { return v + 0.5 * (pts[i][k] - v); }); vals[i] = f(pts[i]); }
      }
    }
    let bi = 0;
    for (let i = 1; i <= n; i++) if (vals[i] < vals[bi]) bi = i;
    return pts[bi];
  }

  /** Rounded rectangle path. */
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  return { reduce: reduce, canvas: canvas, animate: animate, pointer: pointer, seg: seg, clamp: clamp, lerp: lerp,
           rand: rand, $: $, $$: $$, homography: homography, nelderMead: nelderMead, rr: rr };
})();
