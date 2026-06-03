import React, { useEffect, useRef, useState, useMemo } from 'react';
import { Helmet } from 'react-helmet';
import { Plane, AlertCircle, RefreshCw, ShieldAlert, Route, Filter, BarChart2, Target, CloudRain, Navigation2, Crosshair, Mountain, AlertTriangle, Star, History, Camera } from 'lucide-react';
import { motion } from 'framer-motion';
import { useFlightTracking } from '@/hooks/useFlightTracking.js';
import { useMapbox } from '@/hooks/useMapbox.js';
import { useMapBounds } from '@/hooks/useMapBounds.js';
import { useViewportFiltering } from '@/hooks/useViewportFiltering.js';
import FlightDetailPanel from '@/components/FlightDetailPanel.jsx';
import FlightMarker from '@/components/FlightMarker.jsx';
import AirportMarker from '@/components/AirportMarker.jsx';
import MapLayerToggle from '@/components/MapLayerToggle.jsx';
import AircraftDensityOverlay from '@/components/AircraftDensityOverlay.jsx';
import ConflictZonesLayer from '@/components/ConflictZonesLayer.jsx';
import FlightRouteLayer from '@/components/FlightRouteLayer.jsx';
import SquawkMonitor from '@/components/SquawkMonitor.jsx';
import FlightPathPredictor from '@/components/FlightPathPredictor.jsx';
import GlobalStatsDashboard from '@/components/GlobalStatsDashboard.jsx';
import WeatherOverlay, { WeatherWidget } from '@/components/WeatherOverlay.jsx';
import SkyRadar from '@/components/SkyRadar.jsx';
import NOTAMsLayer from '@/components/NOTAMsLayer.jsx';
import AirportDashboardPanel from '@/components/AirportDashboardPanel.jsx';
import WatchlistPanel from '@/components/WatchlistPanel.jsx';
import TimeSlider from '@/components/TimeSlider.jsx';
import ARSkyView from '@/components/ARSkyView.jsx';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Skeleton } from '@/components/ui/skeleton';
import { createRoot } from 'react-dom/client';

