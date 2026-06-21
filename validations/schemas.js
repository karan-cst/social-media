import { z } from 'zod';

const objectIdRegex = /^[0-9a-fA-F]{24}$/;

const objectIdSchema = z.string().regex(objectIdRegex, {
  message: 'Invalid Mongo ID format',
});

// Authentication Schemas
export const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(50),
  username: z.string().min(3, 'Username must be at least 3 characters').max(20).toLowerCase().trim(),
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  confirmPassword: z.string().min(6, 'Confirm password must be at least 6 characters'),
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

export const loginSchema = z.object({
  usernameOrEmail: z.string().min(1, 'Username or email is required').toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
});

// User profile Schemas
export const profileUpdateSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(50).optional(),
  username: z.string().min(3, 'Username must be at least 3 characters').max(20).toLowerCase().trim().optional(),
  bio: z.string().max(300, 'Bio cannot exceed 300 characters').optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters'),
});

// Post Schemas
export const postCreateSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(150),
  content: z.string().min(10, 'Content must be at least 10 characters'),
  image: z.string().optional(),
});

export const postUpdateSchema = z.object({
  title: z.string().min(3, 'Title must be at least 3 characters').max(150).optional(),
  content: z.string().min(10, 'Content must be at least 10 characters').optional(),
  image: z.string().optional(),
});

// Comment Schemas
export const commentCreateSchema = z.object({
  postId: objectIdSchema,
  content: z.string().min(1, 'Comment text cannot be empty'),
  parentCommentId: objectIdSchema.nullable().optional(),
});

export const commentUpdateSchema = z.object({
  content: z.string().min(1, 'Comment text cannot be empty'),
});
