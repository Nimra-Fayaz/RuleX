/**
 * File Service
 * Handles file operations like writing to CSV
 */

const fs = require('fs').promises;
const path = require('path');
const { createObjectCsvWriter } = require('csv-writer');
const logger = require('../../utils/logger');

class FileService {
  constructor() {
    this.defaultStoragePath = path.join(__dirname, '../../../storage');
    this.ensureStorageDirectory();
  }

  /**
   * Ensure storage directory exists
   */
  async ensureStorageDirectory() {
    try {
      await fs.mkdir(this.defaultStoragePath, { recursive: true });
      logger.info({ path: this.defaultStoragePath }, 'Storage directory ready');
    } catch (error) {
      logger.error({ error }, 'Failed to create storage directory');
    }
  }

  /**
   * Write data to CSV file
   * @param {Object} config - Configuration
   * @param {string} config.filePath - Relative file path (e.g., 'temperature.csv')
   * @param {Object} data - Data to write (from trigger)
   * @param {boolean} config.includeTimestamp - Auto-add timestamp (default: true)
   * @param {Array} config.headers - Optional custom headers
   * @returns {Promise<Object>} Result with file path and status
   */
  async writeToCSV(config, data) {
    try {
      const {
        filePath,
        includeTimestamp = true,
        headers = null,
      } = config;

      // Validate inputs
      if (!filePath) {
        throw new Error('filePath is required');
      }

      if (!data || typeof data !== 'object') {
        throw new Error('data must be an object');
      }

      // Build full file path
      const fullPath = path.join(this.defaultStoragePath, filePath);
      const directory = path.dirname(fullPath);

      // Ensure directory exists
      await fs.mkdir(directory, { recursive: true });

      // Add timestamp if enabled
      const rowData = {
        ...(includeTimestamp && { timestamp: new Date().toISOString() }),
        ...data,
      };

      // Check if file exists to determine if we need headers
      let fileExists = false;
      try {
        await fs.access(fullPath);
        fileExists = true;
      } catch {
        fileExists = false;
      }

      // Determine headers
      let csvHeaders;
      if (headers) {
        // Use provided headers
        csvHeaders = headers.map(h => 
          typeof h === 'string' ? { id: h, title: h } : h
        );
      } else {
        // Auto-generate from data keys
        csvHeaders = Object.keys(rowData).map(key => ({
          id: key,
          title: key,
        }));
      }

      // Create CSV writer
      const csvWriter = createObjectCsvWriter({
        path: fullPath,
        header: csvHeaders,
        append: fileExists, // Append if file exists
      });

      // Write the record
      await csvWriter.writeRecords([rowData]);

      logger.info(
        { filePath: fullPath, data: rowData },
        'Data written to CSV'
      );

      return {
        success: true,
        filePath: fullPath,
        relativePath: filePath,
        rowData,
        fileExists: fileExists,
        message: 'Data written to CSV successfully',
      };
    } catch (error) {
      logger.error({ error, config, data }, 'Failed to write to CSV');
      throw error;
    }
  }

  /**
   * Read CSV file
   * @param {string} filePath - Relative file path
   * @param {number} limit - Max rows to return (default: 100)
   * @returns {Promise<Array>} Array of rows
   */
  async readCSV(filePath, limit = 100) {
    try {
      const fullPath = path.join(this.defaultStoragePath, filePath);
      const fileContent = await fs.readFile(fullPath, 'utf-8');
      
      // Simple CSV parsing (for more complex CSVs, use csv-parser)
      const lines = fileContent.trim().split('\n');
      const headers = lines[0].split(',');
      
      const rows = lines.slice(1, limit + 1).map(line => {
        const values = line.split(',');
        const row = {};
        headers.forEach((header, index) => {
          row[header] = values[index];
        });
        return row;
      });

      return rows;
    } catch (error) {
      logger.error({ error, filePath }, 'Failed to read CSV');
      throw error;
    }
  }

  /**
   * List all CSV files in storage
   * @returns {Promise<Array>} Array of file names
   */
  async listCSVFiles() {
    try {
      const files = await fs.readdir(this.defaultStoragePath);
      return files.filter(file => file.endsWith('.csv'));
    } catch (error) {
      logger.error({ error }, 'Failed to list CSV files');
      throw error;
    }
  }

  /**
   * Delete CSV file
   * @param {string} filePath - Relative file path
   * @returns {Promise<Object>} Deletion result
   */
  async deleteCSV(filePath) {
    try {
      const fullPath = path.join(this.defaultStoragePath, filePath);
      await fs.unlink(fullPath);
      
      logger.info({ filePath: fullPath }, 'CSV file deleted');
      
      return {
        success: true,
        message: 'File deleted successfully',
      };
    } catch (error) {
      logger.error({ error, filePath }, 'Failed to delete CSV');
      throw error;
    }
  }

  /**
   * Get file info
   * @param {string} filePath - Relative file path
   * @returns {Promise<Object>} File statistics
   */
  async getFileInfo(filePath) {
    try {
      const fullPath = path.join(this.defaultStoragePath, filePath);
      const stats = await fs.stat(fullPath);
      
      return {
        path: fullPath,
        relativePath: filePath,
        size: stats.size,
        created: stats.birthtime,
        modified: stats.mtime,
        exists: true,
      };
    } catch (error) {
      if (error.code === 'ENOENT') {
        return {
          relativePath: filePath,
          exists: false,
        };
      }
      throw error;
    }
  }
}

module.exports = new FileService();