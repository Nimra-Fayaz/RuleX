/**
 * WeatherDisplay Component
 * Displays current weather data with a visually striking design
 */

import { useState } from 'react';
import { useCurrentWeather } from '@/shared/hooks/useWeather';
import { Spinner } from '@/shared/components/feedback/Loader';

// Weather condition to icon mapping
const WEATHER_ICONS = {
  Clear: (
    <svg className="h-16 w-16" viewBox="0 0 24 24" fill="none">
      <circle cx="12" cy="12" r="4" className="fill-amber-400" />
      <g className="stroke-amber-400" strokeWidth="2" strokeLinecap="round">
        <line x1="12" y1="1" x2="12" y2="3" />
        <line x1="12" y1="21" x2="12" y2="23" />
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64" />
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78" />
        <line x1="1" y1="12" x2="3" y2="12" />
        <line x1="21" y1="12" x2="23" y2="12" />
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36" />
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22" />
      </g>
    </svg>
  ),
  Clouds: (
    <svg className="h-16 w-16" viewBox="0 0 24 24" fill="none">
      <path
        d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"
        className="fill-slate-400"
      />
    </svg>
  ),
  Rain: (
    <svg className="h-16 w-16" viewBox="0 0 24 24" fill="none">
      <path
        d="M16 13V21M8 13V21M12 15V23"
        className="stroke-sky-400"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M18 8h-1.26A8 8 0 1 0 9 16h9a5 5 0 0 0 0-10z"
        className="fill-slate-500"
      />
    </svg>
  ),
  Drizzle: (
    <svg className="h-16 w-16" viewBox="0 0 24 24" fill="none">
      <path
        d="M8 19v2M8 13v2M16 19v2M16 13v2M12 21v2M12 15v2"
        className="stroke-sky-300"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M18 8h-1.26A8 8 0 1 0 9 16h9a5 5 0 0 0 0-10z"
        className="fill-slate-400"
      />
    </svg>
  ),
  Thunderstorm: (
    <svg className="h-16 w-16" viewBox="0 0 24 24" fill="none">
      <path d="M13 10l-2 4h3l-2 4" className="stroke-amber-400" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path
        d="M18 6h-1.26A8 8 0 1 0 9 14h9a5 5 0 0 0 0-10z"
        className="fill-slate-600"
      />
    </svg>
  ),
  Snow: (
    <svg className="h-16 w-16" viewBox="0 0 24 24" fill="none">
      <g className="stroke-sky-200" strokeWidth="2" strokeLinecap="round">
        <line x1="12" y1="2" x2="12" y2="22" />
        <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
        <line x1="19.07" y1="4.93" x2="4.93" y2="19.07" />
        <line x1="2" y1="12" x2="22" y2="12" />
      </g>
    </svg>
  ),
  Mist: (
    <svg className="h-16 w-16" viewBox="0 0 24 24" fill="none">
      <g className="stroke-slate-400" strokeWidth="2" strokeLinecap="round">
        <line x1="3" y1="8" x2="21" y2="8" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="3" y1="16" x2="21" y2="16" />
      </g>
    </svg>
  ),
  Fog: (
    <svg className="h-16 w-16" viewBox="0 0 24 24" fill="none">
      <g className="stroke-slate-400" strokeWidth="2" strokeLinecap="round">
        <line x1="3" y1="8" x2="21" y2="8" />
        <line x1="3" y1="12" x2="21" y2="12" />
        <line x1="3" y1="16" x2="21" y2="16" />
      </g>
    </svg>
  ),
};

// Get gradient based on weather condition
function getWeatherGradient(condition) {
  const gradients = {
    Clear: 'from-amber-500/20 via-orange-500/10 to-rose-500/5',
    Clouds: 'from-slate-500/20 via-slate-400/10 to-slate-300/5',
    Rain: 'from-sky-600/20 via-blue-500/10 to-slate-500/5',
    Drizzle: 'from-sky-400/20 via-slate-400/10 to-slate-300/5',
    Thunderstorm: 'from-slate-700/30 via-purple-500/10 to-slate-600/5',
    Snow: 'from-sky-200/20 via-slate-200/10 to-white/5',
    Mist: 'from-slate-400/20 via-slate-300/10 to-slate-200/5',
    Fog: 'from-slate-400/20 via-slate-300/10 to-slate-200/5',
  };
  return gradients[condition] || gradients.Clear;
}

