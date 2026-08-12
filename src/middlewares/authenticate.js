var jwtService = require('../services/jwtService');

// Middleware d'authentification JWT.
// Vérifie l'en-tête Authorization: Bearer <token>, puis attache
// le sujet du token (num_tel ou email) à req.userSubject.
// Répond 401 si le token est absent ou invalide.
function authenticate(req, res, next) {
  var authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Authentification requise'
    });
  }

  var token = authHeader.slice(7);
  try {
    var subject = jwtService.extractSubjectLoose(token);
    if (!subject) {
      return res.status(401).json({ success: false, message: 'Token invalide' });
    }
    req.userSubject = subject;
    return next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Token invalide' });
  }
}

module.exports = authenticate;
