/* Raspberry Pi demos: heat banner, light failsafe, signed DMX. All numbers are simulated. */
(function () {
  /* ---------- heat banner (75 C orange, 80 C red, clears 3 C below) ---------- */
  (function () {
    const slider = S.$('#heat'), val = S.$('#heatVal'), ban = S.$('#heatBanner');
    let level = 0;   // 0 ok, 1 orange, 2 red
    function update() {
      const t = +slider.value; val.textContent = t;
      if (t >= 80) level = 2;
      else if (level === 2 && t >= 77) level = 2;       // red stays until 3 C below 80
      else if (t >= 75) level = 1;
      else if (level >= 1 && t >= 72) level = Math.max(level === 2 ? 1 : level, 1);   // orange stays until 3 C below 75
      else level = 0;
      ban.className = 'heat-banner' + (level === 2 ? ' r' : level === 1 ? ' o' : '');
      ban.textContent = level === 2 ? 'PI IS AT ' + t + ' °C. IT IS SLOWING DOWN: VIDEO AND LIGHTS WILL LAG'
        : level === 1 ? 'Pi is hot: ' + t + ' °C. Check airflow and shade.' : 'Pi temperature OK (' + t + ' °C)';
    }
    slider.addEventListener('input', update); update();
  })();

  /* ---------- failsafe ---------- */
  (function () {
    const bars = S.$('#fsBars'), state = S.$('#fsState'), btn = S.$('#fsToggle');
    const after = S.$('#fsAfter'), fade = S.$('#fsFade');
    let mode = 'hold', stopped = false, since = 0, frozen = null, t = 0;
    S.seg(S.$('#fsMode'), function (v) { mode = v; });
    after.addEventListener('input', function () { S.$('#fsAfterV').textContent = after.value; });
    fade.addEventListener('input', function () { S.$('#fsFadeV').textContent = fade.value; });
    const NAMES = [['Light 1 dimmer', 0], ['Light 1 pan', 1], ['Light 2 dimmer', 0], ['Light 2 pan', 1]];
    bars.innerHTML = NAMES.map(function (n) { return '<div class="bar ' + (n[1] ? 'pan' : '') + '"><span>' + n[0] + '</span><i><b></b></i><em>0</em></div>'; }).join('');
    const fills = S.$$('.bar i b', bars), nums = S.$$('.bar em', bars);
    function live(tt) { return [255, 128 + 100 * Math.sin(tt * .9), 255, 128 + 100 * Math.sin(tt * .7 + 2)]; }
    btn.addEventListener('click', function () {
      stopped = !stopped; since = 0;
      if (stopped) frozen = live(t);
      btn.textContent = stopped ? 'Resume the tracker' : 'Stop the tracker';
      btn.className = 'btn ' + (stopped ? 'go' : 'stop');
    });
    S.animate(btn, function (dt) {
      t += dt;
      let v, msg;
      if (!stopped) { v = live(t); msg = 'Tracker sending, about 40 packets a second.'; }
      else {
        since += dt;
        const a = +after.value, f = Math.max(.01, +fade.value);
        v = frozen.slice();
        if (since < a) msg = 'No packets for ' + since.toFixed(1) + ' s. Waiting ' + a + ' s.';
        else {
          const k = S.clamp((since - a) / f, 0, 1);
          if (mode === 'hold') msg = 'Failsafe: holding the last values.';
          else {
            v = v.map(function (x, i) { const isDim = i % 2 === 0; return (mode === 'blackout' || isDim) ? x * (1 - k) : x; });
            msg = (k < 1 ? 'Failsafe: fading ' : 'Failsafe done: ') + (mode === 'blackout' ? 'every channel to 0.' : 'dimmers to 0, movers stay put.');
          }
        }
      }
      v.forEach(function (x, i) { fills[i].style.width = (x / 255 * 100) + '%'; nums[i].textContent = Math.round(x); });
      state.textContent = msg;
    });
  })();

  /* ---------- signed DMX ---------- */
  (function () {
    const logEl = S.$('#sgLog');
    let sender = 'tracker', counter = 0, last = null, secretGen = 1, lastGen = 1, entries = [];
    S.seg(S.$('#sgSender'), function (v) { sender = v; });
    function log(s, cls) { entries.unshift([s, cls]); entries.length = Math.min(entries.length, 8); logEl.innerHTML = entries.map(function (e) { return '<li class="' + e[1] + '">' + e[0] + '</li>'; }).join(''); }
    S.$('#sgSend').addEventListener('click', function () {
      if (sender === 'tracker') {
        counter++; last = { n: counter, gen: secretGen }; lastGen = secretGen;
        log('Tracker: signed, counter ' + counter + '. Accepted (36-byte signature ok).', 'ok');
      } else if (sender === 'stranger') {
        log('Other laptop: not signed. Dropped. The Pi records it as the last rejected packet.', 'bad');
      } else {
        if (!last) { log('Nothing to replay yet. Send from the Tracker first.', 'info'); return; }
        if (last.gen !== secretGen) log('Replay: signed with the previous secret. Dropped. Pair again on the tracker.', 'bad');
        else log('Replay: counter ' + last.n + ' is not newer than ' + counter + '. Dropped.', 'bad');
      }
    });
    S.$('#sgPair').addEventListener('click', function () {
      secretGen++; counter = 0;
      log('Paired again: a new secret was written to the Pi over SSH. The computer paired before is shut out.', 'info');
    });
  })();
})();
