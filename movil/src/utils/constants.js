export const WEATHER_API_KEY = '9d16b758d81fa6e713138d57a53d2cdd';
export const WEATHER_API_URL = 'https://api.openweathermap.org/data/2.5';

export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyDp-luePiPHEn3M5I-U9AJba9wPtIF5KPY',
  authDomain: 'proyecto-clima-c3d3b.firebaseapp.com',
  projectId: 'proyecto-clima-c3d3b',
  storageBucket: 'proyecto-clima-c3d3b.firebasestorage.app',
  messagingSenderId: '559910244100',
  appId: '1:559910244100:web:e0ac37f42e57946d674a51',
};

export const getGradientColors = (temp, condition) => {
  if (temp <= 0) return ['#0d1b2a', '#1b2838'];
  if (temp <= 10) return ['#1a237e', '#0d47a1'];
  if (temp <= 20) return ['#1565c0', '#42a5f5'];
  if (temp <= 30) return ['#e65100', '#ff8f00'];
  return ['#2f5dd3', '#3c3c45'];
};

export const getWeatherIcon = (condition) => {
  const map = {
    Clear: 'weather-sunny',
    Clouds: 'weather-cloudy',
    Rain: 'weather-rainy',
    Drizzle: 'weather-rainy',
    Thunderstorm: 'weather-lightning-rainy',
    Snow: 'weather-snowy',
    Mist: 'weather-fog',
    Fog: 'weather-fog',
    Haze: 'weather-hazy',
    Dust: 'weather-dust',
    Smoke: 'weather-smoke',
  };
  return map[condition] || 'weather-cloudy';
};

export const APP_NAME = 'ClimaApp';
