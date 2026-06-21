import User from '../models/User.js';
import Post from '../models/Post.js';
import CustomError from '../utils/CustomError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// @desc    Get user profile details
// @route   GET /api/users/profile
// @access  Private
export const getUserProfile = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new CustomError('User not found', 404);
  }

  // Calculate total posts count
  const totalPostsCount = await Post.countDocuments({ authorId: req.user._id });

  res.status(200).json({
    success: true,
    user: {
      _id: user._id,
      fullName: user.fullName,
      username: user.username,
      email: user.email,
      profileImage: user.profileImage,
      bio: user.bio,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
      totalPostsCount,
    },
  });
});

// @desc    Update user profile details
// @route   PUT /api/users/profile
// @access  Private
export const updateUserProfile = asyncHandler(async (req, res, next) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new CustomError('User not found', 404);
  }

  const { fullName, username, bio } = req.body;

  // If username is changing, ensure it's unique
  if (username && username !== user.username) {
    const usernameExists = await User.findOne({ username });
    if (usernameExists) {
      throw new CustomError('Username already taken', 400, [{ field: 'username', message: 'Username already taken' }]);
    }
    user.username = username;
  }

  if (fullName) user.fullName = fullName;
  if (bio !== undefined) user.bio = bio;

  // Handle image upload if a file was sent
  if (req.file) {
    // Save path that can be requested statically, e.g. /uploads/filename
    user.profileImage = `/uploads/${req.file.filename}`;
  }

  const updatedUser = await user.save();

  // Calculate posts count for updated profile payload
  const totalPostsCount = await Post.countDocuments({ authorId: updatedUser._id });

  res.status(200).json({
    success: true,
    user: {
      _id: updatedUser._id,
      fullName: updatedUser.fullName,
      username: updatedUser.username,
      email: updatedUser.email,
      profileImage: updatedUser.profileImage,
      bio: updatedUser.bio,
      createdAt: updatedUser.createdAt,
      updatedAt: updatedUser.updatedAt,
      totalPostsCount,
    },
  });
});

// @desc    Change user password
// @route   PUT /api/users/change-password
// @access  Private
export const changeUserPassword = asyncHandler(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  // Must select password since it was excluded in protect middleware
  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new CustomError('User not found', 404);
  }

  // Validate current password
  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    throw new CustomError('Incorrect current password', 400, [{ field: 'currentPassword', message: 'Incorrect password' }]);
  }

  // Update password (will trigger pre-save hashing)
  user.password = newPassword;
  await user.save();

  res.status(200).json({
    success: true,
    message: 'Password changed successfully',
  });
});
