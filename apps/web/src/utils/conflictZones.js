export const conflictZonesGeoJSON = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { name: 'Middle East Conflict Zone', risk: 'High' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [34.0, 29.0],
            [48.0, 29.0],
            [48.0, 38.0],
            [34.0, 38.0],
            [34.0, 29.0]
          ]
        ]
      }
    },
    {
      type: 'Feature',
      properties: { name: 'Eastern Europe Conflict Zone', risk: 'High' },
      geometry: {
        type: 'Polygon',
        coordinates: [
          [
            [22.0, 44.0],
            [40.0, 44.0],
            [40.0, 52.0],
            [22.0, 52.0],
            [22.0, 44.0]
          ]
        ]
      }
    }
  ]
};

// Simple point in polygon or bounding box check
export const isInConflictZone = (lon, lat) => {
  if (lon >= 34.0 && lon <= 48.0 && lat >= 29.0 && lat <= 38.0) return true;
  if (lon >= 22.0 && lon <= 40.0 && lat >= 44.0 && lat <= 52.0) return true;
  return false;
};
