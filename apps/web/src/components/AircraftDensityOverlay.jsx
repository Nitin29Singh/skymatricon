import React, { useEffect } from 'react';

const AircraftDensityOverlay = ({ map, flights }) => {
  useEffect(() => {
    if (!map || !map.isStyleLoaded()) return;

    const sourceId = 'aircraft-density-source';
    const layerId = 'aircraft-density-layer';

    const geojson = {
      type: 'FeatureCollection',
      features: flights.map(f => ({
        type: 'Feature',
        geometry: {
          type: 'Point',
          coordinates: [f.longitude, f.latitude]
        },
        properties: {
          weight: 1
        }
      }))
    };

    if (!map.getSource(sourceId)) {
      map.addSource(sourceId, {
        type: 'geojson',
        data: geojson
      });

      map.addLayer({
        id: layerId,
        type: 'heatmap',
        source: sourceId,
        maxzoom: 9,
        paint: {
          // Increase weight as zoom increases
          'heatmap-weight': 1,
          // Increase intensity as zoom increases
          'heatmap-intensity': [
            'interpolate',
            ['linear'],
            ['zoom'],
            0, 1,
            9, 3
          ],
          // Color ramp from transparent to amber/brown glow
          'heatmap-color': [
            'interpolate',
            ['linear'],
            ['heatmap-density'],
            0, 'rgba(217, 119, 6, 0)',
            0.2, 'rgba(217, 119, 6, 0.2)',
            0.4, 'rgba(217, 119, 6, 0.4)',
            0.6, 'rgba(180, 83, 9, 0.6)',
            0.8, 'rgba(146, 64, 14, 0.8)',
            1, 'rgba(120, 53, 15, 0.9)'
          ],
          // Adjust radius by zoom level
          'heatmap-radius': [
            'interpolate',
            ['linear'],
            ['zoom'],
            0, 10,
            9, 30
          ],
          // Transition from heatmap to circle layer by zoom level
          'heatmap-opacity': [
            'interpolate',
            ['linear'],
            ['zoom'],
            7, 0.6,
            9, 0
          ]
        }
      }, 'waterway-label'); // Insert below labels if possible
    } else {
      map.getSource(sourceId).setData(geojson);
    }

    return () => {
      // Cleanup handled by map style changes usually, but good practice
    };
  }, [map, flights]);

  return null; // Renderless component, manages Mapbox GL layers
};

export default AircraftDensityOverlay;