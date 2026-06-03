import React, { useState, useEffect } from 'react';
import { X, Star, Plus, Trash2, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

const WatchlistPanel = ({ flights, visible, onClose, onFlightSelect }) => {
  const [watchlist, setWatchlist] = useState([]);
  const [newEntry, setNewEntry] = useState('');

  // Load from local storage
  useEffect(() => {
    try {
      const saved = localStorage.getItem('skymatricon_watchlist');
      if (saved) setWatchlist(JSON.parse(saved));
    } catch (e) {
      console.error('Failed to load watchlist', e);
    }
  }, []);

  // Save to local storage
  const saveWatchlist = (newList) => {
    setWatchlist(newList);
    localStorage.setItem('skymatricon_watchlist', JSON.stringify(newList));
  };

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newEntry.trim()) return;
    const entry = newEntry.trim().toUpperCase();
    if (!watchlist.includes(entry)) {
      saveWatchlist([...watchlist, entry]);
    }
    setNewEntry('');
  };

  const handleRemove = (entryToRemove) => {
    saveWatchlist(watchlist.filter(e => e !== entryToRemove));
  };

  // Find active flights matching watchlist
  const activeWatchedFlights = flights.filter(f => 
    watchlist.includes(f.callsign?.toUpperCase()) || 
    watchlist.includes(f.icao24?.toUpperCase()) ||
    watchlist.includes(f.registration?.toUpperCase())
  );

  if (!visible) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ x: -400, opacity: 0 }}
        animate={{ x: 0, opacity: 1 }}
        exit={{ x: -400, opacity: 0 }}
        transition={{ type: 'spring', damping: 25, stiffness: 200 }}
        className="fixed left-0 top-0 h-full w-full sm:w-80 z-50 pointer-events-none pt-24 pl-4 pb-4"
      >
        <Card className="h-full data-panel overflow-y-auto pointer-events-auto bg-card shadow-xl border-border backdrop-blur-md bg-opacity-95">
          <CardHeader className="sticky top-0 bg-card z-10 border-b border-border pb-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Star className="h-5 w-5 text-yellow-400 fill-yellow-400" />
                <CardTitle className="text-lg font-bold">Watchlist</CardTitle>
              </div>
              <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8">
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            <form onSubmit={handleAdd} className="flex gap-2">
              <Input
                placeholder="Callsign or ICAO (e.g. UAE1)"
                value={newEntry}
                onChange={(e) => setNewEntry(e.target.value)}
                className="bg-muted"
              />
              <Button type="submit" size="icon">
                <Plus className="h-4 w-4" />
              </Button>
            </form>

            {/* Active Matches */}
            {activeWatchedFlights.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-xs font-semibold text-emerald-400 uppercase tracking-wider flex items-center gap-2">
                  <AlertCircle className="h-3 w-3" /> Live Now
                </h3>
                <div className="space-y-2">
                  {activeWatchedFlights.map(f => (
                    <div 
                      key={f.icao24} 
                      className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center justify-between cursor-pointer hover:bg-emerald-500/20 transition-colors"
                      onClick={() => onFlightSelect(f.icao24)}
                    >
                      <div>
                        <div className="font-bold text-emerald-400">{f.callsign || 'UNKNOWN'}</div>
                        <div className="text-xs text-muted-foreground font-mono">{f.icao24} • {f.altitude}ft</div>
                      </div>
                      <Plane className="h-4 w-4 text-emerald-400" />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Watchlist Entries */}
            <div className="space-y-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Tracked Targets
              </h3>
              {watchlist.length === 0 ? (
                <p className="text-sm text-muted-foreground italic">Watchlist is empty.</p>
              ) : (
                <div className="space-y-2">
                  {watchlist.map(entry => (
                    <div key={entry} className="flex items-center justify-between p-2 bg-muted/50 rounded-md border border-border">
                      <span className="font-mono text-sm font-medium">{entry}</span>
                      <Button variant="ghost" size="icon" onClick={() => handleRemove(entry)} className="h-6 w-6 text-muted-foreground hover:text-red-400">
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </CardContent>
        </Card>
      </motion.div>
    </AnimatePresence>
  );
};

export default WatchlistPanel;
