/**
 * Prints a demo token for the browser.
 *
 *   node scripts/make-token.js              # customer token
 *   node scripts/make-token.js admin        # admin token
 *
 * Paste the output into the "Access token" box on the Book a table page.
 * Use the same JWT_SECRET as the Authentication Service.
 */
const jwt = require('jsonwebtoken');

const role = process.argv[2] === 'admin' ? 'admin' : 'customer';
const secret = process.env.JWT_SECRET || 'change-me-shared-jwt-secret';

console.log(
  jwt.sign(
    { sub: 'demo-' + role, email: role + '@dinedash.local', role },
    secret,
    { expiresIn: '7d' },
  ),
);
