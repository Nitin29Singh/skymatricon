import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { BarChart2, Globe, TrendingUp, ChevronDown, ChevronUp, Plane, Shield, Package, Zap } from 'lucide-react';

const StatCard = ({ icon: Icon, label, value, color, sub }) => (
  <div className="flex items-center gap-3 p-2.5 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)' }}>
    <div className={`p-1.5 rounded-md ${color}`}>
      <Icon className="w-3.5 h-3.5 text-white" />
    </div>
    <div className="flex-1 min-w-0">
      <p className="text-[10px] text-white/50 uppercase tracking-wide truncate">{label}</p>
      <p className="text-sm font-bold text-white tabular-nums">{value}</p>
    </div>
    {sub && <span className="text-[10px] text-white/40 shrink-0">{sub}</span>}
  </div>
);

const MiniBar = ({ label, value, max, color }) => (
  <div className="space-y-1">
    <div className="flex justify-between items-center">
      <span className="text-[10px] text-white/60 truncate">{label}</span>
      <span className="text-[10px] font-bold text-white tabular-nums ml-2">{value}</span>
    </div>
    <div className="h-1 rounded-full bg-white/10 overflow-hidden">
      <motion.div
        initial={{ width: 0 }}
        animate={{ width: `${Math.min(100, (value / max) * 100)}%` }}
        transition={{ duration: 0.8, ease: 'easeOut' }}
        className="h-full rounded-full"
        style={{ background: color }}
      />
    </div>
  </div>
);

