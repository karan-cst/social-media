import CustomError from '../utils/CustomError.js';

export const validateBody = (schema) => {
  return async (req, res, next) => {
    try {
      const parsed = await schema.safeParseAsync(req.body);
      if (!parsed.success) {
        const errors = parsed.error.errors.map((err) => ({
          field: err.path.join('.'),
          message: err.message,
        }));
        return next(new CustomError('Validation Error', 400, errors));
      }
      // Re-assign body to parsed data to sanitize
      req.body = parsed.data;
      next();
    } catch (error) {
      next(error);
    }
  };
};
