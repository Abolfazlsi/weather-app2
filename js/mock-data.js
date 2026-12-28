/* ==========================================================================
   mock-data.js
   --------------------------------------------------------------------------
   Every value displayed by the dashboard is defined in this file.
   Nothing is fetched from a network — the project is 100% static.
   Temperatures are stored in °F and wind speeds in mph; the UI converts.
   ========================================================================== */

/** Hour slots used by the hourly chart (24h clock). */
const HOURS = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];

/**
 * Weather conditions.
 *  - stats: typical values used by the information cards
 *  - tempDelta / clamp: how the condition shifts hourly temperatures when it is
 *    applied as a scenario to a location (snow is capped so it stays plausible)
 *  - feels: offset applied to the "feels like" temperature
 *  - trend: pressure trend
 */
const WEATHER_CONDITIONS = [
  { id: 'clear',          label: 'Clear',         icon: 'clear',          tempDelta: 0,   clamp: null, feels:  1, trend: 'rising',
    stats: { uv: 8, humidity: 40, aqi: 24,  pressure: 1019, wind: 6,  dewPoint: 46, visibility: 10 } },
  { id: 'partly-cloudy',  label: 'Partly Cloudy', icon: 'partly',         tempDelta: 0,   clamp: null, feels:  0, trend: 'steady',
    stats: { uv: 6, humidity: 52, aqi: 31,  pressure: 1016, wind: 8,  dewPoint: 50, visibility: 10 } },
  { id: 'cloudy',         label: 'Cloudy',        icon: 'cloudy',         tempDelta: -2,  clamp: null, feels:  0, trend: 'steady',
    stats: { uv: 3, humidity: 60, aqi: 33,  pressure: 1014, wind: 9,  dewPoint: 49, visibility: 8 } },
  { id: 'overcast',       label: 'Overcast',      icon: 'overcast',       tempDelta: -4,  clamp: null, feels: -1, trend: 'falling',
    stats: { uv: 1, humidity: 68, aqi: 36,  pressure: 1009, wind: 10, dewPoint: 47, visibility: 7 } },
  { id: 'light-rain',     label: 'Light Rain',    icon: 'light-rain',     tempDelta: -5,  clamp: null, feels: -2, trend: 'falling',
    stats: { uv: 1, humidity: 78, aqi: 40,  pressure: 1008, wind: 9,  dewPoint: 52, visibility: 5 } },
  { id: 'moderate-rain',  label: 'Moderate Rain', icon: 'moderate-rain',  tempDelta: -6,  clamp: null, feels:  1, trend: 'steady',
    stats: { uv: 2, humidity: 69, aqi: 38,  pressure: 1012, wind: 8,  dewPoint: 58, visibility: 4 } },
  { id: 'heavy-rain',     label: 'Heavy Rain',    icon: 'heavy-rain',     tempDelta: -8,  clamp: null, feels:  3, trend: 'falling',
    stats: { uv: 0, humidity: 86, aqi: 45,  pressure: 1002, wind: 14, dewPoint: 62, visibility: 2 } },
  { id: 'thunderstorm',   label: 'Thunderstorm',  icon: 'thunderstorm',   tempDelta: -10, clamp: null, feels:  6, trend: 'falling',
    stats: { uv: 0, humidity: 84, aqi: 50,  pressure: 997,  wind: 18, dewPoint: 70, visibility: 1 } },
  { id: 'snow',           label: 'Snow',          icon: 'snow',           tempDelta: -25, clamp: 34,  feels: -6, trend: 'rising',
    stats: { uv: 1, humidity: 76, aqi: 20,  pressure: 1001, wind: 10, dewPoint: 24, visibility: 2 } },
  { id: 'heavy-snow',     label: 'Heavy Snow',    icon: 'heavy-snow',     tempDelta: -28, clamp: 30,  feels: -8, trend: 'falling',
    stats: { uv: 0, humidity: 82, aqi: 28,  pressure: 993,  wind: 15, dewPoint: 21, visibility: 1 } },
  { id: 'fog',            label: 'Fog',           icon: 'fog',            tempDelta: -3,  clamp: null, feels: -1, trend: 'steady',
    stats: { uv: 0, humidity: 92, aqi: 42,  pressure: 1017, wind: 3,  dewPoint: 55, visibility: 0 } },
  { id: 'mist',           label: 'Mist',          icon: 'mist',           tempDelta: -3,  clamp: null, feels: -1, trend: 'steady',
    stats: { uv: 1, humidity: 87, aqi: 30,  pressure: 1016, wind: 5,  dewPoint: 48, visibility: 2 } },
  { id: 'haze',           label: 'Haze',          icon: 'haze',           tempDelta: 1,   clamp: null, feels:  0, trend: 'steady',
    stats: { uv: 3, humidity: 55, aqi: 156, pressure: 1012, wind: 4,  dewPoint: 56, visibility: 3 } },
  { id: 'windy',          label: 'Windy',         icon: 'windy',          tempDelta: -2,  clamp: null, feels: -4, trend: 'falling',
    stats: { uv: 5, humidity: 48, aqi: 29,  pressure: 1011, wind: 26, dewPoint: 44, visibility: 9 } },
];

