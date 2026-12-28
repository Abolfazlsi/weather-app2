# Premium Weather Dashboard

A beautiful, professional, glassmorphism weather dashboard inspired by a premium Windows-style
weather app. **100% static** — no backend, no API requests, no database. Every value comes from
local mock data and the whole app runs in the browser.

![Reference-style preview](assets/images/preview.png)

## ✨ Features

- **Faithful glassmorphism UI** — translucent frosted panels, subtle borders, soft shadows,
  a large centered dashboard window with Windows-style controls.
- **14 weather scenarios** — Clear, Partly Cloudy, Cloudy, Overcast, Light/Moderate/Heavy Rain,
  Thunderstorm, Snow, Heavy Snow, Fog, Mist, Haze, Windy. Each changes the whole atmosphere:
  sky, lighting, clouds, fog, particles (rain / snow / wind streaks), glass droplets and lightning.
- **8 time-of-day themes** — Sunrise, Morning, Noon, Afternoon, Sunset, Evening, Night, Late
  Night. Themes animate smoothly between each other and combine with any weather condition.
- **Animated canvas atmosphere** — realistic water droplets sliding down the glass, falling
  rain and snow, wind streaks, twinkling stars and lightning flashes — all procedurally drawn,
  no image or video assets.
- **Weekly forecast** — 7 days; the selected day drives the hourly chart.
- **Hourly chart** — hand-built SVG temperature curve with a gradient area, temperature labels,
  weather icons and hour labels, plus a hover tooltip. Works on touch too.
- **Information cards** — UV Index, Sun path (sunrise/sunset with an animated marker),
  Humidity ring, Wind compass, Air Quality and Pressure.
- **Search** — live filtering over 14 predefined cities with a friendly "not found" state and
  suggestions. Press `/` anywhere to jump to search.
- **Settings & scenario panel** — preview any weather condition × time-of-day combination,
  switch °F/°C, and pause the particle effects.
- **Micro-interactions** — animated number transitions, staggered card reveals, hover lift on
  cards, smooth drawer/popover transitions, animated weather icons.

## 🚀 Running the project

No build step is required. Open `index.html` directly, or serve the folder statically:

```bash
# any static server works, e.g.
python -m http.server 8080
# then visit http://localhost:8080
```

VS Code users: right-click `index.html` → **Open with Live Server**.

> Tailwind CSS is loaded via its official Play CDN and all other code is plain
> HTML/CSS/vanilla JS, so the project also works offline after the CDN is cached.

## 📁 Structure

```
weather-dashboard/
├── index.html            # markup for window, background layers, drawers & cards
├── css/
│   └── style.css         # theme tokens, glassmorphism, animations, responsive rules
├── js/
│   ├── mock-data.js      # all weather data: 14 conditions, 8 time themes, 14 cities
│   ├── icons.js          # inline SVG icon set (weather + UI), no icon library needed
│   ├── weather-effects.js# canvas particles, glass droplets, lightning scheduler
│   └── app.js            # state, rendering, chart, search, drawers, interactions
└── assets/               # reserved for images/icons (the UI needs none)
```

## 🖥 Responsive behaviour

| Width | Layout |
| ----- | ------ |
| ≥1024px | Reference layout: vertical week list beside the hourly chart, 3-column card grid |
| 768–1023px | Horizontal day cards, full-width chart, 3-column cards |
| 360–767px | Compact hero, scrollable day cards, 2-column card grid |
| <360px | Single-column cards |

No horizontal overflow at 320 / 360 / 375 / 390 / 414 / 430 / 768 / 1024 / 1366 / 1920 px.
`prefers-reduced-motion` (and the in-app "Reduce motion" switch) pauses all particle and
background animation.

## 🧪 Notes

- All weather information is invented mock data for demonstration purposes.
- The top-right window controls are decorative desktop-app chrome that actually work:
  minimize collapses the dashboard, maximize widens it, and close hides the window
  (a "Reopen weather" pill appears).
- No network requests are made by the app itself; nothing is tracked.
