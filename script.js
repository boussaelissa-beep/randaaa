(function () {
  /* ---------- Confetti + stars (canvas, behind content) ---------- */
  var canvas = document.getElementById('fx');
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var W, H, pieces = [], stars = [];
  var COLORS = ['#7EC8F0', '#7EC8F0', '#3A506B', '#F5E6CC', '#F5E6CC', '#FFF8ED', '#2ECC71'];

  function init() {
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    var n = Math.min(70, Math.round(W / 14));
    pieces = [];
    for (var i = 0; i < n; i++) {
      pieces.push({
        x: Math.random() * W,
        y: Math.random() * H,
        w: 5 + Math.random() * 5,
        h: 8 + Math.random() * 8,
        vy: 0.6 + Math.random() * 1.1,
        sway: Math.random() * 6.28,
        rot: Math.random() * 6.28,
        vr: (Math.random() - 0.5) * 0.06,
        c: COLORS[Math.floor(Math.random() * COLORS.length)]
      });
    }
    stars = [];
    for (var j = 0; j < 55; j++) {
      var green = Math.random() < 0.15;
      stars.push({
        x: Math.random() * W,
        y: Math.random() * H,
        r: green ? 1.5 : Math.random() * 1 + 0.3,
        g: green,
        p: Math.random() * 6.28,
        s: 0.5 + Math.random() * 1.5
      });
    }
  }

  function frame(t) {
    ctx.clearRect(0, 0, W, H);

    stars.forEach(function (s) {
      var a = 0.3 + 0.7 * Math.abs(Math.sin(t / 1000 * s.s + s.p));
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, 6.28);
      if (s.g) {
        ctx.fillStyle = 'rgba(46,204,113,' + a + ')';
        ctx.shadowColor = '#2ECC71';
        ctx.shadowBlur = 10;
      } else {
        ctx.fillStyle = 'rgba(245,230,204,' + (a * 0.8) + ')';
        ctx.shadowBlur = 0;
      }
      ctx.fill();
    });
    ctx.shadowBlur = 0;

    pieces.forEach(function (p) {
      p.y += p.vy;
      p.x += Math.sin(t / 900 + p.sway) * 0.5;
      p.rot += p.vr;
      if (p.y > H + 20) { p.y = -20; p.x = Math.random() * W; }
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
      ctx.restore();
    });

    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', init);
  init();
  requestAnimationFrame(frame);

  /* ---------- Photo fallback ---------- */
  var photo = document.getElementById('giftPhoto');
  var fallbacks = [
    'https://images.unsplash.com/photo-1519681393784-d120267933ba?auto=format&fit=crop&w=800&q=80',
    'https://picsum.photos/seed/birthday/800/1000'
  ];
  var fbIndex = 0;
  function useFallback() {
    if (fbIndex < fallbacks.length) {
      photo.src = fallbacks[fbIndex++];
    }
  }
  photo.addEventListener('error', useFallback);
  if (photo.complete && photo.naturalWidth === 0) useFallback();

  /* ---------- Music: Happy Birthday generated in code (no mp3 needed) ---------- */
  var msg = document.getElementById('musicMsg');
  var playBtn = document.getElementById('playBtn');
  var pauseBtn = document.getElementById('pauseBtn');

  var AudioCtx = window.AudioContext || window.webkitAudioContext;
  var actx = null;
  var master = null;
  var timer = null;
  var nextTime = 0;

  // note frequencies (Hz)
  var N = {
    G4: 392.00, A4: 440.00, B4: 493.88, C5: 523.25,
    D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99
  };

  // [note, beats]
  var TUNE = [
    ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['C5', 1], ['B4', 2],
    ['G4', 0.75], ['G4', 0.25], ['A4', 1], ['G4', 1], ['D5', 1], ['C5', 2],
    ['G4', 0.75], ['G4', 0.25], ['G5', 1], ['E5', 1], ['C5', 1], ['B4', 1], ['A4', 1],
    ['F5', 0.75], ['F5', 0.25], ['E5', 1], ['C5', 1], ['D5', 1], ['C5', 2]
  ];
  var BEAT = 0.5;      // seconds per beat (tempo)
  var GAP = 1.8;       // pause before the song repeats

  function tune() {
    var total = 0;
    TUNE.forEach(function (n) { total += n[1] * BEAT; });
    return total;
  }

  function tone(freq, start, dur) {
    // soft music-box style: sine + quiet octave, quick attack, gentle decay
    [[1, 0.5], [2, 0.12]].forEach(function (h) {
      var osc = actx.createOscillator();
      var g = actx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq * h[0];
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(h[1], start + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur * 1.6);
      osc.connect(g);
      g.connect(master);
      osc.start(start);
      osc.stop(start + dur * 1.6 + 0.05);
    });
  }

  function scheduleTune(startAt) {
    var t = startAt;
    TUNE.forEach(function (n) {
      var d = n[1] * BEAT;
      tone(N[n[0]], t, Math.max(d, 0.3));
      t += d;
    });
  }

  function ensureAudio() {
    if (!AudioCtx) return false;
    if (!actx) {
      actx = new AudioCtx();
      master = actx.createGain();
      master.gain.value = 0.35;
      master.connect(actx.destination);
    }
    return true;
  }

  function playMusic() {
    if (!ensureAudio()) {
      msg.textContent = 'Audio not supported in this browser';
      return;
    }
    // must be called directly from a click/tap (mobile rule)
    actx.resume();
    msg.textContent = '';

    if (!timer) {
      nextTime = actx.currentTime + 0.15;
      var loopLen = tune() + GAP;
      timer = setInterval(function () {
        // keeps scheduling the next repeat just before it is needed
        while (nextTime < actx.currentTime + 2) {
          scheduleTune(nextTime);
          nextTime += loopLen;
        }
      }, 250);
      // first schedule immediately
      scheduleTune(nextTime);
      nextTime += loopLen;
    }
  }

  function pauseMusic() {
    if (actx) actx.suspend();
  }

  playBtn.addEventListener('click', playMusic);
  pauseBtn.addEventListener('click', pauseMusic);

  /* ---------- Open the gift ---------- */
  var welcome = document.getElementById('welcome');
  var gift = document.getElementById('gift');
  var player = document.getElementById('player');

  document.getElementById('openBtn').addEventListener('click', function () {
    playMusic();                       // directly inside the click
    gift.hidden = false;
    player.hidden = false;
    welcome.classList.add('out');
    window.scrollTo(0, 0);
    setTimeout(function () { welcome.hidden = true; }, 700);
  });
})();