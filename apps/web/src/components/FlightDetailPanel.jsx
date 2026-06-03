import React from 'react';
import { X, Plane, MapPin, Navigation, Gauge, TrendingUp, Clock, Leaf } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';

const FlightDetailPanel = ({ flight, onClose }) => {
  if (!flight) return null;

  const getCategoryColor = (category) => {
    switch (category) {
      case 'Commercial': return 'bg-primary/20 text-primary border-primary/30';
      case 'Cargo': return 'bg-amber-500/20 text-amber-500 border-amber-500/30';
      case 'Military': return 'bg-red-500/20 text-red-500 border-red-500/30';
      case 'Business Jet': return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
      case 'Private Jet': return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
      default: return 'bg-muted text-muted-foreground border-border';
    }
  };

  const getEmissionsEstimate = (category) => {
    switch (category) {
      case 'Commercial': return '9,000 kg/hr';
      case 'Cargo': return '12,000 kg/hr';
      case 'Military': return '7,500 kg/hr';
      case 'Business Jet': return '2,500 kg/hr';
      case 'Private Jet': return '1,800 kg/hr';
      default: return '3,500 kg/hr';
    }
  };

  const DataRow = ({ icon: Icon, label, value, unit }) => (
    <div className="flex items-center justify-between py-2">
      <div className="flex items-center gap-2 text-muted-foreground">
        <Icon className="h-4 w-4" />
        <span className="text-sm">{label}</span>
      </div>
      <span className="font-semibold aviation-data">
        {value}
        {unit && <span className="text-muted-foreground ml-1">{unit}</span>}
      </span>
    </div>
  );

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
                  <CardTitle className="text-2xl font-bold">
                    {flight.callsign}
                  </CardTitle>
                  <Badge className={getCategoryColor(flight.category)}>
                    {flight.category}
                  </Badge>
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
              {/* Aircraft Information */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Aircraft
                </h3>
                <div className="space-y-1">
                  <DataRow
                    icon={Plane}
                    label="Registration"
                    value={flight.registration}
                  />
                  <DataRow
                    icon={MapPin}
                    label="Origin"
                    value={flight.originCountry}
                  />
                </div>
              </div>

              <Separator />

              {/* Position Data */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Position
                </h3>
                <div className="space-y-1">
                  <DataRow
                    icon={MapPin}
                    label="Latitude"
                    value={flight.latitude.toFixed(4)}
                    unit="°"
                  />
                  <DataRow
                    icon={MapPin}
                    label="Longitude"
                    value={flight.longitude.toFixed(4)}
                    unit="°"
                  />
                  <DataRow
                    icon={TrendingUp}
                    label="Altitude"
                    value={flight.altitude.toLocaleString()}
                    unit="ft"
                  />
                </div>
              </div>

              <Separator />

              {/* Flight Data */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Flight data
                </h3>
                <div className="space-y-1">
                  <DataRow
                    icon={Gauge}
                    label="Speed"
                    value={flight.speed}
                    unit="kts"
                  />
                  <DataRow
                    icon={Navigation}
                    label="Heading"
                    value={Math.round(flight.heading)}
                    unit="°"
                  />
                  <DataRow
                    icon={TrendingUp}
                    label="Vertical rate"
                    value={flight.verticalRate > 0 ? `+${flight.verticalRate}` : flight.verticalRate}
                    unit="ft/min"
                  />
                </div>
              </div>

              <Separator />

              {/* Carbon Emissions */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                  <Leaf className="h-4 w-4 text-emerald-500" />
                  Environmental Impact
                </h3>
                <div className="space-y-1">
                  <DataRow
                    icon={Leaf}
                    label="Est. CO2 Emissions"
                    value={getEmissionsEstimate(flight.category)}
                    unit=""
                  />
                </div>
              </div>

              <Separator />

              {/* Additional Info */}
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">
                  Status
                </h3>
                <div className="flex items-center gap-2">
                  <div className="status-indicator bg-green-500" />
                  <span className="text-sm">Live tracking</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span>Last update: {new Date(flight.lastContact * 1000).toLocaleTimeString()}</span>
                </div>
              </div>

              {/* ICAO24 */}
              <div className="p-3 bg-muted rounded-lg">
                <p className="text-xs text-muted-foreground mb-1">ICAO24 Address</p>
                <p className="font-mono text-sm">{flight.icao24}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default FlightDetailPanel;