# WeatherNow

A full-stack weather app built with Next.js and Node.js/Express. - https://weather-app-next-pma.vercel.app/

## Stack

- **Frontend**: Next.js 14 + TypeScript + Tailwind CSS
- **Backend**: Node.js + Express + SQLite (via better-sqlite3)
- **APIs**: OpenWeatherMap, YouTube Data API v3, Google Maps Embed API

---

## Deployment

### Backend → Render
1. New Web Service → connect your repository
2. Set root directory to `backend`
3. Build command: `npm install`
4. Start command: `npm start`
5. Add environment variables: `OPENWEATHER_API_KEY`, `YOUTUBE_API_KEY`, `GOOGLE_MAPS_API_KEY`

### Frontend → Vercel
1. Import repo → set root directory to `frontend`
2. Framework: Next.js (auto-detected)
3. Add environment variable: `NEXT_PUBLIC_API_URL` → your Render backend URL (e.g. `https://your-app.onrender.com`)

---

## Local Setup

### 1. Get API Keys

| Key | Where to get |
|-----|-------------|
| `OPENWEATHER_API_KEY` | https://openweathermap.org/api (free tier) |
| `YOUTUBE_API_KEY` | https://console.cloud.google.com → YouTube Data API v3 |
| `GOOGLE_MAPS_API_KEY` | https://console.cloud.google.com → Maps Embed API (optional) |

### 2. Backend

```bash
cd backend
cp .env.example .env   # fill in your API keys
npm install
npm run dev            # http://localhost:5000
```

### 3. Frontend

```bash
cd frontend
cp .env.local.example .env.local   # set NEXT_PUBLIC_API_URL=http://localhost:5000
npm install
npm run dev                        # http://localhost:3000
```

---

## Features

### Search
- Search by city name, zip/postal code, GPS coordinates, or landmark
- Autocomplete suggestions with debounced lookup (keyboard navigable)
- "My Location" button using browser geolocation
- Supports formats like `"New York"`, `"110001,IN"`, `"Eiffel Tower"`, `"35.67, 139.65"`

### Current Weather
- Temperature, feels-like, min/max
- Weather icon and condition description
- Wind speed and direction, humidity, pressure, cloud cover, visibility
- Sunrise and sunset times
- UV index (when available)

### 5-Day Forecast
- Daily high/low temperatures
- Precipitation probability
- Weather icons and descriptions

### Temperature Units
- Toggle between °C, °F, and Kelvin — applies across all weather displays including wind speed and visibility units

### Map
- Embedded interactive map for the searched location
- Uses Google Maps embed if a key is provided, falls back to OpenStreetMap
- Direct link to open in Google Maps

### YouTube Videos
- Shows up to 4 travel/weather videos for the searched location via YouTube Data API v3

### Saved Queries (CRUD)
- Save a location + date range query with optional notes
- View all saved queries in an expandable list with forecast data table
- Edit any saved query — re-fetches weather data if location or dates change
- Delete queries with confirmation
- Export all saved queries in **JSON, CSV, XML, Markdown, or PDF**

### Error Handling
- Dismissible error banners for failed searches, API errors, and geolocation denials
- Graceful fallbacks when optional APIs (YouTube, Maps) are unavailable

---

## API Reference

```
GET  /api/weather/current?location=Paris
GET  /api/weather/current?lat=48.8566&lon=2.3522
GET  /api/weather/suggest?q=Tok
GET  /api/weather/maps?location=Tokyo
GET  /api/weather/videos?location=Bali
POST /api/weather/queries        { location, date_from, date_to, notes? }
GET  /api/weather/queries
GET  /api/weather/queries/:id
PUT  /api/weather/queries/:id
DELETE /api/weather/queries/:id
GET  /api/weather/export?format=json|csv|xml|markdown|pdf
GET  /api/health
```