/** Icon pattern per condition across the 12 hourly slots. */
const HOURLY_ICONS = {
  'clear':         ['clear', 'clear', 'clear', 'clear', 'partly', 'clear', 'clear', 'clear', 'clear', 'clear', 'clear', 'clear'],
  'partly-cloudy': ['partly', 'partly', 'clear', 'partly', 'partly', 'clear', 'partly', 'partly', 'clear', 'partly', 'partly', 'partly'],
  'cloudy':        ['cloudy', 'cloudy', 'cloudy', 'overcast', 'cloudy', 'cloudy', 'cloudy', 'overcast', 'cloudy', 'cloudy', 'overcast', 'cloudy'],
  'overcast':      ['overcast', 'overcast', 'overcast', 'overcast', 'overcast', 'overcast', 'overcast', 'overcast', 'overcast', 'overcast', 'overcast', 'overcast'],
  'light-rain':    ['light-rain', 'light-rain', 'cloudy', 'light-rain', 'light-rain', 'cloudy', 'light-rain', 'light-rain', 'light-rain', 'cloudy', 'light-rain', 'light-rain'],
  'moderate-rain': ['moderate-rain', 'moderate-rain', 'light-rain', 'moderate-rain', 'light-rain', 'light-rain', 'moderate-rain', 'light-rain', 'moderate-rain', 'moderate-rain', 'light-rain', 'moderate-rain'],
  'heavy-rain':    ['heavy-rain', 'heavy-rain', 'moderate-rain', 'heavy-rain', 'heavy-rain', 'moderate-rain', 'heavy-rain', 'heavy-rain', 'moderate-rain', 'heavy-rain', 'heavy-rain', 'heavy-rain'],
  'thunderstorm':  ['thunderstorm', 'moderate-rain', 'thunderstorm', 'thunderstorm', 'moderate-rain', 'light-rain', 'thunderstorm', 'thunderstorm', 'moderate-rain', 'thunderstorm', 'thunderstorm', 'moderate-rain'],
  'snow':          ['snow', 'snow', 'snow', 'cloudy', 'snow', 'snow', 'snow', 'snow', 'cloudy', 'snow', 'snow', 'snow'],
  'heavy-snow':    ['heavy-snow', 'heavy-snow', 'snow', 'heavy-snow', 'heavy-snow', 'snow', 'heavy-snow', 'heavy-snow', 'snow', 'heavy-snow', 'heavy-snow', 'heavy-snow'],
  'fog':           ['fog', 'fog', 'mist', 'fog', 'fog', 'fog', 'mist', 'fog', 'fog', 'fog', 'mist', 'fog'],
  'mist':          ['mist', 'mist', 'mist', 'fog', 'mist', 'mist', 'mist', 'mist', 'fog', 'mist', 'mist', 'mist'],
  'haze':          ['haze', 'haze', 'haze', 'haze', 'haze', 'haze', 'haze', 'haze', 'haze', 'haze', 'haze', 'haze'],
  'windy':         ['windy', 'windy', 'partly', 'windy', 'cloudy', 'windy', 'windy', 'partly', 'windy', 'windy', 'cloudy', 'windy'],
};

