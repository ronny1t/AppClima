import { WEATHER_API_KEY, WEATHER_API_URL } from '../utils/constants';

async function getOpenMeteoData(lat, lon) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=apparent_temperature,precipitation_probability,precipitation,surface_pressure,uv_index,wind_speed_10m&timezone=auto`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    return {
      feelsLike: Math.round(data.current.apparent_temperature),
      rainProbability: data.current.precipitation_probability,
      rain: data.current.precipitation,
      pressure: Math.round(data.current.surface_pressure),
      uvIndex: data.current.uv_index,
    };
  } catch {
    return null;
  }
}

export async function getWeatherByCoords(lat, lon) {
  const url = `${WEATHER_API_URL}/weather?lat=${lat}&lon=${lon}&appid=${WEATHER_API_KEY}&units=metric&lang=es`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('No se pudo obtener el clima');
  const data = await res.json();

  const extra = await getOpenMeteoData(lat, lon);

  return {
    city: data.name,
    temp: Math.round(data.main.temp),
    feelsLike: extra?.feelsLike ?? Math.round(data.main.feels_like),
    humidity: data.main.humidity,
    windSpeed: data.wind.speed,
    condition: data.weather[0].main,
    description: data.weather[0].description,
    icon: data.weather[0].icon,
    rain: extra?.rain ?? (data.rain?.['1h'] || 0),
    pressure: extra?.pressure ?? data.main.pressure,
    uvIndex: extra?.uvIndex ?? null,
    rainProbability: extra?.rainProbability ?? null,
    lat,
    lon,
  };
}

export async function getHistoricalData(lat, lon) {
  const hoy = new Date();
  const fin = hoy.toISOString().split('T')[0];
  const inicio = '2020-01-01';
  const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${lat}&longitude=${lon}&start_date=${inicio}&end_date=${fin}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,wind_speed_10m_max&timezone=auto`;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.daily) return null;
    const { time, temperature_2m_max, temperature_2m_min, precipitation_sum, wind_speed_10m_max } = data.daily;
    const temps = [];
    for (let i = 0; i < time.length; i++) {
      if (temperature_2m_max[i] != null) temps.push(temperature_2m_max[i]);
      if (temperature_2m_min[i] != null) temps.push(temperature_2m_min[i]);
    }
    const precip = precipitation_sum?.filter(v => v != null) || [];
    const winds = wind_speed_10m_max?.filter(v => v != null) || [];
    const avg = arr => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length) : null;
    return {
      totalDias: time.length,
      temperatura: { min: Math.min(...temps), max: Math.max(...temps), avg: avg(temps) },
      lluvia: { min: Math.min(...precip), max: Math.max(...precip), avg: avg(precip) },
      viento: { min: Math.min(...winds), max: Math.max(...winds), avg: avg(winds) },
    };
  } catch {
    return null;
  }
}

export async function getWeatherByCity(city) {
  const url = `${WEATHER_API_URL}/weather?q=${encodeURIComponent(city)}&appid=${WEATHER_API_KEY}&units=metric&lang=es`;
  const res = await fetch(url);
  if (!res.ok) {
    if (res.status === 404) throw new Error('Ciudad no encontrada');
    throw new Error('Error al buscar ciudad');
  }
  const data = await res.json();

  const lat = data.coord.lat;
  const lon = data.coord.lon;
  const extra = await getOpenMeteoData(lat, lon);

  return {
    city: data.name,
    temp: Math.round(data.main.temp),
    feelsLike: extra?.feelsLike ?? Math.round(data.main.feels_like),
    humidity: data.main.humidity,
    windSpeed: data.wind.speed,
    condition: data.weather[0].main,
    description: data.weather[0].description,
    icon: data.weather[0].icon,
    rain: extra?.rain ?? (data.rain?.['1h'] || 0),
    pressure: extra?.pressure ?? data.main.pressure,
    uvIndex: extra?.uvIndex ?? null,
    rainProbability: extra?.rainProbability ?? null,
    lat,
    lon,
  };
}