// Format temperature with degree symbol
function formatTemp(temp) {
  if (temp === undefined || temp === null) return '--';
  return `${Math.round(temp)}`;
}

// Format time from ISO string or Unix timestamp
function formatTime(time) {
  if (!time) return '--:--';
  const date = typeof time === 'number' ? new Date(time * 1000) : new Date(time);
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Wind direction to compass
function getWindDirection(degrees) {
  if (degrees === undefined || degrees === null) return '--';
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(degrees / 45) % 8;
  return directions[index];
}

export default function WeatherDisplay({ location, compact = false, className = '' }) {
  const [customLocation, setCustomLocation] = useState(location || '');
  const [queryLocation, setQueryLocation] = useState(location || '');

  const { data: weather, isLoading, isError, error, refetch } = useCurrentWeather(
    queryLocation || undefined,
    { enabled: true }
  );

  const handleLocationSubmit = (e) => {
    e.preventDefault();
    setQueryLocation(customLocation);
  };

  // Loading state
  if (isLoading) {
    return (
      <div className={`rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 ${className}`}>
        <div className="flex items-center justify-center py-8">
          <Spinner size="lg" />
          <span className="ml-3 text-slate-400">Loading weather data...</span>
        </div>
      </div>
    );
  }

  // Error state
  if (isError) {
    return (
      <div className={`rounded-2xl border border-red-500/20 bg-red-500/5 p-6 ${className}`}>
        <div className="text-center">
          <div className="mb-3 text-red-400">
            <svg className="mx-auto h-10 w-10" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5}
                d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
          </div>
          <p className="text-sm text-red-400">{error?.message || 'Failed to load weather data'}</p>
          <button
            onClick={() => refetch()}
            className="mt-3 text-sm text-slate-400 hover:text-white transition-colors"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  // No data state
  if (!weather) {
    return (
      <div className={`rounded-2xl border border-white/[0.06] bg-white/[0.02] p-6 ${className}`}>
        <div className="text-center py-4">
          <p className="text-slate-500">No weather data available</p>
        </div>
      </div>
    );
  }

  const condition = weather.condition?.main || 'Clear';
  const weatherIcon = WEATHER_ICONS[condition] || WEATHER_ICONS.Clear;
  const gradient = getWeatherGradient(condition);

  // Compact version for dashboard widget
  if (compact) {
    return (
      <div className={`group relative overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5 transition-all duration-300 hover:border-white/[0.1] hover:bg-white/[0.04] ${className}`}>
        <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${gradient}`} />
        
        <div className="relative flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="scale-75 -ml-2">{weatherIcon}</div>
            <div>
              <p className="text-3xl font-bold text-white">
                {formatTemp(weather.temperature?.current)}
                <span className="text-lg text-slate-400">°C</span>
              </p>
              <p className="text-sm text-slate-400 capitalize">
                {weather.condition?.description || condition}
              </p>
            </div>
          </div>
          
          <div className="text-right">
            <p className="text-sm font-medium text-white">{weather.location?.name || 'Unknown'}</p>
            <p className="text-xs text-slate-500">{weather.location?.country || ''}</p>
          </div>
        </div>
      </div>
    );
  }

  // Full version
  return (
    <div className={`relative overflow-hidden rounded-2xl border border-white/[0.06] bg-white/[0.02] ${className}`}>
      {/* Background gradient */}
      <div className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${gradient}`} />
      
      {/* Decorative elements */}
      <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/[0.02] blur-2xl" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-white/[0.02] blur-2xl" />

      <div className="relative p-6">
        {/* Header with location search */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold text-white">Current Weather</h3>
            <p className="text-sm text-slate-500">
              {weather.location?.name || 'Unknown Location'}
              {weather.location?.country && `, ${weather.location.country}`}
            </p>
          </div>
          
          <form onSubmit={handleLocationSubmit} className="flex gap-2">
            <input
              type="text"
              value={customLocation}
              onChange={(e) => setCustomLocation(e.target.value)}
              placeholder="Change location..."
              className="h-8 rounded-lg border border-white/[0.08] bg-white/[0.04] px-3 text-sm text-white placeholder-slate-500 focus:border-emerald-500/50 focus:outline-none focus:ring-1 focus:ring-emerald-500/50"
            />
            <button
              type="submit"
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.08] bg-white/[0.04] text-slate-400 transition-colors hover:bg-white/[0.08] hover:text-white"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </button>
          </form>
        </div>

        {/* Main weather display */}
        <div className="flex items-center gap-6">
          <div className="flex-shrink-0">{weatherIcon}</div>
          
          <div className="flex-1">
            <div className="flex items-baseline gap-2">
              <span className="text-5xl font-bold text-white">
                {formatTemp(weather.temperature?.current)}
              </span>
              <span className="text-2xl text-slate-400">°C</span>
            </div>
            <p className="mt-1 text-lg capitalize text-slate-300">
              {weather.condition?.description || condition}
            </p>
            <p className="text-sm text-slate-500">
              Feels like {formatTemp(weather.temperature?.feelsLike)}°C
            </p>
          </div>

          <div className="hidden sm:block text-right">
            <div className="text-sm text-slate-400">
              <span className="text-emerald-400">{formatTemp(weather.temperature?.max)}°</span>
              <span className="mx-1">/</span>
              <span className="text-sky-400">{formatTemp(weather.temperature?.min)}°</span>
            </div>
            <p className="mt-1 text-xs text-slate-500">High / Low</p>
          </div>
        </div>

        {/* Weather details grid */}
        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl bg-white/[0.03] p-3">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Humidity</p>
            <p className="mt-1 text-lg font-semibold text-white">
              {weather.atmosphere?.humidity ?? '--'}
              <span className="text-sm text-slate-400">%</span>
            </p>
          </div>
          
          <div className="rounded-xl bg-white/[0.03] p-3">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Wind</p>
            <p className="mt-1 text-lg font-semibold text-white">
              {weather.wind?.speed?.toFixed(1) ?? '--'}
              <span className="text-sm text-slate-400"> m/s</span>
              <span className="ml-1 text-sm text-slate-500">
                {getWindDirection(weather.wind?.direction)}
              </span>
            </p>
          </div>
          
          <div className="rounded-xl bg-white/[0.03] p-3">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Pressure</p>
            <p className="mt-1 text-lg font-semibold text-white">
              {weather.atmosphere?.pressure ?? '--'}
              <span className="text-sm text-slate-400"> hPa</span>
            </p>
          </div>
          
          <div className="rounded-xl bg-white/[0.03] p-3">
            <p className="text-xs font-medium uppercase tracking-wider text-slate-500">Visibility</p>
            <p className="mt-1 text-lg font-semibold text-white">
              {weather.visibility ? (weather.visibility / 1000).toFixed(1) : '--'}
              <span className="text-sm text-slate-400"> km</span>
            </p>
          </div>
        </div>

        {/* Sunrise/Sunset */}
        <div className="mt-4 flex items-center justify-center gap-8 rounded-xl bg-white/[0.03] p-3">
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
            </svg>
            <div>
              <p className="text-xs text-slate-500">Sunrise</p>
              <p className="text-sm font-medium text-white">{formatTime(weather.sun?.sunrise)}</p>
            </div>
          </div>
          
          <div className="h-8 w-px bg-white/[0.08]" />
          
          <div className="flex items-center gap-2">
            <svg className="h-5 w-5 text-orange-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
            </svg>
            <div>
              <p className="text-xs text-slate-500">Sunset</p>
              <p className="text-sm font-medium text-white">{formatTime(weather.sun?.sunset)}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