const GlobalStatsDashboard = ({ flights, visible, onClose }) => {
  const [tab, setTab] = useState('overview');

  const stats = useMemo(() => {
    if (!flights.length) return null;

    const airborne = flights.filter(f => !f.onGround);
    const commercial = airborne.filter(f => f.category === 'Commercial');
    const cargo = airborne.filter(f => f.category === 'Cargo');
    const military = airborne.filter(f => f.category === 'Military');
    const private_ = airborne.filter(f => ['Private Jet', 'Business Jet', 'General Aviation'].includes(f.category));
    const alerts = airborne.filter(f => f.isAlert);

    const avgAlt = airborne.reduce((sum, f) => sum + (f.altitude || 0), 0) / (airborne.length || 1);
    const avgSpeed = airborne.reduce((sum, f) => sum + (f.speed || 0), 0) / (airborne.length || 1);
    const maxAlt = Math.max(...airborne.map(f => f.altitude || 0));
    const maxSpeed = Math.max(...airborne.map(f => f.speed || 0));

    // Country breakdown
    const countries = {};
    airborne.forEach(f => {
      const c = f.originCountry || 'Unknown';
      countries[c] = (countries[c] || 0) + 1;
    });
    const topCountries = Object.entries(countries)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5);

    // Altitude distribution
    const low = airborne.filter(f => f.altitude < 10000).length;
    const mid = airborne.filter(f => f.altitude >= 10000 && f.altitude < 30000).length;
    const high = airborne.filter(f => f.altitude >= 30000).length;

    return {
      total: airborne.length, commercial: commercial.length, cargo: cargo.length,
      military: military.length, private: private_.length, alerts: alerts.length,
      avgAlt: Math.round(avgAlt).toLocaleString(), avgSpeed: Math.round(avgSpeed),
      maxAlt: Math.round(maxAlt).toLocaleString(), maxSpeed: Math.round(maxSpeed),
      topCountries, low, mid, high,
    };
  }, [flights]);

  if (!visible || !stats) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: -320, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -320, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed left-4 top-1/2 -translate-y-1/2 w-64 z-40 rounded-2xl overflow-hidden shadow-2xl"
        style={{
          background: 'rgba(8, 14, 28, 0.95)',
          border: '1px solid rgba(6, 182, 212, 0.2)',
          backdropFilter: 'blur(20px)',
        }}
      >
        {/* Header */}
        <div className="px-4 py-3 flex items-center justify-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          <div className="flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-cyan-400" />
            <span className="text-white font-bold text-sm">Live Stats</span>
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          </div>
          <button onClick={onClose} className="text-white/30 hover:text-white/70 text-xs transition-colors">✕</button>
        </div>

        {/* Tabs */}
        <div className="flex" style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}>
          {[['overview', 'Overview'], ['countries', 'Countries'], ['altitude', 'Altitude']].map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              className={`flex-1 py-2 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
                tab === key ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-white/40 hover:text-white/70'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Content */}
        <div className="p-3 space-y-2">
          {tab === 'overview' && (
            <>
              <StatCard icon={Globe} label="Total Airborne" value={stats.total.toLocaleString()} color="bg-cyan-500/30" />
              <StatCard icon={Plane} label="Commercial" value={stats.commercial.toLocaleString()} color="bg-blue-500/30" sub={`${Math.round((stats.commercial/stats.total)*100)}%`} />
              <StatCard icon={Package} label="Cargo" value={stats.cargo.toLocaleString()} color="bg-orange-500/30" sub={`${Math.round((stats.cargo/stats.total)*100)}%`} />
              <StatCard icon={Shield} label="Military" value={stats.military.toLocaleString()} color="bg-amber-600/30" sub={`${Math.round((stats.military/stats.total)*100)}%`} />
              {stats.alerts > 0 && (
                <StatCard icon={Zap} label="Active Alerts" value={stats.alerts} color="bg-red-500/40" />
              )}
              <div className="pt-1" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div className="text-center p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)' }}>
                    <p className="text-[10px] text-white/40">Avg Alt</p>
                    <p className="text-xs font-bold text-cyan-400">{stats.avgAlt} ft</p>
                  </div>
                  <div className="text-center p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)' }}>
                    <p className="text-[10px] text-white/40">Avg Speed</p>
                    <p className="text-xs font-bold text-cyan-400">{stats.avgSpeed} kts</p>
                  </div>
                  <div className="text-center p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)' }}>
                    <p className="text-[10px] text-white/40">Max Alt</p>
                    <p className="text-xs font-bold text-purple-400">{stats.maxAlt} ft</p>
                  </div>
                  <div className="text-center p-2 rounded-lg" style={{ background: 'rgba(255,255,255,0.04)' }}>
                    <p className="text-[10px] text-white/40">Max Speed</p>
                    <p className="text-xs font-bold text-purple-400">{stats.maxSpeed} kts</p>
                  </div>
                </div>
              </div>
            </>
          )}

          {tab === 'countries' && (
            <div className="space-y-3 pt-1">
              <p className="text-[10px] text-white/40 uppercase tracking-wider">Top Origin Countries</p>
              {stats.topCountries.map(([country, count], i) => (
                <MiniBar
                  key={country}
                  label={country}
                  value={count}
                  max={stats.topCountries[0][1]}
                  color={i === 0 ? '#06b6d4' : i === 1 ? '#8b5cf6' : i === 2 ? '#f59e0b' : '#10b981'}
                />
              ))}
            </div>
          )}

          {tab === 'altitude' && (
            <div className="space-y-3 pt-1">
              <p className="text-[10px] text-white/40 uppercase tracking-wider">Altitude Distribution</p>
              <MiniBar label="Low (<10k ft)" value={stats.low} max={stats.total} color="#10b981" />
              <MiniBar label="Mid (10k–30k ft)" value={stats.mid} max={stats.total} color="#f59e0b" />
              <MiniBar label="High (>30k ft)" value={stats.high} max={stats.total} color="#06b6d4" />
              <div className="mt-3 p-3 rounded-lg text-center" style={{ background: 'rgba(6,182,212,0.08)', border: '1px solid rgba(6,182,212,0.2)' }}>
                <p className="text-[10px] text-white/50">Cruising altitude record</p>
                <p className="text-lg font-bold text-cyan-400">{stats.maxAlt} ft</p>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default GlobalStatsDashboard;
