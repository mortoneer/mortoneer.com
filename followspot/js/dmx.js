/* DMX monitor: 512 channels for the Main Street Theater rig, animated like the tracker would drive them. */
(function () {
  const grid = S.$('#dmxGrid'), read = S.$('#dmxRead'), legend = S.$('#dmxLegend');
  const MH = ['Pan', 'Pan fine', 'Tilt', 'Tilt fine', 'Color', 'Gobo', 'Strobe', 'Dimmer', 'Pan/tilt speed', 'Function (reset/sound)', 'Effects'];
  const FIX = [{ name: 'DJ1', addr: 1, ch: MH, col: '255,181,71', mh: 0 }];
  for (let i = 0; i < 9; i++) FIX.push({ name: 'H' + (i + 1), addr: 20 + i, ch: ['Dimmer'], col: '56,214,255', h: i });
  FIX.push({ name: 'H-RGB', addr: 29, ch: ['Red', 'Green', 'Blue', 'White'], col: '255,79,216', rgb: 1 });
  FIX.push({ name: 'DJ2', addr: 33, ch: MH, col: '255,181,71', mh: 1 });

  const owner = new Array(513).fill(null);
  FIX.forEach(function (f) { f.ch.forEach(function (n, i) { owner[f.addr + i] = { f: f, i: i, n: n }; }); });
  const cells = [];
  for (let c = 1; c <= 512; c++) { const s = document.createElement('span'); s.dataset.c = c; grid.appendChild(s); cells.push(s); }
  legend.innerHTML = [['255,181,71', 'DJ1 (1-11) and DJ2 (33-43): moving heads, 11 channels'], ['56,214,255', 'H1-H9 (20-28): dimmer-only lights'], ['255,79,216', 'H-RGB (29-32): RGBW light'], ['40,46,66', 'unused']]
    .map(function (l) { return '<span><i style="background:rgb(' + l[0] + ')"></i>' + l[1] + '</span>'; }).join('');

  let hover = 0;
  grid.addEventListener('pointerover', function (e) { const c = +e.target.dataset.c; if (c) hover = c; });
  grid.addEventListener('pointerleave', function () { hover = 0; });

  const vals = new Array(513).fill(0);
  S.animate(grid, function (dt, t) {
    FIX.forEach(function (f) {
      for (let i = 0; i < f.ch.length; i++) {
        let v = 0;
        if (f.mh !== undefined) {
          const ph = f.mh ? 2.1 : 0, sp = f.mh ? .6 : .8;
          v = [128 + 100 * Math.sin(t * sp + ph), 0, 100 + 40 * Math.sin(t * sp * 1.3 + ph), 0, 0, 21, 9, 255, 173, 0, 255][i];
          if (i === 1) v = (v === 0 ? (128 + 100 * Math.sin(t * sp + ph)) % 1 * 255 : 0);
          if (i === 3) v = ((100 + 40 * Math.sin(t * sp * 1.3 + ph)) % 1) * 255;
        } else if (f.h !== undefined) v = 255 * Math.max(0, Math.sin(t * 1.2 - f.h * .55)) ** 2;
        else if (f.rgb) v = [127 + 127 * Math.sin(t * .5), 127 + 127 * Math.sin(t * .5 + 2.1), 127 + 127 * Math.sin(t * .5 + 4.2), 0][i];
        vals[f.addr + i] = Math.round(S.clamp(v, 0, 255));
      }
    });
    for (let c = 1; c <= 512; c++) {
      const o = owner[c], el = cells[c - 1], v = vals[c];
      if (!o) { el.style.background = 'rgb(17,20,31)'; continue; }
      const a = .18 + .82 * v / 255;
      el.style.background = 'rgba(' + o.f.col + ',' + a.toFixed(2) + ')';
    }
    if (hover) {
      const o = owner[hover];
      read.textContent = 'Channel ' + hover + (o ? '  ·  ' + o.f.name + '  ·  ' + o.n + ' (channel ' + (o.i + 1) + ' of ' + o.f.ch.length + ')  =  ' + vals[hover] : '  ·  not used by any light  =  0');
    }
  });
})();
