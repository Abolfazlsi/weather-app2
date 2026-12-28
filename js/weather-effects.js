/* ==========================================================================
   weather-effects.js
   --------------------------------------------------------------------------
   Atmospheric engine behind the dashboard:
     • precipitation (rain / snow), wind streaks and twinkling stars (canvas)
     • realistic water droplets sitting on the glass (canvas, above the UI)
     • lightning scheduling for thunderstorms
   Clouds, fog, sun glow and the sky gradient are pure CSS (style.css) and are
   driven by the body[data-weather] / body[data-time] attributes set by app.js.
   Everything is generated procedurally — no images, videos or external assets.
   ========================================================================== */

/** Effect intensities (0–1) per weather condition. `cloud` dims the stars. */
const WEATHER_FX = {
  clear:           { rain: 0,    snow: 0,    wind: 0,    fog: 0,    drops: 0,    stars: 1,   cloud: 0,    bolt: false },
  'partly-cloudy': { rain: 0,    snow: 0,    wind: 0,    fog: 0,    drops: 0,    stars: 0.7, cloud: 0.55, bolt: false },
  cloudy:          { rain: 0,    snow: 0,    wind: 0.1,  fog: 0,    drops: 0,    stars: 0.25, cloud: 0.85, bolt: false },
  overcast:        { rain: 0,    snow: 0,    wind: 0.1,  fog: 0,    drops: 0,    stars: 0,   cloud: 1,    bolt: false },
  'light-rain':    { rain: 0.35, snow: 0,    wind: 0.1,  fog: 0,    drops: 0.45, stars: 0,   cloud: 1,    bolt: false },
  'moderate-rain': { rain: 0.6,  snow: 0,    wind: 0.15, fog: 0,    drops: 0.8,  stars: 0,   cloud: 1,    bolt: false },
  'heavy-rain':    { rain: 1,    snow: 0,    wind: 0.3,  fog: 0.1,  drops: 1,    stars: 0,   cloud: 1,    bolt: false },
  thunderstorm:    { rain: 1,    snow: 0,    wind: 0.5,  fog: 0.1,  drops: 1,    stars: 0,   cloud: 1,    bolt: true },
  snow:            { rain: 0,    snow: 0.5,  wind: 0.1,  fog: 0.15, drops: 0,    stars: 0.5, cloud: 0.9,  bolt: false },
  'heavy-snow':    { rain: 0,    snow: 1,    wind: 0.25, fog: 0.3,  drops: 0,    stars: 0,   cloud: 1,    bolt: false },
  fog:             { rain: 0,    snow: 0,    wind: 0,    fog: 1,    drops: 0.08, stars: 0,   cloud: 0.7,  bolt: false },
  mist:            { rain: 0,    snow: 0,    wind: 0,    fog: 0.6,  drops: 0.12, stars: 0.1, cloud: 0.5,  bolt: false },
  haze:            { rain: 0,    snow: 0,    wind: 0.05, fog: 0.45, drops: 0,    stars: 0.15, cloud: 0.35, bolt: false },
  windy:           { rain: 0,    snow: 0,    wind: 1,    fog: 0,    drops: 0,    stars: 0.6, cloud: 0.7,  bolt: false },
};

/** Star visibility multiplier per time-of-day theme. */
const TIME_FX = {
  sunrise: { stars: 0 }, morning: { stars: 0 }, noon: { stars: 0 }, afternoon: { stars: 0 },
  sunset: { stars: 0.1 }, evening: { stars: 0.5 }, night: { stars: 1 }, 'late-night': { stars: 1 },
};

