var express = require('express');
var sensorController = require('../controllers/sensorController');
var authenticate = require('../middlewares/authenticate');

var router = express.Router();

// Lecture (données carte) : publique
router.get('/', sensorController.getAllSensors);
// Provisionnement d'un dispositif : auth requise
router.post('/adddispo', authenticate, sensorController.addDispositive);
router.get('/:id/history', sensorController.getSensorHistory);
router.get('/:id/history-by-date', sensorController.getHistoryByDate);

module.exports = router;
