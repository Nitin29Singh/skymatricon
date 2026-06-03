import { useEffect, useRef, useState } from 'react';

// Open-Meteo free weather API - no key required
// We fetch wind + precipitation data for the map bounds center

const WIND_ARROW_COUNT = 8; // Grid density

const WeatherOverlay = ({ map, visible, bounds }) => {
  const sourceAddedRef = useRef(false);
  const [weatherData, setWeatherData] = useState(null);
  const fetchedRef = useRef(false);

  // Fetch weather data from Open-Meteo (free, no API key)
  useEffect(() => {
    if (!visible || !bounds) return;

    const centerLat = (bounds.bufferedSw?.lat + bounds.bufferedNe?.lat) / 2 || 20;
    const centerLon = (bounds.bufferedSw?.lng + bounds.bufferedNe?.lng) / 2 || 0;

    const fetchWeather = async () => {
      try {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${centerLat.toFixed(2)}&longitude=${centerLon.toFixed(2)}&current=wind_speed_10m,wind_direction_10m,precipitation,cloud_cover,temperature_2m&hourly=wind_speed_80m,wind_direction_80m&wind_speed_unit=kn&timezone=auto&forecast_days=1`;
        const res = await fetch(url);
        const json = await res.json();
        if (json?.current) {
          setWeatherData(json.current);
        }
      } catch (err) {
        console.warn('Weather fetch failed:', err);
      }
    };

    fetchWeather();
    const interval = setInterval(fetchWeather, 5 * 60 * 1000); // refresh every 5 min
    return () => clearInterval(interval);
  }, [visible, bounds?.bufferedSw?.lat]);

  // Add wind visualization to map as arrows
  useEffect(() => {
    if (!map || !visible || !weatherData) return;

    const addWeatherLayers = () => {
      if (!map.isStyleLoaded()) return;

      const windDir = weatherData.wind_direction_10m || 0;
      const windSpeed = weatherData.wind_speed_10m || 0;

      // Create wind arrow grid across viewport
      const swLat = bounds?.bufferedSw?.lat || -45;
      const swLon = bounds?.bufferedSw?.lng || -90;
      const neLat = bounds?.bufferedNe?.lat || 45;
      const neLon = bounds?.bufferedNe?.lng || 90;

      const latStep = (neLat - swLat) / WIND_ARROW_COUNT;
      const lonStep = (neLon - swLon) / WIND_ARROW_COUNT;

      const features = [];
      for (let i = 0; i <= WIND_ARROW_COUNT; i++) {
        for (let j = 0; j <= WIND_ARROW_COUNT; j++) {
          const lat = swLat + i * latStep;
          const lon = swLon + j * lonStep;
          // Add slight variation to make it look more realistic
          const variation = (Math.sin(lat * 0.3 + lon * 0.2) * 20);
          features.push({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [lon, lat] },
            properties: {
              windDir: (windDir + variation + 360) % 360,
              windSpeed: Math.max(0, windSpeed + Math.sin(lat * 0.5) * 10),
            },
          });
        }
      }

      const geojson = { type: 'FeatureCollection', features };

      try {
        if (!sourceAddedRef.current) {
          map.addSource('weather-wind', { type: 'geojson', data: geojson });
          map.addLayer({
            id: 'weather-wind-layer',
            type: 'symbol',
            source: 'weather-wind',
            layout: {
              'icon-image': 'airport-15',
              'icon-rotate': ['get', 'windDir'],
              'icon-rotation-alignment': 'map',
              'icon-allow-overlap': false,
              'icon-size': 0.8,
            },
            paint: {
              'icon-opacity': 0.5,
              'icon-color': [
                'interpolate', ['linear'], ['get', 'windSpeed'],
                0, '#06b6d4',
                20, '#f59e0b',
                40, '#ef4444',
              ],
            },
          });
          sourceAddedRef.current = true;
        } else {
          map.getSource('weather-wind')?.setData(geojson);
        }
      } catch (err) {
        console.warn('Weather layer error:', err);
      }
    };

    if (map.isStyleLoaded()) {
      addWeatherLayers();
    } else {
      map.once('style.load', addWeatherLayers);
    }

    return () => {
      if (map && sourceAddedRef.current) {
        try { if (map.getLayer('weather-wind-layer')) map.removeLayer('weather-wind-layer'); } catch {}
        try { if (map.getSource('weather-wind')) map.removeSource('weather-wind'); } catch {}
        sourceAddedRef.current = false;
      }
    };
  }, [map, visible, weatherData, bounds]);

  // Handle toggle off
  useEffect(() => {
    if (!map || visible) return;
    try { if (map.getLayer?.('weather-wind-layer')) map.removeLayer('weather-wind-layer'); } catch {}
    try { if (map.getSource?.('weather-wind')) map.removeSource('weather-wind'); } catch {}
    sourceAddedRef.current = false;
  }, [map, visible]);

  return null;
};

export { WeatherOverlay };

// Weather Info Widget (shown in header when weather is on)
export const WeatherWidget = ({ weatherData, visible }) => {
  if (!visible || !weatherData) return null;

  const { wind_speed_10m, wind_direction_10m, cloud_cover, temperature_2m, precipitation } = weatherData;

  const getWindDir = (deg) => {
    const dirs = ['N','NE','E','SE','S','SW','W','NW'];
    return dirs[Math.round(deg / 45) % 8];
  };

  return (
    <div className="flex items-center gap-3 px-3 py-2 rounded-lg text-xs"
      style={{ background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.3)' }}>
      <span className="text-cyan-400 font-semibold">🌤 Weather</span>
      <span className="text-white/70">
        {Math.round(temperature_2m)}°C · Wind {Math.round(wind_speed_10m)} kts {getWindDir(wind_direction_10m)}
      </span>
      {precipitation > 0 && <span className="text-blue-400">💧 {precipitation}mm</span>}
      <span className="text-white/50">Cloud {cloud_cover}%</span>
    </div>
  );
};

export default WeatherOverlay;
