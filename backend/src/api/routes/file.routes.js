/**
 * File Service Routes
 * /api/file
 */

const router = require('express').Router();
const fileController = require('../controllers/file.controller');

// CSV Operations
router.post('/csv', fileController.writeToCSV);
router.get('/csv', fileController.listCSVFiles);
router.get('/csv/:filePath', fileController.readCSV);
router.delete('/csv/:filePath', fileController.deleteCSV);

// File Info
router.get('/info/:filePath', fileController.getFileInfo);

// Test endpoint
router.post('/test', fileController.testCSVWrite);

module.exports = router;