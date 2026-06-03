import React, { useEffect } from 'react';

const NOTAMsLayer = ({ map, visible }) => {
  useEffect(() => {
    if (!map || !map.isStyleLoaded()) return;

    // Define some mock NOTAM areas (polygons)
    const notamsGeoJson = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          properties: {
            title: 'Space Launch TFR',
            description: 'Temporary Flight Restriction for Space Launch operations. Surface to FL600.',
          },
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [-80.7, 28.4],
              [-80.3, 28.4],
              [-80.3, 28.8],
              [-80.7, 28.8],
              [-80.7, 28.4]
            ]]
          }
        },
        {
          type: 'Feature',
          properties: {
            title: 'VIP Movement',
            description: 'VIP Movement TFR. No loitering.',
          },
          geometry: {
            type: 'Polygon',
            coordinates: [[
              [-77.2, 38.8],
              [-76.9, 38.8],
              [-76.9, 39.0],
              [-77.2, 39.0],
              [-77.2, 38.8]
            ]]
          }
        }
      ]
    };

    if (!map.getSource('notams-source')) {
      map.addSource('notams-source', {
        type: 'geojson',
        data: notamsGeoJson
      });

      map.addLayer({
        id: 'notams-fill',
        type: 'fill',
        source: 'notams-source',
        paint: {
          'fill-color': '#f97316',
          'fill-opacity': 0.2
        }
      });

      map.addLayer({
        id: 'notams-outline',
        type: 'line',
        source: 'notams-source',
        paint: {
          'line-color': '#ea580c',
          'line-width': 2,
          'line-dasharray': [2, 2]
        }
      });
    }

    return () => {
      // Cleanup is usually handled by Mapbox when style changes,
      // but for dynamic toggling, we control visibility
    };
  }, [map]);

  useEffect(() => {
    if (!map || !map.isStyleLoaded()) return;
    const visibility = visible ? 'visible' : 'none';
    if (map.getLayer('notams-fill')) {
      map.setLayoutProperty('notams-fill', 'visibility', visibility);
    }
    if (map.getLayer('notams-outline')) {
      map.setLayoutProperty('notams-outline', 'visibility', visibility);
    }
  }, [map, visible]);

  return null;
};

export default NOTAMsLayer;
