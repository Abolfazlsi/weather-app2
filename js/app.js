/* ==========================================================================
   app.js
   --------------------------------------------------------------------------
   Application state, rendering and interactions. Depends on:
     mock-data.js       (WEATHER_CONDITIONS, TIME_THEMES, CITIES, HOURS, ...)
     icons.js           (Icons.weather / Icons.ui)
     weather-effects.js (WeatherEffects)
   ========================================================================== */
(() => {
  'use strict';

  /* --------------------------------------------------------------------------
     Helpers
     -------------------------------------------------------------------------- */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const rand = (a, b) => a + Math.random() * (b - a);
  const byId = (list, id) => list.find(item => item.id === id);
  const escapeHtml = str => String(str).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const parseHour = str => {
    const m = /(\d+):(\d+)\s*(AM|PM)/i.exec(str || '');
    if (!m) return 12;
    let h = (+m[1]) % 12;
    if (/pm/i.test(m[3])) h += 12;
    return h + (+m[2]) / 60;
  };

  /* --------------------------------------------------------------------------
     State
     -------------------------------------------------------------------------- */
  const state = {
    cityId: 'osumi',
    weather: 'moderate-rain', // selected scenario (defaults to the city's own condition)
    time: 'evening',
    dayIndex: 0,
    unit: 'F',
    reducedEffects: false,
    jitter: null, // small random variation applied by "Refresh weather"
    dates: [],
  };

  const getCity = () => byId(CITIES, state.cityId) || CITIES[0];
  const getCondition = () => byId(WEATHER_CONDITIONS, state.weather) || WEATHER_CONDITIONS[0];
  const getTheme = () => byId(TIME_THEMES, state.time) || TIME_THEMES[5];
  const isDefaultWeather = () => state.weather === getCity().condition;

  /* --------------------------------------------------------------------------
     Units & labels
     -------------------------------------------------------------------------- */
  const toC = f => ((f - 32) * 5) / 9;
  const temp = f => Math.round(state.unit === 'C' ? toC(f) : f);
  const unitSymbol = () => (state.unit === 'C' ? '°C' : '°F');
  const windLabel = mph => (state.unit === 'C' ? `${Math.round(mph * 1.609)} km/h` : `${Math.round(mph)} mph`);
  const uvLabel = uv => (uv <= 2 ? 'Good' : uv <= 5 ? 'Moderate' : uv <= 7 ? 'High' : uv <= 10 ? 'Very High' : 'Extreme');
  const aqiLabel = aqi => (aqi <= 50 ? 'Good' : aqi <= 100 ? 'Moderate' : aqi <= 150 ? 'Unhealthy for Sensitive Groups' : aqi <= 200 ? 'Unhealthy' : aqi <= 300 ? 'Very Unhealthy' : 'Hazardous');
  const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const compass = deg => COMPASS[Math.round((((deg % 360) + 360) % 360) / 22.5) % 16];
  const TREND_LABEL = { rising: 'Rising', falling: 'Falling', steady: 'Steady' };
  const TREND_ICON = { rising: 'arrow-up', falling: 'arrow-down', steady: 'arrow-right' };
  const ICON_LABEL = {
    clear: 'Clear', 'clear-night': 'Clear', partly: 'Partly Cloudy', 'partly-night': 'Partly Cloudy',
    cloudy: 'Cloudy', overcast: 'Overcast', 'light-rain': 'Light Rain', 'moderate-rain': 'Moderate Rain',
    'heavy-rain': 'Heavy Rain', thunderstorm: 'Thunderstorm', snow: 'Snow', 'heavy-snow': 'Heavy Snow',
    fog: 'Fog', mist: 'Mist', haze: 'Haze', windy: 'Windy',
  };

  /* --------------------------------------------------------------------------
     Derived data
     -------------------------------------------------------------------------- */
  function buildDates() {
    const now = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      return {
        date: d.getDate(),
        weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
        month: d.toLocaleDateString('en-US', { month: 'short' }),
        isToday: i === 0,
      };
    });
  }

  function timeThemeForNow() {
    const h = new Date().getHours();
    return (TIME_THEMES.find(t => h >= t.hours[0] && h <= t.hours[1]) || TIME_THEMES[6]).id;
  }

  /** Applies a condition's scenario shift to a temperature (°F). */
  function applyDelta(t, cond) {
    const v = t + cond.tempDelta;
    return cond.clamp != null ? Math.min(v, cond.clamp) : v;
  }

  function currentWeather() {
    const city = getCity(), cond = getCondition(), same = isDefaultWeather();
    let tempF = city.current.temp, feels = city.current.feelsLike;
    if (!same) { tempF = applyDelta(tempF, cond); feels = tempF + cond.feels; }
    if (state.jitter) tempF += state.jitter[0];
    return { temp: tempF, feelsLike: feels, windSpeed: same ? city.current.windSpeed : cond.stats.wind, windDir: city.current.windDir };
  }

  function getStats() {
    const cond = getCondition(), city = getCity();
    const same = isDefaultWeather();
    const override = same ? city.stats || {} : {};
    return { ...cond.stats, ...override,
      windSpeed: same ? city.current.windSpeed : cond.stats.wind,
      windDir: city.current.windDir, trend: cond.trend };
  }

  /** High / low of a forecast day (today follows the selected scenario). */
  function dayRange(i) {
    const day = getCity().days[i];
    if (i === 0 && !isDefaultWeather()) return { hi: applyDelta(day.hi, getCondition()), lo: applyDelta(day.lo, getCondition()) };
    return { hi: day.hi, lo: day.lo };
  }

  function isNightHour(hour) {
    const c = getCity().current;
    return hour < parseHour(c.sunrise) || hour >= parseHour(c.sunset);
  }

  function dayLabel() {
    const d = state.dates[state.dayIndex];
    return state.dayIndex === 0 ? 'Today' : `${d.weekday}, ${d.month} ${d.date}`;
  }

  /** Hourly data (temps in °F + icon ids) for the selected forecast day. */
  function getHourly(dayIndex) {
    const city = getCity(), scenario = getCondition();
    const cond = dayIndex === 0 ? scenario : byId(WEATHER_CONDITIONS, city.days[dayIndex].cond) || scenario;
    const explicit = dayIndex === 0 && isDefaultWeather() && city.hourly;
    let temps;
    if (explicit) {
      temps = city.hourly.slice();
    } else {
      const { hi, lo } = dayRange(dayIndex);
      temps = TEMP_SHAPES[CONDITION_SHAPE[cond.id]].map(s => Math.round(lo + s * (hi - lo)));
    }
    if (dayIndex === 0 && state.jitter) temps = temps.map((t, i) => t + state.jitter[i]);
    const icons = HOURLY_ICONS[cond.id].map((ic, i) => ((ic === 'clear' || ic === 'partly') && isNightHour(HOURS[i]) ? `${ic}-night` : ic));
    return { temps, icons, cond };
  }

  /* --------------------------------------------------------------------------
     Rendering
     -------------------------------------------------------------------------- */
  function animateNumber(el, to, duration = 700) {
    const from = parseFloat(el.dataset.value);
    const start = Number.isFinite(from) ? from : 0;
    el.dataset.value = to;
    cancelAnimationFrame(el._raf);
    if (reducedMotionQuery.matches || state.reducedEffects || start === to) { el.textContent = Math.round(to); return; }
    const t0 = performance.now();
    const tick = now => {
      const p = clamp((now - t0) / duration, 0, 1);
      const e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(start + (to - start) * e);
      if (p < 1) el._raf = requestAnimationFrame(tick);
    };
    el._raf = requestAnimationFrame(tick);
  }

  function renderHero() {
    const city = getCity(), cond = getCondition(), cur = currentWeather();
    $('#cityName').textContent = city.name;
    animateNumber($('#currentTemp'), temp(cur.temp));
    $('#tempUnit').textContent = unitSymbol();
    $('#conditionLabel').textContent = cond.label;
    $('#feelsLike').textContent = `Feels like ${temp(cur.feelsLike)} ${unitSymbol()}`;
    document.title = `${city.name} — ${temp(cur.temp)} ${unitSymbol()} · ${cond.label}`;
  }

  function renderWeek() {
    const cond = getCondition(), night = getTheme().night;
    $('#weekList').innerHTML = state.dates.map((d, i) => {
      const day = getCity().days[i];
      const c = i === 0 ? cond : byId(WEATHER_CONDITIONS, day.cond) || cond;
      const icon = night && (c.icon === 'clear' || c.icon === 'partly') ? `${c.icon}-night` : c.icon;
      const { hi, lo } = dayRange(i);
      const active = i === state.dayIndex;
      return `<button type="button" class="week-row ${active ? 'is-active' : ''}" role="tab" aria-selected="${active}" data-day="${i}">
        <span class="day-label"><span class="day-num">${d.date}</span><span class="day-name">${d.isToday ? 'Today' : d.weekday}</span></span>
        <span class="day-icon">${Icons.weather(icon, 22)}</span>
        <span class="day-temps"><span class="day-hi">${temp(hi)}°</span><span class="day-lo">${temp(lo)}°</span></span>
      </button>`;
    }).join('');
    $('#chartDayLabel').textContent = dayLabel();
  }

  /** Catmull-Rom spline converted to cubic Béziers for a smooth curve. */
  function smoothPath(pts) {
    let d = `M${pts[0].x.toFixed(1)},${pts[0].y.toFixed(1)}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i - 1] || pts[i], p1 = pts[i], p2 = pts[i + 1], p3 = pts[i + 2] || p2;
      const c1x = p1.x + (p2.x - p0.x) / 6, c1y = p1.y + (p2.y - p0.y) / 6;
      const c2x = p2.x - (p3.x - p1.x) / 6, c2y = p2.y - (p3.y - p1.y) / 6;
      d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
    }
    return d;
  }

  const chartState = { pts: [], data: null };
  const CHART_W = 573, CHART_H = 316, CHART_PAD = 30;

  function renderChart() {
    const data = getHourly(state.dayIndex);
    const n = data.temps.length;
    const baseY = CHART_H - 58, iconY = CHART_H - 44, labelY = CHART_H - 12;
    const temps = data.temps.map(temp);
    const min = Math.min(...temps), max = Math.max(...temps), range = Math.max(max - min, 1);
    const bandH = clamp(range * 3.8, 40, 108);
    const top = 180 - bandH / 2;
    const x = i => CHART_PAD + (i * (CHART_W - CHART_PAD * 2)) / (n - 1);
    const y = t => top + (1 - (t - min) / range) * bandH;
    const pts = temps.map((t, i) => ({ x: x(i), y: y(t) }));
    const line = smoothPath(pts);
    const area = `${line} L${pts[n - 1].x.toFixed(1)},${baseY} L${pts[0].x.toFixed(1)},${baseY} Z`;
    const nowIdx = state.dayIndex === 0 ? clamp(Math.floor(new Date().getHours() / 2), 0, n - 1) : -1;
    chartState.pts = pts;
    chartState.data = data;

    $('#hourlyChart').innerHTML = `<svg viewBox="0 0 ${CHART_W} ${CHART_H}" class="chart-svg" role="img" aria-label="Hourly temperature for ${escapeHtml(dayLabel())}">
      <defs><linearGradient id="chartArea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity=".03"/></linearGradient></defs>
      <path class="chart-area" d="${area}" fill="url(#chartArea)"/>
      <path class="chart-line" d="${line}" fill="none" stroke="rgba(255,255,255,.5)" stroke-width="1.2"/>
      ${pts.map((p, i) => `<text class="chart-temp ${i === nowIdx ? 'is-now' : ''}" x="${p.x.toFixed(1)}" y="${(p.y - 14).toFixed(1)}" text-anchor="middle" style="--i:${i}">${temps[i]}°</text>`).join('')}
      ${pts.map((p, i) => `<g class="chart-icon" transform="translate(${(p.x - 10).toFixed(1)} ${iconY})" style="--i:${i}">${Icons.weather(data.icons[i], 20)}</g>`).join('')}
      ${pts.map((p, i) => `<text class="chart-hour ${i === nowIdx ? 'is-now' : ''}" x="${p.x.toFixed(1)}" y="${labelY}" text-anchor="middle" style="--i:${i}">${String(HOURS[i]).padStart(2, '0')}:00</text>`).join('')}
      <g class="chart-hover" id="chartHover" visibility="hidden">
        <line class="hover-line" x1="0" x2="0" y1="${(top - 36).toFixed(1)}" y2="${baseY}"/>
        <circle class="hover-dot" r="4.5"/>
        <g class="hover-tip"><rect x="-72" y="40" width="144" height="26" rx="13"/><text class="hover-text" y="57" text-anchor="middle"></text></g>
      </g>
    </svg>`;
    bindChartHover();
  }

  function bindChartHover() {
    const svg = $('#hourlyChart svg');
    if (!svg) return;
    const hover = $('#chartHover', svg), line = $('.hover-line', svg), dot = $('.hover-dot', svg), tip = $('.hover-tip', svg), text = $('.hover-text', svg);
    const move = e => {
      const rect = svg.getBoundingClientRect();
      const px = ((e.clientX - rect.left) / rect.width) * CHART_W;
      const step = (CHART_W - CHART_PAD * 2) / (chartState.pts.length - 1);
      const idx = clamp(Math.round((px - CHART_PAD) / step), 0, chartState.pts.length - 1);
      const p = chartState.pts[idx];
      if (!p) return;
      hover.setAttribute('visibility', 'visible');
      line.setAttribute('x1', p.x); line.setAttribute('x2', p.x);
      dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
      tip.setAttribute('transform', `translate(${clamp(p.x, 76, CHART_W - 76).toFixed(1)} 0)`);
      const d = chartState.data;
      text.textContent = `${String(HOURS[idx]).padStart(2, '0')}:00 · ${temp(d.temps[idx])}° · ${ICON_LABEL[d.icons[idx]] || ''}`;
    };
    svg.addEventListener('pointermove', move);
    svg.addEventListener('pointerdown', move);
    svg.addEventListener('pointerleave', () => hover.setAttribute('visibility', 'hidden'));
  }

  function renderCards() {
    const s = getStats(), city = getCity(), theme = getTheme();

    // UV Index
    animateNumber($('#uvValue'), s.uv);
    $('#uvDesc').textContent = uvLabel(s.uv);
    $('#uvDot').style.left = `${clamp(s.uv / 11, 0, 1) * 100}%`;

    // Sun path
    $('#sunriseTime').textContent = city.current.sunrise;
    $('#sunsetTime').textContent = city.current.sunset;
    const marker = $('#sunMarker');
    if (theme.sunArc == null) {
      marker.classList.add('is-night');
      marker.style.left = '50%';
      marker.style.top = '100%';
    } else {
      marker.classList.remove('is-night');
      const th = theme.sunArc * Math.PI;
      marker.style.left = `${(50 - 49 * Math.cos(th)).toFixed(2)}%`;
      marker.style.top = `${(100 - 100 * Math.sin(th)).toFixed(2)}%`;
    }

    // Humidity (270° ring: 188.5 of 251.33)
    animateNumber($('#humValue'), s.humidity);
    $('#humProgress').style.strokeDasharray = `${((clamp(s.humidity, 0, 100) / 100) * 188.5).toFixed(2)} 251.33`;

    // Wind
    $('#windDeg').textContent = Math.round(s.windDir);
    $('#windDir').textContent = compass(s.windDir);
    $('#windSpeed').textContent = windLabel(s.windSpeed);
    $('#windPointer').style.transform = `rotate(${Math.round(s.windDir)}deg)`;

    // Air Quality
    animateNumber($('#aqiValue'), s.aqi);
    $('#aqiDesc').textContent = aqiLabel(s.aqi);
    $('#aqiDot').style.left = `${clamp(s.aqi / 300, 0, 1) * 100}%`;

    // Pressure
    animateNumber($('#pressureValue'), s.pressure);
    $('#trendIcon').innerHTML = Icons.ui(TREND_ICON[s.trend] || 'arrow-right', 14);
    $('#trendLabel').textContent = TREND_LABEL[s.trend] || 'Steady';
  }

  function renderChips() {
    $('#scenarioWeather').innerHTML = WEATHER_CONDITIONS.map(c =>
      `<button type="button" class="chip ${c.id === state.weather ? 'is-active' : ''}" data-weather="${c.id}" aria-pressed="${c.id === state.weather}">
        <span class="chip-icon">${Icons.weather(c.icon, 20)}</span><span>${c.label}</span></button>`).join('');
    $('#scenarioTime').innerHTML = TIME_THEMES.map(t =>
      `<button type="button" class="chip chip-col ${t.id === state.time ? 'is-active' : ''}" data-time="${t.id}" aria-pressed="${t.id === state.time}">
        <span class="chip-icon">${Icons.weather(t.icon, 22)}</span><span>${t.label}</span></button>`).join('');
    $$('#unitSwitch [data-unit]').forEach(b => b.classList.toggle('is-active', b.dataset.unit === state.unit));
    $('#unitMenuItem').textContent = state.unit === 'F' ? 'Switch to °C' : 'Switch to °F';
    $('#reduceToggle').checked = state.reducedEffects;
  }

  function renderLocationList(filter = '') {
    const q = normalize(filter.trim());
    const list = CITIES.filter(c => !q || normalize(`${c.name} ${c.country} ${c.aliases.join(' ')}`).includes(q));
    $('#locationList').innerHTML = list.length ? list.map(c => {
      const cond = byId(WEATHER_CONDITIONS, c.condition);
      const active = c.id === state.cityId;
      return `<li class="location-item ${active ? 'is-active' : ''}"><button type="button" data-city="${c.id}">
        <span class="location-icon">${Icons.weather(cond.icon, 26)}</span>
        <span class="location-text"><span class="location-name">${c.name}</span><span class="location-sub">${c.country} · ${cond.label}</span></span>
        <span class="location-temp">${temp(c.current.temp)}°</span>
        ${active ? `<span class="location-check">${Icons.ui('check', 18)}</span>` : ''}
      </button></li>`;
    }).join('') : `<li class="drawer-note">No places match “${escapeHtml(filter)}”.</li>`;
  }

  function renderAll() {
    renderHero();
    renderWeek();
    renderChart();
    renderCards();
    renderChips();
    renderLocationList($('#locationFilter').value);
  }

  /* --------------------------------------------------------------------------
     Transitions & actions
     -------------------------------------------------------------------------- */
  let switchTimer = 0;
  function withTransition(update) {
    if (reducedMotionQuery.matches || state.reducedEffects) { update(); return; }
    const win = $('#appWindow');
    clearTimeout(switchTimer);
    win.classList.add('is-switching');
    switchTimer = setTimeout(() => {
      update();
      requestAnimationFrame(() => requestAnimationFrame(() => win.classList.remove('is-switching')));
    }, 240);
  }

  /** Applies a scenario / location change and refreshes the whole UI. */
  function applyScenario({ weather, time, city, day = 0, animate = true } = {}) {
    if (city && city !== state.cityId) {
      state.cityId = city;
      state.weather = getCity().condition; // a new place brings its own weather
    }
    if (weather) state.weather = weather;
    if (time) state.time = time;
    state.dayIndex = day;
    state.jitter = null;
    document.body.dataset.weather = state.weather;
    document.body.dataset.time = state.time;
    WeatherEffects.setScenario(state.weather, state.time);
    if (animate) withTransition(renderAll); else renderAll();
  }

  function selectDay(i) {
    if (i === state.dayIndex) return;
    state.dayIndex = i;
    $$('#weekList .week-row').forEach(r => {
      const on = +r.dataset.day === i;
      r.classList.toggle('is-active', on);
      r.setAttribute('aria-selected', on);
    });
    $('#chartDayLabel').textContent = dayLabel();
    const panel = $('.area-chart');
    panel.classList.add('is-refreshing');
    setTimeout(() => { renderChart(); panel.classList.remove('is-refreshing'); }, reducedMotionQuery.matches ? 0 : 170);
  }

  function setUnit(u) {
    if (u === state.unit) return;
    state.unit = u;
    renderAll();
    showToast(u === 'C' ? 'Switched to Celsius' : 'Switched to Fahrenheit');
  }

  function setReducedEffects(flag) {
    state.reducedEffects = !!flag;
    WeatherEffects.setReduced(state.reducedEffects);
    $('#reduceToggle').checked = state.reducedEffects;
  }

  function refreshWeather() {
    state.jitter = Array.from({ length: HOURS.length }, () => Math.round(rand(-1.2, 1.2)));
    withTransition(() => { renderHero(); renderWeek(); renderChart(); renderCards(); });
    showToast('Weather refreshed · Updated just now');
  }

  let toastTimer = 0;
  function showToast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('is-show'), 2600);
  }

  /* --------------------------------------------------------------------------
     Search
     -------------------------------------------------------------------------- */
  const searchInput = $('#searchInput');
  const searchResults = $('#searchResults');
  let searchTimer = 0, searchActive = -1;

  function searchCities(q) {
    const n = normalize(q.trim());
    if (!n) return CITIES.slice();
    return CITIES.filter(c => normalize(`${c.name} ${c.country} ${c.aliases.join(' ')}`).includes(n));
  }

  function resultItem(c, i) {
    const cond = byId(WEATHER_CONDITIONS, c.condition);
    return `<button type="button" class="result-item ${i === searchActive ? 'is-active' : ''} ${c.id === state.cityId ? 'is-selected' : ''}" role="option" id="search-option-${i}" aria-selected="${c.id === state.cityId}" data-city="${c.id}">
      <span class="result-icon">${Icons.weather(cond.icon, 24)}</span>
      <span class="result-text"><span class="result-name">${c.name}</span><span class="result-sub">${c.country} · ${cond.label}</span></span>
      <span class="result-temp">${temp(c.current.temp)}°</span>
    </button>`;
  }

  function openSearch(query) {
    searchActive = -1;
    const results = searchCities(query);
    if (!results.length) {
      const suggestions = CITIES.filter(c => c.id !== state.cityId).slice(0, 3);
      searchResults.innerHTML = `<div class="search-empty">
        <span class="search-empty-icon">${Icons.ui('pin', 20)}</span>
        <p>No places found for “${escapeHtml(query)}”</p>
        <p class="search-empty-sub">This demo includes ${CITIES.length} predefined locations. Try one of these:</p>
        <div class="search-suggestions">${suggestions.map(resultItem).join('')}</div>
      </div>`;
    } else {
      searchResults.innerHTML = results.map(resultItem).join('');
    }
    searchResults.classList.remove('hidden');
    searchInput.setAttribute('aria-expanded', 'true');
  }

  function closeSearch() {
    searchResults.classList.add('hidden');
    searchInput.setAttribute('aria-expanded', 'false');
    searchInput.removeAttribute('aria-activedescendant');
    searchActive = -1;
  }

  function selectCity(id) {
    closeSearch();
    searchInput.value = '';
    searchInput.blur();
    if (id === state.cityId) return;
    applyScenario({ city: id, day: 0 });
    showToast(`Showing ${getCity().name}`);
  }

  /* --------------------------------------------------------------------------
     Layers: drawers, popovers, modal
     -------------------------------------------------------------------------- */
  const layerIds = { locations: 'locationsDrawer', settings: 'settingsDrawer', more: 'moreMenu', feedback: 'feedbackPop', modal: 'modal' };
  const modalLayers = new Set(['locations', 'settings', 'modal']);
  let openName = null, lastTrigger = null;

  function openLayer(name, trigger) {
    if (openName && openName !== name) hideLayer(openName);
    openName = name;
    lastTrigger = trigger || null;
    const el = document.getElementById(layerIds[name]);
    el.classList.add('is-open');
    el.setAttribute('aria-hidden', 'false');
    if (trigger && trigger.hasAttribute('aria-controls')) trigger.setAttribute('aria-expanded', 'true');
    if (modalLayers.has(name)) $('#overlay').classList.add('is-open');
    if (name === 'locations') renderLocationList($('#locationFilter').value);
    if (modalLayers.has(name)) {
      const focusTarget = el.querySelector('input, button');
      if (focusTarget) focusTarget.focus({ preventScroll: true });
    }
  }

  function hideLayer(name) {
    const el = document.getElementById(layerIds[name]);
    el.classList.remove('is-open');
    el.setAttribute('aria-hidden', 'true');
    if (lastTrigger && lastTrigger.hasAttribute('aria-controls')) lastTrigger.setAttribute('aria-expanded', 'false');
  }

  function closeLayer() {
    if (!openName) return;
    hideLayer(openName);
    $('#overlay').classList.remove('is-open');
    const t = lastTrigger;
    openName = null;
    lastTrigger = null;
    if (t) t.focus({ preventScroll: true });
  }

  function toggleLayer(name, trigger) {
    if (openName === name) closeLayer(); else openLayer(name, trigger);
  }

  function handleMenu(item) {
    closeLayer();
    if (item === 'refresh') {
      refreshWeather();
    } else if (item === 'units') {
      setUnit(state.unit === 'F' ? 'C' : 'F');
    } else if (item === 'about') {
      $('#modalTitle').textContent = 'About this dashboard';
      $('#modalBody').innerHTML = `
        <p><strong>Premium Weather Dashboard</strong> is a fully static demo built with HTML5, Tailwind CSS and vanilla JavaScript.</p>
        <p>Every value comes from local mock data — no API requests, no backend, no tracking. Open <strong>Settings &amp; scenario</strong> to preview any of the ${WEATHER_CONDITIONS.length} weather conditions across ${TIME_THEMES.length} times of day.</p>`;
      openLayer('modal');
    }
  }

  function handleWindowControl(action) {
    const win = $('#appWindow');
    if (action === 'minimize') {
      win.classList.toggle('is-minimized');
      const min = win.classList.contains('is-minimized');
      $('[data-win="minimize"] > span').innerHTML = Icons.ui(min ? 'restore' : 'minimize', 20);
      win.setAttribute('aria-label', min ? 'Weather dashboard (minimized)' : 'Weather dashboard');
    } else if (action === 'maximize') {
      win.classList.toggle('is-maximized');
      const max = win.classList.contains('is-maximized');
      $('[data-win="maximize"] > span').innerHTML = Icons.ui(max ? 'restore' : 'maximize', 20);
      win.classList.toggle('is-minimized', false);
      $('[data-win="minimize"] > span').innerHTML = Icons.ui('minimize', 20);
    } else if (action === 'close') {
      win.classList.add('is-closed');
      $('#reopenBtn').classList.add('is-show');
    }
  }

  /* --------------------------------------------------------------------------
     Events
     -------------------------------------------------------------------------- */
  function bindEvents() {
    // Delegated clicks
    document.addEventListener('click', e => {
      const actionEl = e.target.closest('[data-action]');
      if (actionEl) {
        const a = actionEl.dataset.action;
        if (a === 'menu') toggleLayer('locations', actionEl);
        else if (a === 'settings') toggleLayer('settings', actionEl);
        else if (a === 'more') toggleLayer('more', actionEl);
        else if (a === 'feedback') toggleLayer('feedback', actionEl);
        else if (a === 'close') closeLayer();
        else if (a === 'refresh') { closeLayer(); refreshWeather(); }
        return;
      }
      const winBtn = e.target.closest('[data-win]');
      if (winBtn) { handleWindowControl(winBtn.dataset.win); return; }

      const menuItem = e.target.closest('[data-menu]');
      if (menuItem) { handleMenu(menuItem.dataset.menu); return; }

      const face = e.target.closest('[data-face]');
      if (face) { closeLayer(); showToast(`Thanks for your feedback — “${face.dataset.face}”`); return; }

      const cityBtn = e.target.closest('[data-city]');
      if (cityBtn) {
        if (cityBtn.closest('#searchResults')) selectCity(cityBtn.dataset.city);
        else { closeLayer(); selectCityFromList(cityBtn.dataset.city); }
        return;
      }
      const dayBtn = e.target.closest('#weekList [data-day]');
      if (dayBtn) { selectDay(+dayBtn.dataset.day); return; }

      const chipWeather = e.target.closest('#scenarioWeather [data-weather]');
      if (chipWeather) { applyScenario({ weather: chipWeather.dataset.weather }); return; }
      const chipTime = e.target.closest('#scenarioTime [data-time]');
      if (chipTime) { applyScenario({ time: chipTime.dataset.time }); return; }
      const unitBtn = e.target.closest('[data-unit]');
      if (unitBtn) { setUnit(unitBtn.dataset.unit); return; }

      // Clicking elsewhere dismisses transient layers
      if (!e.target.closest('.search-box')) closeSearch();
      if (openName && !e.target.closest(`#${layerIds[openName]}`) && !(lastTrigger && lastTrigger.contains(e.target))) closeLayer();
    });

    // Search
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => openSearch(searchInput.value), 120);
    });
    searchInput.addEventListener('focus', () => { if (searchResults.classList.contains('hidden')) openSearch(searchInput.value); });
    $('#searchBtn').addEventListener('click', () => { searchInput.focus(); openSearch(searchInput.value); });
    searchInput.addEventListener('keydown', e => {
      const items = $$('.result-item', searchResults);
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        if (!items.length) return;
        e.preventDefault();
        searchActive = (searchActive + (e.key === 'ArrowDown' ? 1 : -1) + items.length) % items.length;
        items.forEach((it, i) => it.classList.toggle('is-active', i === searchActive));
        items[searchActive].scrollIntoView({ block: 'nearest' });
        searchInput.setAttribute('aria-activedescendant', items[searchActive].id);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        const pick = items[searchActive] || items[0];
        if (pick) selectCity(pick.dataset.city);
      } else if (e.key === 'Escape') {
        closeSearch();
        searchInput.blur();
      }
    });

    // Drawers & settings
    $('#overlay').addEventListener('click', closeLayer);
    $('#locationFilter').addEventListener('input', e => renderLocationList(e.target.value));
    $('#reduceToggle').addEventListener('change', e => setReducedEffects(e.target.checked));
    $('#reopenBtn').addEventListener('click', () => {
      $('#appWindow').classList.remove('is-closed');
      $('#reopenBtn').classList.remove('is-show');
    });

    // Keyboard
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') { closeSearch(); closeLayer(); }
      const tag = (document.activeElement || {}).tagName;
      if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey && tag !== 'INPUT' && tag !== 'TEXTAREA') {
        e.preventDefault();
        searchInput.focus();
        openSearch('');
      }
    });

    // Live preference change
    if (typeof reducedMotionQuery.addEventListener === 'function') {
      reducedMotionQuery.addEventListener('change', e => setReducedEffects(e.matches));
    }
  }

  function selectCityFromList(id) {
    if (id === state.cityId) return;
    applyScenario({ city: id, day: 0 });
    showToast(`Showing ${getCity().name}`);
  }

  /* --------------------------------------------------------------------------
     Boot
     -------------------------------------------------------------------------- */
  function injectIcons() {
    $$('[data-icon]').forEach(el => { el.innerHTML = Icons.ui(el.dataset.icon, 20); });
    $$('[data-wicon]').forEach(el => { el.innerHTML = Icons.weather(el.dataset.wicon, 24); });
  }

  function init() {
    injectIcons();
    state.dates = buildDates();
    state.weather = getCity().condition;
    state.time = timeThemeForNow();
    WeatherEffects.init({ fxCanvas: $('#fxCanvas'), dropsCanvas: $('#dropsCanvas'), lightning: $('#lightning') });
    applyScenario({ animate: false });
    if (reducedMotionQuery.matches) setReducedEffects(true);
    bindEvents();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
