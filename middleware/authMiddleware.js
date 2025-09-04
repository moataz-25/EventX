const jwt = require('jsonwebtoken');

// ✅ Token verification middleware
const verifyToken = (req, res, next) => {
  const token = req.headers.authorization?.split(' ')[1];

  if (!token) return res.status(401).json({ msg: 'No token, auth denied' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded; // userId and role from token
    next();
  } catch {
    res.status(401).json({ msg: 'Token is not valid' });
  }
};

// ✅ Role-based access control middleware
const requireRole = (role) => {
  return (req, res, next) => {
    if (!req.user || req.user.role !== role) {
      return res.status(403).json({ message: 'Forbidden: Admins only' });
    }
    next();
  };
};

// ✅ Export both functions
module.exports = {
  verifyToken,
  requireRole,
};