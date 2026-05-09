export interface Suggestion {
  name: string;
  state: string | null;
  country: string;
  lat: number;
  lon: number;
  display: string;
}

export interface CurrentWeatherData {
  temp: number;
  feels_like: number;
  temp_min: number;
  temp_max: number;
  humidity: number;
  pressure: number;
  visibility: number;
  description: string;
  icon: string;
  wind_speed: number;
  wind_deg: number;
  clouds: number;
  sunrise: number;
  sunset: number;
  uv_index: number | null;
}

export interface ForecastDay {
  date: string;
  temp: number;
  temp_min: number;
  temp_max: number;
  feels_like: number;
  humidity: number;
  description: string;
  icon: string;
  wind_speed: number;
  pop: number;
}

export interface LocationData {
  lat: number;
  lon: number;
  name: string;
  country?: string;
  state?: string;
}

export interface WeatherResponse {
  location: LocationData;
  current: CurrentWeatherData;
  forecast: ForecastDay[];
}

export interface MapData {
  embedUrl: string | null;
  staticMapUrl: string | null;
  osmUrl: string;
  googleMapsLink: string;
}

export interface VideoItem {
  id: { videoId: string };
  snippet: {
    title: string;
    description: string;
    thumbnails: { medium: { url: string } };
    channelTitle: string;
  };
}

export interface WeatherQuery {
  id: number;
  location: string;
  location_resolved: string;
  lat: number;
  lon: number;
  date_from: string;
  date_to: string;
  weather_data: {
    city?: { name: string; country: string };
    results: ForecastDay[];
  };
  notes: string | null;
  created_at: string;
  updated_at: string;
}
