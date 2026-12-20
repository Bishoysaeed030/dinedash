/**
 * Prints a long-lived admin token for this service to use when it calls the
 * Table Service.
 *
 *   node scripts/make-service-token.js
 *
 * Copy the output into SERVICE_TOKEN in .env. Use the same JWT_SECRET as the
 * Authentication Service, otherwise the Table Service will reject it.
 */
const jwt = require('jsonwebtoken');

const secret = process.env.JWT_SECRET || 'change-me-shared-jwt-secret';
const token = jwt.sign(
  { sub: 'reservation-service', email: 'service@dinedash.local', role: 'admin' },
  secret,
  { expiresIn: '365d' },
);

console.log(token);
