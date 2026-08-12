var express = require('express');
var sosController = require('../controllers/sosController');
var authenticate = require('../middlewares/authenticate');

var router = express.Router();

// Création : signalement authentifié (auth requise) vs anonyme (public par conception)
router.post('/signal', authenticate, sosController.creerSignalement);
router.post('/signal-anonyme', sosController.creerSignalementAnonyme);

// Lecture/modification de données personnelles (GPS, photos, téléphone) : auth requise
router.get('/signaux', authenticate, sosController.obtenirTousSignalements);
router.get('/signaux/user/:userId', authenticate, sosController.obtenirSignalementsUtilisateur);
router.get('/signal/:id', authenticate, sosController.obtenirSignalementParId);
router.patch('/signal/:id/statut', authenticate, sosController.mettreAJourStatut);
router.get('/statistiques', authenticate, sosController.obtenirStatistiques);
router.get('/urgents', authenticate, sosController.obtenirUrgents);

// Listes de référence statiques : publiques
router.get('/types-urgence', sosController.obtenirTypesUrgence);
router.get('/priorites', sosController.obtenirPriorites);
router.get('/statuts', sosController.obtenirStatuts);

module.exports = router;
