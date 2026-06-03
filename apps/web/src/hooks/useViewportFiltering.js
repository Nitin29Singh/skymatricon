import { useMemo } from 'react';

export const useViewportFiltering = (flights, bounds) => {
  return useMemo(() => {
    if (!flights || !bounds) {
      return { filteredFlights: [], count: 0 };
    }

    const { bufferedNe, bufferedSw } = bounds;

    const filtered = flights.filter(flight => {
      // Handle dateline crossing if necessary, but simple check first
      const inLat = flight.latitude >= bufferedSw.lat && flight.latitude <= bufferedNe.lat;
      
      let inLng = false;
      if (bufferedSw.lng <= bufferedNe.lng) {
        inLng = flight.longitude >= bufferedSw.lng && flight.longitude <= bufferedNe.lng;
      } else {
        // Crosses dateline
        inLng = flight.longitude >= bufferedSw.lng || flight.longitude <= bufferedNe.lng;
      }

      return inLat && inLng;
    });

    // Limit to max 500 for performance
    const limited = filtered.slice(0, 500);

    return {
      filteredFlights: limited,
      count: limited.length,
      totalCount: flights.length
    };
  }, [flights, bounds]);
};