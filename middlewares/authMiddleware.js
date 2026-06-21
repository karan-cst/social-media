import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import CustomError from '../utils/CustomError.js';

// Simple cookie parser helper
const parseCookies = (cookieHeader) => {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach((cookie) => {
    const parts = cookie.split('=');
    cookies[parts[0].trim()] = (parts[1] || '').trim();
  });
  return cookies;
};

export const protect = async (req, res, next) => {
  console.log('\n[AUTH MIDDLEWARE] Received request method:', req.method, 'to URL:', req.originalUrl);
  let token;
  
  // 1. Check Authorization Header
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
    console.log('[AUTH MIDDLEWARE] Found Bearer token in headers');
  } 
  // 2. Check Cookies as fallback
  else if (req.headers.cookie) {
    const cookies = parseCookies(req.headers.cookie);
    if (cookies.accessToken) {
      token = cookies.accessToken;
      console.log('[AUTH MIDDLEWARE] Found accessToken token in cookies');
    }
  }

  if (!token) {
    console.log('[AUTH MIDDLEWARE] Authorization failed: No token provided in headers or cookies.');
    return next(new CustomError('Not authorized, no token provided', 401));
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_ACCESS_SECRET);
    console.log('[AUTH MIDDLEWARE] Token successfully verified. Decoded user ID:', decoded.id);
    
    req.user = await User.findById(decoded.id).select('-password');
    if (!req.user) {
      console.log('[AUTH MIDDLEWARE] Authorization failed: User not found in database.');
      return next(new CustomError('Not authorized, user not found', 401));
    }
    
    console.log('[AUTH MIDDLEWARE] Access granted to user:', req.user.username);
    next();
  } catch (error) {
    console.log('[AUTH MIDDLEWARE] Token verification failed:', error.message);
    let message = 'Not authorized, token failed';
    if (error.name === 'TokenExpiredError') {
      message = 'Token expired';
    }
    return next(new CustomError(message, 401));
  }
};
