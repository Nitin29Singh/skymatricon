import logger from './logger.js';

const MAJOR_AIRPORTS = {
  'KJFK': { name: 'John F. Kennedy International', country: 'United States', lat: 40.6413, lon: -73.7781 },
  'KLAX': { name: 'Los Angeles International', country: 'United States', lat: 33.9416, lon: -118.4085 },
  'EGLL': { name: 'London Heathrow', country: 'United Kingdom', lat: 51.4700, lon: -0.4543 },
  'LFPG': { name: 'Paris Charles de Gaulle', country: 'France', lat: 49.0097, lon: 2.5479 },
  'RJTT': { name: 'Tokyo Narita', country: 'Japan', lat: 35.7647, lon: 140.3864 },
  'OMDB': { name: 'Dubai International', country: 'United Arab Emirates', lat: 25.2532, lon: 55.3657 },
  'YSSY': { name: 'Sydney Kingsford Smith', country: 'Australia', lat: -33.9399, lon: 151.1753 },
  'EDDF': { name: 'Frankfurt Airport', country: 'Germany', lat: 50.0379, lon: 8.5622 },
  'WSSS': { name: 'Singapore Changi', country: 'Singapore', lat: 1.3644, lon: 103.9915 },
  'VHHH': { name: 'Hong Kong International', country: 'Hong Kong', lat: 22.3080, lon: 113.9185 },
};

const AIRLINES = {
  'UAE': { name: 'Emirates', country: 'United Arab Emirates' },
  'SIA': { name: 'Singapore Airlines', country: 'Singapore' },
  'QFA': { name: 'Qantas', country: 'Australia' },
  'BAW': { name: 'British Airways', country: 'United Kingdom' },
  'AFR': { name: 'Air France', country: 'France' },
  'DLH': { name: 'Lufthansa', country: 'Germany' },
  'JAL': { name: 'Japan Airlines', country: 'Japan' },
  'ANA': { name: 'All Nippon Airways', country: 'Japan' },
  'CPA': { name: 'Cathay Pacific', country: 'Hong Kong' },
  'UAL': { name: 'United Airlines', country: 'United States' },
  'DAL': { name: 'Delta Air Lines', country: 'United States' },
  'AAL': { name: 'American Airlines', country: 'United States' }
};

const AIRPORT_AIRLINES = {
  'OMDB': ['UAE'],
  'WSSS': ['SIA'],
  'YSSY': ['QFA'],
  'EGLL': ['BAW'],
  'LFPG': ['AFR'],
  'EDDF': ['DLH'],
  'RJTT': ['JAL', 'ANA'],
  'VHHH': ['CPA'],
  'KJFK': ['UAL', 'DAL', 'AAL'],
  'KLAX': ['UAL', 'DAL', 'AAL']
};

class FlightSimulator {
  constructor() {
    this.flights = [];
    this.lastUpdateTime = Date.now();
    this.initializePool();
  }

  initializePool() {
    const airportKeys = Object.keys(MAJOR_AIRPORTS);
    let idCounter = 1;

    for (let i = 0; i < airportKeys.length; i++) {
      for (let j = i + 1; j < airportKeys.length; j++) {
        const originId = airportKeys[i];
        const destId = airportKeys[j];

        this.flights.push(this.createFlight(idCounter++, originId, destId));
        this.flights.push(this.createFlight(idCounter++, destId, originId));
      }
    }

    logger.info(`Flight Simulator initialized with ${this.flights.length} routes.`);
  }

