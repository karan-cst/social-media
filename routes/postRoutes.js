import express from 'express';
import {
  createPost,
  getPosts,
  getPostById,
  updatePost,
  deletePost,
} from '../controllers/postController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { upload } from '../middlewares/uploadMiddleware.js';
import { validateBody } from '../middlewares/validationMiddleware.js';
import { postCreateSchema, postUpdateSchema } from '../validations/schemas.js';

const router = express.Router();

router.get('/', getPosts);
router.get('/:id', getPostById);

router.post(
  '/',
  protect,
  (req, res, next) => {
    console.log('[POST ROUTE] protect middleware passed. Entering file upload...');
    next();
  },
  upload.single('image'),
  (req, res, next) => {
    console.log('[POST ROUTE] file upload parsed. Body:', req.body);
    console.log('[POST ROUTE] file metadata:', req.file || 'No image attached');
    next();
  },
  validateBody(postCreateSchema),
  (req, res, next) => {
    console.log('[POST ROUTE] Zod schema validation passed. Routing to createPost controller...');
    next();
  },
  createPost
);

router.put(
  '/:id',
  protect,
  upload.single('image'),
  validateBody(postUpdateSchema),
  updatePost
);

router.delete('/:id', protect, deletePost);

export default router;
