const axios = require('axios');

const BASE_URL = 'https://api.openweathermap.org';
const API_KEY = () => process.env.OPENWEATHER_API_KEY;

// Geocode a location string to lat/lon
async function geocodeLocation(location) {
  const key = API_KEY();
  if (!key) throw new Error('OpenWeather API key not configured');

  const trimmed = location.trim();

  // Check if input looks like a zip/postal code (digits, optional letters/spaces/dashes)
  const looksLikeZip = /^[0-9A-Z\s\-]{3,10}$/i.test(trimmed);

  if (looksLikeZip) {
    // Try zip geocoding with several country variants
    const zipVariants = [
      trimmed,                    // as-is (works for US: "90210")
      `${trimmed},IN`,            // India
      `${trimmed},US`,            // US explicit
      `${trimmed},GB`,            // UK
      `${trimmed},CA`,            // Canada
      `${trimmed},AU`,            // Australia
      `${trimmed},DE`,            // Germany
    ];

    for (const zip of zipVariants) {
      try {
        const zipRes = await axios.get(`${BASE_URL}/geo/1.0/zip`, {
          params: { zip, appid: key },
        });
        if (zipRes.data && zipRes.data.lat) {
          const { lat, lon, name, country } = zipRes.data;
          return { lat, lon, name, country };
        }
      } catch (_) {
        // try next variant
      }
    }
  }

  // Try direct geocoding (handles city names, landmarks, "city,country" etc.)
  const res = await axios.get(`${BASE_URL}/geo/1.0/direct`, {
    params: { q: trimmed, limit: 1, appid: key },
  });

  if (res.data && res.data.length > 0) {
    const { lat, lon, name, country, state } = res.data[0];
    return { lat, lon, name, country, state };
  }

  // Last resort: try zip without country filter
  if (looksLikeZip) {
    try {
      const zipRes = await axios.get(`${BASE_URL}/geo/1.0/zip`, {
        params: { zip: trimmed, appid: key },
      });
      if (zipRes.data && zipRes.data.lat) {
        const { lat, lon, name, country } = zipRes.data;
        return { lat, lon, name, country };
      }
    } catch (_) {}
  }

  throw new Error(`Location "${trimmed}" not found. Try adding a country code (e.g. "229209,IN") or use a city name.`);
}

// Get current weather by lat/lon — returns Kelvin (unit conversion handled on frontend)
async function getCurrentWeather(lat, lon) {
  const key = API_KEY();
  const res = await axios.get(`${BASE_URL}/data/2.5/weather`, {
    params: { lat, lon, appid: key, units: 'standard' },
  });
  return res.data;
}

// Get 5-day / 3-hour forecast — returns Kelvin
async function getForecast(lat, lon) {
  const key = API_KEY();
  const res = await axios.get(`${BASE_URL}/data/2.5/forecast`, {
    params: { lat, lon, appid: key, units: 'standard' },
  });
  return res.data;
}

// Get historical weather for a date range using the timemachine endpoint
// OpenWeather free tier supports up to 5 days back; we use forecast for future dates
async function getWeatherForDateRange(lat, lon, dateFrom, dateTo) {
  const key = API_KEY();
  const from = new Date(dateFrom);
  const to = new Date(dateTo);
  const now = new Date();

  const results = [];

  // For date ranges, we use the forecast API and filter, or daily summary
  // Using the free forecast endpoint (covers ~5 days forward)
  const forecastRes = await axios.get(`${BASE_URL}/data/2.5/forecast`, {
    params: { lat, lon, appid: key, units: 'standard', cnt: 40 },
  });

  const items = forecastRes.data.list || [];

  // Group by day and pick noon reading
  const byDay = {};
  for (const item of items) {
    const day = item.dt_txt.split(' ')[0];
    const hour = item.dt_txt.split(' ')[1];
    if (!byDay[day] || hour === '12:00:00') {
      byDay[day] = item;
    }
  }

  for (const [day, item] of Object.entries(byDay)) {
    const d = new Date(day);
    if (d >= from && d <= to) {
      results.push({
        date: day,
        temp: item.main.temp,           // Kelvin
        feels_like: item.main.feels_like,
        temp_min: item.main.temp_min,
        temp_max: item.main.temp_max,
        humidity: item.main.humidity,
        description: item.weather[0].description,
        icon: item.weather[0].icon,
        wind_speed: item.wind.speed,    // m/s
      });
    }
  }

  return {
    city: forecastRes.data.city,
    results,
  };
}

module.exports = { geocodeLocation, getCurrentWeather, getForecast, getWeatherForDateRange };
