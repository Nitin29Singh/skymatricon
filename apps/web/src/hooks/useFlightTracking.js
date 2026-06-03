import { useState, useEffect, useCallback, useRef } from 'react';
import apiServerClient from '@/lib/apiServerClient.js';
import { isInConflictZone } from '@/utils/conflictZones.js';

const POLL_INTERVAL = 10000; // 10 seconds polling

// Major airports data
const MAJOR_AIRPORTS = {
  'KJFK': { name: 'John F. Kennedy International', iata: 'JFK', lat: 40.6413, lon: -73.7781 },
  'KLAX': { name: 'Los Angeles International', iata: 'LAX', lat: 33.9416, lon: -118.4085 },
  'EGLL': { name: 'London Heathrow', iata: 'LHR', lat: 51.4700, lon: -0.4543 },
  'LFPG': { name: 'Paris Charles de Gaulle', iata: 'CDG', lat: 49.0097, lon: 2.5479 },
  'RJTT': { name: 'Tokyo Narita', iata: 'NRT', lat: 35.7647, lon: 140.3864 },
  'OMDB': { name: 'Dubai International', iata: 'DXB', lat: 25.2532, lon: 55.3657 },
  'YSSY': { name: 'Sydney Kingsford Smith', iata: 'SYD', lat: -33.9399, lon: 151.1753 },
  'EDDF': { name: 'Frankfurt Airport', iata: 'FRA', lat: 50.0379, lon: 8.5622 },
  'WSSS': { name: 'Singapore Changi', iata: 'SIN', lat: 1.3644, lon: 103.9915 },
  'VHHH': { name: 'Hong Kong International', iata: 'HKG', lat: 22.3080, lon: 113.9185 },
};

const airlineMap = {
  UAL: { name: 'United Airlines', logo: 'https://logo.clearbit.com/united.com' },
  DAL: { name: 'Delta Air Lines', logo: 'https://logo.clearbit.com/delta.com' },
  AAL: { name: 'American Airlines', logo: 'https://logo.clearbit.com/aa.com' },
  SWA: { name: 'Southwest Airlines', logo: 'https://logo.clearbit.com/southwest.com' },
  BAW: { name: 'British Airways', logo: 'https://logo.clearbit.com/britishairways.com' },
  AFR: { name: 'Air France', logo: 'https://logo.clearbit.com/airfrance.com' },
  DLH: { name: 'Lufthansa', logo: 'https://logo.clearbit.com/lufthansa.com' },
  ANA: { name: 'All Nippon Airways', logo: 'https://logo.clearbit.com/ana.co.jp' },
  JAL: { name: 'Japan Airlines', logo: 'https://logo.clearbit.com/jal.com' },
  QFA: { name: 'Qantas', logo: 'https://logo.clearbit.com/qantas.com' },
  EZY: { name: 'easyJet', logo: 'https://logo.clearbit.com/easyjet.com' },
  RYR: { name: 'Ryanair', logo: 'https://logo.clearbit.com/ryanair.com' },
  AIC: { name: 'Air India', logo: 'https://logo.clearbit.com/airindia.in' },
  IGO: { name: 'IndiGo', logo: 'https://logo.clearbit.com/goindigo.in' },
  UAE: { name: 'Emirates', logo: 'https://logo.clearbit.com/emirates.com' },
  QTR: { name: 'Qatar Airways', logo: 'https://logo.clearbit.com/qatarairways.com' },
  SIA: { name: 'Singapore Airlines', logo: 'https://logo.clearbit.com/singaporeair.com' },
  CPA: { name: 'Cathay Pacific', logo: 'https://logo.clearbit.com/cathaypacific.com' },
  VIR: { name: 'Virgin Atlantic', logo: 'https://logo.clearbit.com/virginatlantic.com' },
  ACA: { name: 'Air Canada', logo: 'https://logo.clearbit.com/aircanada.com' },
  JBU: { name: 'JetBlue', logo: 'https://logo.clearbit.com/jetblue.com' },
  KLM: { name: 'KLM Royal Dutch Airlines', logo: 'https://logo.clearbit.com/klm.com' },
  THY: { name: 'Turkish Airlines', logo: 'https://logo.clearbit.com/turkishairlines.com' },
  GTI: { name: 'Atlas Air', logo: 'https://logo.clearbit.com/atlasair.com' },
  FDX: { name: 'FedEx', logo: 'https://logo.clearbit.com/fedex.com' },
  UPS: { name: 'UPS Airlines', logo: 'https://logo.clearbit.com/ups.com' },
};

const getAirlineInfo = (callsign) => {
  if (!callsign) return null;
  const code = callsign.substring(0, 3).toUpperCase();
  return airlineMap[code] || null;
};

const inferCategory = (callsign) => {
  if (!callsign) return 'Unknown';
  const cs = callsign.trim().toUpperCase();
  const commercialCodes = Object.keys(airlineMap).filter(code => code !== 'GTI' && code !== 'FDX' && code !== 'UPS');
  if (commercialCodes.some(code => cs.startsWith(code))) return 'Commercial';
  const cargoCodes = ['FDX', 'UPS', 'GTI', 'ABX'];
  if (cargoCodes.some(code => cs.startsWith(code))) return 'Cargo';
  if (cs.match(/^(RCH|CNV|EVAC|REACH|SPAR|VENUS|NAVY)/)) return 'Military';
  if (cs.match(/^N\d/)) return 'Private Jet';
  if (cs.length <= 6 && cs.match(/^[A-Z]{1,2}\d{1,4}$/)) return 'Business Jet';
  return 'General Aviation';
};