/** Normalised temperature shapes (0 = low, 1 = high) used to derive hourly
    temperatures for days that don't define an explicit curve. */
const TEMP_SHAPES = {
  sunny: [0.45, 0.40, 0.35, 0.35, 0.40, 0.60, 0.85, 1.00, 0.90, 0.75, 0.60, 0.50],
  rain:  [0.60, 0.60, 0.55, 0.55, 0.60, 0.80, 0.95, 1.00, 0.90, 0.75, 0.55, 0.45],
  flat:  [0.50, 0.50, 0.48, 0.48, 0.50, 0.55, 0.60, 0.65, 0.60, 0.55, 0.52, 0.50],
  snow:  [0.40, 0.38, 0.35, 0.35, 0.40, 0.55, 0.70, 0.75, 0.70, 0.60, 0.50, 0.45],
  storm: [0.70, 0.70, 0.65, 0.65, 0.70, 0.80, 0.90, 1.00, 0.85, 0.80, 0.75, 0.70],
};

const CONDITION_SHAPE = {
  clear: 'sunny', 'partly-cloudy': 'sunny', cloudy: 'flat', overcast: 'flat',
  'light-rain': 'rain', 'moderate-rain': 'rain', 'heavy-rain': 'rain', thunderstorm: 'storm',
  snow: 'snow', 'heavy-snow': 'snow', fog: 'flat', mist: 'flat', haze: 'flat', windy: 'sunny',
};

/**
 * Time-of-day themes.
 *  - hours: the real local clock range that maps to the theme on load
 *  - night: whether night icon variants are used
 *  - sunArc: position of the sun along the sun-path card (null = below horizon)
 */
const TIME_THEMES = [
  { id: 'sunrise',    label: 'Sunrise',    icon: 'sunrise',    night: false, sunArc: 0.04, hours: [5, 6] },
  { id: 'morning',    label: 'Morning',    icon: 'sun',        night: false, sunArc: 0.26, hours: [7, 10] },
  { id: 'noon',       label: 'Noon',       icon: 'sun-high',   night: false, sunArc: 0.50, hours: [11, 13] },
  { id: 'afternoon',  label: 'Afternoon',  icon: 'sun-low',    night: false, sunArc: 0.74, hours: [14, 16] },
  { id: 'sunset',     label: 'Sunset',     icon: 'sunset',     night: false, sunArc: 0.96, hours: [17, 18] },
  { id: 'evening',    label: 'Evening',    icon: 'dusk',       night: true,  sunArc: null, hours: [19, 20] },
  { id: 'night',      label: 'Night',      icon: 'moon',       night: true,  sunArc: null, hours: [21, 23] },
  { id: 'late-night', label: 'Late Night', icon: 'moon-stars', night: true,  sunArc: null, hours: [0, 4] },
];

/**
 * Predefined locations. Each has a default condition, current readings,
 * an explicit hourly curve for today (°F per HOURS slot) and a 7-day outlook.
 * Day 0 is "today" and receives whichever weather scenario is selected.
 */
