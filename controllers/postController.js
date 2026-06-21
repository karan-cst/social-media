import Post from '../models/Post.js';
import User from '../models/User.js';
import Comment from '../models/Comment.js';
import CustomError from '../utils/CustomError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// @desc    Create a new post
// @route   POST /api/posts
// @access  Private
export const createPost = asyncHandler(async (req, res, next) => {
  const { title, content } = req.body;
  let image = '';

  if (req.file) {
    image = `/uploads/${req.file.filename}`;
  }

  const post = await Post.create({
    title,
    content,
    image,
    authorId: req.user._id,
  });

  const populatedPost = await post.populate('authorId', 'fullName username profileImage');

  res.status(201).json({
    success: true,
    post: populatedPost,
  });
});

// @desc    Get all posts (paginated & searchable)
// @route   GET /api/posts
// @access  Public
export const getPosts = asyncHandler(async (req, res, next) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const skip = (page - 1) * limit;
  const search = req.query.search || '';

  const searchFilter = {};

  if (search) {
    // Search users by name/username
    const matchedUsers = await User.find({
      $or: [
        { fullName: { $regex: search, $options: 'i' } },
        { username: { $regex: search, $options: 'i' } },
      ],
    }).select('_id');

    const matchedUserIds = matchedUsers.map((user) => user._id);

    searchFilter.$or = [
      { title: { $regex: search, $options: 'i' } },
      { content: { $regex: search, $options: 'i' } },
      { authorId: { $in: matchedUserIds } },
    ];
  }

  const total = await Post.countDocuments(searchFilter);
  const posts = await Post.find(searchFilter)
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(limit)
    .populate('authorId', 'fullName username profileImage');

  res.status(200).json({
    success: true,
    count: posts.length,
    total,
    page,
    pages: Math.ceil(total / limit),
    posts,
  });
});

// @desc    Get single post by ID
// @route   GET /api/posts/:id
// @access  Public
export const getPostById = asyncHandler(async (req, res, next) => {
  const post = await Post.findById(req.params.id).populate('authorId', 'fullName username profileImage');

  if (!post) {
    throw new CustomError('Post not found', 404);
  }

  res.status(200).json({
    success: true,
    post,
  });
});

// @desc    Update post
// @route   PUT /api/posts/:id
// @access  Private (Owner Only)
export const updatePost = asyncHandler(async (req, res, next) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    throw new CustomError('Post not found', 404);
  }

  // Ensure user is post owner
  if (post.authorId.toString() !== req.user._id.toString()) {
    throw new CustomError('Not authorized to update this post', 403);
  }

  const { title, content } = req.body;

  if (title) post.title = title;
  if (content) post.content = content;

  if (req.file) {
    post.image = `/uploads/${req.file.filename}`;
  }

  const updatedPost = await post.save();
  const populatedPost = await updatedPost.populate('authorId', 'fullName username profileImage');

  res.status(200).json({
    success: true,
    post: populatedPost,
  });
});

// @desc    Delete post
// @route   DELETE /api/posts/:id
// @access  Private (Owner Only)
export const deletePost = asyncHandler(async (req, res, next) => {
  const post = await Post.findById(req.params.id);

  if (!post) {
    throw new CustomError('Post not found', 404);
  }

  // Ensure user is post owner
  if (post.authorId.toString() !== req.user._id.toString()) {
    throw new CustomError('Not authorized to delete this post', 403);
  }

  // Delete the post itself
  await post.deleteOne();

  // Delete all comments associated with this post
  await Comment.deleteMany({ postId: req.params.id });

  res.status(200).json({
    success: true,
    message: 'Post and associated comments deleted successfully',
  });
});