const transformFlightData = (state) => {
  let icao24, callsign, origin_country, time_position, last_contact,
      longitude, latitude, baro_altitude, on_ground, velocity,
      true_track, vertical_rate, sensors, geo_altitude, squawk;

  // Handle both array (raw OpenSky) and object (parsed by backend) formats
  if (Array.isArray(state)) {
    [
      icao24, callsign, origin_country, time_position, last_contact,
      longitude, latitude, baro_altitude, on_ground, velocity,
      true_track, vertical_rate, sensors, geo_altitude, squawk
    ] = state;
  } else {
    ({
      icao24, callsign, origin_country, time_position, last_contact,
      longitude, latitude, baro_altitude, on_ground, velocity,
      true_track, vertical_rate, squawk
    } = state);
  }
  
  if (longitude === null || latitude === null || longitude === undefined || latitude === undefined) return null;
  
  const isEmergency = squawk === '7700';
  const isRapidDescent = vertical_rate < -15; // less than -15 m/s (~3000 ft/min)
  const inConflictZone = isInConflictZone(longitude, latitude);
  
  const isAlert = isEmergency || isRapidDescent || inConflictZone;
  const alertTypes = [];
  if (isEmergency) alertTypes.push('Emergency (Squawk 7700)');
  if (isRapidDescent) alertTypes.push('Rapid Descent');
  if (inConflictZone) alertTypes.push('High Risk Airspace');

  return {
    icao24,
    callsign: callsign?.trim() || icao24,
    originCountry: origin_country,
    longitude,
    latitude,
    altitude: baro_altitude ? Math.round(baro_altitude * 3.28084) : 0,
    speed: velocity ? Math.round(velocity * 1.94384) : 0,
    heading: true_track || 0,
    verticalRate: vertical_rate ? Math.round(vertical_rate * 196.85) : 0,
    onGround: on_ground,
    lastContact: last_contact,
    category: inferCategory(callsign),
    registration: icao24?.toUpperCase(),
    operator: origin_country,
    airline: getAirlineInfo(callsign),
    isAlert,
    alertTypes,
  };
};

export const useFlightTracking = (bounds) => {
  const [flights, setFlights] = useState([]);
  const [selectedFlight, setSelectedFlight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [cached, setCached] = useState(false);
  const [timestamp, setTimestamp] = useState(null);
  
  const pollIntervalRef = useRef(null);
  const previousFlightsRef = useRef(new Map());
  const lastFetchTimeRef = useRef(0);

  const fetchFlights = useCallback(async (force = false) => {
    const now = Date.now();
    // Throttle to 10 seconds unless forced
    if (!force && now - lastFetchTimeRef.current < POLL_INTERVAL) {
      return;
    }

    try {
      const queryParams = new URLSearchParams();

      // If we have bounds, use them to limit the API request and save bandwidth
      if (bounds && bounds.bufferedSw && bounds.bufferedNe) {
        queryParams.append('lamin', Math.max(-90, bounds.bufferedSw.lat));
        queryParams.append('lomin', Math.max(-180, bounds.bufferedSw.lng));
        queryParams.append('lamax', Math.min(90, bounds.bufferedNe.lat));
        queryParams.append('lomax', Math.min(180, bounds.bufferedNe.lng));
      }

      const queryString = queryParams.toString();
      const url = queryString ? `/flights?${queryString}` : '/flights';

      const response = await apiServerClient.fetch(url);
      lastFetchTimeRef.current = Date.now();
      
      if (!response.ok) {
        console.error(`HTTP error! status: ${response.status}`);
        setFlights([]);
        setError(`Failed to fetch flights: HTTP ${response.status}`);
        setLoading(false);
        return;
      }

      const data = await response.json();
      
      setCached(!!data.cached);
      setTimestamp(data.timestamp || Date.now());
      
      if (data.flights && Array.isArray(data.flights)) {
        const transformedFlights = data.flights
          .map(transformFlightData)
          .filter(flight => flight !== null && !flight.onGround);
        
        const flightMap = new Map();
        transformedFlights.forEach(flight => {
          const prev = previousFlightsRef.current.get(flight.icao24);
          if (prev) {
            flight.prevLongitude = prev.longitude;
            flight.prevLatitude = prev.latitude;
            flight.prevHeading = prev.heading;
          }
          flightMap.set(flight.icao24, flight);
        });
        
        previousFlightsRef.current = flightMap;
        setFlights(transformedFlights);        
        setLastUpdate(new Date());
        setError(null);
      } else {
        setFlights([]);
      }
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching flight data:', err);
      setFlights([]);
      setError('Failed to fetch flight data. Retrying...');
      setLoading(false);
    }
  }, [bounds]);

  const selectFlight = useCallback((icao24) => {
    const flight = flights.find(f => f.icao24 === icao24);
    setSelectedFlight(flight || null);
  }, [flights]);

  useEffect(() => {
    fetchFlights(true);
    
    pollIntervalRef.current = setInterval(() => fetchFlights(false), POLL_INTERVAL);
    
    return () => {
      if (pollIntervalRef.current) {
        clearInterval(pollIntervalRef.current);
      }
    };
  }, [fetchFlights]);

  // Trigger fetch if bounds significantly change
  useEffect(() => {
    if (bounds?.hasSignificantlyChanged) {
      fetchFlights(false);
    }
  }, [bounds, fetchFlights]);

  useEffect(() => {
    if (selectedFlight) {
      const updated = flights.find(f => f.icao24 === selectedFlight.icao24);
      if (updated) {
        setSelectedFlight(updated);
      }
    }
  }, [flights, selectedFlight]);

  return {
    flights,
    selectedFlight,
    loading,
    error,
    lastUpdate,
    cached,
    timestamp,
    selectFlight,
    airports: MAJOR_AIRPORTS,
  };
};