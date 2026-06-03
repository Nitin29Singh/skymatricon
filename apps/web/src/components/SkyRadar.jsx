import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Target, X, Bell, BellOff, MapPin } from 'lucide-react';

// Haversine distance in km
const haversineDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const SkyRadar = ({ map, flights, visible, onClose }) => {
  const [center, setCenter] = useState(null); // { lat, lon, name }
  const [radius, setRadius] = useState(200); // km
  const [alerts, setAlerts] = useState([]);
  const [isListening, setIsListening] = useState(false);
  const [inZone, setInZone] = useState([]);
  const sourceAddedRef = useRef(false);
  const prevInZoneRef = useRef(new Set());

  // Listen for map click to set radar center
  useEffect(() => {
    if (!map || !visible || !isListening) return;

    const onClick = (e) => {
      setCenter({ lat: e.lngLat.lat, lon: e.lngLat.lng, name: `${e.lngLat.lat.toFixed(2)}°, ${e.lngLat.lng.toFixed(2)}°` });
      setIsListening(false);
      map.getCanvas().style.cursor = '';
    };

    map.getCanvas().style.cursor = 'crosshair';
    map.once('click', onClick);

    return () => {
      map.off('click', onClick);
      map.getCanvas().style.cursor = '';
    };
  }, [map, visible, isListening]);

  // Draw radar circle on map
  useEffect(() => {
    if (!map || !center || !visible) return;

    const drawCircle = () => {
      if (!map.isStyleLoaded()) return;

      // Generate circle polygon
      const points = 64;
      const coords = [];
      for (let i = 0; i <= points; i++) {
        const angle = (i / points) * 2 * Math.PI;
        const latOffset = (radius / 111.32) * Math.sin(angle);
        const lonOffset = (radius / (111.32 * Math.cos((center.lat * Math.PI) / 180))) * Math.cos(angle);
        coords.push([center.lon + lonOffset, center.lat + latOffset]);
      }

      const circleGeo = {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            geometry: { type: 'Polygon', coordinates: [coords] },
            properties: {},
          },
          {
            type: 'Feature',
            geometry: { type: 'Point', coordinates: [center.lon, center.lat] },
            properties: {},
          },
        ],
      };

      try {
        if (!sourceAddedRef.current) {
          map.addSource('radar-zone', { type: 'geojson', data: circleGeo });
          map.addLayer({
            id: 'radar-fill',
            type: 'fill',
            source: 'radar-zone',
            filter: ['==', ['geometry-type'], 'Polygon'],
            paint: { 'fill-color': '#06b6d4', 'fill-opacity': 0.06 },
          });
          map.addLayer({
            id: 'radar-border',
            type: 'line',
            source: 'radar-zone',
            filter: ['==', ['geometry-type'], 'Polygon'],
            paint: {
              'line-color': '#06b6d4',
              'line-width': 2,
              'line-opacity': 0.7,
              'line-dasharray': [4, 4],
            },
          });
          map.addLayer({
            id: 'radar-center',
            type: 'circle',
            source: 'radar-zone',
            filter: ['==', ['geometry-type'], 'Point'],
            paint: {
              'circle-radius': 8,
              'circle-color': '#06b6d4',
              'circle-opacity': 0.9,
              'circle-stroke-width': 2,
              'circle-stroke-color': '#ffffff',
            },
          });
          sourceAddedRef.current = true;
        } else {
          map.getSource('radar-zone')?.setData(circleGeo);
        }
      } catch (err) {
        console.warn('Radar layer error:', err);
      }
    };

    if (map.isStyleLoaded()) drawCircle();
    else map.once('style.load', drawCircle);

    return () => {
      if (map && sourceAddedRef.current) {
        ['radar-fill', 'radar-border', 'radar-center'].forEach(id => {
          try { if (map.getLayer(id)) map.removeLayer(id); } catch {}
        });
        try { if (map.getSource('radar-zone')) map.removeSource('radar-zone'); } catch {}
        sourceAddedRef.current = false;
      }
    };
  }, [map, center, radius, visible]);

  // Check flights in zone
  useEffect(() => {
    if (!center || !flights.length) return;

    const inZoneNow = flights.filter(f =>
      haversineDistance(center.lat, center.lon, f.latitude, f.longitude) <= radius
    );

    setInZone(inZoneNow);

    // Detect new entrants
    const currentIds = new Set(inZoneNow.map(f => f.icao24));
    const newEntrants = inZoneNow.filter(f => !prevInZoneRef.current.has(f.icao24));
    if (newEntrants.length > 0) {
      setAlerts(prev => [
        ...newEntrants.map(f => ({
          id: f.icao24,
          callsign: f.callsign,
          time: new Date().toLocaleTimeString(),
          dist: Math.round(haversineDistance(center.lat, center.lon, f.latitude, f.longitude)),
        })),
        ...prev,
      ].slice(0, 10));
    }
    prevInZoneRef.current = currentIds;
  }, [flights, center, radius]);

  // Cleanup when hidden
  useEffect(() => {
    if (!map || visible) return;
    ['radar-fill', 'radar-border', 'radar-center'].forEach(id => {
      try { if (map.getLayer?.(id)) map.removeLayer(id); } catch {}
    });
    try { if (map.getSource?.('radar-zone')) map.removeSource('radar-zone'); } catch {}
    sourceAddedRef.current = false;
  }, [map, visible]);

  if (!visible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="fixed bottom-16 right-4 w-72 z-40 rounded-2xl overflow-hidden shadow-2xl"
        style={{
          background: 'rgba(8, 14, 28, 0.95)',
          border: '1px solid rgba(6, 182, 212, 0.3)',
          backdropFilter: 'blur(20px)',
        }}
      >
        {/* Header */}
        <div className="px-4 py-3 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="flex items-center gap-2">
            <Target className="w-4 h-4 text-cyan-400" />
            <span className="text-white font-bold text-sm">SkyRadar™</span>
            {inZone.length > 0 && (
              <span className="text-[10px] bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 px-1.5 py-0.5 rounded-full font-bold">
                {inZone.length} in zone
              </span>
            )}
          </div>
          <button onClick={onClose} className="text-white/30 hover:text-white/70 transition-colors">✕</button>
        </div>

        {/* Content */}
        <div className="p-3 space-y-3">
          {/* Center picker */}
          <div className="space-y-2">
            <p className="text-[10px] text-white/40 uppercase tracking-wider">Radar Center</p>
            {center ? (
              <div className="flex items-center justify-between p-2 rounded-lg" style={{ background: 'rgba(6,182,212,0.1)', border: '1px solid rgba(6,182,212,0.2)' }}>
                <div className="flex items-center gap-2">
                  <MapPin className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-xs text-cyan-300">{center.name}</span>
                </div>
                <button onClick={() => { setCenter(null); setAlerts([]); }} className="text-white/30 hover:text-white/70">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                onClick={() => setIsListening(true)}
                className={`w-full py-2 rounded-lg text-xs font-semibold transition-all ${
                  isListening
                    ? 'bg-cyan-500/30 text-cyan-300 border border-cyan-500/50 animate-pulse'
                    : 'bg-white/5 text-white/60 border border-white/10 hover:bg-white/10'
                }`}
              >
                {isListening ? '👆 Click on map to set center...' : '+ Click to set radar center'}
              </button>
            )}
          </div>

          {/* Radius slider */}
          <div className="space-y-2">
            <div className="flex justify-between">
              <p className="text-[10px] text-white/40 uppercase tracking-wider">Radius</p>
              <p className="text-[10px] font-bold text-cyan-400">{radius} km</p>
            </div>
            <input
              type="range" min="50" max="1000" step="50" value={radius}
              onChange={e => setRadius(Number(e.target.value))}
              className="w-full h-1 rounded-full accent-cyan-400 bg-white/10"
            />
          </div>

          {/* Flights in zone */}
          {center && (
            <div className="space-y-2">
              <p className="text-[10px] text-white/40 uppercase tracking-wider">
                Flights in Zone ({inZone.length})
              </p>
              <div className="max-h-32 overflow-y-auto space-y-1">
                {inZone.length === 0 ? (
                  <p className="text-xs text-white/30 text-center py-3">No flights in zone</p>
                ) : (
                  inZone.slice(0, 8).map(f => (
                    <div key={f.icao24} className="flex items-center justify-between p-1.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)' }}>
                      <span className="text-xs text-white font-medium">{f.callsign}</span>
                      <span className="text-[10px] text-white/50">
                        {Math.round(haversineDistance(center.lat, center.lon, f.latitude, f.longitude))} km
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Recent alerts */}
          {alerts.length > 0 && (
            <div className="space-y-1.5">
              <p className="text-[10px] text-white/40 uppercase tracking-wider">Entry Log</p>
              <div className="max-h-24 overflow-y-auto space-y-1">
                {alerts.map((a, i) => (
                  <div key={`${a.id}-${i}`} className="flex items-center gap-2 text-[10px] p-1.5 rounded" style={{ background: 'rgba(6,182,212,0.08)' }}>
                    <Bell className="w-3 h-3 text-cyan-400 shrink-0" />
                    <span className="text-cyan-300 font-bold">{a.callsign}</span>
                    <span className="text-white/40">entered at {a.dist}km · {a.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SkyRadar;
