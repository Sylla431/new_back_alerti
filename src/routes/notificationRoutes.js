var express = require('express');
var notificationController = require('../controllers/notificationController');
var authenticate = require('../middlewares/authenticate');

var router = express.Router();

// Endpoints sensibles (push de masse, tests, stats) : authentification requise
router.get('/test-push', authenticate, notificationController.testPush);
router.get('/test-push/:localite', authenticate, notificationController.testPushLocalite);
router.get('/stats', authenticate, notificationController.stats);
router.post('/send', authenticate, notificationController.sendCustom);

module.exports = router;
