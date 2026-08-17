import { config } from '../config/index.js';
import { logger } from '../utils/index.js';

/**
 * Returns { rainfall72hMm, summary, source }.
 *
 * Note on IMD: the India Meteorological Department does not expose a simple
 * public developer REST API — its public-facing products are bulletins and
 * the Mausam portal/app. Treat IMD as the *authoritative* source to poll
 * bulletins from (a scheduled scrape/ingest job), and use OpenWeather /
 * Open-Meteo as the queryable real-time data layer, as this service does.
 */
export async function getWeatherContext(latitude, longitude) {
  if (config.openWeatherApiKey) {
    try {
      return await fromOpenWeather(latitude, longitude);
    } catch (err) {
      logger.warn('OpenWeather call failed, falling back to Open-Meteo:', err.message);
    }
  }
  try {
    return await fromOpenMeteo(latitude, longitude);
  } catch (err) {
    logger.warn('Open-Meteo call failed, returning null weather context:', err.message);
    return null;
  }
}

async function fromOpenWeather(lat, lon) {
  const url = `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&units=metric&appid=${config.openWeatherApiKey}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`OpenWeather responded ${res.status}`);
  const data = await res.json();
  // OpenWeather's free current-weather endpoint doesn't provide a 72h rainfall
  // total directly; rain.1h/rain.3h (if present) is a partial proxy only.
  const rainNow = data.rain?.['1h'] ?? data.rain?.['3h'] ?? 0;
  return {
    rainfall72hMm: null, // not available on this endpoint — see Open-Meteo path for a real 72h total
    summary: `${data.weather?.[0]?.description || 'unknown'}, ${data.main?.temp ?? '?'}°C, wind ${data.wind?.speed ?? '?'} m/s, recent rain ${rainNow}mm`,
    source: 'OpenWeather',
  };
}

async function fromOpenMeteo(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,precipitation,wind_speed_10m,relative_humidity_2m&daily=precipitation_sum&past_days=3&timezone=auto`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Open-Meteo responded ${res.status}`);
  const data = await res.json();
  const rainfall72hMm = Array.isArray(data.daily?.precipitation_sum)
    ? Math.round(data.daily.precipitation_sum.reduce((a, b) => a + (b || 0), 0) * 10) / 10
    : null;
  const c = data.current || {};
  return {
    rainfall72hMm,
    summary: `${c.temperature_2m ?? '?'}°C, humidity ${c.relative_humidity_2m ?? '?'}%, wind ${c.wind_speed_10m ?? '?'} km/h, current precipitation ${c.precipitation ?? 0}mm`,
    source: 'Open-Meteo',
  };
}
