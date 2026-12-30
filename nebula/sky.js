(async () => {
  const cv = document.getElementById('c'), ctx = cv.getContext('2d');
  const en = document.documentElement.lang === 'en';
  const touch = matchMedia('(hover: none)').matches;
  if (touch) document.getElementById('hint').textContent = en ? 'Tap a star. Red rings play recordings.' : 'Коснись звезды. Красные кольца — голос';
  let W, H, DPR, cx, cy, R, neb;
  let cam = .02, introT = null, px = 0, py = 0;
  const Snd = (() => {
    let ac = null, master, verb, pad, padGain, muted = false;
    const mf = m => 440 * Math.pow(2, (m - 69) / 12);
    const CHORDS = [[38, 45, 53, 60, 64], [34, 46, 53, 57, 62], [41, 48, 57, 60, 67], [43, 50, 55, 62, 64]];
    const PENTA = [62, 65, 67, 69, 72, 74, 77, 79, 81, 84, 86, 89];
    function impulse(sec) {
      const len = ac.sampleRate * sec, b = ac.createBuffer(2, len, ac.sampleRate);
      for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
      return b;
    }
    function chord(notes, t, dur) {
      notes.forEach((m, k) => {
        [-6, 6].forEach((det, j) => {
          const o = ac.createOscillator(), g = ac.createGain();
          o.type = j ? 'sawtooth' : 'triangle'; o.frequency.value = mf(m); o.detune.value = det + (Math.random() * 4 - 2);
          const peak = (j ? .05 : .11) / (1 + k * .25);
          g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + 5); g.gain.setValueAtTime(peak, t + dur - 6); g.gain.linearRampToValueAtTime(0, t + dur + 2);
          o.connect(g).connect(pad); o.start(t); o.stop(t + dur + 2.2);
        });
      });
    }
    function bell(m, vol, pan, t) {
      t = t || ac.currentTime;
      const p = ac.createStereoPanner(); p.pan.value = pan; p.connect(master); p.connect(verb);
      [[1, 1], [2.76, .25], [5.4, .08]].forEach(([k, a]) => {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = mf(m) * k;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * a, t + .015); g.gain.exponentialRampToValueAtTime(.0001, t + 4.5 / k);
        o.connect(g).connect(p); o.start(t); o.stop(t + 4.6);
      });
    }
    function noise(sec) {
      const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const n = ac.createBufferSource(); n.buffer = b; return n;
    }
    let ci = 0;
    function loop() {
      if (!ac) return;
      chord(CHORDS[ci++ % CHORDS.length], ac.currentTime + .1, 16);
      setTimeout(loop, 13000);
    }
    function sparkle() {
      if (!ac) return;
      if (!document.hidden) bell(PENTA[Math.floor(Math.random() * PENTA.length)], .05 + Math.random() * .05, Math.random() * 1.6 - .8);
      setTimeout(sparkle, 2500 + Math.random() * 6500);
    }
    return {
      get on() { return !!ac && !muted; },
      start() {
        if (ac) return;
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = 0; master.connect(ac.destination);
        master.gain.linearRampToValueAtTime(.6, ac.currentTime + 5);
        verb = ac.createConvolver(); verb.buffer = impulse(6);
        const wet = ac.createGain(); wet.gain.value = .8; verb.connect(wet).connect(master);
        pad = ac.createBiquadFilter(); pad.type = 'lowpass'; pad.frequency.value = 800; pad.Q.value = .8;
        padGain = ac.createGain(); padGain.gain.value = .5; pad.connect(padGain); padGain.connect(master); padGain.connect(verb);
        const lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = .04; lg.gain.value = 450; lfo.connect(lg).connect(pad.frequency); lfo.start();
        const sub = ac.createOscillator(), sg = ac.createGain(); sub.frequency.value = mf(26); sg.gain.value = .07; sub.connect(sg).connect(padGain); sub.start();
        const n = noise(4), nf = ac.createBiquadFilter(), ng = ac.createGain();
        n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 500; nf.Q.value = .6; ng.gain.value = .012;
        const nl = ac.createOscillator(), nlg = ac.createGain(); nl.frequency.value = .07; nlg.gain.value = .01; nl.connect(nlg).connect(ng.gain); nl.start();
        n.connect(nf).connect(ng).connect(verb); n.start();
        loop(); setTimeout(sparkle, 3000);
        bell(74, .12, 0, ac.currentTime + .4); bell(81, .08, -.4, ac.currentTime + 1.1); bell(86, .06, .4, ac.currentTime + 1.9);
      },
      toggle() {
        if (!ac) { this.start(); muted = false; return true; }
        muted = !muted;
        master.gain.cancelScheduledValues(ac.currentTime);
        master.gain.linearRampToValueAtTime(muted ? 0 : .6, ac.currentTime + .8);
        return !muted;
      },
      chime(r) { if (this.on) bell(PENTA[Math.max(0, Math.min(PENTA.length - 1, Math.round((1 - r) * (PENTA.length - 1))))], .1, Math.random() * .8 - .4); },
      whoosh(up) {
        if (!this.on) return;
        const n = noise(1.2), f = ac.createBiquadFilter(), g = ac.createGain(), t = ac.currentTime;
        f.type = 'bandpass'; f.Q.value = 1.2;
        f.frequency.setValueAtTime(up ? 180 : 2400, t); f.frequency.exponentialRampToValueAtTime(up ? 2600 : 160, t + (up ? .7 : .5));
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(up ? .18 : .1, t + .15); g.gain.exponentialRampToValueAtTime(.001, t + 1.1);
        n.connect(f).connect(g); g.connect(master); g.connect(verb); n.start(t); n.stop(t + 1.2);
        if (up) bell(PENTA[2 + Math.floor(Math.random() * 5)], .08, 0, t + .55);
      },
      duck(v) { if (ac) { padGain.gain.cancelScheduledValues(ac.currentTime); padGain.gain.linearRampToValueAtTime(v ? .14 : .5, ac.currentTime + 1.2); } },
      hush(v) { if (ac && !muted) { master.gain.cancelScheduledValues(ac.currentTime); master.gain.linearRampToValueAtTime(v ? .16 : .6, ac.currentTime + 2.5); } },
      suspend(x) { if (ac) x ? ac.suspend() : ac.resume(); },
    };
  })();
  document.addEventListener('visibilitychange', () => Snd.suspend(document.hidden));

  const rnd = (a, b) => a + Math.random() * (b - a);
  const gauss = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;

  const gate = document.getElementById('gate'), sndBtn = document.getElementById('snd');
  const enterBtn = document.getElementById('enter'), silentBtn = document.getElementById('silent');
  let ready = false, requested = false;
  function reveal() {
    gate.inert = true;
    gate.classList.add('out');
    introT = performance.now();
  }
  function enter(sound) {
    if (requested) return;
    requested = true;
    if (sound) Snd.start(); else sndBtn.classList.add('muted');
    if (ready) return reveal();
    enterBtn.disabled = silentBtn.disabled = true;
    gate.querySelector('p').textContent = en ? 'Loading the artworks…' : 'Загружаю работы…';
  }
  enterBtn.onclick = () => enter(true);
  silentBtn.onclick = () => enter(false);

  let d;
  try {
    d = await loadWorks();
  } catch {
    gate.querySelector('p').textContent = en ? 'Could not load the artworks.' : 'Не удалось загрузить работы.';
    enterBtn.textContent = en ? 'Try again' : 'Попробовать ещё раз';
    enterBtn.disabled = false;
    silentBtn.hidden = true;
    enterBtn.onclick = () => location.reload();
    return;
  }
  const works = d.sections.flatMap(s => s.works.map(w => ({...w, section: s.title})));
  const ARMS = 3, TW = 2.6;
  const stars = works.map((w, i) => {
    const arm = i % ARMS, t = Math.pow(Math.random(), .7);
    return {w, arm, r: .12 + t * .86, off: gauss() * .3, size: w.hidden ? rnd(.7, 1.3) : rnd(1.6, 5), dim: w.hidden ? .45 : 1, ph: rnd(0, 6.28), col: [236, 230, 218], x: 0, y: 0};
  });
  const dust = Array.from({length: 1800}, () => {
    const t = Math.pow(Math.random(), .6), arm = Math.floor(Math.random() * ARMS);
    return {arm, r: .04 + t * 1.05, off: gauss() * (.35 + t * .3), a: rnd(.12, .6), s: rnd(.5, 1.5), ph: rnd(0, 6.28), free: Math.random() < .35, fx: Math.random(), fy: Math.random()};
  });

  const sample = document.createElement('canvas').getContext('2d', {willReadFrequently: true});
  sample.canvas.width = sample.canvas.height = 12;
  stars.forEach(s => {
    const im = new Image();
    im.onload = () => {
      sample.drawImage(im, 0, 0, 12, 12);
      const px = sample.getImageData(0, 0, 12, 12).data;
      let r = 0, g = 0, b = 0, n = 0, best = 0, br = [236, 230, 218];
      for (let k = 0; k < px.length; k += 4) {
        const R_ = px[k], G = px[k + 1], B = px[k + 2], mx = Math.max(R_, G, B), mn = Math.min(R_, G, B), sat = mx ? (mx - mn) / mx : 0;
        r += R_; g += G; b += B; n++;
        if (sat * mx > best) { best = sat * mx; br = [R_, G, B]; }
      }
      const avg = [r / n, g / n, b / n];
      const mix = best > 60 ? br : avg;
      const L = Math.max(...mix) || 1, k = 235 / L;
      s.col = mix.map(v => Math.min(255, Math.round(v * k * .85 + 40)));
    };
    im.src = 'img/' + s.w.img + '_s.jpg' + (s.w.v ? '?v=' + s.w.v : '');
    s.im = im;
  });

  // Orient the same spiral along the long axis of a phone.
  let portrait = false;
  function orbit(angle, radius) {
    const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius * .62;
    return portrait ? [-y, x] : [x, y];
  }
  function nebula() {
    const c = document.createElement('canvas'); c.width = W; c.height = H;
    const g = c.getContext('2d');
    g.fillStyle = '#05050a'; g.fillRect(0, 0, W, H);
    g.globalCompositeOperation = 'lighter';
    const tints = [[70, 40, 120], [30, 60, 110], [120, 45, 70], [40, 90, 100], [90, 70, 40]];
    for (let i = 0; i < 70; i++) {
      const arm = i % ARMS, t = Math.random(), ang = arm * 2 * Math.PI / ARMS + t * TW * Math.PI;
      const rr = (.1 + t * .95) * R, [dx, dy] = orbit(ang, rr);
      const x = cx + dx + gauss() * R * .12, y = cy + dy + gauss() * R * .12;
      const rad = rnd(.08, .32) * R, [a, b, cc] = tints[i % tints.length];
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, `rgba(${a},${b},${cc},${rnd(.05, .13)})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    const core = g.createRadialGradient(cx, cy, 0, cx, cy, R * .35);
    core.addColorStop(0, 'rgba(255,225,190,.22)'); core.addColorStop(.4, 'rgba(160,110,140,.08)'); core.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = core; g.fillRect(0, 0, W, H);
    return c;
  }
  function resize() {
    DPR = Math.min(devicePixelRatio || 1, 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    portrait = H > W * 1.18;
    cx = W / 2; cy = portrait ? H * .47 : H / 2;
    R = portrait ? Math.min(W * .79, (H - 150) * .5) : Math.min(W, H * 1.5) * .5;
    neb = nebula();
  }
  resize(); addEventListener('resize', resize);

  let bk = 0;
  const pos = (arm, r, off, rot) => {
    const ang = arm * 2 * Math.PI / ARMS + r * TW * Math.PI + off + rot / (0.35 + r);
    const rr = r * R * cam * (1 + .1 * bk), d = .3 + r;
    const [dx, dy] = orbit(ang, rr);
    return [cx + px * d + dx, cy + py * d + dy];
  };


  const VOICES = [
    {t: 'О пространстве', q: 'Материи не существует. Существует информация о материи, записанная в пространстве.', src: 'audio/prostranstvo.m4a', id: 'prostranstvo', arm: 0},
    {t: 'Идея свободы — ложная идея', q: 'Абсолютная свобода должна подразумевать абсолютное знание.', src: 'audio/svoboda.m4a', id: 'svoboda', arm: 1},
    {t: 'О личности', q: 'Может быть, личность — не начальный, априорный этап, а финальный.', src: 'audio/lichnost.m4a', id: 'lichnost', arm: 2},
    {t: 'Танец', q: 'Ты начинай — партнер-пространство поведет.', src: 'audio/stihi-tanec.mp3', href: 'stihi.html#s1', yr: 'стихи, 2014', arm: 0, r: .34},
    {t: '***', q: 'Стоять ногами у себя на голове.', src: 'audio/stihi-zvezdy.mp3', href: 'stihi.html#s2', yr: 'стихи, 2011', arm: 1, r: .42},
    {t: 'Блоги пали', q: 'Блоги пали, туманы бали, пытаясь прозреть.', src: 'audio/stihi-blogi.mp3', href: 'stihi.html#s3', yr: 'стихи, 2022', arm: 2, r: .3},
    {t: 'Голос в голове', q: 'Я в голове слышу голос. И он называется Богом.', src: 'audio/stihi-golos.mp3', href: 'stihi.html#s4', yr: 'стихи, 2014', arm: 0, r: .58},
    {t: 'Хаму в очереди', q: 'Душой вы обрасти забыли.', src: 'audio/stihi-hamu.mp3', href: 'stihi.html#s5', yr: 'стихи, 2014', arm: 2, r: .52},
  ].map(v => ({r: .07, ...v, voice: true, x: 0, y: 0}));
  if (en) {
    const readings = [
      ['On Space', 'Matter does not exist. What exists is information about matter, recorded in space.'],
      ['The Idea of Freedom Is False', 'Absolute freedom would have to imply absolute knowledge.'],
      ['On Personality', 'Perhaps personality is the final stage, rather than the first, the a priori one.'],
      ['Dance', 'You begin. Space, your partner, will lead.'],
      ['***', 'To stand with both feet on your own head.'],
      ['The Blogs Fell', 'The blogs fell, the mists of Bali straining to see.'],
      ['A Voice in My Head', 'I hear a voice inside my head. It goes by the name of God.'],
      ['To the Lout in the Queue', 'You forgot to grow a soul.']
    ];
    VOICES.forEach((v, i) => {
      [v.t, v.q] = readings[i];
      if (v.yr) v.yr = v.yr.replace('стихи', 'poetry');
      v.href = v.href ? '/en/' + v.href : '/zapisi-en.html#' + v.id;
    });
  }
  const voiceBox = document.getElementById('voice');
  let playing = null, audio = null;
  function voiceLabel(v, play) {
    if (!v) { if (!playing) voiceBox.classList.remove('show'); return; }
    voiceBox.querySelector('b').textContent = v.t;
    voiceBox.querySelector('span').textContent = v.q;
    voiceBox.querySelector('small').innerHTML = en
      ? (v.yr || 'voice, 2020') + (play ? ' · <a href="' + v.href + '">Read in English</a> · Tap the ring again to stop' : ' · Play in Russian')
      : play ? (v.yr || 'голос, 2020') + ' · <a href="' + (v.href || 'zapisi.html#' + v.id) + '">читать</a> · нажми на кольцо ещё раз, чтобы остановить' : (v.yr || 'запись 2020') + ' · нажми, чтобы услышать голос';
    voiceBox.classList.add('show'); voiceBox.classList.toggle('play', !!play);
  }
  function playVoice(v) {
    if (audio) { audio.pause(); audio = null; }
    if (playing === v) { playing = null; Snd.duck(false); voiceLabel(null); return; }
    playing = v; audio = new Audio(v.src); audio.play();
    audio.onended = () => { playing = null; Snd.duck(false); voiceLabel(null); };
    Snd.duck(true); voiceLabel(v, true);
  }
  const pauseBtn = document.getElementById('pause'), breathBox = document.getElementById('breath');
  const IN = 4000, HOLD = 2000, OUT = 6000, CYC = IN + HOLD + OUT, TIMES = 3;
  let br0 = null, word = '';
  function say(w) { if (w === word) return; word = w; breathBox.classList.remove('show'); if (w) setTimeout(() => { if (word === w) { breathBox.textContent = w; breathBox.classList.add('show'); } }, 250); }
  function breathe(now) {
    if (br0 === null) return 0;
    const t = performance.now() - br0;
    if (t >= CYC * TIMES) { stopPause(); return 0; }
    const c = t % CYC;
    pauseBtn.querySelector('i').style.transform = 'scale(' + (1 + 1.2 * bk) + ')';
    if (c < IN) { say(en ? 'breathe in' : 'вдох'); return .5 - .5 * Math.cos(Math.PI * c / IN); }
    if (c < IN + HOLD) { say(en ? 'hold' : 'задержи'); return 1; }
    say(en ? 'breathe out' : 'выдох'); return .5 + .5 * Math.cos(Math.PI * (c - IN - HOLD) / OUT);
  }
  function startPause() {
    if (opened) close();
    if (playing) playVoice(playing);
    br0 = performance.now(); pauseBtn.classList.add('on'); Snd.hush(true);
  }
  function stopPause() {
    br0 = null; pauseBtn.classList.remove('on'); pauseBtn.querySelector('i').style.transform = ''; say(''); Snd.hush(false);
  }
  pauseBtn.onclick = () => br0 === null ? startPause() : stopPause();
  // Сердце — Холтер 11–12.11.2026: средний пульс по часам суток и две ленты, где подписан каждый удар
  const HR = [75, 78, 76, 74, 73, 74, 90, 106, 122, 117, 111, 103, 105, 113, 108, 101, 101, 101, 107, 112, 118, 116, 115, 80];
  const JIT = [[125, 127, 127, 127, 130, 129, 129, 132, 133, 133, 133, 135, 135, 136, 139, 139], [146, 144, 146, 147, 147, 146, 147, 147, 149, 149, 147, 149, 150, 150, 150, 150, 150, 152]]
    .flatMap(a => a.map((v, i) => v / ((a[Math.max(0, i - 1)] + v + a[Math.min(a.length - 1, i + 1)]) / 3)));
  const G = (x, m, s) => Math.exp(-((x - m) ** 2) / (2 * s * s));
  const ecg = f => .12 * G(f, .9, .03) - .12 * G(f, .06, .008) + G(f, .08, .009) - .28 * G(f, .1, .008) + .3 * G(f, .32, .05);
  const titleDot = document.querySelector('.title h1 i'), trace = [];
  let beat0 = performance.now(), rr = 1000, jk = 0, hb = 0;
  function heart(now) {
    while (now - beat0 >= rr) {
      beat0 += rr;
      const h = new Date().getHours(), m = new Date().getMinutes() / 60;
      rr = 60000 / ((HR[h] * (1 - m) + HR[(h + 1) % 24] * m) * JIT[jk++ % JIT.length]);
    }
    const f = (now - beat0) / rr;
    hb = .5 - .5 * Math.cos(2 * Math.PI * ((f + .4) % 1));
    titleDot.style.transform = 'scale(' + (1 + .7 * (G(f, .08, .035) + .35 * G(f, .32, .06))) + ')';
    trace.push(ecg(f));
    if (trace.length > 900) trace.shift();
  }
  const shooting = [];
  let rot = 0, speed = 1, target = 1, last = performance.now(), hover = null, hoverT = 0, opened = null, mx = -1e4, my = -1e4;
  function frame(now) {
    const dt = Math.min(50, now - last); last = now;
    bk = breathe(now);
    heart(now);
    speed += ((br0 === null ? target : .25) - speed) * .06;
    if (introT !== null) { const t = Math.min(1, (now - introT) / 4200); cam = .02 + .98 * (1 - Math.pow(1 - t, 3)); }
    rot += dt * .000028 * speed + dt * .0011 * (1 - cam);
    const tx = !portrait && mx > -1e3 && !opened ? (mx - W / 2) * -.03 : 0, ty = my > -1e3 && !opened ? (my - H / 2) * -.03 : 0;
    px += (tx - px) * .03; py += (ty - py) * .03;
    // Three unequal arms rotate around the core. Centre their visible span
    // on narrow screens and apply the same camera to dust and voice rings.
    cx = W / 2;
    let left = W, right = 0;
    for (const s of stars) {
      [s.x, s.y] = pos(s.arm, s.r, s.off, rot);
      if (portrait) {
        left = Math.min(left, s.x);
        right = Math.max(right, s.x);
      }
    }
    const mid = (left + right) / 2;
    const scaleX = portrait ? Math.min(1, (W - 36) / Math.max(1, right - left)) : 1;
    const projectX = x => W / 2 + (x - mid) * scaleX;
    const shift = portrait ? projectX(cx) - cx : 0;
    ctx.fillStyle = '#05050a'; ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = .25 + .75 * cam;
    ctx.drawImage(neb, px * .4 + Math.max(-20, Math.min(20, shift)) - 20, py * .4 - 20, W + 40, H + 40);
    ctx.globalCompositeOperation = 'lighter';
    if (bk > 0) { ctx.globalAlpha = .55 * bk; ctx.drawImage(neb, px * .4 + Math.max(-20, Math.min(20, shift)) - 20, py * .4 - 20, W + 40, H + 40); }
    ctx.globalAlpha = 1;
    for (const p of dust) {
      let x, y;
      if (p.free) { x = p.fx * W + px * 1.6; y = p.fy * H + py * 1.6; } else [x, y] = pos(p.arm, p.r, p.off, rot);
      const a = p.a * (.7 + .3 * Math.sin(now * .001 + p.ph)) * (1 + .9 * bk);
      ctx.fillStyle = `rgba(220,215,235,${a})`;
      ctx.fillRect(portrait && !p.free ? projectX(x) : x, y, p.s, p.s);
    }
    for (const s of stars) {
      if (portrait) s.x = projectX(s.x);
      const tw = (.75 + .25 * Math.sin(now * .0016 + s.ph)) * (1 + .35 * bk);
      const on = s === hover || s === opened;
      const sz = s.size * (on ? 2.2 : 1) * (1 + .13 * (hb - .5));
      const [r, g, b] = s.col;
      if (on || s.dim === 1) {
        const gs = sz * 4.5 * (1 + .6 * bk);
        const gr = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, gs);
        gr.addColorStop(0, `rgba(${r},${g},${b},${(on ? .9 : .45) * tw})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = gr; ctx.fillRect(s.x - gs, s.y - gs, gs * 2, gs * 2);
      }
      ctx.fillStyle = `rgba(${Math.min(255, r + 40)},${Math.min(255, g + 40)},${Math.min(255, b + 40)},${tw * (on ? 1 : s.dim)})`;
      ctx.beginPath(); ctx.arc(s.x, s.y, sz / 2, 0, 6.283); ctx.fill();
      if (cam < .97) {
        const k = (1 - cam) * .35;
        ctx.strokeStyle = `rgba(${r},${g},${b},${.5 * (1 - cam)})`; ctx.lineWidth = Math.max(.6, sz * .4);
        ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(s.x + (cx - s.x) * k, s.y + (cy - s.y) * k); ctx.stroke();
      }
    }
    for (const v of VOICES) {
      [v.x, v.y] = pos(v.arm, v.r + .05 * v.arm, 1.1, rot * .3);
      if (portrait) v.x = projectX(v.x);
      const pul = .5 + .5 * Math.sin(now * .0021 + v.arm * 2), on = v === hover || v === playing;
      ctx.strokeStyle = `rgba(224,64,47,${(on ? .9 : .35 + .3 * pul) * cam})`; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(v.x, v.y, 7 + pul * 5 + (on ? 4 : 0), 0, 6.283); ctx.stroke();
      if (v === playing) { const w = (now * .02) % 26; ctx.beginPath(); ctx.arc(v.x, v.y, 18 + w, 0, 6.283); ctx.strokeStyle = `rgba(224,64,47,${.5 - w / 52})`; ctx.stroke(); }
      ctx.fillStyle = `rgba(255,${on ? 120 : 150},${on ? 100 : 130},${cam})`;
      ctx.beginPath(); ctx.arc(v.x, v.y, on ? 3.2 : 2.4, 0, 6.283); ctx.fill();
    }
    if (cam > .9 && Math.random() < dt / 9000) {
      const a = Math.random() * 6.283, sp = .9 + Math.random() * .8;
      shooting.push({x: Math.random() * W, y: Math.random() * H * .7, vx: Math.cos(a) * sp, vy: Math.abs(Math.sin(a)) * sp * .6 + .2, life: 1});
      if (Math.random() < .5) Snd.chime(.05);
    }
    for (let i = shooting.length - 1; i >= 0; i--) {
      const f = shooting[i]; f.life -= dt / 1100; f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.life <= 0) { shooting.splice(i, 1); continue; }
      const gr = ctx.createLinearGradient(f.x, f.y, f.x - f.vx * 120, f.y - f.vy * 120);
      gr.addColorStop(0, `rgba(255,245,230,${f.life})`); gr.addColorStop(1, 'rgba(255,245,230,0)');
      ctx.strokeStyle = gr; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(f.x, f.y); ctx.lineTo(f.x - f.vx * 120, f.y - f.vy * 120); ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = '#000'; ctx.lineWidth = 1; ctx.beginPath();
    for (let i = 0; i < trace.length; i++) { const x = W - (trace.length - 1 - i) * W / 900, y = H - 14 - trace[i] * 16; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
    ctx.globalCompositeOperation = 'lighter';
    if (mx > -1e3 && !opened && !touch) {
      const gl = ctx.createRadialGradient(mx, my, 0, mx, my, 140);
      gl.addColorStop(0, 'rgba(255,230,200,.07)'); gl.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gl; ctx.fillRect(mx - 140, my - 140, 280, 280);
    }
    ctx.globalCompositeOperation = 'source-over';
    if (!touch && !opened && br0 === null) {
      const h = cam > .9 ? nearest(mx, my, 22) : null;
      if (h !== hover) {
        hover = h; hoverT = now; cv.style.cursor = h ? (h.voice ? 'pointer' : 'zoom-in') : 'crosshair';
        if (h && !h.voice) Snd.chime(h.r);
        if (!playing) voiceLabel(h && h.voice ? h : null);
      }
      target = hover ? .08 : 1;
      if (hover && !hover.voice && now - hoverT > 260) open(hover);
    }
    if (opened) follow();
    requestAnimationFrame(frame);
  }
  function nearest(x, y, rad) {
    let best = null, bd = rad * rad;
    for (const v of VOICES) { const dd = (v.x - x) ** 2 + (v.y - y) ** 2; if (dd < bd && dd < (touch ? 18 : 15) ** 2) { bd = dd; best = v; } }
    if (best) return best;
    for (const s of stars) { const dd = (s.x - x) ** 2 + (s.y - y) ** 2; if (dd < bd) { bd = dd; best = s; } }
    return best;
  }

  const zoom = document.getElementById('zoom'), zimg = document.getElementById('zimg'), zcap = document.getElementById('zcap');
  let fw = 0, fh = 0, captionHeight = 0, anim = null, ox = 0, oy = 0;
  function fit(w) {
    const k = Math.min((W * (W < 760 ? .94 : .82)) / w.w,
      Math.min(H * .78, H - captionHeight - 88) / w.h);
    return [w.w * k, w.h * k];
  }
  function layoutImage() {
    if (!opened) return;
    captionHeight = zcap.offsetHeight;
    [fw, fh] = fit(opened.w);
    zimg.style.width = fw + 'px'; zimg.style.height = fh + 'px';
  }
  addEventListener('resize', layoutImage);
  function open(s) {
    opened = s; hover = null; target = 0; ox = mx; oy = my;

    zimg.alt = [s.w.title, s.w.section].filter(Boolean).join(' · ');
    zimg.src = 'img/' + s.w.img + '_s.jpg' + (s.w.v ? '?v=' + s.w.v : '');
    const big = new Image(); big.onload = () => { if (opened === s) zimg.src = big.src; }; big.src = 'img/' + s.w.img + '.jpg' + (s.w.v ? '?v=' + s.w.v : '');

    const meta = [s.w.tech, s.w.year].filter(Boolean).join(', ');
    zcap.innerHTML = (s.w.title ? '<b></b>' : '') + '<span></span>';
    if (s.w.title) zcap.querySelector('b').textContent = s.w.title;
    zcap.querySelector('span').textContent = s.w.section + (meta ? ' · ' + meta : '');
    layoutImage();
    zoom.classList.add('open'); cv.classList.add('dim'); Snd.whoosh(true);
    animate(0, 1, 720, 'cubic-bezier(.16,1,.3,1)');
  }
  function close() {
    if (!opened) return;
    zoom.classList.remove('open'); cv.classList.remove('dim'); Snd.whoosh(false);
    animate(1, 0, 520, 'cubic-bezier(.7,0,.84,0)', () => { opened = null; target = 1; zoom.style.opacity = 0; });
  }
  let prog = 0;
  function animate(from, to, ms, ease, done) {
    if (anim) anim.cancel();
    const st = performance.now();
    const e = ease.includes('.16') ? t => 1 - Math.pow(1 - t, 4) : t => t * t * t;
    anim = {cancel() { this.x = 1; }};
    const a = anim;
    (function step(n) {
      if (a.x) return;
      const t = Math.min(1, (n - st) / ms);
      prog = from + (to - from) * e(t);
      if (t < 1) requestAnimationFrame(step); else done && done();
    })(st);
  }
  function follow() {
    const s = opened;
    const k0 = Math.max(4 / fw, .004), k = k0 + (1 - k0) * prog;
    const x0 = s.x - fw * k0 / 2, y0 = s.y - fh * k0 / 2;
    const x1 = (W - fw) / 2, y1 = (H - fh - captionHeight) / 2 + 12;
    const x = x0 + (x1 - x0) * prog, y = y0 + (y1 - y0) * prog;
    zoom.style.transform = `translate(${x}px,${y}px) scale(${k})`;
    zoom.style.opacity = Math.min(1, prog * 3);
    zcap.style.opacity = Math.max(0, prog * 2 - 1);
    zcap.style.transform = `scale(${1 / k})`;
    zcap.style.transformOrigin = '50% 0';
  }

  addEventListener('pointermove', e => {
    mx = e.clientX; my = e.clientY;
    if (opened && !touch && prog > .95) {
      const r = zimg.getBoundingClientRect();
      const inside = mx > r.left - 40 && mx < r.right + 40 && my > r.top - 40 && my < r.bottom + 60;
      if (!inside && Math.hypot(mx - ox, my - oy) > 140) close();
    }
  });
  addEventListener('pointerleave', () => { mx = my = -1e4; });
  cv.addEventListener('click', e => {
    if (opened) return close();
    if (br0 !== null) return;
    const s = cam > .9 ? nearest(e.clientX, e.clientY, touch ? 24 : 22) : null;
    if (s && s.voice) playVoice(s);
    else if (s) open(s);
  });
  document.querySelector('.dismiss').onclick = close;
  zoom.addEventListener('click', close);
  ready = true;
  if (requested) reveal();
  sndBtn.onclick = () => sndBtn.classList.toggle('muted', !Snd.toggle());
  addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  requestAnimationFrame(frame);
})();
