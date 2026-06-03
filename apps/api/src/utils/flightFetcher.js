import logger from './logger.js';

// 5 strategic hub coordinates to fill global gaps (Middle East, SE Asia, East Asia, Australia, India)
const HUB_REGIONS = [
  { name: 'Dubai (OMDB)', lat: 25.2532, lon: 55.3657, radius: 250 },
  { name: 'Singapore (WSSS)', lat: 1.3644, lon: 103.9915, radius: 250 },
  { name: 'Tokyo (RJTT)', lat: 35.7647, lon: 140.3864, radius: 250 },
  { name: 'Sydney (YSSY)', lat: -33.9399, lon: 151.1753, radius: 250 },
  { name: 'Mumbai (VABB)', lat: 19.0896, lon: 72.8656, radius: 250 }
];

// Fallback host list for community ADS-B data
const COMMUNITY_HOSTS = [
  'https://api.airplanes.live/v2',
  'https://api.adsb.lol/v2',
  'https://opendata.adsb.fi/api/v2'
];

// Global cache for zoomed-out/world views
let globalFlightCache = {
  data: [],
  timestamp: 0,
  duration: 30000 // 30 seconds cache for global view
};

// Helper: Calculate ICAO Hex prefix to Country name
function countryFromIcao(hex) {
  if (!hex) return 'Unknown';
  const h = hex.toLowerCase();
  if (h.startsWith('a') && h.length === 6) return 'United States';
  if (h.startsWith('c0') || h.startsWith('c1') || h.startsWith('c2') || h.startsWith('c3')) return 'Canada';
  if (h.startsWith('40') || h.startsWith('41') || h.startsWith('42') || h.startsWith('43')) return 'United Kingdom';
  if (h.startsWith('38') || h.startsWith('39') || h.startsWith('3a') || h.startsWith('3b')) return 'France';
  if (h.startsWith('3c') || h.startsWith('3d') || h.startsWith('3e') || h.startsWith('3f')) return 'Germany';
  if (h.startsWith('7c')) return 'Australia';
  if (h.startsWith('80') || h.startsWith('81') || h.startsWith('82') || h.startsWith('83')) return 'India';
  if (h.startsWith('89')) return 'United Arab Emirates';
  if (h.startsWith('8a8') || h.startsWith('8a9') || h.startsWith('8aa') || h.startsWith('8ab')) return 'Singapore';
  if (h.startsWith('8c')) return 'Japan';
  if (h.startsWith('78')) return 'China';
  if (h.startsWith('4b')) return 'Switzerland';
  if (h.startsWith('48')) return 'Netherlands';
  if (h.startsWith('46')) return 'Russia';
  if (h.startsWith('e0') || h.startsWith('e1') || h.startsWith('e2') || h.startsWith('e3')) return 'Argentina';
  if (h.startsWith('e4') || h.startsWith('e5') || h.startsWith('e6') || h.startsWith('e7')) return 'Brazil';
  if (h.startsWith('76')) return 'South Africa';
  return 'International';
}

// Helper: Calculate distance in NM (nautical miles) using Haversine
function getDistanceNM(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const phi1 = lat1 * Math.PI / 180;
  const phi2 = lat2 * Math.PI / 180;
  const dPhi = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(dPhi / 2) * Math.sin(dPhi / 2) +
            Math.cos(phi1) * Math.cos(phi2) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const meters = R * c;
  return meters / 1852; // Convert meters to NM
}

// Fetch with fallback chain across community hosts
async function fetchCommunityAdsb(endpointPath) {
  for (const host of COMMUNITY_HOSTS) {
    try {
      const url = `${host}/${endpointPath}`;
      logger.info(`Fetching from community host: ${url}`);
      const response = await fetch(url, {
        headers: { 'User-Agent': 'SkyMatriconFlightTracker/1.0' },
        signal: AbortSignal.timeout(5000) // 5s timeout
      });
      if (response.ok) {
        const data = await response.json();
        if (data && data.ac) {
          return data.ac;
        }
      }
      logger.warn(`Host ${host} returned status ${response.status}`);
    } catch (err) {
      logger.warn(`Failed to connect to host ${host}: ${err.message}`);
    }
  }
  throw new Error('All community ADS-B hosts failed.');
}

// Helper: Check if a flight is military based on database flags or callsign prefixes
function isMilitary(ac, callsign) {
  if (ac && ((ac.dbFlags & 1) || ac.mil)) {
    return true;
  }
  
  if (callsign) {
    const cs = callsign.trim().toUpperCase();
    const milRegex = /^(RCH|CNV|EVAC|REACH|SPAR|VENUS|NAVY|MARINES|AF1|SAM|REPTL|VYT|SHUCK|DRAGO|HAWK|COBRA|VIPER|FIGHTR|BOMBER|SABRE|STRIKE|WARLORD|SHADOW|GHOST|RAPTOR)/;
    if (milRegex.test(cs)) {
      return true;
    }
  }
  
  return false;
}

