import CustomError from '../utils/CustomError.js';

export const notFound = (req, res, next) => {
  const error = new CustomError(`Not Found - ${req.originalUrl}`, 404);
  next(error);
};
