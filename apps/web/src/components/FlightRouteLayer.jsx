import React, { useEffect, useMemo } from 'react';

// Very rough approximation for destination/origin based on heading
const getPointAhead = (lon, lat, heading, distanceDeg) => {
    const rad = (heading - 90) * (Math.PI / 180);
    return [
        lon + Math.cos(rad) * distanceDeg,
        lat - Math.sin(rad) * distanceDeg // inverted y
    ];
};

const getPointBehind = (lon, lat, heading, distanceDeg) => {
    const rad = (heading - 90) * (Math.PI / 180);
    return [
        lon - Math.cos(rad) * distanceDeg,
        lat + Math.sin(rad) * distanceDeg // inverted y
    ];
};

const FlightRouteLayer = ({ map, flights, visible }) => {
  const routeGeoJSON = useMemo(() => {
    if (!visible || !flights || flights.length === 0) return null;

    const features = flights.map(flight => {
        // If we have a selected flight we might want to highlight it, but for now we draw all visible?
        // Wait, drawing routes for 500 flights might be chaotic, but let's do it as requested.
        const origin = getPointBehind(flight.longitude, flight.latitude, flight.heading, 5);
        const destination = getPointAhead(flight.longitude, flight.latitude, flight.heading, 5);
        
        return {
            type: 'Feature',
            geometry: {
                type: 'LineString',
                coordinates: [origin, [flight.longitude, flight.latitude], destination]
            },
            properties: {
                isAlert: flight.isAlert ? 1 : 0
            }
        };
    });

    return {
        type: 'FeatureCollection',
        features
    };
  }, [flights, visible]);

  useEffect(() => {
    if (!map || !map.isStyleLoaded() || !routeGeoJSON) return;

    const sourceId = 'flight-routes-source';
    const lineLayerId = 'flight-routes-line';

    if (!map.getSource(sourceId)) {
      map.addSource(sourceId, {
        type: 'geojson',
        data: routeGeoJSON
      });

      map.addLayer({
        id: lineLayerId,
        type: 'line',
        source: sourceId,
        paint: {
          'line-color': [
              'case',
              ['==', ['get', 'isAlert'], 1],
              '#ef4444', // Red for alert
              '#22c55e'  // Green for normal
          ],
          'line-width': 1.5,
          'line-dasharray': [2, 2],
          'line-opacity': 0.6
        }
      });
    } else {
        map.getSource(sourceId).setData(routeGeoJSON);
    }

    if (map.getLayer(lineLayerId)) {
      map.setLayoutProperty(lineLayerId, 'visibility', visible ? 'visible' : 'none');
    }

    const onStyleData = () => {
        if (!map.getSource(sourceId)) {
            map.addSource(sourceId, { type: 'geojson', data: routeGeoJSON });
            map.addLayer({
                id: lineLayerId, type: 'line', source: sourceId, paint: {
                    'line-color': ['case', ['==', ['get', 'isAlert'], 1], '#ef4444', '#22c55e'],
                    'line-width': 1.5, 'line-dasharray': [2, 2], 'line-opacity': 0.6
                }
            });
        }
    };
    
    map.on('styledata', onStyleData);
    return () => map.off('styledata', onStyleData);

  }, [map, routeGeoJSON, visible]);

  return null;
};

export default FlightRouteLayer;
