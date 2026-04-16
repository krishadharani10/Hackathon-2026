const jwt  = require('jsonwebtoken');
const User = require('../models/User');

/**
 * verifyToken — Bearer JWT middleware
 * Attaches the full User document to req.user
 */
const verifyToken = async (req, res, next) => {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({ message: 'Not authorized — no token provided' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user    = await User.findById(decoded.id).select('-__v');

    if (!user) {
      return res.status(401).json({ message: 'Not authorized — user no longer exists' });
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Not authorized — token is invalid or expired' });
  }
};

/**
 * requireRole(...roles) — Role-based access control middleware
 * Must be used AFTER verifyToken
 *
 * Example:
 *   router.get('/admin', verifyToken, requireRole('admin'), handler)
 *   router.get('/any',   verifyToken, requireRole('admin', 'kiosk'), handler)
 */
const requireRole = (...roles) => (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ message: 'Not authorized — authenticate first' });
  }

  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      message: `Access denied. This route requires role: ${roles.join(' or ')}`,
    });
  }

  next();
};

module.exports = { verifyToken, requireRole };
