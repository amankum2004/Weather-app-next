const express = require('express');
const { body, query, param, validationResult } = require('express-validator');
const router = express.Router();
const { geocodeLocation, getCurrentWeather, getForecast, getWeatherForDateRange } = require('../services/weatherService');
const { searchVideos } = require('../services/youtubeService');
const { getMapData } = require('../services/mapsService');
const { getDb } = require('../db');
const { toJSON, toCSV, toXML, toMarkdown, toPDF } = require('../services/exportService');

// Helper to send validation errors
function validate(req, res) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    res.status(400).json({ error: 'Validation failed', details: errors.array() });
    return false;
  }
  return true;
}

// GET /api/weather/suggest?q=...  — autocomplete location suggestions
router.get('/suggest', async (req, res) => {
  const { q } = req.query;
  if (!q || String(q).trim().length < 2) return res.json([]);

  const key = process.env.OPENWEATHER_API_KEY;
  if (!key) return res.status(500).json({ error: 'API key not configured' });

  try {
    const axios = require('axios');
    const response = await axios.get('https://api.openweathermap.org/geo/1.0/direct', {
      params: { q: String(q).trim(), limit: 6, appid: key },
    });

    const suggestions = (response.data || []).map((item) => ({
      name: item.name,
      state: item.state || null,
      country: item.country,
      lat: item.lat,
      lon: item.lon,
      display: [item.name, item.state, item.country].filter(Boolean).join(', '),
    }));

    res.json(suggestions);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/weather/current?location=...  OR  ?lat=...&lon=...
router.get('/current', async (req, res) => {
  const { location, lat, lon } = req.query;
  try {
    let coords;
    if (lat && lon) {
      coords = { lat: parseFloat(lat), lon: parseFloat(lon), name: 'Current Location' };
    } else if (location) {
      coords = await geocodeLocation(location);
    } else {
      return res.status(400).json({ error: 'Provide location or lat/lon' });
    }

    const [current, forecast] = await Promise.all([
      getCurrentWeather(coords.lat, coords.lon),
      getForecast(coords.lat, coords.lon),
    ]);

    // Build 5-day daily forecast from 3-hour data
    const byDay = {};
    for (const item of forecast.list) {
      const day = item.dt_txt.split(' ')[0];
      if (!byDay[day]) byDay[day] = [];
      byDay[day].push(item);
    }
    const fiveDayForecast = Object.entries(byDay)
      .slice(0, 5)
      .map(([date, items]) => {
        const temps = items.map((i) => i.main.temp);
        const noon = items.find((i) => i.dt_txt.includes('12:00:00')) || items[Math.floor(items.length / 2)];
        return {
          date,
          temp_min: Math.min(...temps),
          temp_max: Math.max(...temps),
          temp: noon.main.temp,
          feels_like: noon.main.feels_like,
          humidity: noon.main.humidity,
          description: noon.weather[0].description,
          icon: noon.weather[0].icon,
          wind_speed: noon.wind.speed,
          pop: noon.pop ?? 0,
        };
      });

    res.json({
      location: coords,
      current: {
        temp: current.main.temp,
        feels_like: current.main.feels_like,
        temp_min: current.main.temp_min,
        temp_max: current.main.temp_max,
        humidity: current.main.humidity,
        pressure: current.main.pressure,
        visibility: current.visibility,
        description: current.weather[0].description,
        icon: current.weather[0].icon,
        wind_speed: current.wind.speed,
        wind_deg: current.wind.deg,
        clouds: current.clouds.all,
        sunrise: current.sys.sunrise,
        sunset: current.sys.sunset,
        uv_index: null,
      },
      forecast: fiveDayForecast,
    });
  } catch (err) {
    const msg = err.response?.data?.message || err.message;
    const status = msg.includes('not found') ? 404
      : err.response?.status === 401 ? 401
      : 500;
    res.status(status).json({ error: msg });
  }
});

// GET /api/weather/maps?location=...&lat=...&lon=...
router.get('/maps', async (req, res) => {
  const { location, lat, lon } = req.query;
  try {
    let coords;
    if (lat && lon) {
      coords = { lat: parseFloat(lat), lon: parseFloat(lon), name: location || 'Location' };
    } else if (location) {
      coords = await geocodeLocation(location);
    } else {
      return res.status(400).json({ error: 'Provide location or lat/lon' });
    }
    const mapData = getMapData(coords.lat, coords.lon, coords.name || location);
    res.json({ location: coords, maps: mapData });
  } catch (err) {
    const status = err.message.includes('not found') ? 404 : 500;
    res.status(status).json({ error: err.message });
  }
});

// GET /api/weather/videos?location=...
router.get('/videos', async (req, res) => {
  const { location } = req.query;
  if (!location) return res.status(400).json({ error: 'location is required' });
  const result = await searchVideos(location);
  res.json(result);
});

// ─── CRUD ────────────────────────────────────────────────────────────────────

// CREATE - POST /api/weather/queries
router.post(
  '/queries',
  [
    body('location').notEmpty().withMessage('location is required'),
    body('date_from').isISO8601().withMessage('date_from must be a valid date (YYYY-MM-DD)'),
    body('date_to').isISO8601().withMessage('date_to must be a valid date (YYYY-MM-DD)'),
    body('date_to').custom((val, { req }) => {
      if (new Date(val) < new Date(req.body.date_from)) {
        throw new Error('date_to must be on or after date_from');
      }
      const diffDays = (new Date(val) - new Date(req.body.date_from)) / (1000 * 60 * 60 * 24);
      if (diffDays > 14) {
        throw new Error('Date range cannot exceed 14 days');
      }
      return true;
    }),
    body('notes').optional().isString(),
  ],
  async (req, res) => {
    if (!validate(req, res)) return;

    const { location, date_from, date_to, notes } = req.body;
    try {
      const coords = await geocodeLocation(location);
      const weatherData = await getWeatherForDateRange(coords.lat, coords.lon, date_from, date_to);

      const db = getDb();
      const locationResolved = `${coords.name}${coords.state ? ', ' + coords.state : ''}, ${coords.country}`;
      const stmt = db.prepare(`
        INSERT INTO weather_queries (location, location_resolved, lat, lon, date_from, date_to, weather_data, notes)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `);
      const result = stmt.run(
        location,
        locationResolved,
        coords.lat,
        coords.lon,
        date_from,
        date_to,
        JSON.stringify(weatherData),
        notes || null
      );

      const created = db.prepare('SELECT * FROM weather_queries WHERE id = ?').get(result.lastInsertRowid);
      res.status(201).json({ ...created, weather_data: JSON.parse(created.weather_data) });
    } catch (err) {
      const status = err.message.includes('not found') ? 404 : 500;
      res.status(status).json({ error: err.message });
    }
  }
);

// READ ALL - GET /api/weather/queries
router.get('/queries', (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM weather_queries ORDER BY created_at DESC').all();
  res.json(rows.map((r) => ({ ...r, weather_data: JSON.parse(r.weather_data) })));
});

// READ ONE - GET /api/weather/queries/:id
router.get('/queries/:id', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM weather_queries WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Record not found' });
  res.json({ ...row, weather_data: JSON.parse(row.weather_data) });
});

// UPDATE - PUT /api/weather/queries/:id
router.put(
  '/queries/:id',
  [
    param('id').isInt().withMessage('id must be an integer'),
    body('date_from').optional().isISO8601().withMessage('date_from must be a valid date'),
    body('date_to').optional().isISO8601().withMessage('date_to must be a valid date'),
    body('notes').optional().isString(),
    body('location').optional().notEmpty(),
  ],
  async (req, res) => {
    if (!validate(req, res)) return;

    const db = getDb();
    const existing = db.prepare('SELECT * FROM weather_queries WHERE id = ?').get(req.params.id);
    if (!existing) return res.status(404).json({ error: 'Record not found' });

    const { location, date_from, date_to, notes } = req.body;
    const newLocation = location || existing.location;
    const newDateFrom = date_from || existing.date_from;
    const newDateTo = date_to || existing.date_to;

    if (new Date(newDateTo) < new Date(newDateFrom)) {
      return res.status(400).json({ error: 'date_to must be on or after date_from' });
    }
    const diffDays = (new Date(newDateTo) - new Date(newDateFrom)) / (1000 * 60 * 60 * 24);
    if (diffDays > 14) {
      return res.status(400).json({ error: 'Date range cannot exceed 14 days' });
    }

    try {
      let coords = { lat: existing.lat, lon: existing.lon, name: existing.location_resolved };
      let locationResolved = existing.location_resolved;

      if (location && location !== existing.location) {
        coords = await geocodeLocation(location);
        locationResolved = `${coords.name}${coords.state ? ', ' + coords.state : ''}, ${coords.country}`;
      }

      const weatherData = await getWeatherForDateRange(coords.lat, coords.lon, newDateFrom, newDateTo);

      db.prepare(`
        UPDATE weather_queries
        SET location = ?, location_resolved = ?, lat = ?, lon = ?,
            date_from = ?, date_to = ?, weather_data = ?, notes = ?,
            updated_at = datetime('now')
        WHERE id = ?
      `).run(newLocation, locationResolved, coords.lat, coords.lon, newDateFrom, newDateTo, JSON.stringify(weatherData), notes ?? existing.notes, req.params.id);

      const updated = db.prepare('SELECT * FROM weather_queries WHERE id = ?').get(req.params.id);
      res.json({ ...updated, weather_data: JSON.parse(updated.weather_data) });
    } catch (err) {
      const status = err.message.includes('not found') ? 404 : 500;
      res.status(status).json({ error: err.message });
    }
  }
);

// DELETE - DELETE /api/weather/queries/:id
router.delete('/queries/:id', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM weather_queries WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Record not found' });
  db.prepare('DELETE FROM weather_queries WHERE id = ?').run(req.params.id);
  res.json({ message: `Record ${req.params.id} deleted successfully` });
});

// EXPORT - GET /api/weather/queries/export?format=json|csv|xml|markdown|pdf
router.get('/export', async (req, res) => {
  const { format = 'json' } = req.query;
  const db = getDb();
  const rows = db.prepare('SELECT * FROM weather_queries ORDER BY created_at DESC').all();

  try {
    switch (format.toLowerCase()) {
      case 'json':
        res.setHeader('Content-Type', 'application/json');
        res.setHeader('Content-Disposition', 'attachment; filename="weather_records.json"');
        return res.send(toJSON(rows));

      case 'csv':
        res.setHeader('Content-Type', 'text/csv');
        res.setHeader('Content-Disposition', 'attachment; filename="weather_records.csv"');
        return res.send(toCSV(rows));

      case 'xml':
        res.setHeader('Content-Type', 'application/xml');
        res.setHeader('Content-Disposition', 'attachment; filename="weather_records.xml"');
        return res.send(await toXML(rows));

      case 'markdown':
      case 'md':
        res.setHeader('Content-Type', 'text/markdown');
        res.setHeader('Content-Disposition', 'attachment; filename="weather_records.md"');
        return res.send(toMarkdown(rows));

      case 'pdf':
        return toPDF(rows, res);

      default:
        return res.status(400).json({ error: 'Unsupported format. Use: json, csv, xml, markdown, pdf' });
    }
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
