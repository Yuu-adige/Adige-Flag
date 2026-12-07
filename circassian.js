(function () {
  var RAMP = ' .:-=+*#%@';
  var WORLD_W = 1200;
  var WORLD_H = 750;
  var FPS = 30;

  var PALETTES = [
    {
      bgDark: '#1b6627',
      bgMain: '#288f38',
      bgLight: '#38b54b',
      gold: '#ffd500',
      goldBright: '#fff480'
    },
    {
      bgDark: '#125940',
      bgMain: '#1c8560',
      bgLight: '#28b080',
      gold: '#ffcc00',
      goldBright: '#fff099'
    },
    {
      bgDark: '#164d1f',
      bgMain: '#21732e',
      bgLight: '#2e9c40',
      gold: '#ffe01a',
      goldBright: '#ffff99'
    }
  ];

  function clamp(v, a, b) {
    if (v < a) return a;
    if (v > b) return b;
    return v;
  }

  function prog(T, start, dur) {
    return clamp((T - start) / dur, 0, 1);
  }

  function easeOut(t) {
    var u = 1 - t;
    return 1 - u * u * u;
  }

  function easeInOut(t) {
    if (t < 0.5) return 4 * t * t * t;
    var u = -2 * t + 2;
    return 1 - (u * u * u) / 2;
  }

  function rad(d) {
    return (d * Math.PI) / 180;
  }

  var T = 0;
  var FLAG_X = 100;
  var FLAG_Y = 75;
  var FLAG_W = 1000;
  var FLAG_H = 600;

  function wave(x, y) {
    var u = clamp((x - FLAG_X) / FLAG_W, 0, 1);
    var amp = 18 * Math.pow(u, 1.15);
    var w1 = Math.sin(u * 4.8 - T * 2.4 + y * 0.002) * amp;
    var w2 = Math.cos(u * 2.2 - T * 1.4) * amp * 0.25;
    var dx = Math.cos(u * 4.8 - T * 2.4) * amp * 0.2;
    return [x + dx, y + w1 + w2];
  }

  function buildScene() {
    var cx = FLAG_X + FLAG_W / 2;
    var stars = [];
    var arcCenterY = FLAG_Y + 510;
    var arcRadius = 405;
    var totalArcDeg = 104;

    for (var i = 0; i < 9; i++) {
      var frac = i / 8;
      var angDeg = -90 - totalArcDeg / 2 + frac * totalArcDeg;
      var a = rad(angDeg);
      stars.push({
        x: cx + Math.cos(a) * arcRadius,
        y: arcCenterY + Math.sin(a) * arcRadius,
        r: 25,
        rot: a + Math.PI / 2,
        start: 1.8 + i * 0.28
      });
    }

    var rowY = FLAG_Y + 235;
    var rowOffsets = [-125, 0, 125];
    for (var j = 0; j < 3; j++) {
      stars.push({
        x: cx + rowOffsets[j],
        y: rowY,
        r: 25,
        rot: 0,
        start: 4.5 + j * 0.35
      });
    }

    var arrowCenterY = FLAG_Y + 415;
    var arrows = [
      { x: cx, y: arrowCenterY, angle: rad(-90), len: 275, start: 5.7 },
      { x: cx, y: arrowCenterY + 5, angle: rad(-128), len: 280, start: 6.3 },
      { x: cx, y: arrowCenterY + 5, angle: rad(-52), len: 280, start: 6.9 }
    ];

    return { stars: stars, arrows: arrows };
  }

  function drawFlagCloth(g, pal) {
    var reveal = easeInOut(prog(T, 0, 2.8));
    if (reveal <= 0) return;

    var currentW = FLAG_W * reveal;
    var slices = 80;
    var sliceW = currentW / slices;

    for (var i = 0; i < slices; i++) {
      var x0 = FLAG_X + i * sliceW;
      var x1 = x0 + sliceW + 1.5;

      var tl = wave(x0, FLAG_Y);
      var tr = wave(x1, FLAG_Y);
      var br = wave(x1, FLAG_Y + FLAG_H);
      var bl = wave(x0, FLAG_Y + FLAG_H);

      var slope = (tr[1] - tl[1]) / sliceW;
      var col = pal.bgMain;
      if (slope > 0.04) col = pal.bgDark;
      else if (slope < -0.04) col = pal.bgLight;

      g.beginPath();
      g.moveTo(tl[0], tl[1]);
      g.lineTo(tr[0], tr[1]);
      g.lineTo(br[0], br[1]);
      g.lineTo(bl[0], bl[1]);
      g.closePath();
      g.fillStyle = col;
      g.fill();
    }

    g.strokeStyle = pal.bgLight;
    g.lineWidth = 6;
    g.beginPath();
    for (var j = 0; j <= slices; j++) {
      var pTop = wave(FLAG_X + j * sliceW, FLAG_Y);
      if (j === 0) g.moveTo(pTop[0], pTop[1]);
      else g.lineTo(pTop[0], pTop[1]);
    }
    for (var k = slices; k >= 0; k--) {
      var pBot = wave(FLAG_X + k * sliceW, FLAG_Y + FLAG_H);
      g.lineTo(pBot[0], pBot[1]);
    }
    g.closePath();
    g.stroke();
  }

  function drawStar(g, star, pal) {
    var p = easeOut(prog(T, star.start, 1.1));
    if (p <= 0) return;

    var pos = wave(star.x, star.y);
    var outerR = star.r * p;
    var innerR = outerR * 0.42;

    g.save();
    g.translate(pos[0], pos[1]);
    g.rotate(star.rot);

    g.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 === 0 ? outerR : innerR;
      var a = -Math.PI / 2 + (i * Math.PI) / 5;
      var px = Math.cos(a) * r;
      var py = Math.sin(a) * r;
      if (i === 0) g.moveTo(px, py);
      else g.lineTo(px, py);
    }
    g.closePath();

    g.fillStyle = pal.goldBright;
    g.fill();
    g.strokeStyle = pal.gold;
    g.lineWidth = 3;
    g.stroke();
    g.restore();
  }

  function drawArrow(g, arr, pal) {
    var p = easeOut(prog(T, arr.start, 1.4));
    if (p <= 0) return;

    var halfLen = (arr.len / 2) * p;
    var cos = Math.cos(arr.angle);
    var sin = Math.sin(arr.angle);

    var tail = wave(arr.x - cos * halfLen, arr.y - sin * halfLen);
    var tip = wave(arr.x + cos * halfLen, arr.y + sin * halfLen);

    var dx = tip[0] - tail[0];
    var dy = tip[1] - tail[1];
    var ang = Math.atan2(dy, dx);
    var dist = Math.sqrt(dx * dx + dy * dy);

    g.save();
    g.translate(tail[0], tail[1]);
    g.rotate(ang);

    g.strokeStyle = pal.goldBright;
    g.lineWidth = 8.5;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(dist - 14, 0);
    g.stroke();

    var headLen = 30 * p;
    var headW = 15 * p;
    g.fillStyle = pal.goldBright;
    g.beginPath();
    g.moveTo(dist, 0);
    g.lineTo(dist - headLen, -headW);
    g.lineTo(dist - headLen * 0.78, 0);
    g.lineTo(dist - headLen, headW);
    g.closePath();
    g.fill();

    var fletchLen = 38 * p;
    var fletchW = 14 * p;
    g.fillStyle = pal.gold;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-8 * p, -fletchW);
    g.lineTo(fletchLen, -fletchW);
    g.lineTo(fletchLen + 10 * p, 0);
    g.lineTo(fletchLen, fletchW);
    g.lineTo(-8 * p, fletchW);
    g.closePath();
    g.fill();

    g.restore();
  }

  function drawScene(g, S, pal) {
    drawFlagCloth(g, pal);
    for (var i = 0; i < S.stars.length; i++) {
      drawStar(g, S.stars[i], pal);
    }
    for (var j = 0; j < S.arrows.length; j++) {
      drawArrow(g, S.arrows[j], pal);
    }
  }

  var screen = document.getElementById('screen');
  var sctx = screen.getContext('2d');
  var off = document.createElement('canvas');
  var octx = off.getContext('2d', { willReadFrequently: true });

  var cols = 0;
  var rows = 0;
  var cellW = 0;
  var cellH = 0;
  var fontSize = 0;
  var dpr = 1;
  var styleCache = {};

  function getStyle(r, g, b) {
    var key = (r << 16) | (g << 8) | b;
    var s = styleCache[key];
    if (!s) {
      s = 'rgb(' + r + ',' + g + ',' + b + ')';
      styleCache[key] = s;
    }
    return s;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = window.innerWidth;
    var h = window.innerHeight;
    var minDim = Math.min(w / 145, h / 95);
    fontSize = clamp(Math.floor(minDim), 5, 9);
    sctx.font = 'bold ' + fontSize + 'px monospace';
    cellW = sctx.measureText('M').width || fontSize * 0.6;
    cellH = fontSize;
    screen.width = Math.floor(w * dpr);
    screen.height = Math.floor(h * dpr);
    cols = Math.ceil(w / cellW);
    rows = Math.ceil(h / cellH);
    off.width = cols;
    off.height = rows;
  }

  function render(S, pal) {
    var aspect = cellH / cellW;
    var sx = Math.min(cols / WORLD_W, (rows * aspect) / WORLD_H) * 0.94;
    var tx = (cols - WORLD_W * sx) / 2;
    var ty = (rows - (WORLD_H * sx) / aspect) / 2;

    octx.setTransform(1, 0, 0, 1, 0, 0);
    octx.fillStyle = '#000';
    octx.fillRect(0, 0, cols, rows);
    octx.setTransform(sx, 0, 0, sx / aspect, tx, ty);

    drawScene(octx, S, pal);

    var img = octx.getImageData(0, 0, cols, rows);
    var data = img.data;

    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sctx.fillStyle = '#000';
    sctx.fillRect(0, 0, screen.width, screen.height);

    var blurPx = Math.max(1, Math.round(cellH * 0.22));
    sctx.save();
    sctx.globalAlpha = 0.28;
    sctx.filter = 'blur(' + blurPx + 'px)';
    sctx.imageSmoothingEnabled = true;
    sctx.drawImage(off, 0, 0, cols * cellW, rows * cellH);
    sctx.restore();

    sctx.textBaseline = 'top';
    var n = RAMP.length - 1;
    var flick = Math.floor(T * 5);

    for (var y = 0; y < rows; y++) {
      for (var x = 0; x < cols; x++) {
        var i = (y * cols + x) * 4;
        var r = data[i];
        var g = data[i + 1];
        var b = data[i + 2];
        var m = Math.max(r, g, b);
        if (m < 14) continue;

        var v = m / 255;
        var h = ((x * 73856093) ^ (y * 19349663) ^ (flick * 83492791)) >>> 0;
        var j = 0;
        if (h % 11 === 0) j = (h & 8) ? 1 : -1;

        var idx = clamp(Math.round(Math.pow(v, 0.55) * n) + j, 2, n);
        var k = Math.min(1.45, (75 + 215 * v) / m);

        var cr = Math.min(255, (r * k) | 0) & 0xf8;
        var cg = Math.min(255, (g * k) | 0) & 0xf8;
        var cb = Math.min(255, (b * k) | 0) & 0xf8;

        sctx.fillStyle = getStyle(cr, cg, cb);
        sctx.fillText(RAMP[idx], x * cellW, y * cellH);
      }
    }
  }

  var S = buildScene();
  var palette = 0;
  var t0 = performance.now();
  var last = 0;

  function frame(now) {
    requestAnimationFrame(frame);
    if (now - last < 1000 / FPS) return;
    last = now;
    T = (now - t0) / 1000;
    render(S, PALETTES[palette]);
  }

  function replay() {
    t0 = performance.now();
  }

  window.addEventListener('resize', resize);
  screen.addEventListener('click', replay);
  window.addEventListener('keydown', function (e) {
    if (e.key === ' ' || e.key === 'r') replay();
    if (e.key === 'p' || e.key === 'c') {
      palette = (palette + 1) % PALETTES.length;
    }
  });

  resize();
  requestAnimationFrame(frame);
})();