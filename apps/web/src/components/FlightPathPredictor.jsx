import { useEffect, useRef } from 'react';

// Predict future position using great-circle approximation
const predictPosition = (lat, lon, headingDeg, speedKts, minutes) => {
  const R = 6371; // Earth radius km
  const distKm = (speedKts * 1.852 * minutes) / 60;
  const headingRad = (headingDeg * Math.PI) / 180;
  const latRad = (lat * Math.PI) / 180;
  const lonRad = (lon * Math.PI) / 180;
  const d = distKm / R;

  const newLatRad = Math.asin(
    Math.sin(latRad) * Math.cos(d) + Math.cos(latRad) * Math.sin(d) * Math.cos(headingRad)
  );
  const newLonRad =
    lonRad +
    Math.atan2(
      Math.sin(headingRad) * Math.sin(d) * Math.cos(latRad),
      Math.cos(d) - Math.sin(latRad) * Math.sin(newLatRad)
    );

  return {
    lat: (newLatRad * 180) / Math.PI,
    lon: (newLonRad * 180) / Math.PI,
  };
};

const FlightPathPredictor = ({ map, flights, visible, selectedFlight }) => {
  const sourceAddedRef = useRef(false);

  useEffect(() => {
    if (!map || !visible) {
      // Remove layers if not visible
      if (map) {
        ['prediction-lines', 'prediction-dots-5', 'prediction-dots-15', 'prediction-dots-30'].forEach(id => {
          if (map.getLayer && map.getLayer(id)) map.removeLayer(id);
        });
        if (map.getSource && map.getSource('flight-predictions')) map.removeSource('flight-predictions');
        if (map.getSource && map.getSource('prediction-waypoints')) map.removeSource('prediction-waypoints');
        sourceAddedRef.current = false;
      }
      return;
    }

    const updatePredictions = () => {
      if (!map.isStyleLoaded()) return;

      // Build GeoJSON for prediction lines
      const flightsToPredict = selectedFlight
        ? flights.filter(f => f.icao24 === selectedFlight.icao24)
        : flights.filter(f => f.isAlert).slice(0, 20); // Only alerts + selected for perf

      const lineFeatures = [];
      const dotFeatures = [];

      flightsToPredict.forEach(flight => {
        if (!flight.latitude || !flight.longitude || !flight.speed || !flight.heading) return;

        const coords = [[flight.longitude, flight.latitude]];
        [5, 15, 30].forEach(mins => {
          const pos = predictPosition(flight.latitude, flight.longitude, flight.heading, flight.speed, mins);
          coords.push([pos.lon, pos.lat]);
          dotFeatures.push({
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [pos.lon, pos.lat] },
            properties: { mins, callsign: flight.callsign, isAlert: flight.isAlert },
          });
        });

        lineFeatures.push({
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: coords },
          properties: { callsign: flight.callsign, isAlert: flight.isAlert },
        });
      });

      const lineGeoJSON = { type: 'FeatureCollection', features: lineFeatures };
      const dotGeoJSON = { type: 'FeatureCollection', features: dotFeatures };

      if (!sourceAddedRef.current) {
        map.addSource('flight-predictions', { type: 'geojson', data: lineGeoJSON });
        map.addSource('prediction-waypoints', { type: 'geojson', data: dotGeoJSON });

        map.addLayer({
          id: 'prediction-lines',
          type: 'line',
          source: 'flight-predictions',
          paint: {
            'line-color': ['case', ['get', 'isAlert'], '#ef4444', '#06b6d4'],
            'line-width': 1.5,
            'line-opacity': 0.6,
            'line-dasharray': [3, 3],
          },
        });

        map.addLayer({
          id: 'prediction-dots-5',
          type: 'circle',
          source: 'prediction-waypoints',
          filter: ['==', ['get', 'mins'], 5],
          paint: {
            'circle-radius': 4,
            'circle-color': ['case', ['get', 'isAlert'], '#ef4444', '#06b6d4'],
            'circle-opacity': 0.8,
            'circle-stroke-width': 1,
            'circle-stroke-color': '#ffffff',
          },
        });

        map.addLayer({
          id: 'prediction-dots-15',
          type: 'circle',
          source: 'prediction-waypoints',
          filter: ['==', ['get', 'mins'], 15],
          paint: {
            'circle-radius': 3,
            'circle-color': ['case', ['get', 'isAlert'], '#ef4444', '#06b6d4'],
            'circle-opacity': 0.6,
            'circle-stroke-width': 1,
            'circle-stroke-color': '#ffffff',
          },
        });

        map.addLayer({
          id: 'prediction-dots-30',
          type: 'circle',
          source: 'prediction-waypoints',
          filter: ['==', ['get', 'mins'], 30],
          paint: {
            'circle-radius': 2,
            'circle-color': ['case', ['get', 'isAlert'], '#ef4444', '#06b6d4'],
            'circle-opacity': 0.4,
            'circle-stroke-width': 1,
            'circle-stroke-color': '#ffffff',
          },
        });

        sourceAddedRef.current = true;
      } else {
        map.getSource('flight-predictions')?.setData(lineGeoJSON);
        map.getSource('prediction-waypoints')?.setData(dotGeoJSON);
      }
    };

    if (map.isStyleLoaded()) {
      updatePredictions();
    } else {
      map.once('style.load', updatePredictions);
    }

    return () => {
      if (map && sourceAddedRef.current) {
        ['prediction-lines', 'prediction-dots-5', 'prediction-dots-15', 'prediction-dots-30'].forEach(id => {
          try { if (map.getLayer(id)) map.removeLayer(id); } catch {}
        });
        try { if (map.getSource('flight-predictions')) map.removeSource('flight-predictions'); } catch {}
        try { if (map.getSource('prediction-waypoints')) map.removeSource('prediction-waypoints'); } catch {}
        sourceAddedRef.current = false;
      }
    };
  }, [map, flights, visible, selectedFlight]);

  return null;
};

export default FlightPathPredictor;
