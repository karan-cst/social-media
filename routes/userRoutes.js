import express from 'express';
import {
  getUserProfile,
  updateUserProfile,
  changeUserPassword,
} from '../controllers/userController.js';
import { protect } from '../middlewares/authMiddleware.js';
import { upload } from '../middlewares/uploadMiddleware.js';
import { validateBody } from '../middlewares/validationMiddleware.js';
import { profileUpdateSchema, changePasswordSchema } from '../validations/schemas.js';

const router = express.Router();

router.use(protect); // All user profile routes are protected

router.get('/profile', getUserProfile);

// Multer middleware is run first so req.body is parsed before validation
router.put(
  '/profile',
  upload.single('profileImage'),
  validateBody(profileUpdateSchema),
  updateUserProfile
);

router.put('/change-password', validateBody(changePasswordSchema), changeUserPassword);

export default router;
