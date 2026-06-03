import { useEffect, useRef, useState, useCallback } from 'react';
import 'mapbox-gl/dist/mapbox-gl.css';

export const MAP_STYLES = {
  TERRAIN: 'mapbox://styles/mapbox/outdoors-v12',
  SATELLITE: 'mapbox://styles/mapbox/satellite-v9',
  HYBRID: 'mapbox://styles/mapbox/satellite-streets-v12',
};

export const useMapbox = () => {
  const mapContainerRef = useRef(null);
  const mapRef = useRef(null);
  const mapboxglRef = useRef(null);
  const markersRef = useRef(new Map());
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState(null);
  const [currentStyle, setCurrentStyle] = useState(MAP_STYLES.TERRAIN);

  useEffect(() => {
    if (mapRef.current) return;

    let isMounted = true;

    const initializeMap = async () => {
      try {
        // Dynamically import mapbox-gl to avoid ESLint default export issues
        const mapboxglModule = await import('mapbox-gl');
        const mapboxgl = mapboxglModule.default || mapboxglModule;
        mapboxglRef.current = mapboxgl;

        if (!isMounted) return;

        // Use environment variable for token
        mapboxgl.accessToken = import.meta.env.VITE_MAPBOX_TOKEN || '';

        const map = new mapboxgl.Map({
          container: mapContainerRef.current,
          style: currentStyle,
          center: [0, 20],
          zoom: 2.5,
          pitch: 45,
          bearing: 0,
          antialias: true,
        });

        map.addControl(new mapboxgl.NavigationControl(), 'top-right');
        map.addControl(new mapboxgl.ScaleControl(), 'bottom-left');

        map.on('load', () => {
          if (isMounted) {
            setMapLoaded(true);
            setMapError(null);
          }
        });

        map.on('style.load', () => {
          try {
            if (!map.getSource('mapbox-dem')) {
              map.addSource('mapbox-dem', {
                'type': 'raster-dem',
                'url': 'mapbox://mapbox.mapbox-terrain-dem-v1',
                'tileSize': 512,
                'maxzoom': 14
              });
            }
            map.setTerrain({ 'source': 'mapbox-dem', 'exaggeration': 1.5 });
          } catch (err) {
            console.warn('Failed to initialize 3D terrain. Map will continue to function without it.', err);
          }
        });

        map.on('error', (e) => {
          const errorMessage = e?.error?.message || e?.message || 'Unknown map error';
          console.error('Mapbox error:', errorMessage);
          
          if (errorMessage.includes('token') || errorMessage.includes('Unauthorized')) {
            if (isMounted) setMapError('Invalid Mapbox token. Please check your configuration.');
          }
        });

        mapRef.current = map;
      } catch (err) {
        console.error('Error initializing Mapbox:', err?.message || 'Unknown initialization error');
        if (isMounted) setMapError('Failed to initialize map');
      }
    };

    initializeMap();

    return () => {
      isMounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, [currentStyle]);

  const setMapStyle = useCallback((styleUrl) => {
    if (!mapRef.current) return;
    setCurrentStyle(styleUrl);
    mapRef.current.setStyle(styleUrl);
  }, []);

  const addMarker = useCallback((id, lngLat, element, onClick) => {
    if (!mapRef.current || !mapboxglRef.current) return;

    const mapboxgl = mapboxglRef.current;
    const existingMarker = markersRef.current.get(id);
    
    if (existingMarker) {
      existingMarker.remove();
    }

    const marker = new mapboxgl.Marker({
      element,
      anchor: 'center',
    })
      .setLngLat(lngLat)
      .addTo(mapRef.current);

    if (onClick) {
      element.addEventListener('click', onClick);
    }

    markersRef.current.set(id, marker);
    return marker;
  }, []);

  const updateMarker = useCallback((id, lngLat) => {
    const marker = markersRef.current.get(id);
    if (marker) {
      marker.setLngLat(lngLat);
    }
  }, []);

  const removeMarker = useCallback((id) => {
    const marker = markersRef.current.get(id);
    if (marker) {
      marker.remove();
      markersRef.current.delete(id);
    }
  }, []);

  const flyTo = useCallback((lngLat, zoom = 10) => {
    if (mapRef.current) {
      mapRef.current.flyTo({
        center: lngLat,
        zoom,
        duration: 2000,
        essential: true,
      });
    }
  }, []);

  const toggle3DMode = useCallback((enable) => {
    if (!mapRef.current) return;
    if (enable) {
      mapRef.current.easeTo({
        pitch: 75,
        bearing: -30,
        duration: 2000
      });
    } else {
      mapRef.current.easeTo({
        pitch: 45,
        bearing: 0,
        duration: 2000
      });
    }
  }, []);

  return {
    mapContainerRef,
    map: mapRef.current,
    mapLoaded,
    mapError,
    currentStyle,
    setMapStyle,
    addMarker,
    updateMarker,
    removeMarker,
    flyTo,
    toggle3DMode,
  };
};