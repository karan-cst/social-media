import Comment from '../models/Comment.js';
import Post from '../models/Post.js';
import CustomError from '../utils/CustomError.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// @desc    Add a comment / reply to a post
// @route   POST /api/comments
// @access  Private
export const createComment = asyncHandler(async (req, res, next) => {
  const { postId, content, parentCommentId } = req.body;

  // Verify post exists
  const post = await Post.findById(postId);
  if (!post) {
    throw new CustomError('Post not found', 404);
  }

  // If replying, verify parent comment exists
  if (parentCommentId) {
    const parentComment = await Comment.findById(parentCommentId);
    if (!parentComment) {
      throw new CustomError('Parent comment not found', 404);
    }
  }

  // Create the comment
  const comment = await Comment.create({
    postId,
    userId: req.user._id,
    parentCommentId: parentCommentId || null,
    content,
  });

  // Increment comments count on the post
  post.commentsCount += 1;
  await post.save();

  const populatedComment = await comment.populate('userId', 'fullName username profileImage');

  res.status(201).json({
    success: true,
    comment: populatedComment,
  });
});

// @desc    Get comments for a post (flat array, client builds the tree)
// @route   GET /api/comments/post/:postId
// @access  Public
export const getCommentsByPostId = asyncHandler(async (req, res, next) => {
  const { postId } = req.params;

  // Verify post exists
  const post = await Post.findById(postId);
  if (!post) {
    throw new CustomError('Post not found', 404);
  }

  const comments = await Comment.find({ postId })
    .sort({ createdAt: 1 }) // Chronological order
    .populate('userId', 'fullName username profileImage');

  res.status(200).json({
    success: true,
    count: comments.length,
    comments,
  });
});

// @desc    Update a comment
// @route   PUT /api/comments/:id
// @access  Private (Owner Only)
export const updateComment = asyncHandler(async (req, res, next) => {
  const comment = await Comment.findById(req.params.id);

  if (!comment) {
    throw new CustomError('Comment not found', 404);
  }

  // Ensure user is the comment author
  if (comment.userId.toString() !== req.user._id.toString()) {
    throw new CustomError('Not authorized to update this comment', 403);
  }

  if (comment.isDeleted) {
    throw new CustomError('Cannot edit a deleted comment', 400);
  }

  comment.content = req.body.content;
  const updatedComment = await comment.save();
  const populatedComment = await updatedComment.populate('userId', 'fullName username profileImage');

  res.status(200).json({
    success: true,
    comment: populatedComment,
  });
});

// @desc    Soft delete a comment
// @route   DELETE /api/comments/:id
// @access  Private (Owner Only)
export const deleteComment = asyncHandler(async (req, res, next) => {
  const comment = await Comment.findById(req.params.id);

  if (!comment) {
    throw new CustomError('Comment not found', 404);
  }

  // Ensure user is the comment author
  if (comment.userId.toString() !== req.user._id.toString()) {
    throw new CustomError('Not authorized to delete this comment', 403);
  }

  if (comment.isDeleted) {
    throw new CustomError('Comment already deleted', 400);
  }

  // Soft delete: toggle isDeleted and sanitize content
  comment.isDeleted = true;
  comment.content = '[This comment has been deleted]';
  await comment.save();

  // Decrement comments count on the post
  await Post.findByIdAndUpdate(comment.postId, { $inc: { commentsCount: -1 } });

  res.status(200).json({
    success: true,
    message: 'Comment deleted successfully (soft delete)',
    comment,
  });
});
