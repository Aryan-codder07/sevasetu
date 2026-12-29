// ============================================================
// JWT Helper (utils/jwt.js)
// JWT (JSON Web Token) ek digital ID card jaisa hota hai.
// Login ke baad server user ko ek token deta hai (24 ghante valid).
// ============================================================

const jwt = require('jsonwebtoken');

// User ke login karne par naya JWT token banata hai
const signToken = (user) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured in server/.env');
  }
  return jwt.sign(
    {
      // Token ke andar sirf zaruri safe details rakhte hain (password kabhi nahi!)
      id: user._id.toString(),
      role: user.role, // 'customer' | 'vendor' | 'admin'
      email: user.email,
    },
    process.env.JWT_SECRET, // Secret key jisse server token par sign karta hai
    {
      expiresIn: process.env.JWT_EXPIRES_IN || '24h', // Token 24 ghante baad expire hoga
    }
  );
};

// Aane wale request ka JWT token asli hai ya fake/expired — ye check karta hai
const verifyToken = (token) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not configured in server/.env');
  }
  return jwt.verify(token, process.env.JWT_SECRET);
};

module.exports = {
  signToken,
  verifyToken,
};
