/**
 * Sun Calculator
 * Calculates sunrise, sunset, and related astronomical times for a given location
 * Uses the suncalc library for accurate ephemeris calculations
 */

const SunCalc = require('suncalc');
const logger = require('../../utils/logger');

/**
 * Predefined locations for common cities
 * Users can reference these by name instead of providing coordinates
 */
const LOCATIONS = {
  'Saint-Etienne': { lat: 45.4397, lng: 4.3872 },
  Paris: { lat: 48.8566, lng: 2.3522 },
  Lyon: { lat: 45.764, lng: 4.8357 },
  Marseille: { lat: 43.2965, lng: 5.3698 },
  London: { lat: 51.5074, lng: -0.1278 },
  Berlin: { lat: 52.52, lng: 13.405 },
  Amsterdam: { lat: 52.3676, lng: 4.9041 },
  'New York': { lat: 40.7128, lng: -74.006 },
  Tokyo: { lat: 35.6762, lng: 139.6503 },
  Sydney: { lat: -33.8688, lng: 151.2093 },
};

/** Supported sun events from suncalc */
const SUPPORTED_EVENTS = [
  'sunrise',
  'sunset',
  'dawn',
  'dusk',
  'solarNoon',
  'goldenHour',
  'goldenHourEnd',
];

/**
 * Validate latitude and longitude values
 * @param {number} lat - Latitude (-90 to 90)
 * @param {number} lng - Longitude (-180 to 180)
 * @throws {Error} If coordinates are invalid
 */
function validateCoords(lat, lng) {
  if (typeof lat !== 'number' || typeof lng !== 'number') {
    throw new Error('Latitude and longitude must be numbers');
  }
  if (lat < -90 || lat > 90) {
    throw new Error(`Invalid latitude: ${lat}. Must be between -90 and 90`);
  }
  if (lng < -180 || lng > 180) {
    throw new Error(`Invalid longitude: ${lng}. Must be between -180 and 180`);
  }
}

/**
 * Get sun times for a location and date
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @param {Date} [date] - Date (defaults to today)
 * @returns {Object} Sun times with Date objects
 */
function getSunTimes(lat, lng, date = new Date()) {
  validateCoords(lat, lng);

  const times = SunCalc.getTimes(date, lat, lng);

  return {
    sunrise: times.sunrise,
    sunset: times.sunset,
    solarNoon: times.solarNoon,
    dawn: times.dawn,
    dusk: times.dusk,
    goldenHour: times.goldenHour,
    goldenHourEnd: times.goldenHourEnd,
  };
}

/**
 * Get delay in milliseconds until a specific sun event
 * If the event has already passed today, calculates for tomorrow
 *
 * @param {string} event - Sun event name (e.g. 'sunrise', 'sunset', 'dawn', 'dusk')
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @param {number} [offsetMinutes=0] - Offset in minutes (positive = after, negative = before)
 * @returns {{ delayMs: number, eventTime: Date, isToday: boolean }}
 */
function getDelayUntilSunEvent(event, lat, lng, offsetMinutes = 0) {
  if (!SUPPORTED_EVENTS.includes(event)) {
    throw new Error(`Unsupported sun event: "${event}". Supported: ${SUPPORTED_EVENTS.join(', ')}`);
  }

  validateCoords(lat, lng);

  const now = new Date();
  let times = getSunTimes(lat, lng, now);
  let eventTime = times[event];

  if (!eventTime || isNaN(eventTime.getTime())) {
    throw new Error(
      `Could not calculate "${event}" for coordinates (${lat}, ${lng}). This may occur at extreme latitudes.`
    );
  }

  // Apply offset in minutes
  const offsetMs = offsetMinutes * 60 * 1000;
  eventTime = new Date(eventTime.getTime() + offsetMs);

  // If event already passed today, calculate for tomorrow
  let isToday = true;
  if (eventTime <= now) {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    times = getSunTimes(lat, lng, tomorrow);
    eventTime = new Date(times[event].getTime() + offsetMs);
    isToday = false;
  }

  const delayMs = eventTime.getTime() - now.getTime();

  logger.debug(
    {
      event,
      eventTime: eventTime.toISOString(),
      delayMs,
      delayHours: (delayMs / 3600000).toFixed(2),
      isToday,
      offsetMinutes,
      coords: { lat, lng },
    },
    'Calculated sun event delay'
  );

  return { delayMs, eventTime, isToday };
}

/**
 * Get next occurrence of a sun event
 * @param {string} event - Sun event type
 * @param {number} lat - Latitude
 * @param {number} lng - Longitude
 * @param {number} [offsetMinutes=0] - Offset in minutes
 * @returns {Date} Next event time
 */
function getNextSunEvent(event, lat, lng, offsetMinutes = 0) {
  const { eventTime } = getDelayUntilSunEvent(event, lat, lng, offsetMinutes);
  return eventTime;
}

/**
 * Resolve a location string to coordinates
 * Supports: predefined city names, "lat,lng" format, or {lat, lng} objects
 *
 * @param {string|Object} location - Location name, "lat,lng" string, or {lat, lng} object
 * @returns {{ lat: number, lng: number }}
 */
function getLocationCoords(location) {
  // Already an object with coords
  if (typeof location === 'object' && location !== null) {
    if (typeof location.lat === 'number' && typeof location.lng === 'number') {
      validateCoords(location.lat, location.lng);
      return location;
    }
    throw new Error('Location object must have numeric "lat" and "lng" properties');
  }

  if (typeof location === 'string') {
    const trimmed = location.trim();

    // Check predefined locations (case-insensitive)
    const match = Object.keys(LOCATIONS).find((key) => key.toLowerCase() === trimmed.toLowerCase());
    if (match) {
      return LOCATIONS[match];
    }

    // Try to parse "lat,lng" format
    const parts = trimmed.split(',').map((p) => parseFloat(p.trim()));
    if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
      validateCoords(parts[0], parts[1]);
      return { lat: parts[0], lng: parts[1] };
    }

    logger.warn(
      { location: trimmed, availableLocations: Object.keys(LOCATIONS) },
      'Unknown location, defaulting to Saint-Etienne'
    );
  }

  // Default fallback
  return LOCATIONS['Saint-Etienne'];
}

/**
 * List all predefined location names
 * @returns {string[]} Array of location names
 */
function getAvailableLocations() {
  return Object.keys(LOCATIONS);
}

module.exports = {
  getSunTimes,
  getDelayUntilSunEvent,
  getNextSunEvent,
  getLocationCoords,
  getAvailableLocations,
  LOCATIONS,
  SUPPORTED_EVENTS,
};
