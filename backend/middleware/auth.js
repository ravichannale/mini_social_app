const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Requires a valid Bearer JWT. Identity is taken only from the token payload,
 * never from client-supplied user IDs.
 */
const requireAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);

    if (!user) {
      return res.status(401).json({ success: false, message: 'User no longer exists' });
    }

    req.user = { id: user._id.toString(), username: user.username, email: user.email };
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token' });
  }
};

/**
 * If a token is present and valid, attach req.user. Otherwise continue as a guest.
 * Used so the public feed can mark which posts the current user has liked.
 */
const optionalAuth = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');
    if (scheme !== 'Bearer' || !token) return next();

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findById(decoded.userId);
    if (user) {
      req.user = { id: user._id.toString(), username: user.username, email: user.email };
    }
  } catch {
    // Ignore invalid tokens on public routes
  }
  next();
};

module.exports = { requireAuth, optionalAuth };
