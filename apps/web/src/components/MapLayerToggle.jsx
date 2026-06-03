import React, { useState } from 'react';
import { Map, Mountain, Satellite, Box } from 'lucide-react';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';
import { MAP_STYLES } from '@/hooks/useMapbox';

const MapLayerToggle = ({ currentStyle, onStyleChange, map }) => {
  const [is3D, setIs3D] = useState(true);

  const toggle3D = () => {
    if (!map) return;
    const next = !is3D;
    setIs3D(next);
    map.easeTo({ pitch: next ? 45 : 0, bearing: 0, duration: 800 });
    try {
      map.setTerrain(next ? { source: 'mapbox-dem', exaggeration: 1.5 } : null);
    } catch {}
  };

  return (
    <div className="flex flex-col gap-2 items-end">
      <div className="data-panel rounded-lg p-1">
        <ToggleGroup
          type="single"
          value={currentStyle}
          onValueChange={(val) => val && onStyleChange(val)}
        >
          <ToggleGroupItem value={MAP_STYLES.TERRAIN} aria-label="Terrain view">
            <Mountain className="h-4 w-4 mr-2" />
            <span className="text-sm font-medium">Terrain</span>
          </ToggleGroupItem>
          <ToggleGroupItem value={MAP_STYLES.SATELLITE} aria-label="Satellite view">
            <Satellite className="h-4 w-4 mr-2" />
            <span className="text-sm font-medium">Satellite</span>
          </ToggleGroupItem>
          <ToggleGroupItem value={MAP_STYLES.HYBRID} aria-label="Hybrid view">
            <Map className="h-4 w-4 mr-2" />
            <span className="text-sm font-medium">Hybrid</span>
          </ToggleGroupItem>
        </ToggleGroup>
      </div>
      <button
        onClick={toggle3D}
        className={`data-panel rounded-lg px-3 py-1.5 flex items-center gap-1.5 text-xs font-semibold transition-all ${
          is3D ? 'text-cyan-400 border-cyan-500/40 bg-cyan-500/10' : 'text-muted-foreground hover:bg-accent'
        }`}
      >
        <Box className="h-3.5 w-3.5" />
        {is3D ? '3D ON' : '3D OFF'}
      </button>
    </div>
  );
};

export default MapLayerToggle;