var express = require('express');
var notificationController = require('../controllers/notificationController');
var authenticate = require('../middlewares/authenticate');
var requireAdmin = require('../middlewares/requireAdmin');

var router = express.Router();

// Push de masse, tests et stats : réservé aux administrateurs (role = admin dans users).
router.get('/test-push', authenticate, requireAdmin, notificationController.testPush);
router.get('/test-push/:localite', authenticate, requireAdmin, notificationController.testPushLocalite);
router.get('/stats', authenticate, requireAdmin, notificationController.stats);
router.post('/send', authenticate, requireAdmin, notificationController.sendCustom);

module.exports = router;
