import type { WeatherInfo, WeatherRepository } from '@/application';

interface OpenMeteoResponse {
  current_weather?: {
    temperature?: number;
    weathercode?: number;
  };
}

function parseWeatherCode(code: number): Pick<WeatherInfo, 'condition' | 'description'> {
  if (code === 0) return { condition: 'clear', description: 'Trời nắng đẹp ☀️' };
  if ([1, 2, 3].includes(code)) return { condition: 'cloudy', description: 'Có mây nhẹ ⛅' };
  if ([45, 48].includes(code)) return { condition: 'fog', description: 'Có sương mù 🌫️' };
  if ([51, 53, 55, 61, 63, 65, 80, 81, 82].includes(code)) return { condition: 'rain', description: 'Trời có mưa 🌧️' };
  if ([95, 96, 99].includes(code)) return { condition: 'storm', description: 'Giông bão ⛈️' };
  return { condition: 'cloudy', description: 'Nhiều mây ☁️' };
}

export class HttpWeatherRepository implements WeatherRepository {
  async getCurrentWeather(): Promise<WeatherInfo> {
    const response = await fetch('https://api.open-meteo.com/v1/forecast?latitude=10.823&longitude=106.63&current_weather=true');
    if (!response.ok) throw new Error(`Weather request failed (${response.status}).`);
    const payload = await response.json() as OpenMeteoResponse;
    const current = payload.current_weather;
    if (!current || typeof current.temperature !== 'number') throw new Error('Weather response is incomplete.');
    return {
      temperature: Math.round(current.temperature),
      ...parseWeatherCode(current.weathercode ?? -1),
    };
  }
}
