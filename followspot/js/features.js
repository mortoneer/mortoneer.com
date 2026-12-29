/* Content for the pipeline explorer and the feature list. All facts come from the project's README, docs and code. */
(function () {
  const PIPE = [
    { n: '1', t: 'Video in', s: 'Phone, Pi or file',
      body: ['<b>Android phone</b> running IP Webcam over HTTP (lowest delay) or RTSP, at 1920x1080 on the main camera.',
             '<b>Raspberry Pi 5</b> with a USB webcam. Its frames carry capture timestamps, so the tracker can show the delay.',
             '<b>Recorded video</b> for rehearsal: play, pause, step by frame, 0.25x to 2x.',
             'Stream passwords are kept in a separate file that is not committed.'],
      code: ['source.py', 'pistream.py', 'piclock.py'], set: 'Setup → Camera → Video source' },
    { n: '2', t: 'Detect and track', s: 'YOLO + ByteTrack',
      body: ['Person detection with <b>YOLO11s</b> and tracking with <b>ByteTrack</b>, tuned for a stage: lost people are kept for 3 seconds.',
             'Runs on a Mac, or on an NVIDIA GPU with <code>--device cuda</code>. <code>--imgsz 1280</code> helps with small, distant people.',
             'Detection runs in its own thread. The browser plays every video frame and draws the boxes, so the picture stays smooth.'],
      code: ['server.py', 'bytetrack_stage.yaml'], set: '--model, --imgsz, --conf, --device' },
    { n: '3', t: 'Keep the right person', s: 'Follower + identity guard',
      body: ['The <b>follower</b> turns taps, drags and holds into one target per light, and adopts a new track near where the old one vanished.',
             'The <b>identity guard</b> sees close encounters. When people separate it compares motion continuity and body height, and moves the follow to the track that fits.',
             'If nobody fits, it waits for the person to reappear and suggests holding the light where they were.'],
      code: ['follow.py', 'guard.py'], set: 'Run page, Tracking settings' },
    { n: '4', t: 'Map to the floor', s: 'Homography + map',
      body: ['A <b>homography</b> from 4+ tape marks maps image pixels to stage meters: x across, y deep, z up.',
             '<b>Camera-motion correction</b> matches scenery in the live video to a saved reference frame, ignoring people, so a bump or slow drift is fixed automatically.',
             'An optional <b>Kalman filter</b> on the stage floor can replace pixel smoothing. Each camera is trusted in proportion to how sure it is.',
             'The <b>stage map</b> adds floor heights, walls and plausibility checks.'],
      code: ['calibration.py', 'camtrack.py', 'camgeo.py', 'stagekf.py', 'mapassist.py'], set: 'Setup → Camera → Marks' },
    { n: '5', t: 'Aim the light', s: 'Fitted light model',
      body: ['Each moving head is modeled by its position (x, y, z), pan and tilt offsets, and pan and tilt directions.',
             'For a point on stage, the model gives the pan and tilt in degrees, then the profile turns degrees into DMX values using its pan and tilt ranges.',
             'The target is a point at a set aim height (default 1.2 m, chest height) with adjustable smoothing. With the map on, the floor height under the person is added.'],
      code: ['rig.py', 'calibration.py', 'autocal.py'], set: 'Setup → Lights' },
    { n: '6', t: 'DMX out', s: '512 channels, ~40 times a second',
      body: ['One universe, refreshed continuously. Order of precedence per channel: manual override, then the scene look, then the profile default. The scene level scales the dimmer last.',
             'Output: simulation, Enttec Open DMX through a bridge, macOS serial, Art-Net, or the Pi.',
             'The Pi output adds a failsafe if the tracker stops, and signed packets so only your tracker drives the lights.'],
      code: ['dmx.py', 'tools/dmx_bridge.py', 'pi-camera/streamer/dmxcam_dmx.py'], set: 'Setup → Light Connection' }
  ];

  const FEATURES = {
    'Tracking': [
      ['Person detection and tracking', 'YOLO11s + ByteTrack',
        '<ul><li>Stage-tuned tracker config keeps lost people for 3 seconds.</li><li>Command-line options: <code>--model yolo11n.pt</code> (faster), <code>--imgsz 1280</code>, <code>--device cuda</code>, <code>--conf</code> (default 0.1), <code>--stream-width 960</code>.</li></ul>'],
      ['Tap, drag, release', 'Run page',
        '<ul><li><b>Tap</b> a person: the ticked lights follow them. With no lights ticked, every moving light goes.</li><li><b>Press and drag</b>: the target is your finger. <b>Release</b>: snap to the nearest person.</li><li><b>Hold</b> keeps pointing at a spot. <b>Clear</b> follows nobody. <kbd>Esc</kbd> stops the lights the next tap would send.</li></ul>'],
      ['Per-light follow, hold, release', 'Run page',
        '<p>Each moving light follows its own person. Boxes on the video show the numbers of the lights following each person. Fixed lights never aim: they are on, or follow the scene.</p>'],
      ['Identity guard', 'guard.py',
        '<p>Catches tracker ID swaps on the followed person. Uses motion (does the candidate continue the pre-encounter velocity?) and height (same box height at that depth?). Works with identical costumes. The status bar shows "swap fixed: was #N", or "unsure after a crossing" when you should tap the right person.</p>'],
      ['Lost-person memory', 'follow.py',
        '<p>When the followed track disappears, the follower remembers where it was and adopts a new track that appears near that spot, because the tracker often issues a new ID.</p>'],
      ['Stage Kalman filter', 'stagekf.py · optional',
        '<p>A Kalman filter in stage meters (position and walking speed) instead of video pixels. Any number of cameras can feed one filter, each trusted by how sure it is: a camera sees depth poorly, so its uncertainty is wide along its line of sight. Off by default.</p>'],
      ['Cursor mode', 'Cursor page',
        '<p>The lights you tick point at the mouse. It keeps running when you change pages. <kbd>C</kbd> starts and stops it, <kbd>Esc</kbd> returns the lights to the tracker. Good for testing a calibration.</p>'],
      ['Recorded video playback', 'Setup → Camera',
        '<p>Play and pause (<kbd>Space</kbd>), previous and next frame (<kbd>,</kbd> <kbd>.</kbd>), skip 5 s, seek, speed 0.25x to 2x, time and frame number. Seeking resets track IDs.</p>']
    ],
    'Calibration': [
      ['Camera calibration from floor marks', 'Setup → Camera',
        '<ul><li>4+ tape marks with measured positions. With 5+ it shows the error per mark (aim for under 0.1 m).</li><li>The page explains problems in plain words: marks in a line, duplicate positions.</li><li>A cyan 1 m grid lies on the floor when it is right.</li></ul>'],
      ['Saved camera positions', 'Setup → Camera',
        '<p>Name each place the camera has been ("Front center", "House left speaker"). Each keeps its marks and a reference frame, so you can come back to it. Light calibration is stored in stage coordinates, so it survives a camera move.</p>'],
      ['Automatic camera-motion correction', 'camtrack.py',
        '<p>Matches image features between live video and the saved reference frame, ignoring detected people, and estimates how the picture moved. A bumped or slowly drifting camera keeps the lights on target. If the camera moves to a very different place, re-place the marks.</p>'],
      ['3D camera model', 'camgeo.py',
        '<p>A pinhole model with one radial distortion term, solved from the floor marks and the camera pin on the map. A bright spot anywhere in the picture becomes a line of sight, and where it meets a wall on the map is a 3D point.</p>'],
      ['Automatic light calibration', 'autocal.py',
        '<ul><li>Waits until the video stops changing, then takes a picture with the beam on and one with it off. The spot that lit up is where the beam hits.</li><li>Two small probe moves measure how far the spot travels per degree. Later aims come from a provisional fit.</li><li>Solves the light\'s position and orientation. Target error about 1°.</li><li>Checks the fit on 3 held-out spots, adds them, and reports the miss.</li><li>Wall spots, steering and a map-assisted search.</li><li>Takes 1 to 3 minutes per light. <em>Cancel</em> stops it.</li></ul>'],
      ['Manual points fallback', 'Setup → Lights',
        '<p>Aim the light, tap where the beam lands, add more points, then press Solve. Use it when the room is too bright for the camera to see the beam.</p>'],
      ['Simulated room for testing', 'experiments/sim_autocal.py',
        '<p>A fake camera renders the beam of a hidden "true" light, so the calibration can be tested and its aim error measured without hardware.</p>']
    ],
    'Show control': [
      ['Zones', 'show.py',
        '<p>A zone is a polygon in stage meters, so it stays valid when the camera or reference image changes. A zone can use a stage-map shape as its outline: moving the shape moves the zone.</p>'],
      ['Scenes', 'Scenes page',
        '<p>A scene holds notes, rehearsal videos with bookmarks, and per-light settings. Scene defaults fill in what a light leaves out.</p><ul><li><b>Zones</b> the light serves (none = the whole stage).</li><li><b>Outside</b>: dark, fade, hold or static position, with a fade time.</li><li><b>Re-entry</b>: snap or fade back. <b>Lost</b>: what to do if the person is lost, after a grace time.</li><li>Edge margin, level, a recorded static position and channel values (the look).</li><li>Pre-roll frames: color, gobo and position arrive before the dimmer.</li><li><b>No change</b>: keep doing what the look before did.</li></ul>'],
      ['Fixed-light triggers', 'Scenes page',
        '<ul><li><b>Never / Always on</b></li><li><b>Detect</b>: anyone the camera sees is in its zones.</li><li><b>A followed person is in its zones</b></li><li><b>Backup</b>: a followed person has no moving light on them.</li></ul>'],
      ['Cues', 'Cues page',
        '<p>A cue points at a scene and says when to press GO. GO, BACK, standby and go-to are one server call. Reorder by drag or with arrows. A cue can carry a delay, fades and auto-follow. <em>Select</em> cues ask the operator to pick the people.</p>'],
      ['Bulk editing', 'Scenes and Run',
        '<p>Edit chosen lights together, with relative zone edits. Pick lights on the map in a pick-only mode (select, pan, add, all, none, box select) that never saves the map. Layer filters are remembered.</p>'],
      ['Scene pictures and presets', 'Scenes page',
        '<p>Attach pictures to scenes. Save one light\'s settings in a look (level, zones, behavior, position, channel values) as a preset, kept for the whole venue.</p>'],
      ['Locations', 'Setup → Location',
        '<p>One folder per venue with its own rig, show, map, camera views and beam stills. Switching restarts the server. Settings shared by all venues (DMX output, video source) live in one global file.</p>']
    ],
    'Lights & DMX': [
      ['Light profiles', 'Setup → Advanced → Profiles',
        '<p>Channel lists with roles: pan, pan fine, tilt, tilt fine, dimmer, fixed value. Defaults per channel, pan and tilt ranges (540° and 270° for cheap 60 W heads). Included: 60 W moving heads (9 and 11 channel), Design Spot 250 Pro (14 and 16 channel), RGB, RGBW, and a dimmer-only fixed light.</p>'],
      ['Manual extraction and QLC+ files', 'tools/extract_manual.py',
        '<p>A tool turns a Design Spot 250 Pro style DMX chart PDF into the channel value tables and notes shown on the Profiles tab. The repo also holds a QLC+ fixture file for that light.</p>'],
      ['Faders and Test light', 'Setup → Lights, Advanced',
        '<p><em>Test light</em> opens the dimmer for 5 seconds, and the message lists what to check if nothing lights. Vertical faders for every channel override a channel until you press its × (or <em>Release all</em>). The Lights and Manual Control pages stay in sync.</p>'],
      ['Channel scan', 'Setup → Channel Finder',
        '<p>Finds what each channel does. Every other light is blacked out. <em>Detect</em> ramps the channel while the camera watches. <em>Save</em> it as red, green, blue, white, amber, UV, intensity, master or other. A forgotten scan releases the lights after 10 minutes.</p>'],
      ['Beam preview', 'Setup → Beam Preview',
        '<p>Draws saved footprints over live video, a saved still, or an uploaded picture, driven by sliders or live DMX values.</p>'],
      ['Output choices', 'Setup → Light Connection',
        '<ul><li><b>Simulation</b>: values are shown on the website only.</li><li><b>Open DMX via bridge</b>: pyftdi through a small sudo program that listens only on this Mac. Needed on macOS, whose own FTDI driver sends no usable DMX break.</li><li><b>macOS serial</b>, <b>Art-Net</b>, and <b>Open DMX on the Pi</b>.</li></ul>'],
      ['DMX monitor and health', 'Setup → DMX',
        '<p>All 512 channels live, frames per second, errors, and an adapter status line for the Pi and for the Mac serial port.</p>'],
      ['Standalone DMX test', 'tools/dmx_test.py',
        '<p>Sweeps channels 1 to 4 or sets a channel, without the tracker. Ctrl+C stops and sends zeros.</p>']
    ],
    'Stage map': [
      ['Drawing tools', 'Setup → Stage Map',
        '<p>Rect, oval, polygon, line, circle and text on layers: stage, house, wall, prop, note. Pan, zoom, snap grid, rulers, scale bar, duplicate, undo and redo. It works with touch and saves by itself half a second after a change.</p>'],
      ['Real scale', 'Scale tool',
        '<p>Draw roughly, then pick two points and type the real distance. Shapes, light pins and the camera rescale together. Heights are measured from the house floor.</p>'],
      ['Light pins and aim beams', 'Map',
        '<p>Place lights, set aim surface height and beam angle, and draw where each one points to work out coverage. Add fixed 1-channel lights.</p>'],
      ['Tracking helps', 'Map in tracking',
        '<ul><li><b>Aim height</b>, <b>map zones</b>, <b>impossible positions</b> (flag or ignore), <b>behind a wall</b>, <b>camera field of view</b>, <b>live view</b>, <b>coverage</b>, <b>coverage-aware</b>.</li><li>One master switch, or <code>--no-map-assist</code> for one run.</li></ul>'],
      ['Checks and "What the map is doing"', 'Map panel',
        '<p>Plain-words checks: missing heights, a platform hidden inside a taller stage, an uncalibrated camera. Counters show what each help did, so you can turn them off one at a time to find a problem.</p>'],
      ['Send light tool', 'Map',
        '<p>Click the map to point a moving light at that spot.</p>']
    ],
    'Raspberry Pi': [
      ['Timestamped stream', 'dmxcam-stream',
        '<p>The webcam\'s JPEG frames pass through unchanged, so the Pi uses almost no CPU. A viewer that falls behind skips frames. Endpoints: video, shot, small substream, time, controls, clips, health.</p>'],
      ['Delay readout', 'Run page, Pi page',
        '<p>Milliseconds from capture to the computer, and until people are found. The tracker reads the stream itself, because OpenCV drops per-frame headers.</p>'],
      ['Live preview and rehearsal recorder', 'Pi page',
        '<p>A small, slower preview from the Pi. The Pi keeps the last minute of video: <em>Save clip</em> keeps the last N seconds, <em>Copy to this computer</em> puts it in the videos folder.</p>'],
      ['Camera exposure', 'Pi page',
        '<p>Fixed or auto exposure, exposure time and gain, applied live and kept after a restart. Fixed is best for light calibration. A deliberate change doesn\'t raise the "something else is adjusting" warning.</p>'],
      ['Health warnings and heat banner', 'Pi page, every page',
        '<p>Auto exposure on, exposure drifting, burnt-out picture (5% or more pure white), dropped frames or a 150 ms gap, weak Wi-Fi (-75 dBm or worse), under-voltage, heat. Heat shows as a big banner on every page: orange at 75 °C, flashing red at 80 °C.</p>'],
      ['DMX on the Pi', 'dmxcam-dmx',
        '<p>Art-Net in, USB-DMX out, about 40 refreshes a second. No sudo and no bridge on the Mac. Failsafe modes: <b>hold</b> (default), <b>blackout</b> (fade everything to 0 and swing moving heads to pan 0, tilt 0), or <b>preset</b> (fade only the listed channels, such as dimmers). <em>Fill from my lights\' dimmers</em> lists the right channels.</p>'],
      ['Signed DMX', 'Pi page → pair',
        '<p>The tracker makes a secret, keeps it in its private config, and writes it to the Pi over SSH. Each packet gets 36 bytes: a session number, a counter and the first 16 bytes of an HMAC-SHA256. The Pi drops unsigned or older packets. Pairing again shuts out the previous computer. Signing costs about 0.002 ms per packet.</p>'],
      ['Find and manage the Pi', 'Pi page, tools/',
        '<p>Find by <code>dmxcam.local</code>, by a scan of the local network, or by Raspberry Pi hardware addresses. Add and remove Wi-Fi networks with priorities. Restart and shut down. Deploy from the Mac with one script that runs checks and tests first.</p>']
    ],
    'Operating': [
      ['Login', 'auth.py',
        '<ul><li>One account. The password is stored as a scrypt hash, and a random secret signs session cookies.</li><li>The login is created on the computer itself. A tablet logs in once and stays in for 30 days.</li><li>10 wrong attempts lock a device out for 5 minutes. <em>Change login</em> logs out every other device.</li><li>The guard covers every route and WebSocket except login and setup.</li></ul>'],
      ['Config in files you can commit', 'config/',
        '<p>Settings, lights, calibration, zones, scenes and maps are JSON. Passwords never go into the rig file. The camera password and login live in files that git ignores.</p>'],
      ['Help on the page', 'UI',
        '<p>Every control says what it does, its unit and its default value, in plain words on the page. Settings that inherit a value say which one and what it is now.</p>'],
      ['AI setup review', 'Run page',
        '<p>One button downloads a zip: a filled-in prompt, an annotated frame and a clean frame. Upload them to an AI chat that reads images and ask it to follow the prompt. The zip is made only when you press the button.</p>'],
      ['Tests and experiments', 'tests/, experiments/',
        '<p>14 test files that need no hardware. Experiments replay a clip through the tracker and score following with and without the identity guard, make contact sheets with IDs, and compare followers.</p>'],
      ['Keyboard shortcuts', 'Run page',
        '<p><kbd>Esc</kbd> stop following, <kbd>C</kbd> cursor mode, <kbd>V</kbd> hide video, <kbd>Space</kbd> play and pause recorded video.</p>']
    ]
  };

  function esc(s) { return s; }

  // pipeline
  const pipe = S.$('#pipe'), detail = S.$('#pipeDetail');
  PIPE.forEach(function (p, i) {
    const b = document.createElement('button');
    b.setAttribute('role', 'tab');
    b.innerHTML = '<small>Step ' + p.n + '</small><b>' + p.t + '</b><small style="margin:4px 0 0">' + p.s + '</small>';
    b.addEventListener('click', function () { pick(i); });
    pipe.appendChild(b);
  });
  function pick(i) {
    const p = PIPE[i];
    S.$$('button', pipe).forEach(function (b, k) { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); });
    detail.innerHTML = '<div><h3>' + p.t + '</h3><ul>' + p.body.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>' +
      '<div class="where"><b style="color:var(--text)">Where in the code</b><br>' + p.code.map(function (c) { return '<code>' + c + '</code>'; }).join(' ') +
      '<br><br><b style="color:var(--text)">Where in the app</b><br>' + p.set + '</div>';
  }
  pick(0);

  // features
  const tabs = S.$('#featTabs'), grid = S.$('#featGrid');
  Object.keys(FEATURES).forEach(function (k, i) {
    const b = document.createElement('button');
    b.textContent = k;
    b.setAttribute('role', 'tab');
    b.addEventListener('click', function () { show(k); });
    tabs.appendChild(b);
  });
  function show(k) {
    S.$$('button', tabs).forEach(function (b) { const on = b.textContent === k; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
    grid.innerHTML = FEATURES[k].map(function (f, i) {
      return '<details class="feat"' + (i < 2 ? ' open' : '') + '><summary>' + f[0] + '<span>' + f[1] + '</span></summary><div class="body">' + esc(f[2]) + '</div></details>';
    }).join('');
  }
  show('Tracking');
})();