const ToolbarBtn = ({ icon: Icon, label, active, onClick, color = 'text-cyan-400', activeBg = 'bg-cyan-500/15 border-cyan-500/40' }) => (
  <button
    onClick={onClick}
    title={label}
    className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-full transition-all border ${
      active
        ? `${activeBg} ${color}`
        : 'bg-transparent text-muted-foreground border-border hover:bg-accent'
    }`}
  >
    <Icon className="w-3.5 h-3.5" />
    <span className="hidden sm:inline">{label}</span>
  </button>
);

const HomePage = () => {
  const flightMarkersRef = useRef(new Map());
  const airportMarkersRef = useRef(new Map());

  // Feature toggles
  const [showConflictZones, setShowConflictZones] = useState(true);
  const [showRoutes, setShowRoutes] = useState(false);
  const [showPredictions, setShowPredictions] = useState(false);
  const [showStats, setShowStats] = useState(false);
  const [showWeather, setShowWeather] = useState(false);
  const [showRadar, setShowRadar] = useState(false);
  const [showNotams, setShowNotams] = useState(false);
  const [showWatchlist, setShowWatchlist] = useState(false);
  const [showTimeSlider, setShowTimeSlider] = useState(false);
  const [showAR, setShowAR] = useState(false);
  const [is3DMode, setIs3DMode] = useState(false);
  const [selectedAirportId, setSelectedAirportId] = useState(null);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [weatherData, setWeatherData] = useState(null);

  const {
    mapContainerRef, map, mapLoaded, mapError, currentStyle, setMapStyle,
    addMarker, updateMarker, removeMarker, flyTo, toggle3DMode
  } = useMapbox();

  const bounds = useMapBounds(map);

  useEffect(() => {
    toggle3DMode(is3DMode);
  }, [is3DMode, toggle3DMode]);

  const {
    flights, selectedFlight, loading, error, lastUpdate, selectFlight, airports
  } = useFlightTracking(bounds);

  const { filteredFlights, count, totalCount } = useViewportFiltering(flights, bounds);

  const displayFlights = useMemo(() => {
    return filteredFlights.filter(f => {
      if (categoryFilter === 'All') return true;
      if (categoryFilter === 'Commercial') return f.category === 'Commercial';
      if (categoryFilter === 'Military') return f.category === 'Military';
      if (categoryFilter === 'Private') return ['Private Jet', 'Business Jet', 'General Aviation'].includes(f.category);
      if (categoryFilter === 'Cargo') return f.category === 'Cargo';
      return true;
    });
  }, [filteredFlights, categoryFilter]);

  const visibleCount = displayFlights.length;
  const militaryCount = displayFlights.filter(f => f.category === 'Military').length;
  const alertCount = displayFlights.filter(f => f.isAlert).length;

  // Airport markers
  useEffect(() => {
    if (!map || !mapLoaded) return;
    Object.entries(airports).forEach(([icao, airport]) => {
      if (!airportMarkersRef.current.has(icao)) {
        const el = document.createElement('div');
        const root = createRoot(el);
        root.render(<AirportMarker airport={airport} icao={icao} onClick={() => setSelectedAirportId(icao)} />);
        addMarker(icao, [airport.lon, airport.lat], el);
        airportMarkersRef.current.set(icao, true);
      }
    });
  }, [map, mapLoaded, airports, addMarker]);

  // Flight markers
  useEffect(() => {
    if (!map || !mapLoaded) return;
    const currentVisibleIds = new Set(displayFlights.map(f => f.icao24));

    for (const [id] of flightMarkersRef.current) {
      if (!currentVisibleIds.has(id)) {
        removeMarker(id);
        flightMarkersRef.current.delete(id);
      }
    }

    displayFlights.forEach(flight => {
      if (flightMarkersRef.current.has(flight.icao24)) {
        updateMarker(flight.icao24, [flight.longitude, flight.latitude]);
      } else {
        const el = document.createElement('div');
        const root = createRoot(el);
        root.render(
          <FlightMarker flight={flight} onClick={() => {
            selectFlight(flight.icao24);
            flyTo([flight.longitude, flight.latitude], 8);
          }} />
        );
        addMarker(flight.icao24, [flight.longitude, flight.latitude], el);
        flightMarkersRef.current.set(flight.icao24, true);
      }
    });
  }, [map, mapLoaded, displayFlights, addMarker, updateMarker, removeMarker, selectFlight, flyTo]);

  // Fetch weather data for widget
  useEffect(() => {
    if (!showWeather || !bounds) return;
    const lat = ((bounds.bufferedSw?.lat || 0) + (bounds.bufferedNe?.lat || 40)) / 2;
    const lon = ((bounds.bufferedSw?.lng || 0) + (bounds.bufferedNe?.lng || 0)) / 2;
    fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(1)}&longitude=${lon.toFixed(1)}&current=wind_speed_10m,wind_direction_10m,cloud_cover,temperature_2m,precipitation&wind_speed_unit=kn&timezone=auto&forecast_days=1`)
      .then(r => r.json())
      .then(d => setWeatherData(d?.current || null))
      .catch(() => {});
  }, [showWeather, bounds?.bufferedSw?.lat]);

  return (
    <>
      <Helmet>
        <title>SkyMatricon - Real-Time Aviation Tracking</title>
        <meta name="description" content="Track flights worldwide in real-time with live position updates, emergency squawk alerts, path prediction, weather overlays, and radar zones." />
      </Helmet>

      <div className="relative h-screen w-full overflow-hidden bg-background">

        {/* ── Header ── */}
        <motion.header
          initial={{ y: -100, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.5 }}
          className="absolute top-0 left-0 right-0 z-40 pointer-events-none"
        >
          <div className="p-4 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">

            {/* Left Panel */}
            <div className="data-panel flex flex-col gap-3 rounded-xl p-4 pointer-events-auto bg-card text-card-foreground shadow-lg backdrop-blur-md bg-opacity-90">
              {/* Brand + Counts */}
              <div className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
                    <Plane className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div>
                    <h1 className="text-xl font-bold">SkyMatricon</h1>
                    <p className="text-xs text-muted-foreground flex items-center gap-2">
                      <span>Showing {visibleCount} of {totalCount}</span>
                      {militaryCount > 0 && <span className="text-amber-500 font-medium">{militaryCount} Military</span>}
                      {alertCount > 0 && <span className="text-red-500 font-bold animate-pulse">{alertCount} Alerts</span>}
                    </p>
                  </div>
                </div>
              </div>

              {/* Layer toggles row 1 */}
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50">
                <ToolbarBtn icon={ShieldAlert} label="Conflict Zones" active={showConflictZones} onClick={() => setShowConflictZones(!showConflictZones)} color="text-red-400" activeBg="bg-red-500/10 border-red-500/30" />
                <ToolbarBtn icon={AlertTriangle} label="NOTAMs" active={showNotams} onClick={() => setShowNotams(!showNotams)} color="text-orange-400" activeBg="bg-orange-500/10 border-orange-500/30" />
                <ToolbarBtn icon={Star} label="Watchlist" active={showWatchlist} onClick={() => setShowWatchlist(!showWatchlist)} color="text-yellow-400" activeBg="bg-yellow-500/10 border-yellow-500/30" />
                <ToolbarBtn icon={History} label="Playback" active={showTimeSlider} onClick={() => setShowTimeSlider(!showTimeSlider)} color="text-pink-400" activeBg="bg-pink-500/10 border-pink-500/30" />
                <ToolbarBtn icon={Route} label="Routes" active={showRoutes} onClick={() => setShowRoutes(!showRoutes)} />
                <ToolbarBtn icon={Navigation2} label="Predict" active={showPredictions} onClick={() => setShowPredictions(!showPredictions)} color="text-violet-400" activeBg="bg-violet-500/15 border-violet-500/40" />
                <ToolbarBtn icon={CloudRain} label="Weather" active={showWeather} onClick={() => setShowWeather(!showWeather)} color="text-sky-400" activeBg="bg-sky-500/15 border-sky-500/40" />
                <ToolbarBtn icon={Mountain} label="3D Terrain" active={is3DMode} onClick={() => setIs3DMode(!is3DMode)} color="text-amber-400" activeBg="bg-amber-500/15 border-amber-500/40" />
                <ToolbarBtn icon={Camera} label="AR View" active={showAR} onClick={() => setShowAR(!showAR)} color="text-indigo-400" activeBg="bg-indigo-500/15 border-indigo-500/40" />
                <ToolbarBtn icon={BarChart2} label="Stats" active={showStats} onClick={() => setShowStats(!showStats)} color="text-emerald-400" activeBg="bg-emerald-500/15 border-emerald-500/40" />
                <ToolbarBtn icon={Target} label="SkyRadar" active={showRadar} onClick={() => setShowRadar(!showRadar)} color="text-cyan-400" activeBg="bg-cyan-500/15 border-cyan-500/40" />
              </div>

              {/* Category filter row */}
              <div className="flex items-center gap-2">
                <div className="flex items-center border border-border rounded-full overflow-hidden">
                  <div className="px-2 py-1.5 text-xs text-muted-foreground bg-accent/50 flex items-center gap-1">
                    <Filter className="w-3 h-3" /> Filter
                  </div>
                  {['All', 'Commercial', 'Cargo', 'Private'].map(cat => (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 text-xs font-medium transition-colors ${
                        categoryFilter === cat
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-transparent text-muted-foreground hover:bg-accent hover:text-accent-foreground'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Squawk Monitor */}
              <SquawkMonitor flights={displayFlights} onFlightSelect={(id) => {
                selectFlight(id);
                const f = flights.find(fl => fl.icao24 === id);
                if (f) flyTo([f.longitude, f.latitude], 8);
              }} />

              {/* Weather Widget */}
              {showWeather && weatherData && (
                <WeatherWidget weatherData={weatherData} visible={showWeather} />
              )}
            </div>

            {/* Map style toggle (right) */}
            <div className="pointer-events-auto">
              <MapLayerToggle currentStyle={currentStyle} onStyleChange={setMapStyle} map={map} />
            </div>
          </div>
        </motion.header>

        {/* ── Map ── */}
        <div ref={mapContainerRef} className="map-container h-full w-full" />

        {/* ── Map Layers ── */}
        {mapLoaded && (
          <>
            <AircraftDensityOverlay map={map} flights={filteredFlights} />
            <ConflictZonesLayer map={map} visible={showConflictZones} />
            <NOTAMsLayer map={map} visible={showNotams} />
            <FlightRouteLayer map={map} flights={displayFlights} visible={showRoutes} />
            <FlightPathPredictor map={map} flights={displayFlights} visible={showPredictions} selectedFlight={selectedFlight} />
            <WeatherOverlay map={map} visible={showWeather} bounds={bounds} />
            <SkyRadar map={map} flights={displayFlights} visible={showRadar} onClose={() => setShowRadar(false)} />
          </>
        )}

        {/* ── Stats Dashboard (left side panel) ── */}
        <GlobalStatsDashboard flights={displayFlights} visible={showStats} onClose={() => setShowStats(false)} />

        {/* ── Loading ── */}
        {loading && !mapLoaded && (
          <div className="absolute inset-0 flex items-center justify-center bg-background/80 backdrop-blur-sm z-30">
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <RefreshCw className="h-12 w-12 text-primary animate-spin" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-48 mx-auto" />
                <Skeleton className="h-4 w-32 mx-auto" />
              </div>
            </div>
          </div>
        )}

        {/* ── Error ── */}
        {(error || mapError) && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-96 z-40"
          >
            <Alert variant="destructive" className="data-panel bg-destructive text-destructive-foreground shadow-lg">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{mapError || error}</AlertDescription>
            </Alert>
          </motion.div>
        )}

        {/* ── Status Bar ── */}
        {lastUpdate && !loading && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="absolute bottom-4 left-4 z-40 pointer-events-none"
          >
            <div className="data-panel rounded-lg px-4 py-2 pointer-events-auto bg-card text-card-foreground shadow-md backdrop-blur-md bg-opacity-90 border border-border">
              <div className="flex items-center gap-2 text-sm font-medium">
                <div className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span className="text-muted-foreground">Live Updates</span>
                <span className="text-muted-foreground/60 text-xs ml-2">(10s)</span>
              </div>
            </div>
          </motion.div>
        )}

        {/* ── Flight Detail Panel ── */}
        {selectedFlight && (
          <FlightDetailPanel flight={selectedFlight} onClose={() => selectFlight(null)} />
        )}

        {/* ── Airport Dashboard Panel ── */}
        {selectedAirportId && airports[selectedAirportId] && (
          <AirportDashboardPanel 
            airport={airports[selectedAirportId]} 
            icao={selectedAirportId} 
            onClose={() => setSelectedAirportId(null)} 
          />
        )}

        {/* ── Watchlist Panel ── */}
        <WatchlistPanel 
          flights={displayFlights} 
          visible={showWatchlist} 
          onClose={() => setShowWatchlist(false)} 
          onFlightSelect={(id) => {
            selectFlight(id);
            const f = flights.find(fl => fl.icao24 === id);
            if (f) flyTo([f.longitude, f.latitude], 8);
          }}
        />

        {/* ── Time Slider ── */}
        <TimeSlider 
          visible={showTimeSlider} 
          onClose={() => setShowTimeSlider(false)} 
        />

        {/* ── AR Sky View ── */}
        <ARSkyView 
          flights={displayFlights} 
          visible={showAR} 
          onClose={() => setShowAR(false)} 
        />
      </div>
    </>
  );
};

export default HomePage;