// Convert readsb community format to standardized frontend object format
function transformReadsbToStandard(ac) {
  const isGround = ac.alt_baro === 'ground' || ac.alt_geom === 'ground';
  
  // Altitude: readsb has feet, standard frontend expects meters
  const altFeet = typeof ac.alt_baro === 'number' ? ac.alt_baro : (typeof ac.alt_geom === 'number' ? ac.alt_geom : 0);
  const altMeters = isGround ? 0 : altFeet * 0.3048;

  // Velocity: readsb has knots, standard frontend expects m/s
  const speedKnots = typeof ac.gs === 'number' ? ac.gs : 0;
  const speedMs = speedKnots * 0.514444;

  // Vertical rate: readsb has ft/min, standard frontend expects m/s
  const verticalFeetMin = typeof ac.baro_rate === 'number' ? ac.baro_rate : 0;
  const verticalMs = verticalFeetMin * 0.00508;

  return {
    icao24: (ac.hex || '').toLowerCase(),
    callsign: (ac.flight || '').trim() || (ac.hex || '').toUpperCase(),
    origin_country: countryFromIcao(ac.hex),
    time_position: Math.floor(Date.now() / 1000) - (ac.seen_pos || 0),
    last_contact: Math.floor(Date.now() / 1000) - (ac.seen || 0),
    longitude: typeof ac.lon === 'number' ? ac.lon : null,
    latitude: typeof ac.lat === 'number' ? ac.lat : null,
    baro_altitude: altMeters,
    on_ground: isGround,
    velocity: speedMs,
    true_track: typeof ac.track === 'number' ? ac.track : 0,
    vertical_rate: verticalMs,
    squawk: ac.squawk || ''
  };
}

// Convert OpenSky array state format to standard frontend object format
function transformOpenSkyToStandard(state) {
  return {
    icao24: state[0],
    callsign: state[1] ? state[1].trim() : state[0],
    origin_country: state[2],
    time_position: state[3],
    last_contact: state[4],
    longitude: state[5],
    latitude: state[6],
    baro_altitude: state[7],
    on_ground: state[8],
    velocity: state[9],
    true_track: state[10],
    vertical_rate: state[11],
    squawk: state[14] || ''
  };
}

// Main fetcher logic
export async function getLiveFlights(bounds = null) {
  // Scenario A: Zoomed-in viewport (targeted query to community APIs)
  if (bounds && bounds.lamin && bounds.lomin && bounds.lamax && bounds.lomax) {
    const lamin = parseFloat(bounds.lamin);
    const lomin = parseFloat(bounds.lomin);
    const lamax = parseFloat(bounds.lamax);
    const lomax = parseFloat(bounds.lomax);

    const centerLat = (lamin + lamax) / 2;
    // Handle longitude crossing the date line
    let centerLon = (lomin + lomax) / 2;
    if (lomin > lomax) {
      centerLon = (lomin + lomax + 360) / 2;
      if (centerLon > 180) centerLon -= 360;
    }

    const radius = Math.min(250, Math.ceil(getDistanceNM(centerLat, centerLon, lamin, lomin)));
    
    // Zoomed in enough (under 250 NM radius) to hit a single point query
    if (radius <= 250) {
      try {
        logger.info(`Targeted viewport query for: ${centerLat.toFixed(4)}, ${centerLon.toFixed(4)} with radius ${radius} NM`);
        const aircraft = await fetchCommunityAdsb(`point/${centerLat.toFixed(4)}/${centerLon.toFixed(4)}/${radius}`);
        return aircraft
          .filter(ac => !isMilitary(ac, ac.flight))
          .map(transformReadsbToStandard)
          .filter(f => f.longitude !== null && f.latitude !== null);
      } catch (err) {
        logger.warn(`Failed targeted viewport query: ${err.message}. Falling back to cached global data.`);
      }
    }
  }

  // Scenario B: Zoomed-out / Global view (OpenSky global states + community hub regional aggregates)
  const now = Date.now();
  if (now - globalFlightCache.timestamp < globalFlightCache.duration) {
    logger.info('Returning cached global flight feed');
    return globalFlightCache.data;
  }

  logger.info('Global cache miss/expired. Aggregating new global data...');
  const mergedFlights = new Map();

  // 1. Fetch OpenSky as base layer
  try {
    const osResponse = await fetch('https://opensky-network.org/api/states/all', {
      signal: AbortSignal.timeout(8000)
    });
    if (osResponse.ok) {
      const osData = await osResponse.json();
      const states = osData.states || [];
      logger.info(`Fetched ${states.length} global states from OpenSky.`);
      states.forEach(state => {
        const callsign = state[1] ? state[1].trim() : '';
        if (isMilitary(null, callsign)) {
          return;
        }
        const obj = transformOpenSkyToStandard(state);
        if (obj.longitude !== null && obj.latitude !== null) {
          mergedFlights.set(obj.icao24, obj);
        }
      });
    } else {
      logger.warn(`OpenSky returned status: ${osResponse.status}`);
    }
  } catch (err) {
    logger.error(`OpenSky global fetch failed: ${err.message}`);
  }

  // 2. Fetch specific regions to cover gaps (Dubai, Asia, Sydney, Mumbai)
  for (const hub of HUB_REGIONS) {
    try {
      // Add a small 200ms delay to respect 1 req/sec rate limit safely
      await new Promise(resolve => setTimeout(resolve, 200));
      
      const aircraft = await fetchCommunityAdsb(`point/${hub.lat}/${hub.lon}/${hub.radius}`);
      logger.info(`Fetched ${aircraft.length} aircraft near ${hub.name}`);
      
      aircraft
        .filter(ac => !isMilitary(ac, ac.flight))
        .forEach(ac => {
          const obj = transformReadsbToStandard(ac);
          if (obj.longitude !== null && obj.latitude !== null) {
            // Community data is fresher and preferred over OpenSky
            mergedFlights.set(obj.icao24, obj);
          }
        });
    } catch (err) {
      logger.warn(`Failed fetching hub region ${hub.name}: ${err.message}`);
    }
  }

  const result = Array.from(mergedFlights.values());
  if (result.length > 0) {
    globalFlightCache.data = result;
    globalFlightCache.timestamp = now;
  }

  return globalFlightCache.data;
}
