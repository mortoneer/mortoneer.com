/* Stage-map demo: overhead drawing with a riser, a scenery flat, a camera field of view and a draggable person. */
(function () {
  const el = S.$('#mpCanvas'), C = S.canvas(el), ctx = C.ctx, read = S.$('#mpRead');
  const WW = 10, WH = 6.25, R = Math.PI / 180;
  const HOUSE = { x0: .3, y0: .3, x1: 9.7, y1: 2 }, STAGE = { x0: 1, y0: 2, x1: 9, y1: 6 };
  const RISER = { x0: 6.4, y0: 3.5, x1: 8.8, y1: 5.5, h: .5 };
  const FLAT = [[4.2, 3.0], [6.0, 3.0]];
  const CAM = { x: 5, y: .55, head: 90, fov: 84, range: 9 };
  const sw = { fov: S.$('#mpFov'), aim: S.$('#mpAim'), imp: S.$('#mpImp'), wall: S.$('#mpWall') };
  const person = { x: 2.6, y: 4.2 };
  let drag = false, hiddenFor = 0, lost = false, wasHidden = false;

  const inR = function (r, p) { return p.x >= r.x0 && p.x <= r.x1 && p.y >= r.y0 && p.y <= r.y1; };
  const sx = function (x) { return x / WW * C.w; };
  const sy = function (y) { return (WH - y) / WH * C.h; };

  function segInter(p, d, a, b) {   // ray p + t d against segment a-b; returns t or null
    const ex = b[0] - a[0], ey = b[1] - a[1], den = d.x * ey - d.y * ex;
    if (Math.abs(den) < 1e-9) return null;
    const t = ((a[0] - p.x) * ey - (a[1] - p.y) * ex) / den, u = ((a[0] - p.x) * d.y - (a[1] - p.y) * d.x) / den;
    return t > 1e-6 && u >= 0 && u <= 1 ? t : null;
  }
  function visiblePoly() {
    const pts = [[CAM.x, CAM.y]];
    for (let i = 0; i <= 120; i++) {
      const a = (CAM.head - CAM.fov / 2 + CAM.fov * i / 120) * R, d = { x: Math.cos(a), y: Math.sin(a) };
      let t = CAM.range;
      const hit = segInter(CAM, d, FLAT[0], FLAT[1]); if (hit !== null && hit < t) t = hit;
      // map border
      [[[0, 0], [WW, 0]], [[WW, 0], [WW, WH]], [[WW, WH], [0, WH]], [[0, WH], [0, 0]]].forEach(function (s) { const h2 = segInter(CAM, d, s[0], s[1]); if (h2 !== null && h2 < t) t = h2; });
      pts.push([CAM.x + d.x * t, CAM.y + d.y * t]);
    }
    return pts;
  }
  function canSee(p) {
    const dx = p.x - CAM.x, dy = p.y - CAM.y, dist = Math.hypot(dx, dy);
    if (dist > CAM.range) return false;
    let ang = Math.atan2(dy, dx) / R - CAM.head; while (ang > 180) ang -= 360; while (ang < -180) ang += 360;
    if (Math.abs(ang) > CAM.fov / 2) return false;
    const t = segInter(CAM, { x: dx / dist, y: dy / dist }, FLAT[0], FLAT[1]);
    return !(t !== null && t < dist);
  }
  function onWall(p) {
    const a = FLAT[0], b = FLAT[1];
    const t = S.clamp(((p.x - a[0]) * (b[0] - a[0])) / ((b[0] - a[0]) ** 2), 0, 1);
    return Math.hypot(p.x - (a[0] + t * (b[0] - a[0])), p.y - a[1]) < .22;
  }
  const onMap = function (p) { return inR(HOUSE, p) || inR(STAGE, p); };

  S.pointer(C, {
    down: function (pt) { drag = true; person.x = pt.x / C.w * WW; person.y = WH - pt.y / C.h * WH; },
    move: function (pt) { if (drag) { person.x = S.clamp(pt.x / C.w * WW, .1, WW - .1); person.y = S.clamp(WH - pt.y / C.h * WH, .1, WH - .1); } },
    up: function () { drag = false; }
  });

  function fillRect(r, col) { ctx.fillStyle = col; ctx.fillRect(sx(r.x0), sy(r.y1), sx(r.x1) - sx(r.x0), sy(r.y0) - sy(r.y1)); }

  S.animate(el, function (dt, t) {
    ctx.fillStyle = '#05060a'; ctx.fillRect(0, 0, C.w, C.h);
    fillRect(HOUSE, '#171a26'); fillRect(STAGE, '#222738'); fillRect(RISER, '#33405e');
    ctx.strokeStyle = '#3a4260'; ctx.lineWidth = 1.2;
    [HOUSE, STAGE, RISER].forEach(function (r) { ctx.strokeRect(sx(r.x0), sy(r.y1), sx(r.x1) - sx(r.x0), sy(r.y0) - sy(r.y1)); });
    ctx.fillStyle = '#7b84a3'; ctx.font = '11px ui-sans-serif, system-ui';
    ctx.fillText('House (audience)', sx(.5), sy(.75)); ctx.fillText('Stage', sx(1.2), sy(5.75)); ctx.fillText('Riser +0.5 m', sx(RISER.x0 + .1), sy(RISER.y1 - .2));
    // field of view
    if (sw.fov.checked) {
      const poly = visiblePoly();
      ctx.fillStyle = 'rgba(56,214,255,.13)'; ctx.strokeStyle = 'rgba(56,214,255,.5)'; ctx.lineWidth = 1;
      ctx.beginPath(); poly.forEach(function (p, i) { if (i) ctx.lineTo(sx(p[0]), sy(p[1])); else ctx.moveTo(sx(p[0]), sy(p[1])); }); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // flat
    ctx.strokeStyle = '#b9bfd3'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(sx(FLAT[0][0]), sy(FLAT[0][1])); ctx.lineTo(sx(FLAT[1][0]), sy(FLAT[1][1])); ctx.stroke();
    ctx.fillStyle = '#b9bfd3'; ctx.fillText('Scenery flat (wall)', sx(4.25), sy(2.72));
    // camera
    ctx.fillStyle = '#38d6ff'; ctx.beginPath(); ctx.arc(sx(CAM.x), sy(CAM.y), 7, 0, 7); ctx.fill();
    ctx.fillText('Camera', sx(CAM.x) + 11, sy(CAM.y) + 4);

    // logic
    const visible = canSee(person), flagOn = sw.imp.checked;
    const bad = !onMap(person) ? 'off the map' : onWall(person) ? 'on a wall' : null;
    if (!visible) hiddenFor += dt; else { hiddenFor = 0; lost = false; }
    const limit = sw.wall.checked ? 8 : 3;
    if (hiddenFor > limit) lost = true;
    wasHidden = !visible;
    const floorH = inR(RISER, person) ? RISER.h : 0;

    // person
    const px = sx(person.x), py = sy(person.y);
    const flagged = flagOn && bad;
    const col = flagged ? '#ff5a5f' : visible ? '#ffb547' : '#6c7491';
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(px, py, 10, 0, 7); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.setLineDash(visible ? [] : [4, 4]); ctx.beginPath(); ctx.arc(px, py, 18, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = col; ctx.font = '700 11px ui-sans-serif, system-ui';
    ctx.fillText(flagged ? 'impossible: ' + bad : visible ? 'followed' : lost ? 'lost' : 'out of sight, looking…', px + 24, py + 4);
    ctx.fillStyle = '#5d6685'; ctx.font = '11px ui-sans-serif, system-ui'; ctx.fillText('Drag the person', 14, C.h - 12);

    // readout
    const aimOn = sw.aim.checked;
    const lines = [];
    lines.push('Floor under the person: ' + (floorH ? '0.5 m (riser)' : '0 m') + '.');
    lines.push(aimOn ? 'Light aims at ' + (floorH + 1.2).toFixed(1) + ' m high (floor + 1.2 m).' : 'Light aims at 1.2 m high, ignoring the riser' + (floorH ? ': it points 0.5 m too low.' : '.'));
    lines.push(bad ? (flagOn ? 'Position: ' + bad + '. Marked red; the light would not switch to them.' : 'Position: ' + bad + ', but the check is off, so nothing notices.') : 'Position: plausible.');
    if (visible) lines.push('Camera: sees them.');
    else lines.push('Camera: cannot see them. ' + (lost ? 'Lost after ' + limit + ' s: the scene\'s "lost" setting applies.' : 'Looking for ' + hiddenFor.toFixed(1) + ' s of ' + limit + ' s.'));
    read.textContent = lines.join('\n');
  });
})();
