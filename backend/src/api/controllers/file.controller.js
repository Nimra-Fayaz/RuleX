/**
 * File Service Controller
 * HTTP handlers for file service operations
 */

const asyncHandler = require('../../utils/asyncHandler');
const fileService = require('../../services/file');

/**
 * Write data to CSV
 * POST /api/file/csv
 */
exports.writeToCSV = asyncHandler(async (req, res) => {
  const { filePath, data, includeTimestamp, headers } = req.body;

  if (!filePath) {
    return res.status(400).json({
      success: false,
      error: 'filePath is required',
    });
  }

  if (!data) {
    return res.status(400).json({
      success: false,
      error: 'data is required',
    });
  }

  const result = await fileService.writeToCSV(
    { filePath, includeTimestamp, headers },
    data
  );

  res.status(201).json({
    success: true,
    data: result,
    message: 'Data written to CSV successfully',
  });
});

/**
 * Read CSV file
 * GET /api/file/csv/:filePath
 */
exports.readCSV = asyncHandler(async (req, res) => {
  const filePath = req.params.filePath;
  const limit = parseInt(req.query.limit) || 100;

  const rows = await fileService.readCSV(filePath, limit);

  res.json({
    success: true,
    data: rows,
    count: rows.length,
  });
});

/**
 * List all CSV files
 * GET /api/file/csv
 */
exports.listCSVFiles = asyncHandler(async (req, res) => {
  const files = await fileService.listCSVFiles();

  res.json({
    success: true,
    data: files,
    count: files.length,
  });
});

/**
 * Get file info
 * GET /api/file/info/:filePath
 */
exports.getFileInfo = asyncHandler(async (req, res) => {
  const filePath = req.params.filePath;
  const info = await fileService.getFileInfo(filePath);

  res.json({
    success: true,
    data: info,
  });
});

/**
 * Delete CSV file
 * DELETE /api/file/csv/:filePath
 */
exports.deleteCSV = asyncHandler(async (req, res) => {
  const filePath = req.params.filePath;
  const result = await fileService.deleteCSV(filePath);

  res.json({
    success: true,
    message: result.message,
  });
});

/**
 * Test CSV write with sample data
 * POST /api/file/test
 */
exports.testCSVWrite = asyncHandler(async (req, res) => {
  // Sample temperature data
  const sampleData = {
    temperature: 22.5,
    humidity: 65,
    sensorId: 'temp-sensor-01',
  };

  const result = await fileService.writeToCSV(
    {
      filePath: 'test/sample.csv',
      includeTimestamp: true,
    },
    sampleData
  );

  res.status(201).json({
    success: true,
    data: result,
    message: 'Test data written successfully',
  });
});