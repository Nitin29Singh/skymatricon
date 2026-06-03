import { useState, useEffect, useCallback } from 'react';

export const useMapBounds = (map) => {
  const [bounds, setBounds] = useState(null);

  const calculateBounds = useCallback(() => {
    if (!map) return null;

    const mapBounds = map.getBounds();
    const ne = mapBounds.getNorthEast();
    const sw = mapBounds.getSouthWest();

    // Calculate 15% buffer
    const latDiff = ne.lat - sw.lat;
    const lngDiff = ne.lng - sw.lng;
    
    const bufferLat = latDiff * 0.15;
    const bufferLng = lngDiff * 0.15;

    const newBounds = {
      ne: { lat: ne.lat, lng: ne.lng },
      sw: { lat: sw.lat, lng: sw.lng },
      bufferedNe: { lat: ne.lat + bufferLat, lng: ne.lng + bufferLng },
      bufferedSw: { lat: sw.lat - bufferLat, lng: sw.lng - bufferLng },
      hasSignificantlyChanged: false // Will be calculated against previous bounds if needed
    };

    setBounds(prev => {
      if (!prev) return { ...newBounds, hasSignificantlyChanged: true };
      
      // Check if center moved significantly (e.g., > 5% of viewport)
      const prevCenterLat = (prev.ne.lat + prev.sw.lat) / 2;
      const prevCenterLng = (prev.ne.lng + prev.sw.lng) / 2;
      const newCenterLat = (newBounds.ne.lat + newBounds.sw.lat) / 2;
      const newCenterLng = (newBounds.ne.lng + newBounds.sw.lng) / 2;
      
      const movedSignificantly = 
        Math.abs(newCenterLat - prevCenterLat) > latDiff * 0.05 ||
        Math.abs(newCenterLng - prevCenterLng) > lngDiff * 0.05;

      return { ...newBounds, hasSignificantlyChanged: movedSignificantly };
    });
  }, [map]);

  useEffect(() => {
    if (!map) return;

    // Initial calculation
    calculateBounds();

    // Listeners
    map.on('moveend', calculateBounds);
    map.on('zoomend', calculateBounds);

    return () => {
      map.off('moveend', calculateBounds);
      map.off('zoomend', calculateBounds);
    };
  }, [map, calculateBounds]);

  return bounds;
};