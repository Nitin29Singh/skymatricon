import React, { memo } from 'react';
import { Plane } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const getPlaneColor = (flight) => {
  if (flight.isAlert) return 'text-red-500 animate-pulse drop-shadow-[0_0_12px_rgba(239,68,68,1)]';
  if (flight.category === 'Military') return 'text-amber-700 drop-shadow-[0_0_8px_rgba(180,83,9,0.9)]'; // Camouflage-ish
  if (flight.category === 'Commercial') return 'text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.9)]';
  if (flight.category === 'Cargo') return 'text-orange-400 drop-shadow-[0_0_8px_rgba(251,146,60,0.9)]';
  if (flight.category === 'Business Jet') return 'text-fuchsia-400 drop-shadow-[0_0_8px_rgba(232,121,249,0.9)]';
  return 'text-emerald-400 drop-shadow-[0_0_8px_rgba(52,211,153,0.9)]';
};

const FlightMarker = memo(({ flight, onClick }) => {
  const rotation = flight.heading || 0;
  const sizeClass = flight.category === 'Military' || flight.isAlert ? 'h-7 w-7' : 'h-6 w-6';

  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="relative group cursor-pointer flight-marker" onClick={onClick}>
            <div style={{ transform: `rotate(${rotation}deg)` }}>
              <Plane className={`${sizeClass} transition-colors ${getPlaneColor(flight)} fill-current`} />
            </div>
            
            {/* Always visible label with logo and name */}
            <div className="absolute top-6 left-1/2 -translate-x-1/2 bg-black/70 backdrop-blur-md border border-white/10 text-white text-[10px] px-1.5 py-0.5 rounded flex items-center gap-1.5 opacity-80 group-hover:opacity-100 whitespace-nowrap z-10 transition-all shadow-[0_0_10px_rgba(0,0,0,0.5)]">
              {flight.airline?.logo && (
                <img src={flight.airline.logo} alt={flight.airline.name} className="w-3.5 h-3.5 rounded-sm object-contain bg-white" />
              )}
              <span className="font-bold tracking-wider">
                {flight.isAlert ? '⚠️ ' : ''}
                {flight.airline ? flight.airline.name : flight.callsign}
              </span>
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="bg-card border-border z-50">
          <div className="space-y-1 aviation-data">
            <p className="font-semibold text-lg flex items-center gap-2">
              {flight.airline ? `${flight.airline.name} (${flight.callsign})` : flight.callsign}
              {flight.category === 'Military' && <span className="text-xs bg-amber-900/50 text-amber-200 px-2 py-0.5 rounded-full border border-amber-700/50">Military</span>}
            </p>
            {flight.isAlert && (
              <div className="text-red-500 font-bold text-sm mb-2 border border-red-500/30 bg-red-500/10 px-2 py-1 rounded">
                ⚠️ ALERT: {flight.alertTypes?.join(', ')}
              </div>
            )}
            <div className="text-sm text-muted-foreground space-y-0.5">
              <p>Altitude: {flight.altitude.toLocaleString()} ft</p>
              <p>Speed: {flight.speed} kts</p>
              <p>Heading: {Math.round(flight.heading)}°</p>
              <p>Category: {flight.category}</p>
            </div>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
});

FlightMarker.displayName = 'FlightMarker';

export default FlightMarker;