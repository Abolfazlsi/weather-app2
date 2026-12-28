/* ==========================================================================
   icons.js
   --------------------------------------------------------------------------
   Inline SVG icon set: weather glyphs (flat, soft palette, 24×24 grid) and
   stroke-based UI icons. No external icon library or font is required.
   Animatable groups carry `wi-*` classes animated from style.css.
   ========================================================================== */
const Icons = (() => {
  const P = {
    sun: '#FFC83D', moon: '#F2E7C4',
    cloud: '#FFFFFF', cloudMid: '#DCE2EC', cloudDark: '#C3CCDA',
    rain: '#7CC4FF', bolt: '#FFD54A', line: '#D3DAE6', haze: '#E9C9A3',
  };

  /* ---------- geometry helpers ---------- */
  const CLOUD = 'M6.5 17.5h11a3.5 3.5 0 0 0 0-7 5.5 5.5 0 0 0-10.5-1.5 4.3 4.3 0 0 0-.5 8.5z';
  const MOON = 'M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z';

  const cloud = (x, y, s, fill) => `<path d="${CLOUD}" fill="${fill}" transform="translate(${x} ${y}) scale(${s})"/>`;

  const rayLines = (cx, cy, r1, r2, n, start, step) => {
    let s = '';
    for (let i = 0; i < n; i++) {
      const a = start + i * step;
      s += `<line x1="${(cx + r1 * Math.cos(a)).toFixed(2)}" y1="${(cy + r1 * Math.sin(a)).toFixed(2)}" x2="${(cx + r2 * Math.cos(a)).toFixed(2)}" y2="${(cy + r2 * Math.sin(a)).toFixed(2)}"/>`;
    }
    return s;
  };
  // Full circle of rays
  const rays = (cx, cy, r1, r2, n, color, w) => `<g stroke="${color}" stroke-width="${w}" stroke-linecap="round">${rayLines(cx, cy, r1, r2, n, -Math.PI / 2, (Math.PI * 2) / n)}</g>`;
  // Arc of rays (inclusive), from `start` spanning `span`
  const raysArc = (cx, cy, r1, r2, n, start, span, color, w) => `<g stroke="${color}" stroke-width="${w}" stroke-linecap="round">${rayLines(cx, cy, r1, r2, n, start, span / (n - 1))}</g>`;

  const drops = (xs, y, len, color = P.rain, w = 1.6) =>
    `<g class="wi-anim-drop" stroke="${color}" stroke-width="${w}" stroke-linecap="round">${xs.map(x => `<line x1="${x}" y1="${y}" x2="${x - 0.7}" y2="${y + len}"/>`).join('')}</g>`;

  const flake = (x, y, s = 1.6, color = '#fff') => {
    let l = '';
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI;
      l += `<line x1="${(x - s * Math.cos(a)).toFixed(2)}" y1="${(y - s * Math.sin(a)).toFixed(2)}" x2="${(x + s * Math.cos(a)).toFixed(2)}" y2="${(y + s * Math.sin(a)).toFixed(2)}"/>`;
    }
    return `<g class="wi-flake" stroke="${color}" stroke-width="1" stroke-linecap="round">${l}</g>`;
  };

  const lines = (arr, color = P.line) =>
    `<g class="wi-anim-line" stroke="${color}" stroke-width="1.8" stroke-linecap="round">${arr.map(([x1, x2, y]) => `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}"/>`).join('')}</g>`;

  const horizonSun = (withArrowUp, withArrowDown) => {
    const arrow = withArrowUp
      ? `<g stroke="${P.sun}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3.2v3.4M9.7 5.3L12 3.2l2.3 2.1"/></g>`
      : withArrowDown
        ? `<g stroke="${P.sun}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.6V3.2M9.7 4.5L12 6.6l2.3-2.1"/></g>`
        : '';
    return `${arrow}${raysArc(12, 17.5, 5.4, 7.4, 5, -Math.PI + 0.35, Math.PI - 0.7, P.sun, 1.7)}<path d="M8 17.5a4 4 0 0 1 8 0z" fill="${P.sun}"/><line x1="3.5" y1="19.6" x2="20.5" y2="19.6" stroke="${P.sun}" stroke-width="1.8" stroke-linecap="round"/>`;
  };

  /* ---------- weather glyphs ---------- */
  const WEATHER = {
    clear: () => `<g class="wi-spin">${rays(12, 12, 7.4, 10.6, 8, P.sun, 2)}</g><circle cx="12" cy="12" r="5.2" fill="${P.sun}"/>`,
    'sun-high': () => `<g class="wi-spin">${rays(12, 12, 7.6, 11, 12, P.sun, 1.9)}</g><circle cx="12" cy="12" r="5.6" fill="${P.sun}"/><circle cx="12" cy="12" r="7.6" fill="none" stroke="${P.sun}" stroke-opacity=".35" stroke-width="1.2"/>`,
    'sun-low': () => `<g class="wi-spin-slow">${raysArc(14, 12, 6.2, 9, 7, -Math.PI + 0.3, Math.PI - 0.5, P.sun, 1.9)}</g><circle cx="14" cy="12" r="4.6" fill="${P.sun}"/><line x1="2.5" y1="20.5" x2="21.5" y2="20.5" stroke="${P.sun}" stroke-width="1.8" stroke-linecap="round"/>`,
    'clear-night': () => `<path d="${MOON}" fill="${P.moon}" transform="translate(1.5 1.5) scale(.9)"/><circle cx="5.2" cy="6" r="1" fill="${P.moon}" opacity=".85"/>`,
    partly: () => `<g class="wi-spin-slow">${rays(8.5, 8.5, 5.3, 7.3, 6, P.sun, 1.7)}</g><circle cx="8.5" cy="8.5" r="3.7" fill="${P.sun}"/>${cloud(2.6, 2.4, .84, P.cloud)}`,
    'partly-night': () => `<path d="${MOON}" fill="${P.moon}" transform="translate(2.2 1.2) scale(.55)"/>${cloud(2.6, 2.4, .84, P.cloud)}`,
    cloudy: () => `${cloud(6.8, -1.4, .7, P.cloudMid)}${cloud(.6, 1.6, .98, P.cloud)}`,
    overcast: () => `${cloud(3.2, -1.2, .78, P.cloudMid)}${cloud(.8, 2.4, .98, P.cloudDark)}`,
    'light-rain': () => `${cloud(1.2, -2.4, .9, P.cloud)}${drops([9.5, 14.5], 16.6, 2.6)}`,
    'moderate-rain': () => `${cloud(1.2, -2.8, .9, P.cloud)}${drops([8.3, 12.3, 16.3], 16.2, 3)}`,
    'heavy-rain': () => `${cloud(1.2, -2.8, .9, P.cloudMid)}${drops([6.8, 10.3, 13.9, 17.5], 15.6, 3.4, P.rain, 1.7)}`,
    thunderstorm: () => `${cloud(1.2, -3.2, .9, P.cloudDark)}${drops([6.5, 18], 16, 2.6)}<polygon class="wi-bolt" points="13,14.2 9.6,19.2 12,19.2 11,23.6 15.6,18.2 12.9,18.2 14.6,14.2" fill="${P.bolt}"/>`,
    snow: () => `${cloud(1.2, -3.2, .9, P.cloud)}${flake(9, 17.6)}${flake(13, 20.6, 1.3)}${flake(17, 17.6)}`,
    'heavy-snow': () => `${cloud(1.2, -3.4, .9, P.cloudMid)}${flake(6.5, 17)}${flake(10.5, 20.5, 1.4)}${flake(14.5, 17)}${flake(18.5, 20.5, 1.4)}${flake(12.5, 23.2, 1)}`,
    fog: () => `${cloud(4.2, -5.4, .72, P.cloudMid)}${lines([[4, 20, 17], [6, 18, 20], [4, 20, 23]])}`,
    mist: () => `${cloud(9.5, -5, .5, P.cloudMid)}${lines([[4, 16, 13], [7, 21, 16], [4, 18, 19], [8, 21, 22]])}`,
    haze: () => `<g opacity=".75">${rays(12, 8.5, 5.3, 7.3, 8, P.sun, 1.8)}</g><circle cx="12" cy="8.5" r="3.8" fill="${P.sun}" opacity=".8"/>${lines([[4, 20, 17], [7, 21, 20]], P.haze)}`,
    windy: () => `<g class="wi-wind" fill="none" stroke="${P.cloud}" stroke-width="1.9" stroke-linecap="round"><path d="M3 8h10.5a2.5 2.5 0 1 0-2.4-3.2"/><path d="M3 13h15.5a2.6 2.6 0 1 1-2.5 3.3"/><path d="M3 18h8"/></g>`,
    sunrise: () => horizonSun(true, false),
    sunset: () => horizonSun(false, true),
    dusk: () => `<path d="M5.5 17a6.5 6.5 0 0 1 13 0z" fill="${P.sun}" opacity=".85"/><line x1="3" y1="18.6" x2="21" y2="18.6" stroke="${P.sun}" stroke-width="1.8" stroke-linecap="round" opacity=".8"/><path d="${MOON}" fill="${P.moon}" transform="translate(11.5 -1.5) scale(.45)"/>`,
    moon: () => `<path d="${MOON}" fill="${P.moon}"/>`,
    'moon-stars': () => `<path d="${MOON}" fill="${P.moon}" transform="translate(-1 1.5) scale(.92)"/><g fill="${P.moon}"><path d="M18.5 3l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/><path d="M21 11l.5 1.3 1.3.5-1.3.5-.5 1.3-.5-1.3-1.3-.5 1.3-.5z"/></g>`,
  };

  /* ---------- UI icons (stroke based, inherit currentColor) ---------- */
  const UI = {
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
    settings: '<path d="M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09a1.65 1.65 0 0 0-1-1.51 1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09a1.65 1.65 0 0 0 1.51-1 1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33 1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82 1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
    more: '<circle cx="5" cy="12" r="1.3"/><circle cx="12" cy="12" r="1.3"/><circle cx="19" cy="12" r="1.3"/>',
    smile: '<circle cx="12" cy="12" r="9.5"/><path d="M8.3 14s1.4 2 3.7 2 3.7-2 3.7-2"/><path d="M9 9.2h.01M15 9.2h.01"/>',
    minimize: '<path d="M5 12h14"/>',
    maximize: '<rect x="5.5" y="5.5" width="13" height="13" rx="1.5"/>',
    restore: '<rect x="5" y="9" width="10" height="10" rx="1.5"/><path d="M9 5h9a1 1 0 0 1 1 1v9"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    refresh: '<path d="M21 12a9 9 0 1 1-2.64-6.36"/><path d="M21 3v6h-6"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2.5 12h2M19.5 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    droplet: '<path d="M12 3.2l5.4 5.4a7.6 7.6 0 1 1-10.8 0z"/>',
    wind: '<path d="M9.6 4.6A2 2 0 1 1 11 8H2.5"/><path d="M12.6 19.4A2 2 0 1 0 14 16H2.5"/><path d="M17.7 8.3A2.5 2.5 0 1 1 20 12H2.5"/>',
    gauge: '<path d="m12 14 3.5-3.5"/><path d="M3.3 19a10 10 0 1 1 17.4 0"/>',
    leaf: '<path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.5 19 2c1 2 2 4.2 2 8 0 5.5-4.8 10-10 10Z"/><path d="M2 21c0-3 1.9-5.4 5.1-6 2.4-.5 4.9-2 5.9-3"/>',
    sunrise: '<path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 3v5M9.5 5.5 12 3l2.5 2.5"/><path d="M3 18h2M19 18h2M5.6 12.6l1.4 1.4M17 14l1.4-1.4M2 22h20"/>',
    sunset: '<path d="M17 18a5 5 0 0 0-10 0"/><path d="M12 8V3M9.5 5.5 12 8l2.5-2.5"/><path d="M3 18h2M19 18h2M5.6 12.6l1.4 1.4M17 14l1.4-1.4M2 22h20"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>',
    info: '<circle cx="12" cy="12" r="9.5"/><path d="M12 11v5.5M12 7.8h.01"/>',
    pin: '<path d="M12 21s-6.5-5.3-6.5-10.5a6.5 6.5 0 0 1 13 0C18.5 15.7 12 21 12 21z"/><circle cx="12" cy="10.5" r="2.3"/>',
    'arrow-up': '<path d="M12 19V5M6 11l6-6 6 6"/>',
    'arrow-down': '<path d="M12 5v14M6 13l6 6 6-6"/>',
    'arrow-right': '<path d="M5 12h14M13 6l6 6-6 6"/>',
    thermometer: '<path d="M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0z"/>',
    frown: '<circle cx="12" cy="12" r="9.5"/><path d="M8.3 16.2s1.4-2 3.7-2 3.7 2 3.7 2"/><path d="M9 9.2h.01M15 9.2h.01"/>',
    meh: '<circle cx="12" cy="12" r="9.5"/><path d="M8.5 14.5h7"/><path d="M9 9.2h.01M15 9.2h.01"/>',
    happy: '<circle cx="12" cy="12" r="9.5"/><path d="M7.5 13.5s1.7 3 4.5 3 4.5-3 4.5-3"/><path d="M8.2 9.4l1.6.6M15.8 9.4l-1.6.6"/>',
  };

  /* ---------- public API ---------- */
  const weather = (id, size = 24, cls = '') => {
    const fn = WEATHER[id] || WEATHER.cloudy;
    return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" class="wi ${cls}" aria-hidden="true" focusable="false">${fn()}</svg>`;
  };
  const ui = (name, size = 20, cls = '') =>
    `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" class="ui-icon ${cls}" aria-hidden="true" focusable="false">${UI[name] || UI.info}</svg>`;

  return { weather, ui };
})();
