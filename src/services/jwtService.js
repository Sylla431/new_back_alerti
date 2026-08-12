var jwt = require('jsonwebtoken');
var env = require('../config/env');

function getSecret() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET non configurée : définissez la variable d\'environnement JWT_SECRET');
  }
  return env.jwtSecret;
}

function getSigningKey() {
  var secret = getSecret();
  try {
    return Buffer.from(secret, 'base64');
  } catch (error) {
    return Buffer.from(secret);
  }
}

function generateToken(subject) {
  return jwt.sign({}, getSigningKey(), {
    algorithm: 'HS256',
    subject: String(subject),
    expiresIn: '365d'
  });
}

function extractSubject(token) {
  var decoded = jwt.verify(token, getSigningKey(), { algorithms: ['HS256'] });
  return decoded.sub || decoded.subject;
}

function extractSubjectLoose(token) {
  try {
    return extractSubject(token);
  } catch (error) {
    // Compatibilité avec l'ancien extractUsername Java (clé brute, non décodée base64)
    var decoded = jwt.verify(token, getSecret(), { algorithms: ['HS256'] });
    return decoded.sub || decoded.subject;
  }
}

module.exports = {
  generateToken: generateToken,
  extractSubject: extractSubject,
  extractSubjectLoose: extractSubjectLoose
};