const WeatherEffects = (() => {
  const TAU = Math.PI * 2;
  const DROP_RADII = [1.6, 2.4, 3.2, 4.2, 5.5, 7, 9, 12, 15];
  const KEYS = ['rain', 'snow', 'wind', 'drops', 'stars'];

  let fxCanvas, fxCtx, dropsCanvas, dropsCtx, lightningEl;
  let w = 0, h = 0, budget = 1;
  let fx = { rain: 0, snow: 0, wind: 0, drops: 0, stars: 0 };
  let target = { rain: 0, snow: 0, wind: 0, drops: 0, stars: 0 };
  let dropsAlpha = 0, dropsDirty = true, cloudDim = 1, boltOn = false;
  let rain = [], snow = [], wind = [], stars = [], drops = [], sliders = [];
  let sprites = { drop: [], snow: null, streak: null, star: null };
  let running = false, raf = 0, lastTs = 0, t = 0, reduced = false, bolt = null, boltTimer = 0, scenario = null;

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const areaScale = () => clamp((w * h) / (1280 * 720), 0.3, 1.6);
  const drift = () => (target.rain * 40 + target.wind * 160) * (0.6 + fx.wind * 0.4);

  /* ------------------------------------------------------------------
     Pre-rendered sprites (drawn once, blitted every frame)
     ------------------------------------------------------------------ */
  function dropSprite(r, dpr) {
    const pad = Math.max(2, r * 0.5);
    const size = r * 2 + pad * 2;
    const c = document.createElement('canvas');
    c.width = c.height = Math.max(2, Math.ceil(size * dpr));
    const g = c.getContext('2d');
    g.scale(dpr, dpr);
    const cx = size / 2, cy = size / 2;
    let grd;

    // soft cast shadow
    grd = g.createRadialGradient(cx + r * 0.12, cy + r * 0.24, r * 0.2, cx + r * 0.12, cy + r * 0.24, r * 1.08);
    grd.addColorStop(0, 'rgba(0,0,0,0.30)');
    grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(cx + r * 0.12, cy + r * 0.24, r * 1.08, 0, TAU); g.fill();

    // body (lens)
    grd = g.createRadialGradient(cx - r * 0.35, cy - r * 0.4, r * 0.05, cx, cy, r);
    grd.addColorStop(0, 'rgba(255,255,255,0.30)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0.08)');
    grd.addColorStop(0.9, 'rgba(255,255,255,0.03)');
    grd.addColorStop(1, 'rgba(255,255,255,0.16)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(cx, cy, r, 0, TAU); g.fill();

    // rim light (top-left) and faint lower rim
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = Math.max(0.6, r * 0.12);
    g.beginPath(); g.arc(cx, cy, r * 0.86, Math.PI * 1.05, Math.PI * 1.65); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.18)';
    g.lineWidth = Math.max(0.5, r * 0.08);
    g.beginPath(); g.arc(cx, cy, r * 0.9, Math.PI * 0.15, Math.PI * 0.65); g.stroke();

    // specular highlight
    grd = g.createRadialGradient(cx - r * 0.42, cy - r * 0.48, 0, cx - r * 0.42, cy - r * 0.48, r * 0.34);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath(); g.ellipse(cx - r * 0.42, cy - r * 0.48, r * 0.32, r * 0.24, -0.6, 0, TAU); g.fill();

    // refraction glint at the bottom
    grd = g.createRadialGradient(cx, cy + r * 0.75, 0, cx, cy + r * 0.75, r * 0.36);
    grd.addColorStop(0, 'rgba(255,255,255,0.38)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.beginPath(); g.arc(cx, cy + r * 0.75, r * 0.36, 0, TAU); g.fill();

    return { canvas: c, size, r };
  }

  function softDot(size, inner, outer) {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grd.addColorStop(0, inner);
    grd.addColorStop(1, outer);
    g.fillStyle = grd;
    g.fillRect(0, 0, size, size);
    return c;
  }

  function streakSprite() {
    const c = document.createElement('canvas');
    c.width = 64; c.height = 2;
    const g = c.getContext('2d');
    const grd = g.createLinearGradient(0, 0, 64, 0);
    grd.addColorStop(0, 'rgba(255,255,255,0)');
    grd.addColorStop(0.7, 'rgba(255,255,255,0.9)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 2);
    return c;
  }

  function buildSprites() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    sprites.drop = DROP_RADII.map(r => dropSprite(r, dpr));
    sprites.snow = softDot(16, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)');
    sprites.star = softDot(12, 'rgba(255,255,255,1)', 'rgba(255,255,255,0)');
    sprites.streak = streakSprite();
  }

  /* ------------------------------------------------------------------
     Particles
     ------------------------------------------------------------------ */
  const newRain = anywhere => ({
    x: rand(-60, w + 60),
    y: anywhere ? rand(-h, h) : rand(-h * 0.3, -20),
    len: rand(11, 22) * (0.8 + target.rain * 0.4),
    speed: rand(650, 1000) * (0.75 + target.rain * 0.35),
    near: Math.random() < 0.3,
  });

  const newSnow = anywhere => {
    const r = rand(1.4, 3.8);
    return { x: rand(0, w), y: anywhere ? rand(0, h) : rand(-40, -10), r, speed: rand(35, 95) * (0.8 + r / 4), sway: rand(8, 26), phase: rand(0, TAU), freq: rand(0.25, 0.7), a: rand(0.5, 0.95) };
  };

  const newWind = anywhere => ({
    x: anywhere ? rand(0, w) : rand(-320, -120),
    y: rand(0, h * 0.92),
    len: rand(80, 220) * (0.7 + target.wind * 0.5),
    speed: rand(350, 900) * (0.5 + target.wind * 0.6),
    a: rand(0.05, 0.16),
    wob: rand(0, TAU),
    amp: rand(4, 14),
  });

  const newSlider = anywhere => ({
    x: rand(10, w - 10),
    y: anywhere ? rand(0, h) : rand(-60, -10),
    r: rand(6, 11),
    speed: 0,
    targetSpeed: rand(20, 60),
    timer: rand(0.4, 1.6),
    trail: rand(60, 260),
    wob: rand(0, TAU),
  });

  function rebuild() {
    const scale = budget * areaScale();
    rain = target.rain > 0 ? Array.from({ length: Math.round(260 * target.rain * scale) }, () => newRain(true)) : [];
    snow = target.snow > 0 ? Array.from({ length: Math.round(170 * target.snow * scale) }, () => newSnow(true)) : [];
    wind = target.wind > 0 ? Array.from({ length: Math.round(36 * target.wind * scale) }, () => newWind(true)) : [];
    stars = target.stars > 0 ? Array.from({ length: Math.round(120 * scale) }, () => ({ x: rand(0, w), y: rand(0, h * 0.7), r: rand(0.6, 1.6), phase: rand(0, TAU), freq: rand(0.3, 1.2) })) : [];

    drops = [];
    if (target.drops > 0) {
      const count = Math.round(240 * target.drops * scale);
      for (let i = 0; i < count; i++) {
        // size distribution: many tiny droplets, a few large ones
        const u = Math.random();
        const r = u < 0.55 ? rand(1.2, 3) : u < 0.85 ? rand(3, 6) : u < 0.97 ? rand(6, 10) : rand(10, 15);
        let si = 0;
        DROP_RADII.forEach((rr, idx) => { if (Math.abs(rr - r) < Math.abs(DROP_RADII[si] - r)) si = idx; });
        drops.push({ x: rand(0, w), y: rand(0, h), r, si });
      }
    }
    sliders = target.drops > 0.3 && !reduced
      ? Array.from({ length: Math.round(7 * target.drops * budget) }, () => newSlider(true))
      : [];
    dropsAlpha = reduced ? (target.drops > 0 ? 1 : 0) : dropsAlpha;
    dropsDirty = true;
  }

  /* ------------------------------------------------------------------
     Update & draw
     ------------------------------------------------------------------ */
  function updateRain(dt) {
    const dx = drift() * dt;
    for (const p of rain) {
      p.y += p.speed * dt;
      p.x += dx;
      if (p.y > h + 30) Object.assign(p, newRain(false));
      if (p.x > w + 80) p.x -= w + 160; else if (p.x < -80) p.x += w + 160;
    }
  }
  function drawRain() {
    const k = drift();
    fxCtx.lineCap = 'round';
    for (let layer = 0; layer < 2; layer++) {
      fxCtx.lineWidth = layer ? 1.7 : 1;
      fxCtx.strokeStyle = layer ? `rgba(205,225,255,${0.4 * fx.rain})` : `rgba(190,215,255,${0.22 * fx.rain})`;
      fxCtx.beginPath();
      for (const p of rain) {
        if (p.near !== !!layer) continue;
        const kk = p.len / p.speed;
        fxCtx.moveTo(p.x, p.y);
        fxCtx.lineTo(p.x - k * kk, p.y - p.len);
      }
      fxCtx.stroke();
    }
  }

  function updateSnow(dt) {
    const dx = drift() * 0.15;
    for (const p of snow) {
      p.y += p.speed * dt;
      p.phase += dt * p.freq * TAU;
      p.x += (Math.cos(p.phase) * p.sway * 0.6 + dx) * dt;
      if (p.y > h + 10) { p.y = -10; p.x = rand(0, w); }
      if (p.x > w + 10) p.x = -10; else if (p.x < -10) p.x = w + 10;
    }
  }
  function drawSnow() {
    const s = sprites.snow;
    for (const p of snow) {
      const size = p.r * 4;
      fxCtx.globalAlpha = p.a * fx.snow;
      fxCtx.drawImage(s, p.x - size / 2, p.y - size / 2, size, size);
    }
    fxCtx.globalAlpha = 1;
  }

  function updateWind(dt) {
    for (const p of wind) {
      p.x += p.speed * dt;
      p.wob += dt * 2;
      p.y += Math.cos(p.wob) * p.amp * dt;
      if (p.x - p.len > w + 50) Object.assign(p, newWind(false));
    }
  }
  function drawWind() {
    const s = sprites.streak;
    for (const p of wind) {
      fxCtx.globalAlpha = p.a * fx.wind;
      fxCtx.drawImage(s, p.x - p.len, p.y - 1, p.len, 2);
    }
    fxCtx.globalAlpha = 1;
  }

  function drawStars() {
    const s = sprites.star;
    const a = fx.stars * (1 - cloudDim * 0.85);
    if (a <= 0.005) return;
    for (const p of stars) {
      const tw = 0.45 + 0.55 * Math.pow(Math.sin(t * p.freq + p.phase), 2);
      const size = p.r * 6;
      fxCtx.globalAlpha = tw * a;
      fxCtx.drawImage(s, p.x - size / 2, p.y - size / 2, size, size);
    }
    fxCtx.globalAlpha = 1;
  }

  function drawBolt() {
    const ctx = fxCtx;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = clamp(bolt.ttl / 0.28, 0, 1);
    ctx.strokeStyle = 'rgba(235,240,255,0.95)';
    ctx.lineWidth = 2.2;
    ctx.lineJoin = 'round';
    ctx.shadowColor = 'rgba(180,200,255,0.9)';
    ctx.shadowBlur = 18;
    ctx.beginPath();
    bolt.pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.stroke();
    ctx.restore();
  }

  function updateSliders(dt) {
    for (const s of sliders) {
      s.timer -= dt;
      if (s.timer <= 0) {
        s.timer = rand(0.5, 2);
        s.targetSpeed = Math.random() < 0.3 ? rand(2, 10) : rand(25, 90); // stick & release
      }
      s.speed += (s.targetSpeed - s.speed) * Math.min(1, dt * 3);
      s.y += s.speed * dt;
      s.wob += dt * 1.5;
      s.x += Math.sin(s.wob) * 4 * dt;
      if (s.y - s.trail > h + 20) Object.assign(s, newSlider(false));
    }
  }

  function drawDrop(ctx, d) {
    const sp = sprites.drop[d.si];
    if (!sp) return;
    const size = sp.size * (d.r / sp.r);
    ctx.drawImage(sp.canvas, d.x - size / 2, d.y - size / 2, size, size);
  }

  function drawDrops() {
    const ctx = dropsCtx;
    ctx.clearRect(0, 0, w, h);
    ctx.globalAlpha = dropsAlpha;
    ctx.lineCap = 'round';
    for (const s of sliders) {
      if (s.y < -10) continue;
      const ty = Math.max(s.y - s.trail, -10);
      const g = ctx.createLinearGradient(0, ty, 0, s.y - s.r);
      g.addColorStop(0, 'rgba(255,255,255,0)');
      g.addColorStop(1, 'rgba(255,255,255,0.11)');
      ctx.strokeStyle = g;
      ctx.lineWidth = s.r * 0.9;
      ctx.beginPath(); ctx.moveTo(s.x, ty); ctx.lineTo(s.x, s.y - s.r * 0.6); ctx.stroke();
    }
    for (const d of drops) drawDrop(ctx, d);
    for (const s of sliders) if (s.y > -20) drawDrop(ctx, s);
    ctx.globalAlpha = 1;
  }

  /* ------------------------------------------------------------------
     Main loop (stops by itself when nothing is moving)
     ------------------------------------------------------------------ */
  function loop(ts) {
    if (!running) return;
    const dt = clamp(((ts - lastTs) / 1000) || 0, 0, 0.05);
    lastTs = ts;
    t += dt;
    let active = false;

    for (const k of KEYS) {
      const d = target[k] - fx[k];
      if (Math.abs(d) > 0.002) { fx[k] += d * Math.min(1, dt * 2.2); active = true; }
      else fx[k] = target[k];
      if (fx[k] > 0.005 && k !== 'drops') active = true;
    }

    const wantDrops = target.drops > 0 ? 1 : 0;
    if (Math.abs(wantDrops - dropsAlpha) > 0.002) {
      dropsAlpha += (wantDrops - dropsAlpha) * Math.min(1, dt * 2);
      dropsDirty = true; active = true;
    } else dropsAlpha = wantDrops;

    if (fx.rain > 0.005) updateRain(dt);
    if (fx.snow > 0.005) updateSnow(dt);
    if (fx.wind > 0.005) updateWind(dt);
    if (sliders.length && dropsAlpha > 0.005) { updateSliders(dt); dropsDirty = true; }
    if (fx.stars > 0.005 && cloudDim < 1) active = true;

    fxCtx.clearRect(0, 0, w, h);
    if (fx.rain > 0.005) drawRain();
    if (fx.snow > 0.005) drawSnow();
    if (fx.wind > 0.005) drawWind();
    if (fx.stars > 0.005) drawStars();
    if (bolt) { drawBolt(); bolt.ttl -= dt; if (bolt.ttl <= 0) bolt = null; else active = true; }

    if (dropsDirty) { drawDrops(); dropsDirty = false; }

    raf = active ? requestAnimationFrame(loop) : 0;
    if (!active) running = false;
  }

  function start() {
    if (reduced) return;
    if (!running) { running = true; lastTs = performance.now(); raf = requestAnimationFrame(loop); }
  }
  function stop() {
    running = false;
    cancelAnimationFrame(raf);
  }

  /* ------------------------------------------------------------------
     Lightning
     ------------------------------------------------------------------ */
  function flash() {
    if (reduced || !lightningEl) return;
    lightningEl.classList.remove('flash');
    void lightningEl.offsetWidth; // restart the CSS animation
    lightningEl.classList.add('flash');
    const x0 = rand(w * 0.1, w * 0.9);
    const pts = [[x0, -10]];
    let x = x0;
    for (let y = 0; y < h * 0.55; y += rand(30, 60)) { x += rand(-40, 40); pts.push([x, y]); }
    bolt = { pts, ttl: 0.28 };
    start();
  }
  function scheduleLightning() {
    clearTimeout(boltTimer);
    if (!boltOn || reduced) return;
    boltTimer = setTimeout(() => { flash(); scheduleLightning(); }, rand(3500, 9000));
  }

  /* ------------------------------------------------------------------
     Sizing & lifecycle
     ------------------------------------------------------------------ */
  function resize() {
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    budget = coarse || window.innerWidth < 768 ? 0.55 : 1;
    const dprFx = Math.min(window.devicePixelRatio || 1, coarse ? 1.25 : 1.5);
    const dprDrops = Math.min(window.devicePixelRatio || 1, 2);
    w = window.innerWidth;
    h = window.innerHeight;

    fxCanvas.width = Math.round(w * dprFx);
    fxCanvas.height = Math.round(h * dprFx);
    fxCanvas.style.width = `${w}px`;
    fxCanvas.style.height = `${h}px`;
    fxCtx.setTransform(dprFx, 0, 0, dprFx, 0, 0);

    dropsCanvas.width = Math.round(w * dprDrops);
    dropsCanvas.height = Math.round(h * dprDrops);
    dropsCanvas.style.width = `${w}px`;
    dropsCanvas.style.height = `${h}px`;
    dropsCtx.setTransform(dprDrops, 0, 0, dprDrops, 0, 0);

    if (scenario) { rebuild(); if (reduced) drawDrops(); else start(); }
  }

  function setScenario(weather, time) {
    scenario = { weather, time };
    const wf = WEATHER_FX[weather] || WEATHER_FX.clear;
    const tf = TIME_FX[time] || TIME_FX.night;
    target = { rain: wf.rain, snow: wf.snow, wind: wf.wind, drops: wf.drops, stars: wf.stars * tf.stars };
    cloudDim = wf.cloud;
    boltOn = !!wf.bolt;
    bolt = null;
    rebuild();
    scheduleLightning();
    if (reduced) { stop(); fxCtx.clearRect(0, 0, w, h); drawDrops(); dropsDirty = false; }
    else start();
  }

  function setReduced(flag) {
    reduced = !!flag;
    document.body.classList.toggle('reduced-effects', reduced);
    clearTimeout(boltTimer);
    if (reduced) {
      stop();
      fxCtx.clearRect(0, 0, w, h);
      bolt = null;
      rebuild();
      drawDrops();
      dropsDirty = false;
    } else if (scenario) {
      rebuild();
      scheduleLightning();
      start();
    }
  }

  function init(opts) {
    fxCanvas = opts.fxCanvas;
    fxCtx = fxCanvas.getContext('2d');
    dropsCanvas = opts.dropsCanvas;
    dropsCtx = dropsCanvas.getContext('2d');
    lightningEl = opts.lightning;
    buildSprites();
    resize();

    let resizeTimer;
    window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(resize, 160); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { lastTs = performance.now(); } });
  }

  return { init, setScenario, setReduced };
})();
