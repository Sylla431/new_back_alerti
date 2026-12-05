var userService = require('../services/userService');

// Middleware d'autorisation : réservé aux comptes dont le rôle est "admin".
// À placer APRÈS authenticate (qui renseigne req.userSubject avec le num_tel
// ou l'email du token). Le rôle est relu en base à chaque requête, pour qu'un
// changement de rôle dans Supabase s'applique sans attendre l'expiration du JWT.
// Répond 403 si l'utilisateur n'existe pas ou n'est pas admin.
async function requireAdmin(req, res, next) {
  var subject = req.userSubject;
  if (!subject) {
    return res.status(401).json({ success: false, message: 'Authentification requise' });
  }

  try {
    var user = String(subject).indexOf('@') !== -1
      ? await userService.findByEmail(subject)
      : await userService.findByNumTel(subject);

    if (!userService.isAdmin(user)) {
      return res.status(403).json({ success: false, message: 'Accès réservé aux administrateurs' });
    }

    req.user = userService.sanitizeUser(user);
    return next();
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Vérification des droits impossible' });
  }
}

module.exports = requireAdmin;
