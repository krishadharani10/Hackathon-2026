const jwt = require('jsonwebtoken');

/**
 * Generates a signed JWT for a user
 * @param {string} userId - Mongoose ObjectId
 * @param {string} role   - passenger | admin | kiosk
 * @returns {string} JWT token
 */
const generateToken = (userId, role) => {
  return jwt.sign(
    { id: userId, role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );
};

module.exports = generateToken;
