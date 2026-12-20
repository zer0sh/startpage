import type { WeatherData, WeatherForecastDay } from '../types';

const WEATHER_CACHE_KEY = 'hypr_startpage_weather_v1';
const CACHE_TTL_MS = 15 * 60 * 1000;

export interface CityOption {
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

interface GeocodingResult {
  name: string;
  country?: string;
  admin1?: string;
  latitude: number;
  longitude: number;
}

export async function searchCities(query: string): Promise<CityOption[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`,
  );
  if (!res.ok) return [];
  const data = (await res.json()) as { results?: GeocodingResult[] };
  return data.results ?? [];
}

export function describeWeatherCode(code: number): {
  label: string;
  icon: 'Sun' | 'CloudSun' | 'Cloud' | 'CloudDrizzle' | 'CloudRain' | 'CloudSnow' | 'CloudLightning';
} {
  if (code === 0) return { label: 'Clear sky', icon: 'Sun' };
  if (code === 1 || code === 2) return { label: 'Partly cloudy', icon: 'CloudSun' };
  if (code === 3 || code === 45 || code === 48) return { label: 'Overcast', icon: 'Cloud' };
  if (code >= 51 && code <= 57) return { label: 'Light drizzle', icon: 'CloudDrizzle' };
  if (code >= 61 && code <= 67) return { label: 'Rainy', icon: 'CloudRain' };
  if (code >= 71 && code <= 77) return { label: 'Snowy', icon: 'CloudSnow' };
  if (code >= 80 && code <= 82) return { label: 'Light rain shower', icon: 'CloudRain' };
  if (code >= 85 && code <= 86) return { label: 'Snow showers', icon: 'CloudSnow' };
  if (code >= 95) return { label: 'Thunderstorm', icon: 'CloudLightning' };
  return { label: 'Cloudy', icon: 'Cloud' };
}

async function geocodeCity(city: string): Promise<GeocodingResult> {
  const res = await fetch(
    `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`,
  );
  if (!res.ok) throw new Error('Geocoding failed');
  const data = (await res.json()) as { results?: GeocodingResult[] };
  if (!data.results || data.results.length === 0) {
    throw new Error(`City not found: ${city}`);
  }
  return data.results[0];
}

export async function fetchWeather(city: string, forceRefresh = false): Promise<WeatherData> {
  const normalizedCity = city.trim() || 'Bogota';

  if (!forceRefresh) {
    try {
      const cachedRaw = localStorage.getItem(WEATHER_CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw) as WeatherData;
        const isFresh = Date.now() - cached.updatedAt < CACHE_TTL_MS;
        const sameCity = cached.city.toLowerCase() === normalizedCity.toLowerCase();
        if (isFresh && sameCity) {
          return cached;
        }
      }
    } catch {
      // ignore cache errors
    }
  }

  const geo = await geocodeCity(normalizedCity);
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${geo.latitude}&longitude=${geo.longitude}` +
    `&current=temperature_2m,apparent_temperature,weather_code` +
    `&daily=weather_code,temperature_2m_max&timezone=auto&forecast_days=3`;

  const res = await fetch(url);
  if (!res.ok) throw new Error('Weather fetch failed');

  const data = (await res.json()) as {
    current: {
      temperature_2m: number;
      apparent_temperature: number;
      weather_code: number;
    };
    daily: {
      time: string[];
      weather_code: number[];
      temperature_2m_max: number[];
    };
  };

  const forecast: WeatherForecastDay[] = [];
  for (let i = 1; i <= 2 && i < data.daily.time.length; i++) {
    const date = new Date(`${data.daily.time[i]}T12:00:00`);
    const dayName = date.toLocaleDateString('en-US', { weekday: 'short' });
    forecast.push({
      dayName,
      tempMax: Math.round(data.daily.temperature_2m_max[i]),
      weatherCode: data.daily.weather_code[i],
    });
  }

  const weather: WeatherData = {
    city: geo.name,
    temperature: Math.round(data.current.temperature_2m),
    feelsLike: Math.round(data.current.apparent_temperature),
    weatherCode: data.current.weather_code,
    description: describeWeatherCode(data.current.weather_code).label,
    forecast,
    updatedAt: Date.now(),
  };

  try {
    localStorage.setItem(WEATHER_CACHE_KEY, JSON.stringify(weather));
  } catch {
    // ignore storage errors
  }

  return weather;
}
