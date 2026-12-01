const jwt = require('jsonwebtoken');
const dotenv = require('dotenv');
dotenv.config();

const JWT_SECRET = process.env.JWT_SECRET || 'sahaya_jwt_secret_key_2026_super_secure_987654321';

// Verify JWT token middleware
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded; // { id, name, email, role, preferred_language }
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token.' });
  }
};

// Role authorization middleware
const authorizeRoles = (...roles) => {
  return (req, res, next) => {
    const userRole = req.user ? req.user.role : 'Guest';
    const isAllowed = roles.includes(userRole) || (roles.includes('admin') && userRole === 'warden') || (roles.includes('warden') && userRole === 'admin');
    if (!req.user || !isAllowed) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. Role '${userRole}' is not authorized to perform this action.`
      });
    }
    next();
  };
};

module.exports = {
  verifyToken,
  authorizeRoles,
  JWT_SECRET
};