  createFlight(id, originId, destId) {
    const icao24 = `sim${id.toString().padStart(5, '0')}`;
    const origin = MAJOR_AIRPORTS[originId];
    const dest = MAJOR_AIRPORTS[destId];

    const airlinesList = [...(AIRPORT_AIRLINES[originId] || []), ...(AIRPORT_AIRLINES[destId] || [])];
    const airlineCode = airlinesList.length > 0 
      ? airlinesList[Math.floor(Math.random() * airlinesList.length)] 
      : 'UAE';

    const flightNumber = Math.floor(100 + Math.random() * 899);
    const callsign = `${airlineCode}${flightNumber}`;
    const progress = Math.random() * 0.95;
    const speedDegPerSec = 0.0018 + Math.random() * 0.0007;
    const cruiseAltitude = 9000 + Math.floor(Math.random() * 3000);
    const squawk = (1000 + Math.floor(Math.random() * 8999)).toString();

    const isSpecialAlert = Math.random() < 0.03;
    let specialSquawk = null;
    if (isSpecialAlert) {
      specialSquawk = '7700';
    }

    return {
      icao24,
      callsign,
      originId,
      destId,
      originCountry: AIRLINES[airlineCode]?.country || origin.country,
      progress,
      speedDegPerSec,
      cruiseAltitude,
      squawk: specialSquawk || squawk,
      isEmergency: specialSquawk === '7700',
      lastContact: Math.floor(Date.now() / 1000)
    };
  }

  update() {
    const now = Date.now();
    const deltaSeconds = (now - this.lastUpdateTime) / 1000;
    this.lastUpdateTime = now;

    const cappedDelta = Math.min(deltaSeconds, 60);

    this.flights.forEach(flight => {
      const origin = MAJOR_AIRPORTS[flight.originId];
      const dest = MAJOR_AIRPORTS[flight.destId];

      let diffLon = dest.lon - origin.lon;
      if (diffLon > 180) diffLon -= 360;
      if (diffLon < -180) diffLon += 360;

      const diffLat = dest.lat - origin.lat;
      const totalDist = Math.sqrt(diffLat * diffLat + diffLon * diffLon) || 1.0;

      const deltaProgress = (flight.speedDegPerSec * cappedDelta) / totalDist;
      flight.progress += deltaProgress;

      if (flight.progress >= 1.0) {
        flight.progress = 0.0;
        const temp = flight.originId;
        flight.originId = flight.destId;
        flight.destId = temp;
        
        const match = flight.callsign.match(/^([A-Z]{3})(\d+)$/);
        if (match) {
          const airline = match[1];
          const num = parseInt(match[2], 10);
          flight.callsign = `${airline}${num % 2 === 0 ? num - 1 : num + 1}`;
        }
      }

      flight.latitude = origin.lat + diffLat * flight.progress;
      let currentLon = origin.lon + diffLon * flight.progress;
      if (currentLon > 180) currentLon -= 360;
      if (currentLon < -180) currentLon += 360;
      flight.longitude = currentLon;

      const headingRad = Math.atan2(diffLon, diffLat);
      flight.heading = (headingRad * 180 / Math.PI + 360) % 360;

      if (flight.progress < 0.08) {
        const phaseProgress = flight.progress / 0.08;
        flight.baro_altitude = flight.cruiseAltitude * phaseProgress;
        flight.vertical_rate = 18.5;
      } else if (flight.progress > 0.92) {
        const phaseProgress = (1.0 - flight.progress) / 0.08;
        flight.baro_altitude = flight.cruiseAltitude * phaseProgress;
        flight.vertical_rate = -15.0;
      } else {
        flight.baro_altitude = flight.cruiseAltitude + Math.sin(flight.progress * Math.PI * 15) * 50;
        flight.vertical_rate = 0.0;
      }

      if (flight.isEmergency && flight.progress > 0.4 && flight.progress < 0.6) {
        flight.baro_altitude = Math.max(3000, flight.baro_altitude - (30 * cappedDelta));
        flight.vertical_rate = -25.0;
      }

      flight.velocity = flight.speedDegPerSec * 111000;
      flight.lastContact = Math.floor(now / 1000);
    });
  }

  getStates() {
    this.update();
    return this.flights.map(f => {
      return {
        icao24: f.icao24,
        callsign: f.callsign,
        origin_country: f.originCountry,
        time_position: f.lastContact,
        last_contact: f.lastContact,
        longitude: f.longitude,
        latitude: f.latitude,
        baro_altitude: f.baro_altitude,
        on_ground: false,
        velocity: f.velocity,
        true_track: f.heading,
        vertical_rate: f.vertical_rate,
        squawk: f.squawk
      };
    });
  }
}

const simulatorInstance = new FlightSimulator();
export const getSimulatedFlights = () => simulatorInstance.getStates();
