/**
 * API Routes Aggregator
 */

const router = require('express').Router();

const rulesRoutes = require('./rules.routes');
const servicesRoutes = require('./services.routes');

router.use('/rules', rulesRoutes);
router.use('/services', servicesRoutes);

module.exports = router;
