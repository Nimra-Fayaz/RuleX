/**
 * Weather API Functions
 * Handles communication with the weather backend service
 */

import client from './client';

const WEATHER_BASE = '/weather';

export const weatherApi = {
  /**
   * Get current weather data
   * @param {string} location - Location name (city, coordinates, etc.)
   * @returns {Promise<Object>} Weather data object
   */
  getCurrent: async (location) => {
    const params = location ? { location } : {};
    const { data } = await client.get(`${WEATHER_BASE}/current`, { params });
    return data.data;
  },

  /**
   * Geocode a location string to coordinates
   * @param {string} location - Location to geocode
   * @returns {Promise<Object>} Coordinates { lat, lng, name, country }
   */
  geocode: async (location) => {
    const { data } = await client.get(`${WEATHER_BASE}/geocode`, {
      params: { location },
    });
    return data.data;
  },

  /**
   * Get available weather triggers
   * @returns {Promise<Array>} Array of weather triggers
   */
  getTriggers: async () => {
    const { data } = await client.get(`${WEATHER_BASE}/triggers`);
    return data.data;
  },

  /**
   * Get cache statistics
   * @returns {Promise<Object>} Cache stats
   */
  getCacheStats: async () => {
    const { data } = await client.get(`${WEATHER_BASE}/cache/stats`);
    return data.data;
  },
};

