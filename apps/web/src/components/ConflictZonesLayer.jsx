import React, { useEffect } from 'react';
import { conflictZonesGeoJSON } from '@/utils/conflictZones.js';

const ConflictZonesLayer = ({ map, visible }) => {
  useEffect(() => {
    if (!map || !map.isStyleLoaded()) return;

    const sourceId = 'conflict-zones-source';
    const fillLayerId = 'conflict-zones-fill';
    const lineLayerId = 'conflict-zones-line';

    if (!map.getSource(sourceId)) {
      map.addSource(sourceId, {
        type: 'geojson',
        data: conflictZonesGeoJSON
      });

      map.addLayer({
        id: fillLayerId,
        type: 'fill',
        source: sourceId,
        paint: {
          'fill-color': '#ef4444',
          'fill-opacity': 0.15
        }
      });

      map.addLayer({
        id: lineLayerId,
        type: 'line',
        source: sourceId,
        paint: {
          'line-color': '#ef4444',
          'line-width': 2,
          'line-dasharray': [2, 2]
        }
      });
    }

    if (map.getLayer(fillLayerId)) {
      map.setLayoutProperty(fillLayerId, 'visibility', visible ? 'visible' : 'none');
    }
    if (map.getLayer(lineLayerId)) {
      map.setLayoutProperty(lineLayerId, 'visibility', visible ? 'visible' : 'none');
    }

    // Attempt to handle style changes
    const onStyleData = () => {
        if (!map.getSource(sourceId)) {
            // Re-add on style change
            map.addSource(sourceId, { type: 'geojson', data: conflictZonesGeoJSON });
            map.addLayer({ id: fillLayerId, type: 'fill', source: sourceId, paint: { 'fill-color': '#ef4444', 'fill-opacity': 0.15 } });
            map.addLayer({ id: lineLayerId, type: 'line', source: sourceId, paint: { 'line-color': '#ef4444', 'line-width': 2, 'line-dasharray': [2, 2] } });
        }
    };
    
    map.on('styledata', onStyleData);
    
    return () => {
        map.off('styledata', onStyleData);
    }

  }, [map, visible]);

  return null;
};

export default ConflictZonesLayer;
