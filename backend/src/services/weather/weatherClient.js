/**
 * Weather API Client
 * Handles communication with OpenWeatherMap API
 * Features: Caching, Retry Logic, Geocoding
 */

const axios = require('axios');
const NodeCache = require('node-cache');
const logger = require('../../utils/logger');
const { weatherConfig } = require('../../config/weather.config');

// Initialize cache
const cache = new NodeCache({
  stdTTL: weatherConfig.cacheTTL,
  checkperiod: 60, // Check for expired keys every 60 seconds
});

// Create axios instance with default config
const apiClient = axios.create({
  baseURL: weatherConfig.baseUrl,
  timeout: weatherConfig.timeout,
  params: {
    appid: weatherConfig.apiKey,
    units: weatherConfig.units,
  },
});

/**
 * Sleep utility for retry delays
 * @param {number} ms - Milliseconds to sleep
 */
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Retry wrapper with exponential backoff
 * @param {Function} fn - Async function to retry
 * @param {number} retries - Number of retries
 * @param {number} delay - Initial delay in ms
 */
async function withRetry(fn, retries = weatherConfig.maxRetries, delay = weatherConfig.retryDelay) {
  let lastError;
  
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      
      // Don't retry on 4xx errors (client errors)
      if (error.response && error.response.status >= 400 && error.response.status < 500) {
        throw error;
      }
      
      if (attempt < retries) {
        const backoffDelay = delay * Math.pow(2, attempt - 1);
        logger.warn({
          attempt,
          maxRetries: retries,
          nextRetryIn: backoffDelay,
          error: error.message,
        }, 'Weather API request failed, retrying...');
        await sleep(backoffDelay);
      }
    }
  }
  
  throw lastError;
}

/**
 * Get coordinates for a location using Geocoding API
 * @param {string} location - City name (e.g., "Saint-Etienne,FR")
 * @returns {Promise<{lat: number, lon: number, name: string, country: string}>}
 */
async function geocode(location) {
  const cacheKey = `geo:${location.toLowerCase()}`;
  
  // Check cache first
  const cached = cache.get(cacheKey);
  if (cached) {
    logger.debug({ location, cached: true }, 'Geocoding cache hit');
    return cached;
  }

  const response = await withRetry(async () => {
    return await apiClient.get('/geo/1.0/direct', {
      params: {
        q: location,
        limit: 1,
      },
    });
  });

  if (!response.data || response.data.length === 0) {
    throw new Error(`Location not found: ${location}`);
  }

  const result = {
    lat: response.data[0].lat,
    lon: response.data[0].lon,
    name: response.data[0].name,
    country: response.data[0].country,
    state: response.data[0].state || null,
  };

  // Cache for longer (geocoding data doesn't change)
  cache.set(cacheKey, result, 86400); // 24 hours
  
  logger.debug({ location, result }, 'Geocoding completed');
  return result;
}

/**
 * Fetch current weather data
 * @param {string} [location] - Location string or use default
 * @returns {Promise<Object>} Weather data
 */
async function fetchCurrentWeather(location = weatherConfig.defaultLocation) {
  const startTime = Date.now();
  
  // Get coordinates
  const coords = await geocode(location);
  const cacheKey = `weather:${coords.lat}:${coords.lon}`;
  
  // Check cache first
  const cached = cache.get(cacheKey);
  if (cached) {
    logger.debug({
      location,
      cached: true,
      duration: Date.now() - startTime,
    }, 'Weather cache hit');
    return cached;
  }

  // Fetch from API
  const response = await withRetry(async () => {
    return await apiClient.get('/data/2.5/weather', {
      params: {
        lat: coords.lat,
        lon: coords.lon,
      },
    });
  });

  const rawData = response.data;
  
  // Transform and normalize the response
  const weatherData = {
    // Location info
    location: {
      name: coords.name,
      country: coords.country,
      state: coords.state,
      coordinates: {
        lat: coords.lat,
        lon: coords.lon,
      },
    },
    
    // Temperature data
    temperature: {
      current: rawData.main.temp,
      feelsLike: rawData.main.feels_like,
      min: rawData.main.temp_min,
      max: rawData.main.temp_max,
      unit: weatherConfig.units === 'metric' ? '°C' : '°F',
    },
    
    // Atmospheric data
    atmosphere: {
      humidity: rawData.main.humidity,
      pressure: rawData.main.pressure,
      seaLevel: rawData.main.sea_level || null,
      groundLevel: rawData.main.grnd_level || null,
    },
    
    // Wind data
    wind: {
      speed: rawData.wind.speed,
      direction: rawData.wind.deg,
      gust: rawData.wind.gust || null,
      unit: weatherConfig.units === 'metric' ? 'm/s' : 'mph',
    },
    
    // Visibility and clouds
    visibility: rawData.visibility, // meters
    clouds: rawData.clouds.all, // percentage
    
    // Weather condition
    condition: {
      main: rawData.weather[0].main,
      description: rawData.weather[0].description,
      icon: rawData.weather[0].icon,
      id: rawData.weather[0].id,
    },
    
    // Sun times (converted to ISO strings)
    sun: {
      sunrise: new Date(rawData.sys.sunrise * 1000).toISOString(),
      sunset: new Date(rawData.sys.sunset * 1000).toISOString(),
    },
    
    // Metadata
    timestamp: new Date(rawData.dt * 1000).toISOString(),
    fetchedAt: new Date().toISOString(),
    
    // Raw data for trigger evaluation (flat structure)
    raw: {
      'main.temp': rawData.main.temp,
      'main.feels_like': rawData.main.feels_like,
      'main.temp_min': rawData.main.temp_min,
      'main.temp_max': rawData.main.temp_max,
      'main.humidity': rawData.main.humidity,
      'main.pressure': rawData.main.pressure,
      'main.sea_level': rawData.main.sea_level || null,
      'main.grnd_level': rawData.main.grnd_level || null,
      'wind.speed': rawData.wind.speed,
      'wind.deg': rawData.wind.deg,
      'visibility': rawData.visibility,
      'clouds.all': rawData.clouds.all,
      'weather[0].main': rawData.weather[0].main,
    },
  };

  // Cache the result
  cache.set(cacheKey, weatherData);
  
  logger.info({
    location,
    temp: weatherData.temperature.current,
    condition: weatherData.condition.main,
    duration: Date.now() - startTime,
  }, 'Weather data fetched');

  return weatherData;
}

/**
 * Clear weather cache
 */
function clearCache() {
  cache.flushAll();
  logger.info('Weather cache cleared');
}

/**
 * Get cache statistics
 */
function getCacheStats() {
  return cache.getStats();
}

module.exports = {
  fetchCurrentWeather,
  geocode,
  clearCache,
  getCacheStats,
};
