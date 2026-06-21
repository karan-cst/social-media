import User from '../models/User.js';
import CustomError from '../utils/CustomError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendTokens, clearTokens } from '../services/tokenService.js';
import jwt from 'jsonwebtoken';

// Helper to parse cookies from headers
const parseCookies = (cookieHeader) => {
  const cookies = {};
  if (!cookieHeader) return cookies;
  cookieHeader.split(';').forEach((cookie) => {
    const parts = cookie.split('=');
    cookies[parts[0].trim()] = (parts[1] || '').trim();
  });
  return cookies;
};

// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
export const registerUser = asyncHandler(async (req, res, next) => {
  const { fullName, username, email, password } = req.body;

  // Check if username or email already exists
  const existingEmail = await User.findOne({ email });
  if (existingEmail) {
    throw new CustomError('Email already registered', 400, [{ field: 'email', message: 'Email already registered' }]);
  }

  const existingUsername = await User.findOne({ username });
  if (existingUsername) {
    throw new CustomError('Username already taken', 400, [{ field: 'username', message: 'Username already taken' }]);
  }

  // Create user
  const user = await User.create({
    fullName,
    username,
    email,
    password, // Will be hashed by mongoose pre-save hook
  });

  sendTokens(res, user, 201);
});

// @desc    Auth user & get token
// @route   POST /api/auth/login
// @access  Public
export const loginUser = asyncHandler(async (req, res, next) => {
  const { usernameOrEmail, password } = req.body;

  // Find user by email or username
  const user = await User.findOne({
    $or: [{ email: usernameOrEmail }, { username: usernameOrEmail }],
  });

  if (!user || !(await user.matchPassword(password))) {
    throw new CustomError('Invalid credentials', 401);
  }

  sendTokens(res, user, 200);
});

// @desc    Logout user / clear cookies
// @route   POST /api/auth/logout
// @access  Public
export const logoutUser = asyncHandler(async (req, res, next) => {
  clearTokens(res);
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
});

// @desc    Refresh JWT token
// @route   POST /api/auth/refresh
// @access  Public
export const refreshAccessToken = asyncHandler(async (req, res, next) => {
  let refreshToken;

  if (req.headers.cookie) {
    const cookies = parseCookies(req.headers.cookie);
    refreshToken = cookies.refreshToken;
  }

  if (!refreshToken) {
    throw new CustomError('Refresh token not found', 401);
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await User.findById(decoded.id);

    if (!user) {
      throw new CustomError('User not found associated with this token', 401);
    }

    // Generate new access and refresh tokens (token rotation)
    sendTokens(res, user, 200);
  } catch (error) {
    throw new CustomError('Refresh token expired or invalid', 401);
  }
});

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
export const getMe = asyncHandler(async (req, res, next) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});
