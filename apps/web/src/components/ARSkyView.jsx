import React, { useState, useEffect } from 'react';
import { X, Camera, Plane, Compass } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';

const ARSkyView = ({ flights, visible, onClose }) => {
  const [deviceOrientation, setDeviceOrientation] = useState({ alpha: 0, beta: 0, gamma: 0 });

  // Mock device orientation change
  useEffect(() => {
    if (!visible) return;
    const interval = setInterval(() => {
      setDeviceOrientation(prev => ({
        alpha: (prev.alpha + (Math.random() - 0.5) * 5) % 360,
        beta: Math.max(-90, Math.min(90, prev.beta + (Math.random() - 0.5) * 2)),
        gamma: Math.max(-90, Math.min(90, prev.gamma + (Math.random() - 0.5) * 2)),
      }));
    }, 100);
    return () => clearInterval(interval);
  }, [visible]);

  if (!visible) return null;

  // Take a few random flights to display as "overhead"
  const overheadFlights = flights.slice(0, 3);

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 1.05 }}
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md"
      >
        {/* Simulated Camera Feed Container */}
        <div className="relative w-full h-full max-w-lg max-h-[800px] sm:rounded-3xl overflow-hidden border-2 border-white/10 shadow-2xl bg-zinc-900">
          
          {/* Header/Controls */}
          <div className="absolute top-0 left-0 right-0 p-6 flex justify-between items-start z-20 bg-gradient-to-b from-black/60 to-transparent">
            <div className="flex items-center gap-2 text-white/80">
              <Camera className="h-5 w-5 animate-pulse" />
              <span className="font-mono text-xs tracking-widest uppercase">AR Sky View active</span>
            </div>
            <Button variant="ghost" size="icon" onClick={onClose} className="text-white hover:bg-white/20 rounded-full h-10 w-10">
              <X className="h-6 w-6" />
            </Button>
          </div>

          {/* Crosshair / Targeting */}
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 opacity-30">
            <div className="w-64 h-64 border border-white rounded-full flex items-center justify-center">
              <div className="w-1 h-4 bg-white absolute top-0" />
              <div className="w-1 h-4 bg-white absolute bottom-0" />
              <div className="h-1 w-4 bg-white absolute left-0" />
              <div className="h-1 w-4 bg-white absolute right-0" />
              <div className="w-2 h-2 bg-white rounded-full" />
            </div>
          </div>

          {/* Simulated Flight Overlays */}
          {overheadFlights.map((flight, idx) => {
            // Calculate mock positions based on orientation to simulate AR pinning
            const x = 50 + (deviceOrientation.gamma * 1.5) + (idx * 25) - 30;
            const y = 50 + (deviceOrientation.beta * -1.5) + (idx * 15) - 20;

            return (
              <motion.div
                key={flight.icao24}
                animate={{ left: `${Math.max(10, Math.min(90, x))}%`, top: `${Math.max(20, Math.min(80, y))}%` }}
                transition={{ type: 'spring', damping: 10, stiffness: 50 }}
                className="absolute -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center"
              >
                <div className="bg-black/60 backdrop-blur border border-cyan-500/50 rounded-lg p-2 text-cyan-400 font-mono text-xs whitespace-nowrap shadow-[0_0_15px_rgba(6,182,212,0.5)]">
                  <div className="font-bold">{flight.callsign || 'UNKNOWN'}</div>
                  <div className="text-[10px] text-cyan-200/70">{flight.altitude} ft • {flight.speed} kts</div>
                </div>
                <div className="h-8 w-px bg-cyan-500/50 my-1" />
                <Plane className="text-cyan-400 h-6 w-6 -rotate-90 drop-shadow-[0_0_10px_rgba(6,182,212,0.8)]" />
              </motion.div>
            );
          })}

          {/* Compass / Data overlay */}
          <div className="absolute bottom-6 left-6 right-6 z-20 flex justify-between items-end">
            <div className="bg-black/50 backdrop-blur rounded-lg p-3 border border-white/10 font-mono text-xs text-white">
              <div className="flex items-center gap-2 mb-1">
                <Compass className="h-4 w-4 text-emerald-400" />
                <span className="text-emerald-400">ORIENTATION</span>
              </div>
              <div>HDG: {Math.abs(Math.round(deviceOrientation.alpha))}°</div>
              <div>PCH: {Math.round(deviceOrientation.beta)}°</div>
            </div>
            
            <div className="text-right">
              <p className="text-white/50 text-[10px] uppercase mb-1">Targets in view</p>
              <p className="text-white text-2xl font-light font-mono">{overheadFlights.length}</p>
            </div>
          </div>

        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default ARSkyView;
