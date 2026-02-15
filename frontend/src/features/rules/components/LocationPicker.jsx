import { useState, useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Input } from '@/shared/components/ui/Input';

// Leaflet marker icon (Vite bundling breaks default)
const markerIcon = new L.Icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function MapUpdater({ lat, lon }) {
  const map = useMap();
  useEffect(() => {
    if (lat && lon) map.flyTo([lat, lon], 12, { duration: 1 });
  }, [lat, lon, map]);
  return null;
}

export default function LocationPicker({ location, onChange, error }) {
  const [query, setQuery] = useState(location?.name || '');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const containerRef = useRef(null);
  const abortRef = useRef(null);

  const lat = location?.lat || 45.4397;
  const lon = location?.lon || 4.3872;
  const hasLocation = !!location?.lat;

  const searchLocation = useMemo(() => {
    let timerId;
    return (q) => {
      clearTimeout(timerId);

      if (!q || q.trim().length < 2) {
        setResults([]);
        setShowResults(false);
        return;
      }

      timerId = setTimeout(async () => {
        if (abortRef.current) abortRef.current.abort();
        const controller = new AbortController();
        abortRef.current = controller;

        setSearching(true);
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=5&addressdetails=1`,
            { signal: controller.signal },
          );
          const data = await res.json();
          const mapped = data.map((r) => ({
            lat: parseFloat(r.lat),
            lon: parseFloat(r.lon),
            name: r.display_name.split(',').slice(0, 3).join(','),
            fullName: r.display_name,
          }));
          setResults(mapped);
          setShowResults(mapped.length > 0);
        } catch (err) {
          if (err.name !== 'AbortError') {
            setResults([]);
          }
        } finally {
          setSearching(false);
        }
      }, 600);
    };
  }, []);

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const handleInputChange = (e) => {
    const val = e.target.value;
    setQuery(val);
    searchLocation(val);
  };

  const handleSelect = (result) => {
    setQuery(result.name);
    setShowResults(false);
    setResults([]);
    onChange({ lat: result.lat, lon: result.lon, name: result.name });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;

        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`,
          );
          const data = await res.json();
          const name =
            data.address?.city ||
            data.address?.town ||
            data.address?.village ||
            data.display_name?.split(',').slice(0, 2).join(',') ||
            'My Location';

          setQuery(name);
          onChange({ lat: latitude, lon: longitude, name });
        } catch {
          setQuery('My Location');
          onChange({ lat: latitude, lon: longitude, name: 'My Location' });
        }
      },
      () => {},
    );
  };

  useEffect(() => {
    if (!showResults) return;
    const handleClick = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowResults(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showResults]);

  return (
    <div className="space-y-3">
      <div ref={containerRef} className="relative z-[1000]">
        <div className="flex gap-2">
          <div className="flex-1">
            <Input
              label="Location"
              placeholder="Search for a city..."
              value={query}
              onChange={handleInputChange}
              onFocus={() => results.length > 0 && setShowResults(true)}
              error={error}
            />
          </div>

          <button
            type="button"
            onClick={handleUseMyLocation}
            className="mt-[26px] flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-emerald-400"
            title="Use my current location"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
            </svg>
          </button>
        </div>

        {showResults && results.length > 0 && (
          <div className="absolute left-0 right-0 z-50 mt-1 max-h-48 overflow-y-auto rounded-xl border border-white/[0.08] bg-[#161b22] py-1 shadow-xl shadow-black/40">
            {results.map((r, i) => (
              <button
                key={`${r.lat}-${r.lon}-${i}`}
                type="button"
                onClick={() => handleSelect(r)}
                className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-sm text-slate-300 transition-colors hover:bg-white/[0.06] hover:text-white"
              >
                <svg className="h-4 w-4 shrink-0 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                </svg>
                <span className="truncate">{r.name}</span>
              </button>
            ))}
          </div>
        )}

        {searching && (
          <p className="mt-1 text-xs text-slate-500">Searching...</p>
        )}
      </div>

      {hasLocation && (
        <div className="relative z-0 overflow-hidden rounded-xl border border-white/[0.08]">
          <MapContainer
            center={[lat, lon]}
            zoom={12}
            style={{ height: '200px', width: '100%' }}
            scrollWheelZoom={false}
            zoomControl={true}
          >
            <TileLayer
              attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />
            <Marker position={[lat, lon]} icon={markerIcon} />
            <MapUpdater lat={lat} lon={lon} />
          </MapContainer>
          <div className="bg-white/[0.02] px-3 py-2">
            <p className="text-xs text-slate-400">Weather in this area</p>
          </div>
        </div>
      )}
    </div>
  );
}
