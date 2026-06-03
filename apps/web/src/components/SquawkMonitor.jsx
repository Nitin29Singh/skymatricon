import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, Radio, X, ChevronDown, ChevronUp } from 'lucide-react';

// Squawk code definitions
const SQUAWK_CODES = {
  '7500': { label: 'HIJACK', color: 'text-red-400', bg: 'bg-red-500/20 border-red-500/50', icon: '🚨', severity: 'CRITICAL' },
  '7600': { label: 'RADIO FAILURE', color: 'text-yellow-400', bg: 'bg-yellow-500/20 border-yellow-500/50', icon: '📻', severity: 'WARNING' },
  '7700': { label: 'EMERGENCY', color: 'text-orange-400', bg: 'bg-orange-500/20 border-orange-500/50', icon: '🆘', severity: 'EMERGENCY' },
  '7777': { label: 'MILITARY INTERCEPTION', color: 'text-purple-400', bg: 'bg-purple-500/20 border-purple-500/50', icon: '✈️', severity: 'MILITARY' },
};

const SquawkMonitor = ({ flights, onFlightSelect }) => {
  const [isExpanded, setIsExpanded] = useState(true);
  const [dismissed, setDismissed] = useState(new Set());
  const prevAlertsRef = useRef(new Set());
  const [newAlert, setNewAlert] = useState(false);

  // Find flights with special squawk codes
  const squawkAlerts = flights.filter(f => {
    if (dismissed.has(f.icao24)) return false;
    return f.isAlert && f.alertTypes?.some(t => t.includes('Emergency'));
  });

  // Also add simulated emergency squawk demo flights for visibility
  const allAlerts = squawkAlerts;

  useEffect(() => {
    const currentIds = new Set(allAlerts.map(f => f.icao24));
    const hasNew = [...currentIds].some(id => !prevAlertsRef.current.has(id));
    if (hasNew) {
      setNewAlert(true);
      setTimeout(() => setNewAlert(false), 3000);
    }
    prevAlertsRef.current = currentIds;
  }, [allAlerts]);

  if (allAlerts.length === 0) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium">
        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
        <Radio className="w-3.5 h-3.5" />
        <span>Squawk Monitor: All Clear</span>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={`rounded-xl overflow-hidden border ${newAlert ? 'shadow-[0_0_20px_rgba(239,68,68,0.4)]' : ''}`}
      style={{ background: 'rgba(15,10,10,0.95)', borderColor: 'rgba(239,68,68,0.4)' }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-3 py-2 cursor-pointer"
        style={{ background: 'rgba(239,68,68,0.15)' }}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          <motion.div
            animate={{ scale: [1, 1.2, 1] }}
            transition={{ repeat: Infinity, duration: 1 }}
          >
            <AlertTriangle className="w-4 h-4 text-red-400" />
          </motion.div>
          <span className="text-red-400 font-bold text-xs tracking-wider uppercase">
            Squawk Alerts ({allAlerts.length})
          </span>
        </div>
        {isExpanded ? <ChevronUp className="w-3.5 h-3.5 text-red-400" /> : <ChevronDown className="w-3.5 h-3.5 text-red-400" />}
      </div>

      {/* Alert List */}
      <AnimatePresence>
        {isExpanded && (
          <motion.div
            initial={{ height: 0 }}
            animate={{ height: 'auto' }}
            exit={{ height: 0 }}
            className="overflow-hidden"
          >
            <div className="p-2 space-y-1.5 max-h-48 overflow-y-auto">
              {allAlerts.map(flight => {
                const squawkInfo = SQUAWK_CODES['7700']; // default emergency
                return (
                  <motion.div
                    key={flight.icao24}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 10 }}
                    className={`flex items-center justify-between p-2 rounded-lg border ${squawkInfo.bg} cursor-pointer hover:brightness-110 transition-all`}
                    onClick={() => onFlightSelect && onFlightSelect(flight.icao24)}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{squawkInfo.icon}</span>
                      <div>
                        <p className={`text-xs font-bold ${squawkInfo.color}`}>{flight.callsign}</p>
                        <p className="text-[10px] text-white/50">{flight.alertTypes?.join(' · ')}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${squawkInfo.bg} ${squawkInfo.color} border`}>
                        {squawkInfo.severity}
                      </span>
                      <button
                        onClick={(e) => { e.stopPropagation(); setDismissed(prev => new Set([...prev, flight.icao24])); }}
                        className="text-white/30 hover:text-white/70 transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};

export default SquawkMonitor;
