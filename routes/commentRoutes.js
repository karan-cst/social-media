import express from 'express';
import {
  createComment,
  getCommentsByPostId,
  updateComment,
  deleteComment,
} from '../controllers/commentController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { validateBody } from '../middlewares/validationMiddleware.js';
import { commentCreateSchema, commentUpdateSchema } from '../validations/schemas.js';

const router = express.Router();

router.get('/post/:postId', getCommentsByPostId);

router.post('/', protect, validateBody(commentCreateSchema), createComment);
router.put('/:id', protect, validateBody(commentUpdateSchema), updateComment);
router.delete('/:id', protect, deleteComment);

export default router;
