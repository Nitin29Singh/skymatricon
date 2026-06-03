import React, { useState, useEffect } from 'react';
import { X, Plane, Radio, Clock, Wind, Cloud, PlaneTakeoff, PlaneLanding } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

const AirportDashboardPanel = ({ airport, icao, onClose }) => {
  const [isPlayingATC, setIsPlayingATC] = useState(false);
  const [metar, setMetar] = useState(null);

  // Mock fetching METAR data
  useEffect(() => {
    if (airport) {
      setMetar(`METAR ${icao} 020950Z 32015KT 10SM SCT040 BKN080 24/18 A2992 RMK AO2`);
    }
  }, [airport, icao]);

  if (!airport) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: 400, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: 400, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed right-0 top-0 h-full w-full sm:w-96 z-50 pointer-events-none"
      >
        <div className="h-full p-4 pointer-events-auto">
          <Card className="h-full data-panel overflow-y-auto">
            <CardHeader className="sticky top-0 bg-card z-10 border-b border-border">
              <div className="flex items-start justify-between">
                <div className="space-y-2">
                  <CardTitle className="text-xl font-bold">
                    {airport.name}
                  </CardTitle>
                  <p className="text-sm font-mono text-muted-foreground">{icao} / {airport.iata || 'N/A'}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  className="hover:bg-muted"
                >
                  <X className="h-5 w-5" />
                </Button>
              </div>
            </CardHeader>

            <CardContent className="space-y-6 pt-6">
              
              {/* Live ATC Audio Widget */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Radio className="h-4 w-4 text-blue-400" />
                  Live ATC Audio
                </h3>
                <div className="p-4 bg-muted/50 border border-border rounded-lg flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">{icao} Tower</span>
                    <div className="flex items-center gap-2">
                      <div className={`h-2 w-2 rounded-full ${isPlayingATC ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
                      <span className="text-xs text-muted-foreground">{isPlayingATC ? 'LIVE' : 'OFFLINE'}</span>
                    </div>
                  </div>
                  <Button 
                    variant={isPlayingATC ? 'destructive' : 'default'} 
                    size="sm"
                    className="w-full"
                    onClick={() => setIsPlayingATC(!isPlayingATC)}
                  >
                    {isPlayingATC ? 'Stop Stream' : 'Listen Live'}
                  </Button>
                  {isPlayingATC && (
                    <audio autoPlay loop className="hidden">
                      {/* Simulating ATC audio with a blank or placeholder audio source in a real app */}
                      {/* <source src="https://example.com/live-atc-stream.mp3" type="audio/mpeg" /> */}
                    </audio>
                  )}
                  {isPlayingATC && (
                    <p className="text-xs text-muted-foreground text-center animate-pulse">
                      Buffering audio stream...
                    </p>
                  )}
                </div>
              </div>

              <Separator />

              {/* Weather / METAR */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Cloud className="h-4 w-4 text-sky-400" />
                  Aviation Weather
                </h3>
                <div className="p-3 bg-muted rounded-lg font-mono text-xs text-muted-foreground break-words">
                  {metar || 'Loading METAR...'}
                </div>
              </div>

              <Separator />

              {/* Arrival / Departure Boards (Simulated) */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Clock className="h-4 w-4 text-emerald-400" />
                  Live Operations
                </h3>
                
                <div className="grid grid-cols-2 gap-4">
                  {/* Departures */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-1 text-sm font-medium text-amber-500">
                      <PlaneTakeoff className="h-4 w-4" /> Departures
                    </div>
                    <ul className="text-xs space-y-2 font-mono">
                      <li className="flex justify-between"><span>UA102</span> <span className="text-green-500">Taxi</span></li>
                      <li className="flex justify-between"><span>DL40</span> <span className="text-muted-foreground">Gate</span></li>
                      <li className="flex justify-between"><span>AA99</span> <span className="text-green-500">Climb</span></li>
                    </ul>
                  </div>

                  {/* Arrivals */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-1 text-sm font-medium text-blue-400">
                      <PlaneLanding className="h-4 w-4" /> Arrivals
                    </div>
                    <ul className="text-xs space-y-2 font-mono">
                      <li className="flex justify-between"><span>BA11</span> <span className="text-amber-500">Final</span></li>
                      <li className="flex justify-between"><span>AF22</span> <span className="text-green-500">Landed</span></li>
                      <li className="flex justify-between"><span>LH33</span> <span className="text-muted-foreground">Inbound</span></li>
                    </ul>
                  </div>
                </div>
              </div>

            </CardContent>
          </Card>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default AirportDashboardPanel;