const CITIES = [
  {
    id: 'osumi', name: 'Ōsumi, Wakayama', country: 'Japan', aliases: ['osumi', 'wakayama'],
    condition: 'moderate-rain',
    current: { temp: 70, feelsLike: 71, windSpeed: 8, windDir: 225, sunrise: '6:07 AM', sunset: '5:19 PM' },
    hourly: [65, 65, 64, 64, 68, 72, 71, 70, 62, 61, 56, 53],
    days: [
      { cond: 'moderate-rain', hi: 72, lo: 52 },
      { cond: 'cloudy',        hi: 61, lo: 51 },
      { cond: 'cloudy',        hi: 63, lo: 49 },
      { cond: 'cloudy',        hi: 69, lo: 45 },
      { cond: 'cloudy',        hi: 70, lo: 44 },
      { cond: 'partly-cloudy', hi: 71, lo: 49 },
      { cond: 'clear',         hi: 74, lo: 53 },
    ],
  },
  {
    id: 'san-francisco', name: 'San Francisco', country: 'United States', aliases: ['sf', 'california', 'usa'],
    condition: 'fog', stats: { humidity: 88, aqi: 39 },
    current: { temp: 58, feelsLike: 57, windSpeed: 12, windDir: 270, sunrise: '7:18 AM', sunset: '5:02 PM' },
    hourly: [55, 54, 54, 53, 54, 56, 58, 60, 59, 58, 57, 56],
    days: [
      { cond: 'fog',         hi: 60, lo: 52 },
      { cond: 'partly-cloudy', hi: 64, lo: 54 },
      { cond: 'clear',       hi: 68, lo: 55 },
      { cond: 'clear',       hi: 70, lo: 56 },
      { cond: 'partly-cloudy', hi: 66, lo: 54 },
      { cond: 'fog',         hi: 61, lo: 53 },
      { cond: 'fog',         hi: 59, lo: 52 },
    ],
  },
  {
    id: 'tokyo', name: 'Tokyo', country: 'Japan', aliases: ['shibuya', 'shinjuku'],
    condition: 'partly-cloudy',
    current: { temp: 63, feelsLike: 62, windSpeed: 7, windDir: 160, sunrise: '6:48 AM', sunset: '4:40 PM' },
    hourly: [48, 47, 46, 46, 49, 55, 61, 63, 60, 55, 51, 49],
    days: [
      { cond: 'partly-cloudy', hi: 63, lo: 46 },
      { cond: 'clear',         hi: 65, lo: 47 },
      { cond: 'partly-cloudy', hi: 62, lo: 45 },
      { cond: 'light-rain',    hi: 58, lo: 44 },
      { cond: 'cloudy',        hi: 57, lo: 43 },
      { cond: 'partly-cloudy', hi: 60, lo: 45 },
      { cond: 'clear',         hi: 64, lo: 48 },
    ],
  },
  {
    id: 'london', name: 'London', country: 'United Kingdom', aliases: ['uk', 'england', 'great britain'],
    condition: 'light-rain',
    current: { temp: 50, feelsLike: 48, windSpeed: 11, windDir: 200, sunrise: '8:04 AM', sunset: '4:02 PM' },
    hourly: [46, 46, 45, 45, 46, 49, 51, 52, 50, 49, 48, 47],
    days: [
      { cond: 'light-rain', hi: 52, lo: 45 },
      { cond: 'cloudy',     hi: 50, lo: 43 },
      { cond: 'light-rain', hi: 51, lo: 44 },
      { cond: 'overcast',   hi: 49, lo: 42 },
      { cond: 'partly-cloudy', hi: 53, lo: 45 },
      { cond: 'light-rain', hi: 52, lo: 44 },
      { cond: 'cloudy',     hi: 51, lo: 43 },
    ],
  },
  {
    id: 'dubai', name: 'Dubai', country: 'United Arab Emirates', aliases: ['uae', 'emirates'],
    condition: 'clear',
    current: { temp: 85, feelsLike: 87, windSpeed: 9, windDir: 310, sunrise: '7:12 AM', sunset: '5:48 PM' },
    hourly: [72, 71, 70, 70, 74, 80, 84, 86, 83, 78, 76, 74],
    days: [
      { cond: 'clear',         hi: 86, lo: 70 },
      { cond: 'clear',         hi: 88, lo: 72 },
      { cond: 'partly-cloudy', hi: 87, lo: 71 },
      { cond: 'clear',         hi: 90, lo: 74 },
      { cond: 'clear',         hi: 91, lo: 75 },
      { cond: 'partly-cloudy', hi: 89, lo: 73 },
      { cond: 'clear',         hi: 88, lo: 72 },
    ],
  },
  {
    id: 'reykjavik', name: 'Reykjavík', country: 'Iceland', aliases: ['iceland', 'reykjavik'],
    condition: 'snow', stats: { aqi: 14 },
    current: { temp: 27, feelsLike: 20, windSpeed: 16, windDir: 45, sunrise: '11:22 AM', sunset: '3:07 PM' },
    hourly: [26, 25, 25, 24, 25, 27, 29, 28, 27, 26, 26, 25],
    days: [
      { cond: 'snow',         hi: 29, lo: 24 },
      { cond: 'snow',         hi: 27, lo: 22 },
      { cond: 'heavy-snow',   hi: 25, lo: 19 },
      { cond: 'cloudy',       hi: 28, lo: 22 },
      { cond: 'snow',         hi: 26, lo: 21 },
      { cond: 'partly-cloudy', hi: 30, lo: 24 },
      { cond: 'snow',         hi: 27, lo: 22 },
    ],
  },
  {
    id: 'singapore', name: 'Singapore', country: 'Singapore', aliases: ['lion city'],
    condition: 'thunderstorm', stats: { aqi: 61 },
    current: { temp: 84, feelsLike: 91, windSpeed: 10, windDir: 90, sunrise: '7:02 AM', sunset: '7:08 PM' },
    hourly: [79, 78, 78, 77, 78, 81, 84, 84, 82, 80, 80, 79],
    days: [
      { cond: 'thunderstorm', hi: 84, lo: 77 },
      { cond: 'thunderstorm', hi: 85, lo: 78 },
      { cond: 'light-rain',   hi: 86, lo: 78 },
      { cond: 'thunderstorm', hi: 84, lo: 76 },
      { cond: 'partly-cloudy', hi: 88, lo: 79 },
      { cond: 'thunderstorm', hi: 85, lo: 77 },
      { cond: 'light-rain',   hi: 87, lo: 78 },
    ],
  },
  {
    id: 'moscow', name: 'Moscow', country: 'Russia', aliases: ['russian federation'],
    condition: 'overcast',
    current: { temp: 31, feelsLike: 26, windSpeed: 9, windDir: 300, sunrise: '8:58 AM', sunset: '4:01 PM' },
    hourly: [29, 28, 28, 27, 28, 30, 32, 31, 30, 29, 29, 28],
    days: [
      { cond: 'overcast', hi: 32, lo: 26 },
      { cond: 'cloudy',   hi: 30, lo: 24 },
      { cond: 'snow',     hi: 28, lo: 22 },
      { cond: 'overcast', hi: 29, lo: 23 },
      { cond: 'cloudy',   hi: 31, lo: 25 },
      { cond: 'partly-cloudy', hi: 33, lo: 26 },
      { cond: 'overcast', hi: 31, lo: 25 },
    ],
  },
  {
    id: 'sydney', name: 'Sydney', country: 'Australia', aliases: ['nsw', 'new south wales'],
    condition: 'windy',
    current: { temp: 72, feelsLike: 70, windSpeed: 24, windDir: 135, sunrise: '5:44 AM', sunset: '8:05 PM' },
    hourly: [66, 65, 64, 63, 65, 69, 72, 72, 70, 68, 67, 66],
    days: [
      { cond: 'windy',         hi: 73, lo: 64 },
      { cond: 'windy',         hi: 74, lo: 65 },
      { cond: 'partly-cloudy', hi: 76, lo: 66 },
      { cond: 'windy',         hi: 72, lo: 63 },
      { cond: 'cloudy',        hi: 70, lo: 62 },
      { cond: 'windy',         hi: 73, lo: 64 },
      { cond: 'clear',         hi: 78, lo: 67 },
    ],
  },
  {
    id: 'new-delhi', name: 'New Delhi', country: 'India', aliases: ['delhi', 'india'],
    condition: 'haze', stats: { aqi: 168 },
    current: { temp: 74, feelsLike: 73, windSpeed: 5, windDir: 120, sunrise: '7:12 AM', sunset: '5:32 PM' },
    hourly: [62, 61, 60, 60, 64, 70, 74, 75, 72, 68, 65, 63],
    days: [
      { cond: 'haze',         hi: 75, lo: 55 },
      { cond: 'haze',         hi: 76, lo: 56 },
      { cond: 'haze',         hi: 74, lo: 54 },
      { cond: 'partly-cloudy', hi: 77, lo: 57 },
      { cond: 'haze',         hi: 75, lo: 55 },
      { cond: 'haze',         hi: 73, lo: 54 },
      { cond: 'haze',         hi: 76, lo: 56 },
    ],
  },
  {
    id: 'vancouver', name: 'Vancouver', country: 'Canada', aliases: ['british columbia', 'bc'],
    condition: 'mist',
    current: { temp: 45, feelsLike: 43, windSpeed: 6, windDir: 190, sunrise: '7:52 AM', sunset: '4:22 PM' },
    hourly: [43, 42, 42, 41, 42, 44, 46, 45, 45, 44, 44, 43],
    days: [
      { cond: 'mist',         hi: 46, lo: 39 },
      { cond: 'light-rain',   hi: 47, lo: 40 },
      { cond: 'cloudy',       hi: 45, lo: 38 },
      { cond: 'mist',         hi: 44, lo: 37 },
      { cond: 'partly-cloudy', hi: 48, lo: 40 },
      { cond: 'light-rain',   hi: 46, lo: 39 },
      { cond: 'cloudy',       hi: 45, lo: 38 },
    ],
  },
  {
    id: 'zermatt', name: 'Zermatt', country: 'Switzerland', aliases: ['switzerland', 'alps', 'matterhorn'],
    condition: 'heavy-snow', stats: { aqi: 12 },
    current: { temp: 23, feelsLike: 16, windSpeed: 14, windDir: 20, sunrise: '8:05 AM', sunset: '4:55 PM' },
    hourly: [22, 21, 21, 20, 21, 23, 24, 24, 23, 22, 22, 21],
    days: [
      { cond: 'heavy-snow', hi: 24, lo: 15 },
      { cond: 'snow',       hi: 22, lo: 13 },
      { cond: 'snow',       hi: 25, lo: 15 },
      { cond: 'heavy-snow', hi: 21, lo: 12 },
      { cond: 'cloudy',     hi: 23, lo: 14 },
      { cond: 'snow',       hi: 24, lo: 14 },
      { cond: 'snow',       hi: 22, lo: 13 },
    ],
  },
  {
    id: 'mumbai', name: 'Mumbai', country: 'India', aliases: ['bombay', 'maharashtra'],
    condition: 'heavy-rain', stats: { aqi: 64 },
    current: { temp: 79, feelsLike: 84, windSpeed: 15, windDir: 225, sunrise: '7:08 AM', sunset: '6:12 PM' },
    hourly: [79, 78, 78, 77, 79, 81, 80, 79, 79, 80, 81, 80],
    days: [
      { cond: 'heavy-rain',    hi: 80, lo: 76 },
      { cond: 'moderate-rain', hi: 81, lo: 76 },
      { cond: 'heavy-rain',    hi: 80, lo: 75 },
      { cond: 'thunderstorm',  hi: 79, lo: 75 },
      { cond: 'moderate-rain', hi: 82, lo: 77 },
      { cond: 'heavy-rain',    hi: 81, lo: 76 },
      { cond: 'light-rain',    hi: 83, lo: 77 },
    ],
  },
  {
    id: 'seattle', name: 'Seattle', country: 'United States', aliases: ['washington state', 'usa'],
    condition: 'cloudy',
    current: { temp: 52, feelsLike: 51, windSpeed: 8, windDir: 250, sunrise: '7:42 AM', sunset: '4:30 PM' },
    hourly: [47, 46, 46, 45, 47, 50, 52, 52, 50, 49, 48, 47],
    days: [
      { cond: 'cloudy',       hi: 53, lo: 44 },
      { cond: 'overcast',     hi: 51, lo: 43 },
      { cond: 'light-rain',   hi: 52, lo: 44 },
      { cond: 'cloudy',       hi: 50, lo: 42 },
      { cond: 'partly-cloudy', hi: 54, lo: 45 },
      { cond: 'cloudy',       hi: 53, lo: 44 },
      { cond: 'overcast',     hi: 52, lo: 43 },
    ],
  },
];
