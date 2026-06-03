import React, { memo } from 'react';
import { Radio } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';

const AirportMarker = memo(({ airport, icao, onClick }) => {
  return (
    <TooltipProvider delayDuration={200}>
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="cursor-pointer z-20" onClick={onClick}>
            <div className="relative">
              <Radio className="h-6 w-6 text-primary/80 hover:text-primary transition-colors drop-shadow-md bg-background/50 rounded-full p-0.5" />
              <div className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-primary rounded-full animate-pulse shadow-sm" />
            </div>
          </div>
        </TooltipTrigger>
        <TooltipContent side="top" className="bg-card border-border z-50">
          <div className="space-y-1">
            <p className="font-semibold">{airport.name}</p>
            <p className="text-sm text-muted-foreground">
              {icao} / {airport.iata}
            </p>
          </div>
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
});

AirportMarker.displayName = 'AirportMarker';

export default AirportMarker;