/**
 * API Routes Aggregator
 */

const router = require('express').Router();

const rulesRoutes = require('./rules.routes');
const servicesRoutes = require('./services.routes');
const sensorsRoutes = require('./sensors.routes');

router.use('/rules', rulesRoutes);
router.use('/services', servicesRoutes);
router.use('/sensors', sensorsRoutes);

module.exports = router;
